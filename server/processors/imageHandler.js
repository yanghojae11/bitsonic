const fs = require('fs');
const axios = require('axios');
const sharp = require('sharp');
const path = require('path');

/**
 * 주어진 URL의 이미지를 다운로드하여 WebP 형식으로 변환하고 지정된 경로에 저장합니다.
 * 이미지 리사이즈(모바일 최적화)도 함께 수행합니다.
 * @param {string} imageUrl - 다운로드할 이미지의 URL.
 * @param {string} savePath - 이미지를 저장할 전체 파일 경로 (파일 이름 포함).
 * @returns {Promise<string|null>} 성공 시 저장된 파일 경로(savePath)를 반환하고, 실패 시 null을 반환합니다.
 */
async function downloadAndConvertImage(imageUrl, savePath) {
  try {
    const response = await axios({
      url: imageUrl,
      responseType: 'arraybuffer',
      timeout: 15000,
    });

    const buffer = Buffer.from(response.data);

    // ✅ 이미지 리사이즈 + WebP 변환 (가로 최대 960px, 품질 80)
    await sharp(buffer)
      .resize({ width: 960 })
      .webp({ quality: 80 })
      .toFile(savePath);

    console.log(`✅ 이미지 저장 완료: ${savePath}`);
    return savePath;
  } catch (error) {
    console.error(`❌ 이미지 저장 실패 (${imageUrl} -> ${savePath}): ${error.message}`);
    return null;
  }
}

module.exports = { downloadAndConvertImage };