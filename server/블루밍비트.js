// bloomingbit.js (resilient version with DeepSeek rewrite)
require('dotenv').config();

const fs = require('fs').promises;
const path = require('path');
const os = require('os');
const { chromium } = require('playwright');
const { createClient } = require('@supabase/supabase-js');

const { downloadAndConvertImage } = require('./processors/imageHandler.js');
const { uploadToSupabase } = require('./processors/uploadToSupabase.js');
const { saveArticleToDB } = require('./processors/supabaseDBHandler.js');
const { rewriteTextWithDeepSeek } = require('./utils/deepseekAIHelper.js');

const supabase = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_KEY);

function getKoreanTimestamp() {
  return new Date().toLocaleString('ko-KR', { timeZone: 'Asia/Seoul' });
}

async function trySelectors(page, selectors) {
  for (const sel of selectors) {
    try {
      const el = sel.startsWith('//') ? await page.$(`xpath=${sel}`) : await page.$(sel);
      if (el) {
        const text = await el.textContent();
        if (text && text.trim()) return text.trim();
      }
    } catch {}
  }
  return null;
}

async function tryAllText(page, selectors) {
  for (const sel of selectors) {
    const els = await page.$$(sel);
    if (els.length > 0) {
      const texts = await Promise.all(els.map(el => el.textContent()));
      const joined = texts.map(t => t?.trim()).filter(Boolean).join('\n\n');
      if (joined) return joined;
    }
  }
  return null;
}

async function tryImages(page, selectors) {
  for (const sel of selectors) {
    const imgs = await page.$$(sel);
    for (const img of imgs) {
      let src = await img.getAttribute('src');
      if (src?.startsWith('//')) src = 'https:' + src;
      if (src?.startsWith('http')) return [src];
    }
  }
  return [];
}

(async () => {
  console.log('⚙️ 블루밍비트 크롤러 시작');
  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext();
  const page = await context.newPage();

  const targetUrl = 'https://bloomingbit.io/';
  await page.goto(targetUrl, { waitUntil: 'domcontentloaded', timeout: 60000 });
  await page.waitForTimeout(2000);

  const articleLinks = [];
  for (let i = 1; i <= 10; i++) {
    try {
      const xpath = `(//div[contains(@class,'rankingNewsSwiper')]//a)[${i}]`;
      await page.waitForSelector(`xpath=${xpath}`, { timeout: 3000 });
      const linkHandle = await page.$(`xpath=${xpath}`);
      if (linkHandle) {
        const href = await linkHandle.getAttribute('href');
        if (href && href.startsWith('/')) articleLinks.push('https://bloomingbit.io' + href);
        else if (href) articleLinks.push(href);
      }
    } catch (e) {
      console.warn(`❌ 랭킹뉴스 ${i}위 링크 추출 실패:`, e.message);
    }
  }

  console.log(`🔗 추출된 기사 수: ${articleLinks.length}`);

  const titleSelectors = [
    "h1._feedDetailContet_newsContentTitle__ftCYu",
    "//h1[contains(@class, 'newsContentTitle')]"
  ];
  const bodySelectors = [
    "div[id='feedDetailContentWrapper'] p",
    "section div p"
  ];
  const imageSelectors = [
    "img[role='presentation']",
    "img[alt*='사진']"
  ];

  for (const url of articleLinks) {
    const slug = path.basename(url.split('?')[0]);
    const { data: existing } = await supabase.from('articles').select('id').eq('slug', slug).maybeSingle();
    if (existing) continue;

    const articlePage = await context.newPage();
    await articlePage.goto(url, { waitUntil: 'domcontentloaded', timeout: 60000 });
    await articlePage.waitForTimeout(2000);

    const title = await trySelectors(articlePage, titleSelectors);
    const body = await tryAllText(articlePage, bodySelectors);
    const imageUrls = await tryImages(articlePage, imageSelectors);

    console.log(`📌 제목: ${title}`);
    console.log(`📝 본문 일부: ${body?.slice(0, 100).replace(/\n/g, ' ')}...`);

    if (!title || !body) {
      console.warn(`❌ 필수 데이터 누락 (title/body): ${slug}`);
      await articlePage.close();
      continue;
    }

    const rewritten = await rewriteTextWithDeepSeek(title, body);
    if (!rewritten?.rewrittenTitle || !rewritten?.rewrittenBody) {
      console.warn(`❌ 딥시크 리라이트 실패: ${slug}`);
      await articlePage.close();
      continue;
    }

    console.log(`✏️ 제목 재작성 완료`);
    console.log(`✏️ 본문 재작성 완료`);

    let image_url = null;
    for (const src of imageUrls) {
      try {
        const tmpPath = path.join(os.tmpdir(), `blooming_${slug}_${Date.now()}.webp`);
        await downloadAndConvertImage(src, tmpPath);
        const uploadedUrl = await uploadToSupabase(tmpPath, path.basename(tmpPath), 'bloomingbit');
        await fs.unlink(tmpPath);
        image_url = uploadedUrl;
        break;
      } catch {}
    }

    await saveArticleToDB({
      title: rewritten.rewrittenTitle,
      body: rewritten.rewrittenBody,
      slug,
      image_url: image_url ? [image_url] : [],
      source: 'bloomingbit',
      original_url: url,
      crawled_at: new Date().toISOString(),
      category: 'ranking',
      raw_source: 'Blooming Bit'
    });

    console.log(`✅ 저장 완료: ${slug}`);
    await articlePage.close();
  }

  await browser.close();
  console.log('✅ 크롤러 종료');
})();
