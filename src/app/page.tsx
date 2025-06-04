import { supabase } from "@/lib/supabase-server";
import MainPickSlider from "@/components/MainPickSlider";
import RankingNews from "@/components/RankingNews";
import RealTimeFeed from "@/components/RealTimeFeed";
import SectionCardList from "@/components/SectionCardList";
import KeywordTrends from "@/components/KeywordTrends";

async function fetchNewsData() {
  const { data: articles, error } = await supabase
    .from("articles")
    .select("slug, title, created_at, image_url, source")
    .order("created_at", { ascending: false });

  if (error || !articles) {
    console.error("[Supabase Fetch Error]", error);
    return { slides: [], ranking: [], feed: [], cards: [], trends: [] };
  }

  const trendDataMap = new Map<string, number>();
  articles.slice(0, 20).forEach(article => {
    if (article.source) {
      trendDataMap.set(article.source, (trendDataMap.get(article.source) || 0) + 1);
    }
  });
  const processedTrends = Array.from(trendDataMap.entries())
    .map(([name, count]) => ({ name, count }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 7);

  return {
    slides: articles.slice(0, 5).map(a => ({
      title: a.title,
      image_url: a.image_url || '/placeholder-image.jpg',
      tag: a.source || '뉴스',
      time: new Date(a.created_at).toLocaleDateString(),
      summary: `요약 내용이 필요합니다. 기사 내용에서 추출하거나 별도 필드가 필요합니다. ${a.title}`,
      url: `/article/${a.slug}`,
    })),
    ranking: articles.slice(5, 12).map((a, index) => ({
      title: a.title,
      rank: index + 1,
      thumbnail: a.image_url || '/placeholder-thumbnail.jpg',
      url: `/article/${a.slug}`,
    })),
    feed: articles.slice(12, 22).map((a) => ({
      title: a.title,
      timestamp: new Date(a.created_at).toISOString(),
      summary: `실시간 피드 요약: ${a.title}`,
      tag: a.source,
      url: `/article/${a.slug}`,
      thumbnail: a.image_url || '/placeholder-thumbnail.jpg',
      time: new Date(a.created_at).toLocaleTimeString('ko-KR', { hour: '2-digit', minute: '2-digit' }),
    })),
    cards: articles.slice(22, 31).map((a) => ({
      title: a.title,
      summary: `섹션 카드 요약: ${a.title}`,
      image: a.image_url || '/placeholder-thumbnail.jpg',
      url: `/article/${a.slug}`,
      tag: a.source,
    })),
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
            {feed?.length > 0 && (
              <div className="bg-white p-6 rounded-xl shadow-sm">
                <h2 className="text-xl font-bold mb-4">🔥 실시간 피드</h2>
                <RealTimeFeed feed={feed} />
              </div>
            )}

            {cards?.length > 0 && (
              <div className="bg-white p-6 rounded-xl shadow-sm">
                <h2 className="text-xl font-bold mb-4">🗂 최신 카드 뉴스</h2>
                <SectionCardList cards={cards} />
              </div>
            )}
          </div>

          {/* 오른쪽: 랭킹 뉴스 + 키워드 트렌드 */}
          <aside className="lg:col-span-1 space-y-10">
            {ranking?.length > 0 && (
              <div className="bg-white p-6 rounded-xl shadow-sm">
                <h2 className="text-lg font-bold mb-4">📈 랭킹 뉴스</h2>
                <RankingNews ranking={ranking} />
              </div>
            )}

            {trends?.length > 0 && (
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
