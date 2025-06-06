// src/lib/utils.ts
/**
 * 날짜를 'YYYY년 MM월 DD일' 형식으로 포맷팅합니다.
 * 유효하지 않은 날짜인 경우 빈 문자열을 반환합니다.
 * @param dateString - ISO 형식의 날짜 문자열 또는 Date 객체
 * @returns 포맷팅된 날짜 문자열
 */
export function formatKoreanDate(dateString: string | Date): string {
  try {
    const date = new Date(dateString);
    if (isNaN(date.getTime())) {
      console.warn("Invalid date string provided to formatKoreanDate:", dateString);
      return ''; // 유효하지 않은 날짜인 경우 빈 문자열 반환
    }
    const year = date.getFullYear();
    const month = (date.getMonth() + 1).toString().padStart(2, '0');
    const day = date.getDate().toString().padStart(2, '0');
    return `${year}년 ${month}월 ${day}일`;
  } catch (error) {
    console.error("Error formatting date:", error);
    return '';
  }
}

/**
 * 주어진 텍스트를 특정 길이로 자르고, 필요 시 말줄임표를 추가합니다.
 * @param text - 원본 텍스트
 * @param maxLength - 최대 길이
 * @returns 잘려진 텍스트
 */
export function truncateText(text: string, maxLength: number): string {
  if (typeof text !== 'string') {
    return ''; // 텍스트가 문자열이 아닌 경우 빈 문자열 반환
  }
  if (text.length <= maxLength) {
    return text;
  }
  return text.substring(0, maxLength) + '...';
}
