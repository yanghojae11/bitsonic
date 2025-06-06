// src/app/page.tsx (개선된 완성판)

import { supabase } from "@/lib/supabaseClient";
import MainPickSlider from "@/components/MainPickSlider";
import RankingNews from "@/components/RankingNews";
import RealTimeFeed from "@/components/RealTimeFeed";
import SectionCardList from "@/components/SectionCardList";
import KeywordTrends from "@/components/KeywordTrends";

// --- 필요한 인터페이스 정의 ---
// Supabase 'articles' 테이블의 기본 데이터 구조
interface Article {
  slug: string;
  title: string;
  created_at: string; // ISOString 형식
  image_url: string | string[] | null; // Supabase에서 string 또는 string[]이 올 수 있음을 반영
  source: string | null;
  body: string | null; // 본문 내용
}

// MainPickSlider 컴포넌트의 props 타입
interface SlideItem {
  title: string;
  image_url: string; // 이미지 URL은 단일 문자열
  tag: string;
  time: string; // 로케일 날짜 문자열
  summary: string;
  url: string; // 상세 페이지 URL
}

// RankingNews 컴포넌트의 props 타입
interface RankingItem {
  title: string;
  rank: number;
  thumbnail: string; // 썸네일 URL은 단일 문자열
  url: string;
}

// RealTimeFeed 컴포넌트의 props 타입
interface FeedItem {
  title: string;
  timestamp: string; // ISOString (created_at)
  summary: string;
  tag: string | null; // source를 tag로 사용
  url: string;
  image_url: string | null;
  slug: string;
  created_at: string;
  source: string | null;
}

// SectionCardList 컴포넌트의 props 타입
interface CardItem {
  title: string;
  description: string;
  summary: string; // SectionCardList가 요구
  image_url: string | null; // 원본 image_url
  image: string; // SectionCardList가 썸네일 용도로 요구
  url: string;
  source: string | null;
}

// KeywordTrends 컴포넌트의 props 타입
interface TrendItem {
  name: string; // 'keyword' 대신 'name' 사용
  score: number;
}

// 이미지 URL을 단일 문자열로 처리하는 헬퍼 함수
// string, string[], null 어떤 형태가 오더라도 단일 string 또는 null을 반환
const getImageUrlForDisplay = (image_url: string | string[] | null): string | null => {
  if (Array.isArray(image_url) && image_url.length > 0) {
    return image_url[0];
  } else if (typeof image_url === 'string' && image_url.length > 0) {
    return image_url;
  }
  return null; // 이미지가 없거나 유효하지 않으면 null 반환
};

