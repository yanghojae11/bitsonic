// src/app/page.tsx - 여백 최적화 및 실시간 피드 중복 해결 버전

import { Suspense } from 'react';
import dynamic from 'next/dynamic';
import { supabase } from "@/lib/supabaseClient";
import LoadingSkeleton from "@/components/LoadingSkeleton";
import { SlideItem, RankingItem, FeedItem, CardItem, Article, TrendItem } from "@/types/article";

// 동적 임포트로 성능 최적화
const MainPickSlider = dynamic(() => import("@/components/MainPickSliderWrapper"), {
  loading: () => <LoadingSkeleton type="slider" />,
  ssr: true
});

const RankingNews = dynamic(() => import("@/components/RankingNews"), {
  loading: () => <LoadingSkeleton type="ranking" />,
  ssr: true
});

const RealTimeFeed = dynamic(() => import("@/components/RealTimeFeedWrapper"), {
  loading: () => <LoadingSkeleton type="feed" />,
  ssr: true
});

const SectionCardList = dynamic(() => import("@/components/SectionCardListWrapper"), {
  loading: () => <LoadingSkeleton type="cards" />,
  ssr: true
});

const HorizontalCardSlider = dynamic(() => import("@/components/HorizontalCardSliderWrapper"), {
  loading: () => <LoadingSkeleton type="cards" />,
  ssr: true
});

const KeywordTrends = dynamic(() => import("@/components/KeywordTrends"), {
  loading: () => <LoadingSkeleton type="keywords" />,
  ssr: true
});

// ISR 설정 - 성능 최적화를 위해 1시간으로 증가
export const revalidate = 3600; // 1시간마다 재생성 (성능 최적화)

import { getArticleImageUrl } from '@/utils/imageUtils';

// 메모이제이션된 이미지 URL 처리 함수 (성능 최적화)
const getImageUrlForDisplay = (rawImageUrl: string | string[] | null): string => {
  const baseUrl = getArticleImageUrl(rawImageUrl);
  
  // Supabase 스토리지 URL이면 프록시 경로로 변환
  if (baseUrl.includes('supabase.co/storage/v1/object/public/')) {
    const path = baseUrl.split('supabase.co/storage/v1/object/public/')[1];
    return path ? `/supabase-images/${path}` : '/placeholder-card.jpg';
  }
  
  return baseUrl;
};

// 개선된 카테고리 매핑 (통합 관리)
export const CATEGORY_CONFIG = {
  'naver-money': {
    displayName: '💰 경제 뉴스',
    shortName: '경제',
    color: 'bg-green-100 text-green-700',
    borderColor: 'border-green-200',
    icon: '💰'
  },
  'naver-category10': {
    displayName: '🏠 부동산 뉴스',
    shortName: '부동산',
    color: 'bg-blue-100 text-blue-700',
    borderColor: 'border-blue-200',
    icon: '🏠'
  },
  'bloomingbit': {
    displayName: '🪙 코인 뉴스',
    shortName: '코인',
    color: 'bg-orange-100 text-orange-700',
    borderColor: 'border-orange-200',
    icon: '🪙'
  },
  'policy': {
    displayName: '📌 정책',
    shortName: '정책',
    color: 'bg-red-100 text-red-700',
    borderColor: 'border-red-200',
    icon: '📌'
  },
  'column': {
    displayName: '📝 칼럼',
    shortName: '칼럼',
    color: 'bg-indigo-100 text-indigo-700',
    borderColor: 'border-indigo-200',
    icon: '📝'
  },
  'exchange': {
    displayName: '🏦 거래소별 사용법',
    shortName: '거래소',
    color: 'bg-teal-100 text-teal-700',
    borderColor: 'border-teal-200',
    icon: '🏦'
  },
  'nate-top10': {
    displayName: '🏆 랭킹 뉴스',
    shortName: '랭킹',
    color: 'bg-purple-100 text-purple-700',
    borderColor: 'border-purple-200',
    icon: '🏆'
  },
};

// 카테고리 표시 이름 가져오기
const getCategoryDisplayName = (rawSource: string): string => {
  return CATEGORY_CONFIG[rawSource as keyof typeof CATEGORY_CONFIG]?.displayName || '📰 뉴스';
};

