// src/app/page.tsx (최종 완성판 - 경제 경향 섹션 포함 및 CardItem tag 필드 일관성 확보)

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
  category: string | null; // category 필드 추가 (데이터베이스에 있다면 사용)
}

// MainPickSlider 컴포넌트의 props 타입
interface SlideItem {
  title: string;
  image_url: string;
  tag: string;
  time: string;
  summary: string;
  url: string;
}

// RankingNews 컴포넌트의 props 타입
interface RankingItem {
  title: string;
  rank: number;
  thumbnail: string;
  url: string;
}

// RealTimeFeed 컴포넌트의 props 타입
interface FeedItem {
  title: string;
  timestamp: string;
  summary: string;
  tag: string | null;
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
  summary: string;
  image_url: string | null;
  image: string;
  url: string;
  source: string | null;
  tag?: string; // SectionCardList의 CardItem 인터페이스와 일관성을 위해 tag 필드 추가
}

// KeywordTrends 컴포넌트의 props 타입
interface TrendItem {
  name: string;
  score: number;
}

// 이미지 URL을 단일 문자열로 처리하고 Next.js rewrites 경로로 변환하는 헬퍼 함수
const getImageUrlForDisplay = (image_url: string | string[] | null): string | null => {
  let finalUrl: string | null = null;

  if (Array.isArray(image_url) && image_url.length > 0) {
    finalUrl = image_url[0];
  } else if (typeof image_url === 'string' && image_url.length > 0) {
    finalUrl = image_url;
  }

  // Supabase Storage URL을 Next.js rewrites 경로로 변환
  if (finalUrl && finalUrl.includes('qfqwqvcmvbyxgzpokkla.supabase.co/storage/v1/object/public/')) {
    // '/storage/v1/object/public/' 이후의 경로를 추출하여 /supabase-images/ 접두어와 결합
    const pathAfterPublic = finalUrl.split('qfqwqvcmvbyxgzpokkla.supabase.co/storage/v1/object/public/')[1];
    if (pathAfterPublic) {
      return `/supabase-images/${pathAfterPublic}`;
    }
  }
  
  // 플레이스홀더 이미지 또는 다른 유효하지 않은 경우
  return finalUrl || '/placeholder-main.jpg'; // 적절한 기본 플레이스홀더를 반환 (컴포넌트에서 분기 처리)
};


export default async function Home() {
  let slideItems: SlideItem[] = [];
  let cards: CardItem[] = [];
  let naverCards: CardItem[] = [];
  let economyTrendsCards: CardItem[] = []; // 경제 경향 데이터 변수
  let ranking: RankingItem[] = [];
  let feed: FeedItem[] = [];

  // 1. 메인 픽 슬라이더용 데이터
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
  }

  // 2. 일반 카드 뉴스 섹션용 데이터
  try {
    const { data, error } = await supabase
      .from('articles')
      .select('slug, title, image_url, source, body')
      .order('created_at', { ascending: false })
      .range(5, 9);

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
        tag: article.source || '일반', // tag 필드 추가
      }));
    }
  } catch (error) {
    console.error("일반 카드 뉴스 데이터 로딩 실패:", error);
  }

  // 3. 네이버 경제동향 카드 뉴스 섹션용 데이터
  // 'Naver Economy' 소스를 사용하는 다른 크롤러가 없다면 이 섹션은 비어있을 수 있습니다.
  // 머니스토리 크롤러(source: 'naver')의 콘텐츠를 여기에 표시하려면 아래 필터를 'naver'로 변경하세요.
  try {
    const { data, error } = await supabase
      .from('articles')
      .select('slug, title, image_url, source, body')
      .eq('source', 'Naver Economy') // 이 필터는 그대로 유지. 머니스토리 크롤러는 'naver' 소스를 사용함.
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
        tag: article.source || '네이버 경제', // tag 필드 추가
      }));
    }
  } catch (error) {
    console.error("네이버 경제동향 데이터 로딩 실패:", error);
  }

  // 4. 경제 경향 기사 박스 데이터 (💰 머니스토리 크롤러 데이터 표시)
  // '머니스토리 크롤러'가 'naver' 소스를 사용한다고 가정하고 필터를 수정합니다.
  try {
    const { data, error } = await supabase
      .from('articles')
      .select('slug, title, image_url, source, body, category')
      .eq('source', 'naver') // <-- 'category' 필터에서 'source' 필터로 변경하여 머니스토리 데이터 표시
      .order('created_at', { ascending: false })
      .limit(5); // 5개 기사만 가져오기

    if (error) throw error;
    if (data) {
      economyTrendsCards = data.map((article) => ({
        title: article.title,
        description: article.body ? `${article.body.substring(0, 150)}...` : '내용 없음',
        summary: article.body ? `${article.body.substring(0, 150)}...` : '내용 없음',
        image_url: getImageUrlForDisplay(article.image_url),
        image: getImageUrlForDisplay(article.image_url) || '/placeholder-card.jpg',
        url: `/article/${article.slug}`,
        source: article.source,
        tag: article.source === 'naver' ? '머니스토리' : (article.category || article.source || '경제'), // '네이버' 소스인 경우 태그를 '머니스토리'로 명시
      }));
    }
  } catch (error) {
    console.error("경제 경향 데이터 로딩 실패:", error);
  }

  // 5. 랭킹 뉴스 섹션용 데이터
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

  // 6. 실시간 피드 섹션용 데이터
  try {
    const { data, error } = await supabase
      .from('articles')
      .select('slug, title, created_at, body, source, image_url')
      .order('created_at', { ascending: false })
      .range(8, 14);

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

  // 7. 인기 키워드 섹션용 임시 데이터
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
          {/* 왼쪽 컬럼 */}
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

            {/* --- 경제 경향 기사 박스 섹션 (새로 추가) --- */}
            <div className="bg-white p-6 rounded-xl shadow-md border border-gray-100">
              <h2 className="text-2xl font-extrabold mb-6 text-gray-900 flex items-center">
                <span role="img" aria-label="chart with upward trend emoji" className="mr-2 text-xl">📊</span> 경제 동향
              </h2>
              {economyTrendsCards.length > 0 ? (
                <SectionCardList cards={economyTrendsCards} />
              ) : (
                <div className="p-4 text-center text-gray-500">
                  <p>경제 동향 데이터를 불러올 수 없습니다.</p>
                </div>
              )}
            </div>

            {/* 네이버 경제동향 카드 뉴스 섹션 */}
            <div className="bg-white p-6 rounded-xl shadow-md border border-gray-100">
              <h2 className="text-2xl font-extrabold mb-6 text-gray-900 flex items-center">
                <span role="img" aria-label="newspaper emoji" className="mr-2 text-xl">📰</span> 경제 상식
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

          {/* 오른쪽 컬럼 */}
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
