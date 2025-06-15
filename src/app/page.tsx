// src/app/page.tsx - 최적화 버전 (백엔드 raw_source 기반)

import { Suspense } from 'react';
import { supabase } from "@/lib/supabaseClient";
import MainPickSlider from "@/components/MainPickSlider";
import RankingNews from "@/components/RankingNews";
import RealTimeFeed from "@/components/RealTimeFeed";
import SectionCardList from "@/components/SectionCardList";
import KeywordTrends from "@/components/KeywordTrends";
import LoadingSkeleton from "@/components/LoadingSkeleton";
import { SlideItem, RankingItem, FeedItem, CardItem, Article, TrendItem } from "@/types/article";

// ISR 설정 - 백엔드 크롤링 주기에 맞춰 조정
export const revalidate = 1800; // 30분마다 재생성 (크롤링 주기 고려)

// 이미지 URL 처리 함수 (백엔드에서 처리된 데이터 구조 고려)
const getImageUrlForDisplay = (rawImageUrl: string | string[] | null): string => {
  if (!rawImageUrl) return '/placeholder-card.jpg';
  
  let finalUrl: string;
  
  if (Array.isArray(rawImageUrl)) {
    finalUrl = rawImageUrl[0] || '/placeholder-card.jpg';
  } else {
    finalUrl = rawImageUrl;
  }
  
  // Supabase 스토리지 URL이면 프록시 경로로 변환
  if (finalUrl.includes('supabase.co/storage/v1/object/public/')) {
    const path = finalUrl.split('supabase.co/storage/v1/object/public/')[1];
    return path ? `/supabase-images/${path}` : '/placeholder-card.jpg';
  }
  
  return finalUrl;
};

// 백엔드 raw_source에 기반한 카테고리 매핑
const getCategoryDisplayName = (rawSource: string): string => {
  const categoryMap = {
    'naver-money': '💰 경제 뉴스',
    'naver-category10': '🏠 부동산 노하우',
    'bloomingbit': '🪙 코인 뉴스',
    'nate-top10': '🔥 인기 뉴스',
  };
  return categoryMap[rawSource as keyof typeof categoryMap] || '📰 뉴스';
};

async function getArticlesBySource(source: string, limit: number = 6) {
  try {
    const { data, error } = await supabase
      .from('articles')
      .select('slug, title, created_at, image_url, source, body, raw_source')
      .eq('raw_source', source)
      .order('created_at', { ascending: false })
      .limit(limit);
    
    if (error) throw error;
    return data || [];
  } catch (error) {
    console.error(`Failed to fetch articles for source ${source}:`, error);
    return [];
  }
}

