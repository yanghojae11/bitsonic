// src/app/page.tsx (카테고리 필드 활용 및 자동 분기 렌더링)

import { supabase } from "@/lib/supabaseClient";
import MainPickSlider from "@/components/MainPickSlider";
import RankingNews from "@/components/RankingNews";
import RealTimeFeed from "@/components/RealTimeFeed";
import SectionCardList from "@/components/SectionCardList";
import KeywordTrends from "@/components/KeywordTrends";
import type { StaticImageData } from 'next/image'; // Next.js Image 컴포넌트의 static import 타입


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
  image: string | StaticImageData; // StaticImageData 타입 추가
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
const getImageUrlForDisplay = (rawImageUrl: string | string[] | null): string => {
  let finalUrl: string | undefined;

  // 원본 이미지 URL이 문자열인 경우
  if (typeof rawImageUrl === 'string') {
    finalUrl = rawImageUrl;
  }
  // 원본 이미지 URL이 배열이고 비어있지 않은 경우 첫 번째 요소를 사용
  else if (Array.isArray(rawImageUrl) && rawImageUrl.length > 0) {
    finalUrl = rawImageUrl[0];
  }

  // finalUrl이 유효한 문자열인 경우에만 URL 처리 로직 실행
  if (typeof finalUrl === 'string') {
    // Supabase Storage URL을 Next.js rewrites 경로로 변환
    if (finalUrl.includes('qfqwqvcmvbyxgzpokkla.supabase.co/storage/v1/object/public/')) {
      const pathAfterPublic = finalUrl.split('qfqwqvcmvbyxgzpokkla.supabase.co/storage/v1/object/public/')[1];
      if (pathAfterPublic) {
        return `/supabase-images/${pathAfterPublic}`;
      }
    }
    // Supabase URL이 아니거나 변환 실패 시 원본 finalUrl 반환
    return finalUrl;
  }

  // rawImageUrl이 null, undefined, 빈 배열 또는 유효하지 않은 타입일 경우 플레이스홀더 반환
  return '/placeholder-main.jpg';
};