// 카테고리 짧은 이름 가져오기
const getCategoryShortName = (rawSource: string): string => {
  return CATEGORY_CONFIG[rawSource as keyof typeof CATEGORY_CONFIG]?.shortName || '뉴스';
};

// 최적화된 기사 가져오기 함수 제거됨 - getBatchArticles로 통합

// 메인 슬라이더용 최적화된 쿼리
async function getMainSliderArticles() {
  try {
    const { data, error } = await supabase
      .from('articles')
      .select('slug, title, created_at, image_url, source, raw_source')
      .order('created_at', { ascending: false })
      .limit(5);
    
    if (error) throw error;
    return data || [];
  } catch (error) {
    console.error('Failed to fetch main slider articles:', error);
    return [];
  }
}

// 배치 쿼리 최적화 (2개 쿼리로 통합)
async function getBatchArticles() {
  try {
    const [mainArticles, rankingArticles] = await Promise.all([
      // 메인 콘텐츠용 - 각 소스별 최대 20개씩
      supabase
        .from('articles')
        .select('slug, title, created_at, image_url, source, raw_source')
        .in('raw_source', ['naver-money', 'naver-category10', 'bloomingbit', 'policy', 'column', 'exchange'])
        .order('created_at', { ascending: false })
        .limit(120), // 6개 소스 * 20개씩
      
      // 랭킹 뉴스용
      supabase
        .from('articles')
        .select('slug, title, created_at, image_url, source, raw_source')
        .eq('raw_source', 'nate-top10')
        .order('created_at', { ascending: false })
        .limit(10)
    ]);
    
    return {
      mainArticles: mainArticles.data || [],
      rankingArticles: rankingArticles.data || []
    };
  } catch (error) {
    console.error('Failed to fetch batch articles:', error);
    return {
      mainArticles: [],
      rankingArticles: []
    };
  }
}

