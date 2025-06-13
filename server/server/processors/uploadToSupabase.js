const { createClient } = require('@supabase/supabase-js');
const fs = require('fs');
const path = require('path');

// Supabase 클라이언트 초기화
const supabase = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_SERVICE_KEY
);

const SUPABASE_BUCKET_NAME = 'news'; // 버킷명 고정 (환경변수화 가능)

/**
 * WebP 이미지 파일을 Supabase Storage에 업로드하고 Public URL 반환 (CDN 캐싱 포함)
 * @param {string} filePath - 로컬 이미지 경로 (예: /tmp/abc.webp)
 * @param {string} fileName - 저장될 파일 이름 (예: abc.webp)
 * @param {string} sourceName - 뉴스 출처 (예: nate, bloomingbit)
 * @returns {Promise<string>} public URL 반환
 */
const uploadToSupabase = async (filePath, fileName, sourceName = 'general') => {
  if (!filePath || typeof filePath !== 'string') throw new Error('유효하지 않은 filePath');
  if (!fileName || typeof fileName !== 'string') throw new Error('유효하지 않은 fileName');

  const fileBuffer = fs.readFileSync(filePath);
  const currentYear = new Date().getFullYear();
  const storagePath = `${sourceName}/${currentYear}/${fileName}`;

  console.log(`⬆️ Supabase 업로드 시도: ${storagePath} (${filePath})`);

  // ✅ CDN 캐싱: 1년 유효
  const { error: uploadError } = await supabase.storage
    .from(SUPABASE_BUCKET_NAME)
    .upload(storagePath, fileBuffer, {
      contentType: 'image/webp',
      upsert: true,
      cacheControl: 'public, max-age=31536000',
    });

  if (uploadError) {
    throw new Error(`❌ Supabase 업로드 실패: ${uploadError.message}`);
  }

  const { data: publicUrlData, error: urlError } = supabase.storage
    .from(SUPABASE_BUCKET_NAME)
    .getPublicUrl(storagePath);

  if (urlError) {
    throw new Error(`❌ Public URL 생성 실패: ${urlError.message}`);
  }

  console.log(`✅ Supabase 업로드 성공: ${publicUrlData.publicUrl}`);
  return publicUrlData.publicUrl;
};

module.exports = { uploadToSupabase };