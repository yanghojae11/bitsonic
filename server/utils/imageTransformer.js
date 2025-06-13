// utils/imageTransformer.js
const sharp = require('sharp');
const fs = require('fs').promises; // fs.promises를 사용하여 비동기 파일 작업
const path = require('path');
const crypto = require('crypto'); // 해시 생성에 필요하면 사용

/**
 * 주어진 이미지 파일을 변형하여 고유성을 부여하고 WebP 형식으로 저장합니다.
 * @param {string} originalFilePath - 원본 이미지 파일의 로컬 경로.
 * @returns {Promise<{transformedImageLocalPath: string, transformedImageFileName: string}|null>} 성공 시 변형된 이미지 정보 (경로 및 파일명)를 반환하고, 실패 시 null을 반환합니다.
 */
async function transformImageForUniqueness(originalFilePath) {
  try {
    // 변형된 파일의 이름 생성 (기존 파일명_transformed.webp)
    // originalFilePath가 'img_random.webp'라면 'img_random_transformed.webp'
    const baseName = path.basename(originalFilePath, path.extname(originalFilePath));
    const transformedImageFileName = `${baseName}_transformed.webp`;
    const transformedImageLocalPath = path.join(path.dirname(originalFilePath), transformedImageFileName);

    // sharp를 사용하여 이미지 변형 (예시: 리사이즈, 밝기/채도 조절, 선명화, WebP 변환)
    const imageBuffer = await fs.readFile(originalFilePath); // 원본 파일을 버퍼로 읽기

    await sharp(imageBuffer) // 버퍼를 sharp에 전달
      .resize({ width: 720, fit: 'cover' }) // 너비 720px로 리사이즈, 비율 유지
      .modulate({ brightness: 1.01, saturation: 1.02 }) // 밝기/채도 미세 조정 (고유성 부여)
      .sharpen() // 선명화
      .webp({ quality: 85, nearLossless: true }) // WebP로 변환, 품질 85
      .toFile(transformedImageLocalPath); // 변형된 파일을 새 경로에 저장

    console.log(`  ✨ 이미지 변형 및 저장 완료: ${transformedImageLocalPath}`);
    return { transformedImageLocalPath, transformedImageFileName }; // 객체 형태로 반환

  } catch (error) {
    console.error('  ❌ 이미지 변형 중 오류 발생:', error.message);
    return null; // 실패 시 명시적으로 null 반환
  }
}

module.exports = {
  transformImageForUniqueness,
};