export default async function Home() {
  try {
    // 최적화된 데이터 가져오기 (2개 쿼리로 통합)
    const [
      mainSlideArticles,
      batchData
    ] = await Promise.all([
      getMainSliderArticles(),
      getBatchArticles()
    ]);
    
    const { mainArticles, rankingArticles } = batchData;
    
    // 소스별로 기사 분류
    const economyArticles = mainArticles.filter(a => a.raw_source === 'naver-money');
    const realEstateArticles = mainArticles.filter(a => a.raw_source === 'naver-category10');
    const cryptoArticles = mainArticles.filter(a => a.raw_source === 'bloomingbit');
    const policyArticles = mainArticles.filter(a => a.raw_source === 'policy');
    const columnArticles = mainArticles.filter(a => a.raw_source === 'column');
    const exchangeArticles = mainArticles.filter(a => a.raw_source === 'exchange');

    // 슬라이더 아이템 변환 (최적화됨)
    const slideItems: SlideItem[] = mainSlideArticles.map((article) => ({
      title: article.title,
      image_url: getImageUrlForDisplay(article.image_url),
      tag: getCategoryShortName(article.raw_source || ''),
      time: new Date(article.created_at).toLocaleDateString('ko-KR', {
        year: 'numeric',
        month: 'long',
        day: 'numeric',
      }),
      summary: '최신 뉴스 업데이트',  // body 필드 제거로 인한 고정 요약
      url: `/article/${article.slug}`,
      slug: article.slug,
    }));

    // 랭킹 뉴스 변환 (사이드바용)
    const rankingNewsItems: RankingItem[] = rankingArticles.map((article, index) => ({
      title: article.title,
      rank: index + 1,
      thumbnail: getImageUrlForDisplay(article.image_url),
      url: `/article/${article.slug}`,
    }));

    // 경제 뉴스를 실시간 피드로 사용 (최신 10개)
    const feedItems: FeedItem[] = economyArticles.slice(0, 10).map((article) => ({
      title: article.title,
      timestamp: article.created_at,
      summary: '경제 뉴스 요약',  // body 필드 제거로 인한 고정 요약
      tag: getCategoryShortName(article.raw_source || ''),
      url: `/article/${article.slug}`,
      image_url: getImageUrlForDisplay(article.image_url),
      slug: article.slug,
      created_at: article.created_at,
      source: article.source,
    }));

    // 최적화된 카드 리스트 변환 함수 (body 필드 제거)
    const convertToCardItems = (articles: Article[]): CardItem[] => 
      articles.map((article) => ({
        title: article.title,
        description: getCategoryDisplayName(article.raw_source || ''),  // body 대신 카테고리 설명 사용
        summary: getCategoryShortName(article.raw_source || ''),
        image: getImageUrlForDisplay(article.image_url),
        image_url: getImageUrlForDisplay(article.image_url),
        url: `/article/${article.slug}`,
        source: article.source,
        tag: getCategoryShortName(article.raw_source || ''),
      }));

    const cryptoCards = convertToCardItems(cryptoArticles);
    const realEstateCards = convertToCardItems(realEstateArticles);
    const economyCards = convertToCardItems(economyArticles);
    const policyCards = convertToCardItems(policyArticles);
    const columnCards = convertToCardItems(columnArticles);
    const exchangeCards = convertToCardItems(exchangeArticles);

    // 트렌드 키워드 (실제로는 DB에서 가져올 수 있음)
    const keywordTrends: TrendItem[] = [
      { name: '비트코인', score: 95, change: '+12%' },
      { name: '이더리움', score: 88, change: '+8%' },
      { name: '금리인하', score: 82, change: '+15%' },
      { name: '부동산규제', score: 75, change: '-3%' },
      { name: '강남아파트', score: 68, change: '+5%' },
      { name: '경제전망', score: 60, change: '+2%' },
    ];

    return (
      <div className="min-h-screen bg-gray-50 text-gray-800">
        {/* 메인 슬라이더 섹션 - 패딩 줄임 */}
        <section className="bg-white py-6 shadow-sm border-b border-gray-200">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <Suspense fallback={<LoadingSkeleton type="slider" />}>
              {slideItems.length > 0 ? (
                <MainPickSlider items={slideItems} />
              ) : (
                <div className="p-6 text-center text-gray-500 bg-gray-100 rounded-xl">
                  주요 뉴스를 불러오는 중입니다...
                </div>
              )}
            </Suspense>
          </div>
        </section>

        {/* 메인 콘텐츠 - 패딩 줄임 */}
        <main className="max-w-7xl mx-auto py-6 px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* 왼쪽 메인 콘텐츠 영역 */}
            <div className="lg:col-span-2 space-y-6">
              {/* 코인 뉴스 섹션 */}
              <section className="bg-white p-4 rounded-xl shadow-sm border border-gray-100">
                <h2 className="text-xl font-extrabold mb-4 text-gray-900 flex items-center">
                  🪙 코인 뉴스
                  <span className="ml-2 text-sm font-normal text-gray-500">
                    (전체 {cryptoCards.length}개)
                  </span>
                </h2>
                <Suspense fallback={<LoadingSkeleton type="cards" />}>
                  {cryptoCards.length > 0 ? (
                    <SectionCardList cards={cryptoCards} />
                  ) : (
                    <div className="p-6 text-center text-gray-500">
                      코인 뉴스를 불러오는 중입니다...
                    </div>
                  )}
                </Suspense>
              </section>

              {/* 정책 뉴스 섹션 */}
              <section className="bg-white p-4 rounded-xl shadow-sm border border-gray-100">
                <h2 className="text-xl font-extrabold mb-4 text-gray-900 flex items-center">
                  📌 정책
                  <span className="ml-2 text-sm font-normal text-gray-500">
                    (전체 {policyCards.length}개)
                  </span>
                </h2>
                <Suspense fallback={<LoadingSkeleton type="cards" />}>
                  {policyCards.length > 0 ? (
                    <SectionCardList cards={policyCards} />
                  ) : (
                    <div className="p-6 text-center text-gray-500">
                      정책 뉴스를 불러오는 중입니다...
                    </div>
                  )}
                </Suspense>
              </section>

              {/* 칼럼 뉴스 섹션 */}
              <section className="bg-white p-4 rounded-xl shadow-sm border border-gray-100">
                <h2 className="text-xl font-extrabold mb-4 text-gray-900 flex items-center">
                  📝 칼럼
                  <span className="ml-2 text-sm font-normal text-gray-500">
                    (전체 {columnCards.length}개)
                  </span>
                </h2>
                <Suspense fallback={<LoadingSkeleton type="cards" />}>
                  {columnCards.length > 0 ? (
                    <SectionCardList cards={columnCards} />
                  ) : (
                    <div className="p-6 text-center text-gray-500">
                      칼럼 뉴스를 불러오는 중입니다...
                    </div>
                  )}
                </Suspense>
              </section>

              {/* 거래소별 사용법 섹션 */}
              <section className="bg-white p-4 rounded-xl shadow-sm border border-gray-100">
                <h2 className="text-xl font-extrabold mb-4 text-gray-900 flex items-center">
                  🏦 거래소별 사용법
                  <span className="ml-2 text-sm font-normal text-gray-500">
                    (전체 {exchangeCards.length}개)
                  </span>
                </h2>
                <Suspense fallback={<LoadingSkeleton type="cards" />}>
                  {exchangeCards.length > 0 ? (
                    <SectionCardList cards={exchangeCards} />
                  ) : (
                    <div className="p-6 text-center text-gray-500">
                      거래소 가이드를 불러오는 중입니다...
                    </div>
                  )}
                </Suspense>
              </section>

              {/* 경제 뉴스 슬라이더 */}
              <section className="bg-white p-4 rounded-xl shadow-sm border border-gray-100">
                <h2 className="text-xl font-extrabold mb-4 text-gray-900 flex items-center">
                  💰 경제 뉴스
                  <span className="ml-2 text-sm font-normal text-gray-500">
                    (전체 {economyCards.length}개)
                  </span>
                </h2>
                <Suspense fallback={<LoadingSkeleton type="cards" />}>
                  {economyCards.length > 0 ? (
                    <HorizontalCardSlider cards={economyCards} />
                  ) : (
                    <div className="p-6 text-center text-gray-500">
                      경제 뉴스를 불러오는 중입니다...
                    </div>
                  )}
                </Suspense>
              </section>

              {/* 부동산 뉴스 슬라이더 */}
              <section className="bg-white p-4 rounded-xl shadow-sm border border-gray-100">
                <h2 className="text-xl font-extrabold mb-4 text-gray-900 flex items-center">
                  🏠 부동산 뉴스
                  <span className="ml-2 text-sm font-normal text-gray-500">
                    (전체 {realEstateCards.length}개)
                  </span>
                </h2>
                <Suspense fallback={<LoadingSkeleton type="cards" />}>
                  {realEstateCards.length > 0 ? (
                    <HorizontalCardSlider cards={realEstateCards} />
                  ) : (
                    <div className="p-6 text-center text-gray-500">
                      부동산 뉴스를 불러오는 중입니다...
                    </div>
                  )}
                </Suspense>
              </section>
            </div>

            {/* 오른쪽 사이드바 - 패딩 줄임 */}
            <aside className="lg:col-span-1 space-y-6">
              {/* 랭킹 뉴스 - 패딩 줄임 */}
              <section className="bg-white p-4 rounded-xl shadow-sm border border-gray-100">
                <h2 className="text-xl font-extrabold mb-4 text-gray-900">🏆 랭킹 뉴스</h2>
                <Suspense fallback={<LoadingSkeleton type="ranking" />}>
                  {rankingNewsItems.length > 0 ? (
                    <RankingNews ranking={rankingNewsItems} />
                  ) : (
                    <div className="p-3 text-center text-gray-500 text-sm">
                      랭킹 뉴스를 불러오는 중입니다...
                    </div>
                  )}
                </Suspense>
              </section>

              {/* 실시간 피드 - 중복 제목 제거, 패딩 줄임 */}
              <section className="bg-white p-4 rounded-xl shadow-sm border border-gray-100">
                <h2 className="text-xl font-extrabold mb-4 text-gray-900">🔥 실시간 피드</h2>
                <Suspense fallback={<LoadingSkeleton type="feed" />}>
                  {feedItems.length > 0 ? (
                    <RealTimeFeed feed={feedItems} />
                  ) : (
                    <div className="p-3 text-center text-gray-500 text-sm">
                      실시간 피드를 불러오는 중입니다...
                    </div>
                  )}
                </Suspense>
              </section>

              {/* 인기 키워드 - 패딩 줄임 */}
              <section className="bg-white p-4 rounded-xl shadow-sm border border-gray-100">
                <h2 className="text-xl font-extrabold mb-4 text-gray-900">🔍 인기 키워드</h2>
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