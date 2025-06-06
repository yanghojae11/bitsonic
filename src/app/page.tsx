// src/app/page.tsx (Fixed FeedItem Image URL Type V2)

import { supabase } from "@/lib/supabaseClient"; // Supabase 클라이언트 임포트 경로 변경!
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
  image_url: string | string[] | null; // 이제 Supabase에서 string 또는 string[]이 올 수 있음을 반영
  source: string | null;
  body: string | null; // 본문 내용 추가
}

// 각 UI 컴포넌트의 props 타입에 맞게 매핑된 데이터 인터페이스
interface SlideItem {
  title: string;
  image_url: string; // 이미지 URL은 단일 문자열로 확정
  tag: string;
  time: string; // 로케일 날짜 문자열
  summary: string;
  url: string; // 상세 페이지 URL
}

interface RankingItem {
  title: string;
  rank: number;
  thumbnail: string; // 썸네일 URL은 단일 문자열로 확정
  url: string;
}

interface FeedItem {
  title: string;
  timestamp: string; // ISOString (created_at)
  summary: string;
  tag: string | null; // source를 tag로 사용
  url: string;
  image_url: string | null; // 이제 FeedItem의 image_url은 string | null 입니다.
  slug: string; // RealTimeFeed가 요구하는 slug 필드 추가
  created_at: string; // RealTimeFeed가 요구하는 created_at 필드 추가 (timestamp와 중복될 수 있으나 필요)
  source: string | null; // RealTimeFeed가 요구하는 source 필드 추가
}

interface CardItem {
  title: string;
  description: string; // 기존 description 필드 유지
  summary: string; // SectionCardList가 요구하는 summary 필드 추가
  image_url: string | null; // 기존 image_url 필드 유지
  image: string; // SectionCardList가 요구하는 image 필드 추가 (썸네일 용도)
  url: string;
  source: string | null;
}

// KeywordTrends 컴포넌트가 예상하는 TrendItem 인터페이스 추가 (Score 속성 포함 확인)
interface TrendItem {
  name: string; // 'keyword' 대신 'name'을 사용하도록 변경
  score: number; // <<< 이 속성이 명확하게 정의되어 있습니다.
}


// 이미지 URL을 단일 문자열로 처리하는 헬퍼 함수
// string, string[], null 어떤 형태가 오더라도 단일 string 또는 null을 반환
const getImageUrlForDisplay = (image_url: string | string[] | null): string | null => {
  if (Array.isArray(image_url) && image_url.length > 0) {
    return image_url[0];
  } else if (typeof image_url === 'string' && image_url.length > 0) {
    return image_url;
  }
  return null; // 이미지가 없거나 유효하지 않으면 null 반환 (RealTimeFeed 등에서 placeholder 처리)
};


