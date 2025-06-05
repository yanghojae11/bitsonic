// src/app/page.tsx (개선된 완성판)

import { supabase } from "@/lib/supabase-server"; // Supabase 클라이언트 임포트
import MainPickSlider from "@/components/MainPickSlider"; // MainPickSlider 컴포넌트 임포트
import RankingNews from "@/components/RankingNews"; // RankingNews 컴포넌트 임포트
import RealTimeFeed from "@/components/RealTimeFeed"; // RealTimeFeed 컴포넌트 임포트
import SectionCardList from "@/components/SectionCardList"; // SectionCardList 컴포넌트 임포트
import KeywordTrends from "@/components/KeywordTrends"; // KeywordTrends 컴포넌트 임포트

// --- 필요한 인터페이스 정의 (통합 및 명확화) ---
// Supabase 'articles' 테이블의 기본 데이터 구조
interface Article {
  slug: string;
  title: string;
  created_at: string; // ISOString 형식
  image_url: string | null;
  source: string | null;
  body: string | null; // 본문 내용 추가
}

// 각 UI 컴포넌트의 props 타입에 맞게 매핑된 데이터 인터페이스
interface SlideItem {
  title: string;
  image_url: string;
  tag: string;
  time: string; // 로케일 날짜 문자열
  summary: string;
  url: string; // 상세 페이지 URL
}

interface RankingItem {
  title: string;
  rank: number;
  thumbnail: string;
  url: string;
}

interface FeedItem {
  title: string;
  timestamp: string; // ISOString (created_at)
  summary: string;
  tag: string | null;
  url: string;
  thumbnail: string;
  time: string; // 로케일 시간 문자열
  slug: string;
  created_at: string; // 원본 created_at
  image_url: string | null;
  source: string | null;
}

interface CardItem {
  title: string;
  summary: string;
  image: string;
  url: string;
  tag: string | undefined;
}

interface TrendItem {
  name: string;
  count: number;
}

