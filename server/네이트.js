// nate.js (resilient version with DeepSeek rewrite)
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
const SELECTOR_CACHE_DIR = './selector_cache/nate';

async function ensureCacheDir() {
  await fs.mkdir(SELECTOR_CACHE_DIR, { recursive: true });
}

function getKoreanTimestamp() {
  return new Date().toLocaleString('ko-KR', { timeZone: 'Asia/Seoul' });
}

async function trySelectors(page, selectors) {
  for (const sel of selectors) {
    const el = await page.$(sel);
    if (el) {
      const text = await el.textContent();
      if (text && text.trim()) return text.trim();
    }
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
  console.log('⚙️ 크롤러 시작');
  await ensureCacheDir();

  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext();
  const page = await context.newPage();

  const tabs = [
    { sc: 'eco', category: 'eco' },
    { sc: 'sisa', category: 'sisa' }
  ];

  const today = new Date();
  const todayStr = `${today.getFullYear()}${String(today.getMonth() + 1).padStart(2, '0')}${String(today.getDate()).padStart(2, '0')}`;

  const titleSelectors = ['.articleSubecjt', '.articleTitle', 'h1.tit'];
  const bodySelectors = ['div.article p', 'div#articleView p', 'div.article', 'div#articleView'];
  const imageSelectors = ['#mainimg0', '#mainimg1', '#mainimg2'];
  const sourceSelectors = ['a.medium', 'span.reporter', 'div.subinfo span'];

  for (const { sc, category } of tabs) {
    try {
      const targetUrl = `https://news.nate.com/rank/interest?sc=${sc}&p=day&date=${todayStr}`;
      await page.goto(targetUrl, { waitUntil: 'domcontentloaded', timeout: 60000 });

      const articleLinks = (await page.$$eval(
        'div.postRankSubjectList.f_clear div > div > a',
        anchors => anchors.map(a => a.href.startsWith('//') ? 'https:' + a.href : a.href)
      )).slice(0, 10);

      for (const url of articleLinks) {
        const slug = path.basename(url.split('?')[0]);
        const { data: existing } = await supabase.from('articles').select('id').eq('slug', slug).maybeSingle();
        if (existing) continue;

        const articlePage = await context.newPage();
        await articlePage.goto(url, { waitUntil: 'domcontentloaded', timeout: 60000 });

        const title = await trySelectors(articlePage, titleSelectors);
        const body = await tryAllText(articlePage, bodySelectors);
        const source = await trySelectors(articlePage, sourceSelectors);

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
        console.log(`🧾 본문 재작성 완료`);

        const imageUrls = await tryImages(articlePage, imageSelectors);
        let image_url = null;
        for (const src of imageUrls) {
          try {
            const tmpPath = path.join(os.tmpdir(), `nate_${slug}_${Date.now()}.webp`);
            await downloadAndConvertImage(src, tmpPath);
            const uploadedUrl = await uploadToSupabase(tmpPath, path.basename(tmpPath), 'nate');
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
          source: 'nate',
          original_url: url,
          crawled_at: new Date().toISOString(),
          category,
          raw_source: source
        });

        console.log(`✅ 저장 완료: ${slug}`);
        await articlePage.close();
      }
    } catch (err) {
      console.error(`[${getKoreanTimestamp()}] ❌ ${category} 탭 실패:`, err.message);
    }
  }

  await browser.close();
  console.log('✅ 크롤러 종료');
})();