export default async function Home() {
  // 메인 픽 슬라이더용 데이터 (최신 기사 5개)
  const { data: mainPickArticles } = await supabase
    .from('articles')
    .select('slug, title, created_at, image_url, source, body') // body 필드 추가
    .order('created_at', { ascending: false })
    .limit(5);

  const slideItems: SlideItem[] = (mainPickArticles || []).map((article) => ({
    title: article.title,
    image_url: getImageUrlForDisplay(article.image_url) || '/placeholder-main.jpg', // 헬퍼 함수 적용
    tag: article.source || '뉴스', // source를 tag로 사용
    time: new Date(article.created_at).toLocaleDateString('ko-KR', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    }),
    summary: article.body ? `${article.body.substring(0, 100)}...` : '요약 없음', // body에서 요약
    url: `/article/${article.slug}`, // 상세 페이지 URL
  }));

  // 일반 카드 뉴스 섹션용 데이터 (메인 픽 다음 5개)
  const { data: cardArticles } = await supabase
    .from('articles')
    .select('slug, title, image_url, source, body') // body 필드 추가
    .order('created_at', { ascending: false })
    .range(5, 9); // 6번째부터 10번째까지 (index 5부터 9까지)

  const cards: CardItem[] = (cardArticles || []).map((article) => ({
    title: article.title,
    description: article.body ? `${article.body.substring(0, 150)}...` : '내용 없음', // description 유지
    summary: article.body ? `${article.body.substring(0, 150)}...` : '내용 없음', // SectionCardList를 위해 summary 추가
    image_url: getImageUrlForDisplay(article.image_url), // image_url 유지
    image: getImageUrlForDisplay(article.image_url) || '/placeholder-card.jpg', // SectionCardList를 위해 image 추가, 대체 이미지 제공
    url: `/article/${article.slug}`,
    source: article.source,
  }));

  // 네이버 경제동향 카드 뉴스 섹션용 데이터 (새로 추가)
  const { data: naverEconomyArticles } = await supabase
    .from('articles')
    .select('slug, title, image_url, source, body')
    .eq('source', 'Naver Economy') // 네이버 경제 소스 필터링
    .order('created_at', { ascending: false })
    .limit(5);

  const naverCards: CardItem[] = (naverEconomyArticles || []).map((article) => ({
    title: article.title,
    description: article.body ? `${article.body.substring(0, 150)}...` : '내용 없음', // description 유지
    summary: article.body ? `${article.body.substring(0, 150)}...` : '내용 없음', // SectionCardList를 위해 summary 추가
    image_url: getImageUrlForDisplay(article.image_url), // image_url 유지
    image: getImageUrlForDisplay(article.image_url) || '/placeholder-card.jpg', // SectionCardList를 위해 image 추가, 대체 이미지 제공
    url: `/article/${article.slug}`,
    source: article.source,
  }));


  // 랭킹 뉴스 섹션용 데이터 (최근 7개, 썸네일 포함)
  const { data: rankingArticles } = await supabase
    .from('articles')
    .select('slug, title, image_url') // 썸네일용 image_url 포함
    .order('created_at', { ascending: false })
    .limit(7);

  const ranking: RankingItem[] = (rankingArticles || []).map((article, index) => ({
    title: article.title,
    rank: index + 1, // 랭킹은 1부터 시작
    thumbnail: getImageUrlForDisplay(article.image_url) || '/placeholder-thumb.jpg', // 헬퍼 함수 적용
    url: `/article/${article.slug}`,
  }));

  // 실시간 피드 섹션용 데이터 (가장 최신 7개, 랭킹과 겹치지 않게)
  const { data: feedArticles } = await supabase
    .from('articles')
    .select('slug, title, created_at, body, source, image_url') // image_url 추가
    .order('created_at', { ascending: false })
    .range(8, 14); // 8번째부터 14번째까지

  const feed: FeedItem[] = (feedArticles || []).map((article) => ({
    title: article.title,
    timestamp: article.created_at,
    summary: article.body ? `${article.body.substring(0, 70)}...` : '요약 없음',
    tag: article.source || '일반',
    url: `/article/${article.slug}`,
    image_url: getImageUrlForDisplay(article.image_url), // <<< 여기서 헬퍼 함수를 적용하여 타입을 일치시킵니다.
    slug: article.slug, // RealTimeFeed를 위해 slug 추가
    created_at: article.created_at, // RealTimeFeed를 위해 created_at 추가
    source: article.source, // RealTimeFeed를 위해 source 추가
  }));


  return (
    <div className="min-h-screen bg-gray-100">
      {/* 메인 픽 슬라이더 */}
      <section className="bg-white py-8 shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <MainPickSlider items={slideItems} />
        </div>
      </section>

      {/* 메인 콘텐츠 영역: 최신 뉴스 및 사이드바 */}
      <main className="max-w-7xl mx-auto py-10 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-10">
          {/* 왼쪽: 일반 뉴스 및 네이버 경제동향 */}
          <div className="lg:col-span-2 space-y-10">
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

          {/* 오른쪽: 랭킹 뉴스 + 실시간 피드 + 키워드 트렌드 */}
          <aside className="lg:col-span-1 space-y-10">
            {/* 랭킹 뉴스 섹션 */}
            {ranking && ranking.length > 0 && (
              <div className="bg-white p-6 rounded-xl shadow-sm">
                <h2 className="text-lg font-bold mb-4">📈 랭킹 뉴스</h2>
                <RankingNews ranking={ranking} />
              </div>
            )}

            {/* 실시간 피드 섹션 */}
            {feed && feed.length > 0 && (
              <div className="bg-white p-6 rounded-xl shadow-sm">
                <h2 className="text-xl font-bold mb-4">🔥 실시간 피드</h2>
                <RealTimeFeed feed={feed} /> {/* feed prop 전달 */}
              </div>
            )}

            {/* 인기 키워드 섹션 (임시 데이터) */}
            <div className="bg-white p-6 rounded-xl shadow-sm">
              <h2 className="text-lg font-bold mb-4">🔍 인기 키워드</h2>
              <KeywordTrends
                trends={[
                  { name: '비트코인', score: 95 }, // 'keyword'를 'name'으로 변경
                  { name: '이더리움', score: 88 }, // 'keyword'를 'name'으로 변경
                  { name: '솔라나', score: 72 }, // 'keyword'를 'name'으로 변경
                  { name: 'NFT', score: 65 }, // 'keyword'를 'name'으로 변경
                  { name: '디파이', score: 58 }, // 'keyword'를 'name'으로 변경
                  { name: '웹 3.0', score: 50 }, // 'keyword'를 'name'으로 변경
                ]}
              />
            </div>
          </aside>
        </div>
      </main>
    </div>
  );
}
