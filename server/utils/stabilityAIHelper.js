const axios = require('axios');
const FormData = require('form-data');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const sharp = require('sharp');

// .env 파일에서 환경 변수를 로드하기 위해 (메인 파일에서 한번만 호출해도 됨)
// require('dotenv').config({ path: path.resolve(__dirname, '../.env') }); // 경로 주의

const STABILITY_API_KEY = process.env.STABILITY_API_KEY;
const IMAGE_DIR = '/home/vscodeuser/news-images/nate'; // 메인 스크립트와 동일한 경로 사용 또는 설정으로 관리

function hashBuffer(buffer) {
  return crypto.createHash('sha256').update(buffer).digest('hex');
}

/**
 * Stability AI를 사용하여 이미지를 수정하고 편집합니다.
 * @param {Buffer} imageBuffer - 수정할 원본 이미지 버퍼
 * @param {string} promptText - 이미지 수정을 위한 프롬프트
 * @param {string} originalImageHash - 원본 이미지의 해시 (파일명 생성에 사용)
 * @returns {Promise<{ modifiedImageLocalPath: string, modifiedImageFileName: string }|null>} 수정된 이미지 정보 또는 실패 시 null
 */
async function modifyImageWithStability(imageBuffer, promptText, originalImageHash) {
  if (!STABILITY_API_KEY) {
    console.error('❌ Stability AI API 키가 설정되지 않았습니다.');
    return null;
  }

  const apiUrl = 'https://api.stability.ai/v2beta/stable-image/generate/sd3';
  const englishPrompt = "A new artistic interpretation, highly detailed, photorealistic style, clear focus, compelling image.";

  const formData = new FormData();
  formData.append('image', imageBuffer, { filename: `${originalImageHash}_init.webp` });
  formData.append('prompt', englishPrompt);
  formData.append('mode', 'image-to-image');
  formData.append('strength', 0.75); // 강도 조절 (0.0 ~ 1.0), 높을수록 많이 변경
  formData.append('model', 'sd3.5-medium'); // 또는 'sd3.5-large', 'sd3.5-large-turbo'
  formData.append('output_format', 'png');
  // formData.append('seed', 0); // 필요시 시드값 설정 (0은 랜덤)
  // formData.append('negative_prompt', 'blurry, watermark, text, signature'); // 제외 프롬프트

  try {
    console.log(`🎨 Stability AI로 이미지 수정을 시작합니다... (모델: sd3.5-medium, Strength: 0.75)`);
    const response = await axios.post(apiUrl, formData, {
      headers: {
        ...formData.getHeaders(),
        Accept: 'image/*',
        Authorization: `Bearer ${STABILITY_API_KEY}`,
      },
      responseType: 'arraybuffer',
      timeout: 60000, // API 타임아웃 설정 (60초)
    });

    if (response.status === 200) {
      const modifiedImageBuffer = Buffer.from(response.data);
      // 수정된 이미지의 파일명은 원본 해시를 기반으로 하되, 'modified_' 접두사 추가
      const modifiedImageFileName = `modified_${originalImageHash}.webp`;
      const modifiedImageLocalPath = path.join(IMAGE_DIR, modifiedImageFileName);

      // Stability API가 이미 webp로 반환하므로, sharp 처리는 품질 조정 등에만 필요
      await sharp(modifiedImageBuffer)
        .webp({ quality: 80 }) // 품질 조정
        .toFile(modifiedImageLocalPath);
      
      console.log(`✨ 수정된 이미지 저장 완료: ${modifiedImageLocalPath}`);
      return { modifiedImageLocalPath, modifiedImageFileName };
    } else {
      // API 에러 메시지 파싱 시도 (JSON 형태일 수 있음)
      let errorMessage = `Stability API 이미지 수정 실패: ${response.status}`;
      try {
        const errorData = JSON.parse(response.data.toString());
        if (errorData && errorData.errors && errorData.errors.length > 0) {
          errorMessage += ` - ${errorData.errors.join(', ')}`;
        } else if (errorData && errorData.message) {
          errorMessage += ` - ${errorData.message}`;
        }
      } catch (e) {
        // 파싱 실패 시 원본 에러 데이터 사용
        errorMessage += ` - ${response.data.toString()}`;
      }
      console.error(errorMessage);
      return null;
    }
  } catch (error) {
    let detailErrorMessage = error.message;
    if (error.response) {
      try {
        const errorData = JSON.parse(error.response.data.toString());
         if (errorData && errorData.errors && errorData.errors.length > 0) {
          detailErrorMessage = `[${error.response.status}] ${errorData.errors.join(', ')}`;
        } else if (errorData && errorData.name) {
           detailErrorMessage = `[${error.response.status}] ${errorData.name}: ${errorData.message || errorData.errors.join(', ')}`;
        } else {
          detailErrorMessage = `[${error.response.status}] ${error.response.data.toString()}`;
        }
      } catch (e) {
         detailErrorMessage = `[${error.response.status}] ${error.response.data.toString()}`;
      }
    }
    console.error('❌ Stability API 요청 중 오류 발생:', detailErrorMessage);
    return null;
  }
}

module.exports = {
  modifyImageWithStability,
};