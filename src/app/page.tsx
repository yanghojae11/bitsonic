    // src/app/page.tsx (개선된 완성판 - 최신 뉴스 표시 개선)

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
      image_url: string[] | null; // <<< 이 부분을 string[]로 변경합니다.
      source: string | null;
      body: string | null; // 본문 내용 추가
    }

    // 각 UI 컴포넌트의 props 타입에 맞게 매핑된 데이터 인터페이스
    interface SlideItem {
      title: string;
      image_url: string; // 이미지 URL은 단일 문자열로 사용
      tag: string;
      time: string; // 로케일 날짜 문자열
      summary: string;
      url: string; // 상세 페이지 URL
    }

    interface RankingItem {
      title: string;
      rank: number;
      thumbnail: string; // 썸네일은 단일 문자열로 사용
      url: string;
    }

    interface FeedItem {
      title: string;
      timestamp: string; // ISOString (created_at)
      summary: string;
      tag: string | null;
      url: string;
      thumbnail: string; // 썸네일은 단일 문자열로 사용
      time: string; // 로케일 시간 문자열
      slug: string;
      created_at: string; // 원본 created_at
      image_url: string[] | null; // <<< 이 부분을 string[]로 변경합니다.
      source: string | null;
    }

    interface CardItem {
      title: string;
      summary: string;
      image: string; // 이미지는 단일 문자열로 사용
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
      // 충분히 많은 기사를 가져와서 이후 필터링 및 슬라이싱에 활용합니다.
      const { data: articles, error } = await supabase
        .from("articles")
        .select("slug, title, created_at, image_url, source, body")
        .order("created_at", { ascending: false }) // 최신순으로 정렬
        .limit(50); // 충분히 많은 최신 기사를 가져오도록 50개로 제한 (필요시 더 늘릴 수 있음)

      if (error || !articles) {
        console.error("[Supabase Fetch Error]", error); // 에러 로깅
        // 데이터가 없을 경우 각 컴포넌트에 빈 배열을 넘겨 안전하게 처리
        return { slides: [], ranking: [], feed: [], cards: [], latestEconomyNews: [], latestPoliticsNews: [], trends: [] }; // 변경된 반환값
      }

      // --- 데이터 매핑 및 분배 (최신 기사부터 순서대로) ---

      // 각 섹션에 들어갈 기사들을 원본 articles 배열에서 필터링하거나 슬라이싱하여 준비합니다.
      let currentArticleIndex = 0;

      // 이미지가 배열일 경우 첫 번째 이미지 또는 기본 이미지 사용
      const getImageUrl = (image_url: string[] | null) => {
        if (image_url && image_url.length > 0) {
          // image_url이 배열일 경우, 첫 번째 요소만 사용합니다.
          return image_url[0];
        }
        return '/placeholder-image.jpg'; // 기본 이미지
      };

      // 1. 메인 슬라이더 (가장 최신 5개 기사)
      const slidesData: SlideItem[] = articles.slice(currentArticleIndex, currentArticleIndex + 5).map(a => ({
        title: a.title,
        image_url: getImageUrl(a.image_url), // getImageUrl 함수 적용
        tag: a.source || '뉴스',
        time: new Date(a.created_at).toLocaleDateString('ko-KR'),
        summary: a.body?.substring(0, 100) || `요약 내용이 필요합니다. ${a.title}`,
        url: `/article/${a.slug}`,
      }));
      currentArticleIndex += 5;

      // 2. 랭킹 뉴스 (슬라이더 다음 7개 기사)
      const rankingData: RankingItem[] = articles.slice(currentArticleIndex, currentArticleIndex + 7).map((a, index) => ({
        title: a.title,
        rank: index + 1,
        thumbnail: getImageUrl(a.image_url), // getImageUrl 함수 적용
        url: `/article/${a.slug}`,
      }));
      currentArticleIndex += 7;

      // 3. 실시간 피드 (랭킹 뉴스 다음 10개 기사)
      const feedData: FeedItem[] = articles.slice(currentArticleIndex, currentArticleIndex + 10).map((a) => ({
        title: a.title,
        timestamp: new Date(a.created_at).toISOString(),
        summary: a.body?.substring(0, 100) || `실시간 피드 요약: ${a.title}`,
        tag: a.source || null,
        url: `/article/${a.slug}`,
        thumbnail: getImageUrl(a.image_url), // getImageUrl 함수 적용
        time: new Date(a.created_at).toLocaleTimeString('ko-KR', { hour: '2-digit', minute: '2-digit' }),
        slug: a.slug,
        created_at: a.created_at,
        image_url: a.image_url, // 원본 image_url (배열 그대로)
        source: a.source
      }));
      currentArticleIndex += 10;

      // 4. 최신 시사/경제 카드 뉴스 (시사 및 경제 카테고리에서 최신 기사 10개)
      const relevantEconomySources = ['헤럴드경제', '매일경제', '한국경제', '조선일보', '머니투데이', '한겨레', '세계일보', '뉴시스', '아시아경제', '조선비즈', '동아일보'];
      const relevantPoliticsSources = ['연합뉴스', 'JTBC', '세계일보', '경향신문', '뉴시스', '매일경제', '한국일보', '조선일보', '머니투데이', '파이낸셜뉴스'];
      
      const latestEconomyArticles = articles.filter(a => relevantEconomySources.includes(a.source || ''));
      const latestEconomyNewsData: CardItem[] = latestEconomyArticles.slice(0, 10).map((a) => ({
        title: a.title,
        summary: a.body?.substring(0, 100) || `경제 뉴스 요약: ${a.title}`,
        image: getImageUrl(a.image_url), // getImageUrl 함수 적용
        url: `/article/${a.slug}`,
        tag: a.source || '경제',
      }));

      const latestPoliticsArticles = articles.filter(a => relevantPoliticsSources.includes(a.source || ''));
      const latestPoliticsNewsData: CardItem[] = latestPoliticsArticles.slice(0, 10).map((a) => ({
        title: a.title,
        summary: a.body?.substring(0, 100) || `시사 뉴스 요약: ${a.title}`,
        image: getImageUrl(a.image_url), // getImageUrl 함수 적용
        url: `/article/${a.slug}`,
        tag: a.source || '시사',
      }));

      // 5. 일반 최신 카드 뉴스 (이전 섹션에 할당되지 않은 나머지 기사들 중에서)
      const usedSlugs = new Set([
          ...slidesData.map(s => s.url.replace('/article/', '')),
          ...rankingData.map(r => r.url.replace('/article/', '')),
          ...feedData.map(f => f.slug)
      ]);
      const remainingArticles = articles.filter(a => !usedSlugs.has(a.slug));
      const cardsData: CardItem[] = remainingArticles.slice(0, 9).map((a) => ({
        title: a.title,
        summary: a.body?.substring(0, 100) || `최신 카드 뉴스 요약: ${a.title}`,
        image: getImageUrl(a.image_url), // getImageUrl 함수 적용
        url: `/article/${a.slug}`,
        tag: a.source || undefined,
      }));


      // 6. 키워드 트렌드 (전체 기사 중 상위 20개 소스 기준)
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

      return {
        slides: slidesData,
        ranking: rankingData,
        feed: feedData,
        cards: cardsData,
        latestEconomyNews: latestEconomyNewsData,
        latestPoliticsNews: latestPoliticsNewsData,
        trends: processedTrends,
      };
    }

    // --- HomePage 컴포넌트 ---
    export default async function HomePage() {
      const { slides, ranking, feed, cards, latestEconomyNews, latestPoliticsNews, trends } = await fetchNewsData();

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

                {/* --- 시사/정치 뉴스 섹션 (새로 추가) --- */}
                {latestPoliticsNews && latestPoliticsNews.length > 0 && (
                  <div className="bg-white p-6 rounded-xl shadow-sm">
                    <h2 className="text-xl font-bold mb-4">🏛️ 최신 시사/정치 뉴스</h2>
                    <SectionCardList cards={latestPoliticsNews} />
                  </div>
                )}

                {/* --- 경제 뉴스 섹션 (새로 추가) --- */}
                {latestEconomyNews && latestEconomyNews.length > 0 && (
                  <div className="bg-white p-6 rounded-xl shadow-sm">
                    <h2 className="text-xl font-bold mb-4">💰 최신 경제 뉴스</h2>
                    <SectionCardList cards={latestEconomyNews} />
                  </div>
                )}
                
                {/* 일반 최신 카드 뉴스 섹션 (남은 기사들) */}
                {cards && cards.length > 0 && (
                  <div className="bg-white p-6 rounded-xl shadow-sm">
                    <h2 className="text-xl font-bold mb-4">🗂 기타 최신 뉴스</h2> {/* 제목 변경 */}
                    <SectionCardList cards={cards} />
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
    