// --- 뉴스 데이터 가져오는 비동기 함수 ---
async function fetchNewsData() {
  // Supabase에서 가장 최근 크롤링된 기사들을 가져오도록 order by 'created_at' desc 추가
  const { data: articles, error } = await supabase
    .from("articles")
    .select("slug, title, created_at, image_url, source, body")
    .order("created_at", { ascending: false }); // 최신순으로 정렬

  if (error || !articles) {
    console.error("[Supabase Fetch Error]", error); // 에러 로깅
    // 데이터가 없을 경우 각 컴포넌트에 빈 배열을 넘겨 안전하게 처리
    return { slides: [], ranking: [], feed: [], cards: [], naverCards: [], trends: [] };
  }

  // --- 데이터 매핑 및 분배 (최신 기사부터 순서대로) ---
  // `articles` 배열은 이미 `created_at` 기준 최신순으로 정렬되어 있으므로,
  // slice 인덱스를 조정하여 각 컴포넌트에 필요한 데이터를 할당합니다.

  // 1. 메인 슬라이더 (가장 최신 5개 기사)
  const slidesData: SlideItem[] = articles.slice(0, 5).map(a => ({
    title: a.title,
    image_url: a.image_url || '/placeholder-image.jpg',
    tag: a.source || '뉴스',
    time: new Date(a.created_at).toLocaleDateString('ko-KR'),
    summary: a.body?.substring(0, 100) || `요약 내용이 필요합니다. ${a.title}`,
    url: `/article/${a.slug}`,
  }));

  // 2. 랭킹 뉴스 (슬라이더 다음 7개 기사, 총 5+7=12개)
  const rankingData: RankingItem[] = articles.slice(5, 12).map((a, index) => ({
    title: a.title,
    rank: index + 1,
    thumbnail: a.image_url || '/placeholder-thumbnail.jpg',
    url: `/article/${a.slug}`,
  }));

  // 3. 실시간 피드 (랭킹 뉴스 다음 10개 기사, 총 12+10=22개)
  const feedData: FeedItem[] = articles.slice(12, 22).map((a) => ({
    title: a.title,
    timestamp: new Date(a.created_at).toISOString(),
    summary: a.body?.substring(0, 100) || `실시간 피드 요약: ${a.title}`,
    tag: a.source || null,
    url: `/article/${a.slug}`,
    thumbnail: a.image_url || '/placeholder-thumbnail.jpg',
    time: new Date(a.created_at).toLocaleTimeString('ko-KR', { hour: '2-digit', minute: '2-digit' }),
    slug: a.slug,
    created_at: a.created_at,
    image_url: a.image_url,
    source: a.source
  }));

  // 4. 일반 최신 카드 뉴스 (실시간 피드 다음 9개 기사, 총 22+9=31개)
  const cardsData: CardItem[] = articles.slice(22, 31).map((a) => ({
    title: a.title,
    summary: a.body?.substring(0, 100) || `최신 카드 뉴스 요약: ${a.title}`,
    image: a.image_url || '/placeholder-thumbnail.jpg',
    url: `/article/${a.slug}`,
    tag: a.source || undefined,
  }));

  // 5. 네이버 경제동향 카드 뉴스 (source가 'naver'인 최신 기사 10개)
  const naverArticles = articles.filter(a => a.source === 'naver'); // 'naver' 소스 필터링
  const naverCardsData: CardItem[] = naverArticles.slice(0, 10).map((a) => ({
    title: a.title,
    summary: a.body?.substring(0, 100) || `네이버 뉴스 요약: ${a.title}`,
    image: a.image_url || '/placeholder-thumbnail.jpg',
    url: `/article/${a.slug}`,
    tag: a.source || '네이버', // 태그를 '네이버'로 명시
  }));

  // 6. 키워드 트렌드 (전체 기사 중 상위 20개 소스 기준)
  const trendDataMap = new Map<string, number>(); // Map 객체 생성
  articles.slice(0, 20).forEach(article => {
    if (article.source) {
      trendDataMap.set(article.source, (trendDataMap.get(article.source) || 0) + 1);
    }
  });
  const processedTrends: TrendItem[] = Array.from(trendDataMap.entries())
    .map(([name, count]) => ({ name, count }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 7);

  return {
    slides: slidesData,
    ranking: rankingData,
    feed: feedData,
    cards: cardsData,
    naverCards: naverCardsData, // 네이버 뉴스 카드 데이터 반환
    trends: processedTrends,
  };
}

// --- HomePage 컴포넌트 ---
export default async function HomePage() {
  // naverCards 데이터도 구조 분해 할당으로 받기
  const { slides, ranking, feed, cards, naverCards, trends } = await fetchNewsData();

  return (
    <main className="bg-[#f7f8fa] min-h-screen py-8">
      <div className="max-w-screen-xl mx-auto px-4 md:px-6 lg:px-0 space-y-12">

        {/* 메인 슬라이더 */}
        {slides && slides.length > 0 && (
          <section className="rounded-xl overflow-hidden shadow-sm">
            <MainPickSlider slides={slides} />
          </section>
        )}

        {/* 본문 영역 (실시간 + 카드 + 사이드바) */}
        <section className="grid grid-cols-1 lg:grid-cols-3 lg:gap-8 space-y-10 lg:space-y-0">

          {/* 왼쪽: 실시간 피드 + 카드형 뉴스 */}
          <div className="lg:col-span-2 space-y-10">
            {/* 실시간 피드 섹션 */}
            {feed && feed.length > 0 && (
              <div className="bg-white p-6 rounded-xl shadow-sm">
                <h2 className="text-xl font-bold mb-4">🔥 실시간 피드</h2>
                <RealTimeFeed feed={feed} />
              </div>
            )}

            {/* 일반 최신 카드 뉴스 섹션 */}
            {cards && cards.length > 0 && (
              <div className="bg-white p-6 rounded-xl shadow-sm">
                <h2 className="text-xl font-bold mb-4">🗂 최신 카드 뉴스</h2>
                <SectionCardList cards={cards} />
              </div>
            )}

            {/* --- 새로 추가된 네이버 경제동향 카드 뉴스 섹션 --- */}
            {naverCards && naverCards.length > 0 && ( // 네이버 뉴스 데이터가 있을 때만 렌더링
              <div className="bg-white p-6 rounded-xl shadow-sm">
                <h2 className="text-xl font-bold mb-4">📰 네이버 경제동향 카드 뉴스</h2>
                {/* 기존 SectionCardList 컴포넌트를 재활용하여 네이버 뉴스 표시 */}
                <SectionCardList cards={naverCards} />
              </div>
            )}
          </div>

          {/* 오른쪽: 랭킹 뉴스 + 키워드 트렌드 */}
          <aside className="lg:col-span-1 space-y-10">
            {/* 랭킹 뉴스 섹션 */}
            {ranking && ranking.length > 0 && (
              <div className="bg-white p-6 rounded-xl shadow-sm">
                <h2 className="text-lg font-bold mb-4">📈 랭킹 뉴스</h2>
                <RankingNews ranking={ranking} />
              </div>
            )}

            {/* 인기 키워드 섹션 */}
            {trends && trends.length > 0 && (
              <div className="bg-white p-6 rounded-xl shadow-sm">
                <h2 className="text-lg font-bold mb-4">🔎 인기 키워드</h2>
                <KeywordTrends trends={trends} />
              </div>
            )}
          </aside>
        </section>
      </div>
    </main>
  );
}