export default async function Home() {
  let slideItems: SlideItem[] = [];
  let cards: CardItem[] = [];
  let naverCards: CardItem[] = [];
  let ranking: RankingItem[] = [];
  let feed: FeedItem[] = [];

  // 1. 메인 픽 슬라이더용 데이터 (최신 기사 5개)
  try {
    const { data, error } = await supabase
      .from('articles')
      .select('slug, title, created_at, image_url, source, body')
      .order('created_at', { ascending: false })
      .limit(5);

    if (error) throw error;
    if (data) {
      slideItems = data.map((article) => ({
        title: article.title,
        image_url: getImageUrlForDisplay(article.image_url) || '/placeholder-main.jpg',
        tag: article.source || '뉴스',
        time: new Date(article.created_at).toLocaleDateString('ko-KR', {
          year: 'numeric',
          month: 'long',
          day: 'numeric',
        }),
        summary: article.body ? `${article.body.substring(0, 100)}...` : '요약 없음',
        url: `/article/${article.slug}`,
      }));
    }
  } catch (error) {
    console.error("메인 픽 슬라이더 데이터 로딩 실패:", error);
    // 에러 발생 시 빈 배열 유지
  }

  // 2. 일반 카드 뉴스 섹션용 데이터 (메인 픽 다음 5개)
  try {
    const { data, error } = await supabase
      .from('articles')
      .select('slug, title, image_url, source, body')
      .order('created_at', { ascending: false })
      .range(5, 9); // 6번째부터 10번째까지

    if (error) throw error;
    if (data) {
      cards = data.map((article) => ({
        title: article.title,
        description: article.body ? `${article.body.substring(0, 150)}...` : '내용 없음',
        summary: article.body ? `${article.body.substring(0, 150)}...` : '내용 없음',
        image_url: getImageUrlForDisplay(article.image_url),
        image: getImageUrlForDisplay(article.image_url) || '/placeholder-card.jpg',
        url: `/article/${article.slug}`,
        source: article.source,
      }));
    }
  } catch (error) {
    console.error("일반 카드 뉴스 데이터 로딩 실패:", error);
  }

  // 3. 네이버 경제동향 카드 뉴스 섹션용 데이터
  try {
    const { data, error } = await supabase
      .from('articles')
      .select('slug, title, image_url, source, body')
      .eq('source', 'Naver Economy') // 'Naver Economy' 소스 필터링
      .order('created_at', { ascending: false })
      .limit(5);

    if (error) throw error;
    if (data) {
      naverCards = data.map((article) => ({
        title: article.title,
        description: article.body ? `${article.body.substring(0, 150)}...` : '내용 없음',
        summary: article.body ? `${article.body.substring(0, 150)}...` : '내용 없음',
        image_url: getImageUrlForDisplay(article.image_url),
        image: getImageUrlForDisplay(article.image_url) || '/placeholder-card.jpg',
        url: `/article/${article.slug}`,
        source: article.source,
      }));
    }
  } catch (error) {
    console.error("네이버 경제동향 데이터 로딩 실패:", error);
  }

  // 4. 랭킹 뉴스 섹션용 데이터 (최근 7개, 썸네일 포함)
  try {
    const { data, error } = await supabase
      .from('articles')
      .select('slug, title, image_url')
      .order('created_at', { ascending: false })
      .limit(7);

    if (error) throw error;
    if (data) {
      ranking = data.map((article, index) => ({
        title: article.title,
        rank: index + 1,
        thumbnail: getImageUrlForDisplay(article.image_url) || '/placeholder-thumb.jpg',
        url: `/article/${article.slug}`,
      }));
    }
  } catch (error) {
    console.error("랭킹 뉴스 데이터 로딩 실패:", error);
  }

  // 5. 실시간 피드 섹션용 데이터 (가장 최신 7개, 랭킹과 겹치지 않게)
  try {
    const { data, error } = await supabase
      .from('articles')
      .select('slug, title, created_at, body, source, image_url')
      .order('created_at', { ascending: false })
      .range(8, 14); // 8번째부터 14번째까지

    if (error) throw error;
    if (data) {
      feed = data.map((article) => ({
        title: article.title,
        timestamp: article.created_at,
        summary: article.body ? `${article.body.substring(0, 70)}...` : '요약 없음',
        tag: article.source || '일반',
        url: `/article/${article.slug}`,
        image_url: getImageUrlForDisplay(article.image_url),
        slug: article.slug,
        created_at: article.created_at,
        source: article.source,
      }));
    }
  } catch (error) {
    console.error("실시간 피드 데이터 로딩 실패:", error);
  }

  // 6. 인기 키워드 섹션용 임시 데이터 (하드코딩)
  // 실제 서비스에서는 API를 통해 동적으로 가져오는 것을 권장합니다.
  const keywordTrends: TrendItem[] = [
    { name: '비트코인', score: 95 },
    { name: '이더리움', score: 88 },
    { name: '솔라나', score: 72 },
    { name: 'NFT', score: 65 },
    { name: '디파이', score: 58 },
    { name: '웹 3.0', score: 50 },
  ];

  return (
    <div className="min-h-screen bg-gray-50 text-gray-800">
      {/* 메인 픽 슬라이더 섹션 */}
      <section className="bg-white py-8 shadow-sm border-b border-gray-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          {slideItems.length > 0 ? (
            <MainPickSlider items={slideItems} />
          ) : (
            <div className="p-4 text-center text-gray-500">
              <p>주요 뉴스 슬라이더 데이터를 불러올 수 없습니다.</p>
            </div>
          )}
        </div>
      </section>

      {/* 메인 콘텐츠 영역: 최신 뉴스 및 사이드바 */}
      <main className="max-w-7xl mx-auto py-10 px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-10">
          {/* 왼쪽 컬럼: 일반 뉴스 및 네이버 경제동향 */}
          <div className="lg:col-span-2 space-y-10">
            {/* 일반 최신 카드 뉴스 섹션 */}
            <div className="bg-white p-6 rounded-xl shadow-md border border-gray-100">
              <h2 className="text-2xl font-extrabold mb-6 text-gray-900 flex items-center">
                <span role="img" aria-label="folder emoji" className="mr-2 text-xl">🗂</span> 최신 카드 뉴스
              </h2>
              {cards.length > 0 ? (
                <SectionCardList cards={cards} />
              ) : (
                <div className="p-4 text-center text-gray-500">
                  <p>최신 카드 뉴스 데이터를 불러올 수 없습니다.</p>
                </div>
              )}
            </div>

            {/* 네이버 경제동향 카드 뉴스 섹션 */}
            <div className="bg-white p-6 rounded-xl shadow-md border border-gray-100">
              <h2 className="text-2xl font-extrabold mb-6 text-gray-900 flex items-center">
                <span role="img" aria-label="newspaper emoji" className="mr-2 text-xl">📰</span> 네이버 경제동향 뉴스
              </h2>
              {naverCards.length > 0 ? (
                <SectionCardList cards={naverCards} />
              ) : (
                <div className="p-4 text-center text-gray-500">
                  <p>네이버 경제동향 뉴스 데이터를 불러올 수 없습니다.</p>
                </div>
              )}
            </div>
          </div>

          {/* 오른쪽 컬럼: 랭킹 뉴스 + 실시간 피드 + 키워드 트렌드 */}
          <aside className="lg:col-span-1 space-y-10">
            {/* 랭킹 뉴스 섹션 */}
            <div className="bg-white p-6 rounded-xl shadow-md border border-gray-100">
              <h2 className="text-2xl font-extrabold mb-6 text-gray-900 flex items-center">
                <span role="img" aria-label="chart increasing emoji" className="mr-2 text-xl">📈</span> 랭킹 뉴스
              </h2>
              {ranking.length > 0 ? (
                <RankingNews ranking={ranking} />
              ) : (
                <div className="p-4 text-center text-gray-500">
                  <p>랭킹 뉴스 데이터를 불러올 수 없습니다.</p>
                </div>
              )}
            </div>

            {/* 실시간 피드 섹션 */}
            <div className="bg-white p-6 rounded-xl shadow-md border border-gray-100">
              <h2 className="text-2xl font-extrabold mb-6 text-gray-900 flex items-center">
                <span role="img" aria-label="fire emoji" className="mr-2 text-xl">🔥</span> 실시간 피드
              </h2>
              {feed.length > 0 ? (
                <RealTimeFeed feed={feed} />
              ) : (
                <div className="p-4 text-center text-gray-500">
                  <p>실시간 피드 데이터를 불러올 수 없습니다.</p>
                </div>
              )}
            </div>

            {/* 인기 키워드 섹션 */}
            <div className="bg-white p-6 rounded-xl shadow-md border border-gray-100">
              <h2 className="text-2xl font-extrabold mb-6 text-gray-900 flex items-center">
                <span role="img" aria-label="magnifying glass emoji" className="mr-2 text-xl">🔍</span> 인기 키워드
              </h2>
              {keywordTrends.length > 0 ? (
                <KeywordTrends trends={keywordTrends} />
              ) : (
                <div className="p-4 text-center text-gray-500">
                  <p>인기 키워드 데이터를 불러올 수 없습니다.</p>
                </div>
              )}
            </div>
          </aside>
        </div>
      </main>
    </div>
  );
}