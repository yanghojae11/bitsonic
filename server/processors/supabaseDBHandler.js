const { createClient } = require('@supabase/supabase-js');

const supabaseUrl = process.env.SUPABASE_URL;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_KEY;

if (!supabaseUrl || !supabaseServiceKey) {
  console.error('❌ Supabase URL 또는 Service Key가 .env 파일에서 올바르게 로드되지 않았습니다.');
}

const supabase = createClient(supabaseUrl, supabaseServiceKey);

/**
 * Supabase에 기사 저장
 */
async function saveArticleToDB(articleData) {
  if (!articleData || !articleData.title || !articleData.slug) {
    console.error('❌ DB에 저장할 필수 데이터가 부족합니다.');
    return false;
  }

  try {
    const { data, error } = await supabase
      .from('articles')
      .insert([{
        title: articleData.title,
        body: articleData.body,
        slug: articleData.slug,
        image_url: articleData.image_url || null,
        source: articleData.source,
        original_url: articleData.original_url,
        created_at: new Date().toISOString(),
      }])
      .select();

    if (error) {
      if (error.code === '23505') {
        console.warn(`⚠️ 슬러그 '${articleData.slug}'는 이미 존재함 (중복).`);
        return true;
      }
      console.error('❌ Supabase DB 저장 실패:', error.message);
      return false;
    }

    if (data?.length > 0) {
      console.log(`✅ Supabase 저장 완료 (Slug: ${articleData.slug})`);
    }
    return true;
  } catch (err) {
    console.error('❌ Supabase 저장 중 예외 발생:', err.message);
    return false;
  }
}

/**
 * 주어진 슬러그가 이미 DB에 존재하는지 확인
 */
async function checkSlugExists(slug) {
  try {
    const { data, error } = await supabase
      .from('articles')
      .select('slug')
      .eq('slug', slug)
      .maybeSingle();

    if (error) {
      console.error('❌ 슬러그 존재 확인 오류:', error.message);
      return false;
    }

    return !!data;
  } catch (err) {
    console.error('❌ checkSlugExists 예외 발생:', err.message);
    return false;
  }
}

module.exports = {
  saveArticleToDB,
  checkSlugExists,
};