export default async function Home() {
  // 각 섹션에 전달할 데이터 배열 초기화
  let slideItems: SlideItem[] = []; // 메인 픽 슬라이더
  let rankingArticles: RankingItem[] = []; // 랭킹 뉴스 (nate-top10)
  let economyArticles: FeedItem[] = []; // 실시간 피드 (naver-money)
  let cryptoArticles: CardItem[] = []; // 코인 뉴스 (bloomingbit)
  let realEstateArticles: CardItem[] = []; // 부동산 노하우 (naver-category10)

  // 1. Supabase에서 모든 기사 불러오기
  let allArticles: Article[] = [];
  try {
    const { data, error } = await supabase
      .from('articles')
      .select('slug, title, created_at, image_url, source, body, category')
      .order('created_at', { ascending: false }); // 최신순으로 정렬하여 가져옴

    if (error) throw error;
    if (data) {
      allArticles = data;
    }
  } catch (error) {
    console.error("모든 기사 데이터 로딩 실패:", error);
  }

  // 2. 각 category 값에 따라 데이터 분기
  if (allArticles.length > 0) {
    allArticles.forEach((article) => {
      const imageUrl = getImageUrlForDisplay(article.image_url); // imageUrl은 이제 항상 string 타입
      const commonCardProps = {
        title: article.title,
        description: article.body ? `${article.body.substring(0, 150)}...` : '내용 없음',
        summary: article.body ? `${article.body.substring(0, 100)}...` : '요약 없음',
        image_url: imageUrl,
        image: imageUrl, // imageUrl이 항상 string이므로 여기서는 바로 사용
        url: `/article/${article.slug}`,
        source: article.source,
        tag: article.category || article.source || '뉴스',
      };

      switch (article.category) {
        case 'naver-money':
          economyArticles.push({
            title: article.title,
            timestamp: article.created_at,
            summary: article.body ? `${article.body.substring(0, 70)}...` : '요약 없음',
            tag: article.source || '경제',
            url: `/article/${article.slug}`,
            image_url: imageUrl,
            slug: article.slug,
            created_at: article.created_at,
            source: article.source,
          });
          break;
        case 'nate-top10':
          rankingArticles.push({
            title: article.title,
            // 랭킹은 가져온 순서대로 부여 (실제 랭킹 로직은 별도 필요)
            rank: rankingArticles.length + 1,
            thumbnail: imageUrl, // imageUrl이 항상 string이므로 여기서는 바로 사용
            url: `/article/${article.slug}`,
          });
          break;
        case 'bloomingbit':
          cryptoArticles.push({ ...commonCardProps, tag: '코인' });
          break;
        case 'naver-category10':
          realEstateArticles.push({ ...commonCardProps, tag: '부동산' });
          break;
        default:
          // 기타 카테고리나 카테고리가 없는 기사는 메인 픽 슬라이더에 포함
          slideItems.push({
            title: article.title,
            image_url: imageUrl, // imageUrl이 항상 string이므로 여기서는 바로 사용
            tag: article.source || '주요 뉴스',
            time: new Date(article.created_at).toLocaleDateString('ko-KR', {
              year: 'numeric',
              month: 'long',
              day: 'numeric',
            }),
            summary: article.body ? `${article.body.substring(0, 100)}...` : '요약 없음',
            url: `/article/${article.slug}`,
          });
          break;
      }
    });
  }

  // 슬라이더 기사가 부족할 경우, 다른 카테고리 기사 중 일부를 추가 (예비)
  // 단, 이미 처리된 카테고리 기사는 제외
  if (slideItems.length < 5 && allArticles.length > 0) {
    const categoriesHandled = ['naver-money', 'nate-top10', 'bloomingbit', 'naver-category10'];
    const additionalSlides = allArticles
      .filter(article => !categoriesHandled.includes(article.category || ''))
      .slice(0, Math.max(0, 5 - slideItems.length)); // 필요한 만큼만 가져오기

    additionalSlides.forEach(article => {
      // 이미 슬라이더에 추가된 기사 중복 방지 (slug 기준으로)
      if (!slideItems.some(item => item.url === `/article/${article.slug}`)) {
        slideItems.push({
          title: article.title,
          image_url: getImageUrlForDisplay(article.image_url),
          tag: article.source || '주요 뉴스',
          time: new Date(article.created_at).toLocaleDateString('ko-KR', {
            year: 'numeric',
            month: 'long',
            day: 'numeric',
          }),
          summary: article.body ? `${article.body.substring(0, 100)}...` : '요약 없음',
          url: `/article/${article.slug}`,
        });
      }
    });
  }

  // 랭킹 뉴스는 상위 7개만 사용 (가져온 순서대로)
  rankingArticles = rankingArticles.slice(0, 7);


  // 인기 키워드 섹션용 임시 데이터 (기존과 동일)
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

      {/* 메인 콘텐츠 영역 */}
      <main className="max-w-7xl mx-auto py-10 px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-10">
          {/* 왼쪽 컬럼 - 코인 뉴스, 부동산 노하우 */}
          <div className="lg:col-span-2 space-y-10">
            {/* 코인 뉴스 섹션 */}
            <div className="bg-white p-6 rounded-xl shadow-md border border-gray-100">
              <h2 className="text-2xl font-extrabold mb-6 text-gray-900 flex items-center">
                <span role="img" aria-label="bitcoin emoji" className="mr-2 text-xl">🪙</span> 코인 뉴스
              </h2>
              {cryptoArticles.length > 0 ? (
                <SectionCardList cards={cryptoArticles} />
              ) : (
                <div className="p-4 text-center text-gray-500">
                  <p>코인 뉴스 데이터를 불러올 수 없습니다.</p>
                </div>
              )}
            </div>

            {/* 부동산 노하우 섹션 */}
            <div className="bg-white p-6 rounded-xl shadow-md border border-gray-100">
              <h2 className="text-2xl font-extrabold mb-6 text-gray-900 flex items-center">
                <span role="img" aria-label="house with garden emoji" className="mr-2 text-xl">🏠</span> 부동산 노하우
              </h2>
              {realEstateArticles.length > 0 ? (
                <SectionCardList cards={realEstateArticles} />
              ) : (
                <div className="p-4 text-center text-gray-500">
                  <p>부동산 노하우 데이터를 불러올 수 없습니다.</p>
                </div>
              )}
            </div>
          </div>

          {/* 오른쪽 컬럼 - 랭킹 뉴스, 실시간 피드, 인기 키워드 */}
          <aside className="lg:col-span-1 space-y-10">
            {/* 랭킹 뉴스 섹션 */}
            <div className="bg-white p-6 rounded-xl shadow-md border border-gray-100">
              <h2 className="text-2xl font-extrabold mb-6 text-gray-900 flex items-center">
                <span role="img" aria-label="chart increasing emoji" className="mr-2 text-xl">📈</span> 랭킹 뉴스
              </h2>
              {rankingArticles.length > 0 ? (
                <RankingNews ranking={rankingArticles} />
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
              {economyArticles.length > 0 ? (
                <RealTimeFeed feed={economyArticles} />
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
