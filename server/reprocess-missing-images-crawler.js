// reprocess-missing-images-crawler.js (정식 reprocessArticleImage 함수 포함)
require('dotenv').config();

const fs = require('fs').promises;
const path = require('path');
const crypto = require('crypto');
const { chromium } = require('playwright');
const { createClient } = require('@supabase/supabase-js');

const { downloadAndConvertImage } = require('./processors/imageHandler.js');
const { uploadToSupabase: uploadImageToSupabaseStorage } = require('./processors/uploadToSupabase.js');
const { transformImageForUniqueness } = require('./utils/imageTransformer.js');

const IMAGE_DIR_BASE = process.env.IMAGE_DIR_BASE || '/home/vscodeuser/news-images';
const BASE_SOURCE_NAME = 'reprocessed';
const ARTICLE_IMAGE_DIR = path.join(IMAGE_DIR_BASE, BASE_SOURCE_NAME);

(async () => {
  try {
    await fs.mkdir(ARTICLE_IMAGE_DIR, { recursive: true });
    console.log(`✅ 이미지 저장 디렉토리 준비 완료: ${ARTICLE_IMAGE_DIR}`);
  } catch (error) {
    console.error(`❌ 이미지 저장 디렉토리 생성 실패: ${error.message}`);
    process.exit(1);
  }
})();

let supabaseClientInstance;
if (process.env.SUPABASE_URL && process.env.SUPABASE_SERVICE_KEY) {
  supabaseClientInstance = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_KEY);
} else {
  console.error('❌ Supabase URL 또는 Service Key가 .env에 없어 DB 저장 및 스토리지 기능이 작동하지 않습니다. 환경 변수를 확인하세요.');
  process.exit(1);
}

const SUPABASE_SOURCE_NAME_MAP = {
  '스포티비뉴스': 'spotvnews',
  '블루밍비트': 'bloomingbit',
  '네이트': 'nate',
  '머니스토리': 'moneystory',
  'reprocessed': 'reprocessed'
};

async function reprocessArticleImage(page, article) {
  const { id, original_url, slug, source } = article;
  console.log(`🔍 이미지 재처리 시작: ${original_url} (ID: ${id})`);

  try {
    await page.goto(original_url, { waitUntil: 'domcontentloaded', timeout: 60000 });

    const selectors = [
      'meta[property="og:image"]::attr(content)',
      'meta[name="twitter:image"]::attr(content)',
      'img',
    ];

    let rawImageUrl = null;
    for (const selector of selectors) {
      try {
        if (!selector.includes('::attr')) {
          await page.waitForSelector(selector, { timeout: 10000 });
        }
        rawImageUrl = await page.$eval(selector, (el) => el.getAttribute('src') || el.content);
        if (rawImageUrl) break;
      } catch {}
    }

    if (!rawImageUrl) {
      console.warn(`⚠️ 이미지 URL을 찾지 못했습니다: ${original_url}`);
      return;
    }

    if (rawImageUrl.startsWith('//')) rawImageUrl = 'https:' + rawImageUrl;
    if (rawImageUrl.startsWith('/')) rawImageUrl = new URL(rawImageUrl, original_url).href;

    const ext = path.extname(rawImageUrl.split('?')[0]) || '.webp';
    const filename = `${slug}${ext}`;
    const filepath = path.join(ARTICLE_IMAGE_DIR, filename);

    const downloaded = await downloadAndConvertImage(rawImageUrl, filepath);
    const { transformedImageLocalPath, transformedImageFileName } = await transformImageForUniqueness(downloaded);

    const normalizedSource = SUPABASE_SOURCE_NAME_MAP[source] || 'general';
    const uploadedUrl = await uploadImageToSupabaseStorage(transformedImageLocalPath, transformedImageFileName, normalizedSource);

    await supabaseClientInstance
      .from('articles')
      .update({ image_url: [uploadedUrl] })
      .eq('id', id);

    console.log(`✅ 이미지 재처리 및 DB 업데이트 완료: ${uploadedUrl}`);

    await fs.unlink(downloaded).catch(() => {});
    await fs.unlink(transformedImageLocalPath).catch(() => {});

  } catch (err) {
    console.error(`❌ 이미지 재처리 실패 (${original_url}):`, err.message);
  }
}

(async () => {
  let browser;
  let page;

  try {
    browser = await chromium.launch({ headless: true });
    page = await browser.newPage();

    console.log(`🚀 누락된 이미지 재처리 크롤러 시작...`);

    const { data: articles, error } = await supabaseClientInstance
      .from('articles')
      .select('id, original_url, slug, source, image_url');

    if (error) {
      console.error('❌ 이미지 재처리 대상 기사 조회 실패:', error.message);
      return;
    }

    const articlesToReprocess = articles.filter(article => {
      if (article.image_url === null) return true;

      if (typeof article.image_url === 'string') {
        const trimmed = article.image_url.trim();
        return trimmed === '' || trimmed === '[]' || trimmed === '[null]' || trimmed === '[""]';
      }

      if (Array.isArray(article.image_url)) {
        return article.image_url.length === 0 || article.image_url.every(i => typeof i === 'string' && (!i.trim || i.trim() === ''));
      }

      return false;
    });

    if (articlesToReprocess.length === 0) {
      console.log('✅ 재처리할 이미지가 누락된 기사가 없습니다.');
      return;
    }

    console.log(`📚 이미지 재처리 대상 기사 수: ${articlesToReprocess.length}`);

    for (const article of articlesToReprocess) {
      await reprocessArticleImage(page, article);
      await new Promise(resolve => setTimeout(resolve, 500));
    }

    console.log('✅ 누락된 이미지 재처리 작업 완료.');

  } catch (error) {
    console.error('💥 크롤러 실행 중 심각한 오류 발생:', error.message, error.stack);
  } finally {
    if (page && !page.isClosed()) {
      await page.close();
    }
    if (browser && browser.isConnected()) {
      await browser.close();
      console.log('👋 브라우저 종료.');
    }
  }
})();
