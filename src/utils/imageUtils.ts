// src/utils/imageUtils.ts

// 성능 최적화를 위한 메모이제이션 캐시
const imageUrlCache = new Map<string, string>();

/**
 * 기사 이미지 URL을 처리하여 표시 가능한 단일 URL로 변환합니다.
 * 성능 최적화를 위해 캐싱을 사용합니다.
 * 
 * @param imageUrl 배열 또는 단일 문자열로 된 이미지 URL
 * @returns 표시할 이미지 URL
 */
export function getArticleImageUrl(
  imageUrl: string | string[] | null | undefined
): string {
  // 캐시 키 생성
  const cacheKey = typeof imageUrl === 'string' ? imageUrl : JSON.stringify(imageUrl);
  
  // 캐시된 결과 반환
  const cachedResult = imageUrlCache.get(cacheKey);
  if (cachedResult) {
    return cachedResult;
  }
  
  let result: string;
  
  // undefined, null 또는 빈 배열/문자열인 경우 기본 이미지 반환
  if (!imageUrl) {
    result = '/placeholder-card.jpg';
  }
  // 배열인 경우 첫 번째 항목 사용
  else if (Array.isArray(imageUrl)) {
    result = imageUrl.length > 0 ? imageUrl[0] : '/placeholder-card.jpg';
  }
  // 문자열인데 배열 형태로 저장된 경우 (JSON 문자열)
  else if (typeof imageUrl === 'string' && imageUrl.startsWith('[') && imageUrl.endsWith(']')) {
    try {
      const parsedUrl = JSON.parse(imageUrl);
      if (Array.isArray(parsedUrl) && parsedUrl.length > 0) {
        result = parsedUrl[0];
      } else {
        result = '/placeholder-card.jpg';
      }
    } catch (e) {
      console.error('Failed to parse image URL array:', e);
      result = '/placeholder-card.jpg';
    }
  }
  else {
    result = imageUrl;
  }
  
  // 캐시에 저장 (최대 1000개로 제한)
  if (imageUrlCache.size < 1000) {
    imageUrlCache.set(cacheKey, result);
  }
  
  return result;
}

/**
 * 프로필 이미지 URL을 처리합니다.
 * DiceBear API를 통해 생성된 SVG 이미지 포함
 * 
 * @param avatarUrl 프로필 이미지 URL
 * @returns 표시할 프로필 이미지 URL
 */
export function getProfileImageUrl(
  avatarUrl: string | null | undefined
): string {
  if (!avatarUrl) {
    return '/placeholder-thumb.jpg';
  }
  
  // DiceBear 이미지인 경우 그대로 사용
  if (avatarUrl.includes('api.dicebear.com')) {
    return avatarUrl;
  }
  
  return avatarUrl;
}

/**
 * 이미지 URL에 대한 우선순위 속성을 결정합니다.
 * 메인 콘텐츠는 우선순위를 가집니다.
 */
export function getImagePriority(index: number, isMainContent: boolean = false): boolean {
  if (isMainContent) {
    return index < 2; // 메인 콘텐츠의 첫 2개 이미지
  }
  return false; // 나머지는 lazy loading
}