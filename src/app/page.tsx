import { supabase } from "@/lib/supabase-server";
import MainPickSlider from "@/components/MainPickSlider";
import RankingNews from "@/components/RankingNews";
import RealTimeFeed from "@/components/RealTimeFeed";
import SectionCardList from "@/components/SectionCardList";
import KeywordTrends from "@/components/KeywordTrends";

// 필요한 인터페이스를 여기에 정의하거나, 별도의 types.ts 파일에서 임포트하는 것이 좋습니다.
// RealTimeFeed, RankingNews, SectionCardList, MainPickSlider 컴포넌트의 props 타입을 가정하여 정의합니다.

interface ArticleData {
  slug: string;
  title: string;
  created_at: string;
  image_url: string | null;
  source: string | null;
}

interface SlideItem {
  title: string;
  image_url: string;
  tag: string;
  time: string;
  summary: string;
  url: string;
}

interface RankingItem {
  title: string;
  rank: number;
  thumbnail: string;
  url: string;
}

interface FeedItem {
  title: string;
  timestamp: string; // ISOString
  summary: string;
  tag: string | null;
  url: string;
  thumbnail: string;
  time: string; // Locale Time String
  // RealTimeFeed 컴포넌트가 기대하는 추가 속성 (오류 메시지 기반)
  slug: string;
  created_at: string;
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


async function fetchNewsData() {
  const { data: articles, error } = await supabase
    .from("articles")
    .select("slug, title, created_at, image_url, source, body") // body도 필요할 수 있으므로 추가
    .order("created_at", { ascending: false });

  if (error || !articles) {
    console.error("[Supabase Fetch Error]", error);
    return { slides: [], ranking: [], feed: [], cards: [], trends: [] };
  }

  // 트렌드 데이터 처리 로직은 그대로 유지
  const trendDataMap = new Map<string, number>();
  articles.slice(0, 20).forEach(article => {
    if (article.source) {
      trendDataMap.set(article.source, (trendDataMap.get(article.source) || 0) + 1);
    }
  });
  const processedTrends: TrendItem[] = Array.from(trendDataMap.entries())
    .map(([name, count]) => ({ name, count }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 7);

  // 각 컴포넌트의 props 타입에 맞게 데이터 매핑
  const slidesData: SlideItem[] = articles.slice(0, 5).map(a => ({
    title: a.title,
    image_url: a.image_url || '/placeholder-image.jpg',
    tag: a.source || '뉴스',
    time: new Date(a.created_at).toLocaleDateString('ko-KR'), // ko-KR 로케일 적용
    summary: a.body?.substring(0, 100) || `요약 내용이 필요합니다. ${a.title}`, // body에서 요약 가져오도록 수정
    url: `/article/${a.slug}`,
  }));

  const rankingData: RankingItem[] = articles.slice(5, 12).map((a, index) => ({
    title: a.title,
    rank: index + 1,
    thumbnail: a.image_url || '/placeholder-thumbnail.jpg',
    url: `/article/${a.slug}`,
  }));

  // RealTimeFeed 오류 해결: feedItem에 필요한 모든 속성 포함
  const feedData: FeedItem[] = articles.slice(12, 22).map((a) => ({
    title: a.title,
    timestamp: new Date(a.created_at).toISOString(),
    summary: a.body?.substring(0, 100) || `실시간 피드 요약: ${a.title}`, // body에서 요약 가져오도록 수정
    tag: a.source || null,
    url: `/article/${a.slug}`,
    thumbnail: a.image_url || '/placeholder-thumbnail.jpg',
    time: new Date(a.created_at).toLocaleTimeString('ko-KR', { hour: '2-digit', minute: '2-digit' }),
    // RealTimeFeed 오류 해결을 위해 추가된 속성들:
    slug: a.slug,
    created_at: a.created_at,
    image_url: a.image_url,
    source: a.source
  }));

  const cardsData: CardItem[] = articles.slice(22, 31).map((a) => ({
    title: a.title,
    summary: a.body?.substring(0, 100) || `섹션 카드 요약: ${a.title}`, // body에서 요약 가져오도록 수정
    image: a.image_url || '/placeholder-thumbnail.jpg',
    url: `/article/${a.slug}`,
    tag: a.source || undefined,
  }));

  return {
    slides: slidesData,
    ranking: rankingData,
    feed: feedData,
    cards: cardsData,
    trends: processedTrends,
  };
}

export default async function HomePage() {
  const { slides, ranking, feed, cards, trends } = await fetchNewsData();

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
            {feed && feed.length > 0 && ( // feed가 null일 수 있으므로 안전하게 처리
              <div className="bg-white p-6 rounded-xl shadow-sm">
                <h2 className="text-xl font-bold mb-4">🔥 실시간 피드</h2>
                <RealTimeFeed feed={feed} />
              </div>
            )}

            {cards && cards.length > 0 && ( // cards가 null일 수 있으므로 안전하게 처리
              <div className="bg-white p-6 rounded-xl shadow-sm">
                <h2 className="text-xl font-bold mb-4">🗂 최신 카드 뉴스</h2>
                <SectionCardList cards={cards} />
              </div>
            )}
          </div>

          {/* 오른쪽: 랭킹 뉴스 + 키워드 트렌드 */}
          <aside className="lg:col-span-1 space-y-10">
            {ranking && ranking.length > 0 && ( // ranking이 null일 수 있으므로 안전하게 처리
              <div className="bg-white p-6 rounded-xl shadow-sm">
                <h2 className="text-lg font-bold mb-4">📈 랭킹 뉴스</h2>
                <RankingNews ranking={ranking} />
              </div>
            )}

            {trends && trends.length > 0 && ( // trends가 null일 수 있으므로 안전하게 처리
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