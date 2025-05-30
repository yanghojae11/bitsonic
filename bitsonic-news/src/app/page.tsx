// src/app/page.tsx
import MainPickSlider from "@/components/MainPickSliderWrapper"; // dynamic import, ssr:false
import RankingNews from "@/components/RankingNews";
import RealTimeFeed from "@/components/RealTimeFeed";
import SectionCardList from "@/components/SectionCardList";
import KeywordTrends from "@/components/KeywordTrends";
import EditorProfile from "@/components/EditorProfile";

// SSR에서 뉴스 데이터 fetch (API, DB 등)
async function fetchNewsData() {
  // 여기에 n8n/크롤러/AI 자동화된 기사 API 연동
  return {
    slides: [ /* ...슬라이더 기사 배열... */ ],
    ranking: [ /* ...랭킹 뉴스 배열... */ ],
    feed: [ /* ...실시간 뉴스 배열... */ ],
    cards: [ /* ...카드형 섹션 배열... */ ],
    trends: [ /* ...키워드 배열... */ ]
  }
}

export default async function HomePage() {
  const { slides, ranking, feed, cards, trends } = await fetchNewsData();

  return (
    <div className="bg-[#f6f8fa] min-h-screen w-full">
      <div className="max-w-7xl mx-auto flex flex-col lg:flex-row gap-8 py-8 px-2">
        {/* 메인 */}
        <div className="flex-1 flex flex-col gap-8">
          <MainPickSlider slides={slides} />
          <SectionCardList cards={cards} />
          <RealTimeFeed feed={feed} />
        </div>
        {/* 사이드바 */}
        <aside className="w-full lg:w-[320px] flex-shrink-0 flex flex-col gap-8">
          <RankingNews ranking={ranking} />
          <KeywordTrends trends={trends} />
          <EditorProfile />
        </aside>
      </div>
    </div>
  );
}