export default async function Home() {
  try {
    // 병렬로 모든 데이터 가져오기 (백엔드 소스별로)
    const [
      mainSlideArticles,
      economyArticles,
      realEstateArticles,
      cryptoArticles,
      rankingArticles,
    ] = await Promise.all([
      // 메인 슬라이더용 - 모든 소스에서 최신 5개
      supabase
        .from('articles')
        .select('slug, title, created_at, image_url, source, body, raw_source')
        .order('created_at', { ascending: false })
        .limit(5)
        .then(({ data }) => data || []),
      
      // 경제 뉴스 (네이버)
      getArticlesBySource('naver-money'),
      
      // 부동산 뉴스 (네이버)
      getArticlesBySource('naver-category10'),
      
      // 코인 뉴스 (블루밍비트)
      getArticlesBySource('bloomingbit'),
      
      // 랭킹 뉴스 (네이트)
      getArticlesBySource('nate-top10', 7),
    ]);

    // 슬라이더 아이템 변환
    const slideItems: SlideItem[] = mainSlideArticles.map((article) => ({
      title: article.title,
      image_url: getImageUrlForDisplay(article.image_url),
      tag: article.source || '주요 뉴스',
      time: new Date(article.created_at).toLocaleDateString('ko-KR', {
        year: 'numeric',
        month: 'long',
        day: 'numeric',
      }),
      summary: article.body?.substring(0, 100) + '...' || '요약 없음',
      url: `/article/${article.slug}`,
      slug: article.slug,
    }));

    // 랭킹 뉴스 변환
    const rankingNewsItems: RankingItem[] = rankingArticles.map((article, index) => ({
      title: article.title,
      rank: index + 1,
      thumbnail: getImageUrlForDisplay(article.image_url),
      url: `/article/${article.slug}`,
    }));

    // 경제 뉴스를 실시간 피드로 사용
    const feedItems: FeedItem[] = economyArticles.slice(0, 5).map((article) => ({
      title: article.title,
      timestamp: article.created_at,
      summary: article.body?.substring(0, 70) + '...' || '요약 없음',
      tag: article.source || '경제',
      url: `/article/${article.slug}`,
      image_url: getImageUrlForDisplay(article.image_url),
      slug: article.slug,
      created_at: article.created_at,
      source: article.source,
    }));

    // 카드 리스트 변환 함수
    const convertToCardItems = (articles: Article[]): CardItem[] => 
      articles.map((article) => ({
        title: article.title,
        description: article.body?.substring(0, 150) + '...' || '내용 없음',
        summary: article.body?.substring(0, 100) + '...' || '요약 없음',
        image: getImageUrlForDisplay(article.image_url),
        image_url: getImageUrlForDisplay(article.image_url),
        url: `/article/${article.slug}`,
        source: article.source,
        tag: getCategoryDisplayName(article.raw_source || '').replace(/^[^\s]+ /, ''), // 이모지 제거
      }));

    const cryptoCards = convertToCardItems(cryptoArticles);
    const realEstateCards = convertToCardItems(realEstateArticles);

    // 트렌드 키워드 (실제로는 DB에서 가져올 수 있음)
    const keywordTrends: TrendItem[] = [
      { name: '비트코인', score: 95, change: '+12%' },
      { name: '이더리움', score: 88, change: '+8%' },
      { name: '솔라나', score: 72, change: '+15%' },
      { name: 'NFT', score: 65, change: '-3%' },
      { name: '디파이', score: 58, change: '+5%' },
      { name: '웹 3.0', score: 50, change: '+2%' },
    ];

    return (
      <div className="min-h-screen bg-gray-50 text-gray-800">
        {/* 메인 슬라이더 섹션 */}
        <section className="bg-white py-8 shadow-sm border-b border-gray-200">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <Suspense fallback={<LoadingSkeleton type="slider" />}>
              {slideItems.length > 0 ? (
                <MainPickSlider items={slideItems} />
              ) : (
                <div className="p-8 text-center text-gray-500 bg-gray-100 rounded-xl">
                  주요 뉴스를 불러오는 중입니다...
                </div>
              )}
            </Suspense>
          </div>
        </section>

        {/* 메인 콘텐츠 */}
        <main className="max-w-7xl mx-auto py-10 px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-10">
            {/* 왼쪽 메인 콘텐츠 영역 */}
            <div className="lg:col-span-2 space-y-10">
              {/* 코인 뉴스 섹션 */}
              <section className="bg-white p-6 rounded-xl shadow-md border border-gray-100">
                <h2 className="text-2xl font-extrabold mb-6 text-gray-900 flex items-center">
                  🪙 코인 뉴스
                  <span className="ml-2 text-sm font-normal text-gray-500">
                    ({cryptoCards.length}개)
                  </span>
                </h2>
                <Suspense fallback={<LoadingSkeleton type="cards" />}>
                  {cryptoCards.length > 0 ? (
                    <SectionCardList cards={cryptoCards} />
                  ) : (
                    <div className="p-8 text-center text-gray-500">
                      코인 뉴스를 불러오는 중입니다...
                    </div>
                  )}
                </Suspense>
              </section>

              {/* 부동산 노하우 섹션 */}
              <section className="bg-white p-6 rounded-xl shadow-md border border-gray-100">
                <h2 className="text-2xl font-extrabold mb-6 text-gray-900 flex items-center">
                  🏠 부동산 노하우
                  <span className="ml-2 text-sm font-normal text-gray-500">
                    ({realEstateCards.length}개)
                  </span>
                </h2>
                <Suspense fallback={<LoadingSkeleton type="cards" />}>
                  {realEstateCards.length > 0 ? (
                    <SectionCardList cards={realEstateCards} />
                  ) : (
                    <div className="p-8 text-center text-gray-500">
                      부동산 노하우를 불러오는 중입니다...
                    </div>
                  )}
                </Suspense>
              </section>
            </div>

            {/* 오른쪽 사이드바 */}
            <aside className="lg:col-span-1 space-y-10">
              {/* 랭킹 뉴스 */}
              <section className="bg-white p-6 rounded-xl shadow-md border border-gray-100">
                <h2 className="text-2xl font-extrabold mb-6 text-gray-900">📈 랭킹 뉴스</h2>
                <Suspense fallback={<LoadingSkeleton type="ranking" />}>
                  {rankingNewsItems.length > 0 ? (
                    <RankingNews ranking={rankingNewsItems} />
                  ) : (
                    <div className="p-4 text-center text-gray-500">
                      랭킹 뉴스를 불러오는 중입니다...
                    </div>
                  )}
                </Suspense>
              </section>

              {/* 실시간 피드 */}
              <section className="bg-white p-6 rounded-xl shadow-md border border-gray-100">
                <h2 className="text-2xl font-extrabold mb-6 text-gray-900">🔥 실시간 피드</h2>
                <Suspense fallback={<LoadingSkeleton type="feed" />}>
                  {feedItems.length > 0 ? (
                    <RealTimeFeed feed={feedItems} />
                  ) : (
                    <div className="p-4 text-center text-gray-500">
                      실시간 피드를 불러오는 중입니다...
                    </div>
                  )}
                </Suspense>
              </section>

              {/* 인기 키워드 */}
              <section className="bg-white p-6 rounded-xl shadow-md border border-gray-100">
                <h2 className="text-2xl font-extrabold mb-6 text-gray-900">🔍 인기 키워드</h2>
                <Suspense fallback={<LoadingSkeleton type="keywords" />}>
                  <KeywordTrends trends={keywordTrends} />
                </Suspense>
              </section>
            </aside>
          </div>
        </main>
      </div>
    );
  } catch (error) {
    console.error('Homepage data loading error:', error);
    
    // 에러 발생 시 기본 페이지 렌더링
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center p-8">
          <h1 className="text-2xl font-bold text-gray-900 mb-4">
            콘텐츠를 불러오는 중 문제가 발생했습니다
          </h1>
          <p className="text-gray-600 mb-6">
            잠시 후 다시 시도해 주세요
          </p>
          <button 
            onClick={() => window.location.reload()} 
            className="px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
          >
            새로고침
          </button>
        </div>
      </div>
    );
  }
}