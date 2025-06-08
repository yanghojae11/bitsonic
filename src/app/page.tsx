// src/app/page.tsx (ISR 적용 완료)

export const revalidate = 60; // 60초마다 페이지 재생성 (ISR)

import { supabase } from "@/lib/supabaseClient";
import MainPickSlider from "@/components/MainPickSlider";
import RankingNews from "@/components/RankingNews";
import RealTimeFeed from "@/components/RealTimeFeed";
import SectionCardList from "@/components/SectionCardList";
import KeywordTrends from "@/components/KeywordTrends";
import { SlideItem, RankingItem, FeedItem, CardItem, Article, TrendItem } from "@/types/article";
// ... Article, SlideItem 등 인터페이스 정의는 생략 (기존 유지)

const getImageUrlForDisplay = (rawImageUrl: string | string[] | null): string => {
  let finalUrlCandidate: string | null = null;
  if (typeof rawImageUrl === 'string' && rawImageUrl.length > 0) {
    finalUrlCandidate = rawImageUrl;
  } else if (Array.isArray(rawImageUrl) && rawImageUrl.length > 0 && typeof rawImageUrl[0] === 'string') {
    finalUrlCandidate = rawImageUrl[0];
  }
  if (finalUrlCandidate) {
    if (finalUrlCandidate.includes('supabase.co/storage/v1/object/public/')) {
      const path = finalUrlCandidate.split('supabase.co/storage/v1/object/public/')[1];
      if (path) return `/supabase-images/${path}`;
    }
    return finalUrlCandidate;
  }
  return '/placeholder-card.jpg';
};

export default async function Home() {
  let slideItems: SlideItem[] = [];
  let rankingArticles: RankingItem[] = [];
  let economyArticles: FeedItem[] = [];
  let cryptoArticles: CardItem[] = [];
  let realEstateArticles: CardItem[] = [];
  let allArticles: Article[] = [];

  try {
    const { data, error } = await supabase
      .from('articles')
      .select('slug, title, created_at, image_url, source, body, category')
      .order('created_at', { ascending: false });
    if (error) throw error;
    allArticles = data || [];
  } catch (error) {
    console.error("기사 데이터 로딩 실패:", error);
  }

  allArticles.forEach((article) => {
    const imageUrl = getImageUrlForDisplay(article.image_url);
    const commonCard = {
      title: article.title,
      description: article.body?.substring(0, 150) + '...' || '내용 없음',
      summary: article.body?.substring(0, 100) + '...' || '요약 없음',
      image: imageUrl,
      image_url: imageUrl,
      url: `/article/${article.slug}`,
      source: article.source,
      tag: article.category || article.source || '뉴스',
    };
    switch (article.category) {
      case 'naver-money':
        economyArticles.push({
          title: article.title,
          timestamp: article.created_at,
          summary: article.body?.substring(0, 70) + '...' || '요약 없음',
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
          rank: rankingArticles.length + 1,
          thumbnail: imageUrl,
          url: `/article/${article.slug}`,
        });
        break;
      case 'bloomingbit':
        cryptoArticles.push({ ...commonCard, tag: '코인' });
        break;
      case 'naver-category10':
        realEstateArticles.push({ ...commonCard, tag: '부동산' });
        break;
      default:
        slideItems.push({
          title: article.title,
          image_url: imageUrl,
          tag: article.source || '주요 뉴스',
          time: new Date(article.created_at).toLocaleDateString('ko-KR', {
            year: 'numeric', month: 'long', day: 'numeric',
          }),
          summary: article.body?.substring(0, 100) + '...' || '요약 없음',
          url: `/article/${article.slug}`,
          slug: article.slug,
        });
        break;
    }
  });

  if (slideItems.length < 5) {
    const handled = ['naver-money', 'nate-top10', 'bloomingbit', 'naver-category10'];
    const moreSlides = allArticles.filter(a => !handled.includes(a.category || '')).slice(0, 5 - slideItems.length);
    moreSlides.forEach((a) => {
      if (!slideItems.some(s => s.slug === a.slug)) {
        slideItems.push({
          title: a.title,
          image_url: getImageUrlForDisplay(a.image_url),
          tag: a.source || '주요 뉴스',
          time: new Date(a.created_at).toLocaleDateString('ko-KR', {
            year: 'numeric', month: 'long', day: 'numeric',
          }),
          summary: a.body?.substring(0, 100) + '...' || '요약 없음',
          url: `/article/${a.slug}`,
          slug: a.slug,
        });
      }
    });
  }

  rankingArticles = rankingArticles.slice(0, 7);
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
      <section className="bg-white py-8 shadow-sm border-b border-gray-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          {slideItems.length > 0 ? (
            <MainPickSlider items={slideItems} />
          ) : (
            <div className="p-4 text-center text-gray-500">주요 뉴스 슬라이더 데이터를 불러올 수 없습니다.</div>
          )}
        </div>
      </section>

      <main className="max-w-7xl mx-auto py-10 px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-10">
          <div className="lg:col-span-2 space-y-10">
            <div className="bg-white p-6 rounded-xl shadow-md border border-gray-100">
              <h2 className="text-2xl font-extrabold mb-6 text-gray-900">🪙 코인 뉴스</h2>
              {cryptoArticles.length > 0 ? (
                <SectionCardList cards={cryptoArticles} />
              ) : (
                <div className="p-4 text-center text-gray-500">코인 뉴스 데이터를 불러올 수 없습니다.</div>
              )}
            </div>

            <div className="bg-white p-6 rounded-xl shadow-md border border-gray-100">
              <h2 className="text-2xl font-extrabold mb-6 text-gray-900">🏠 부동산 노하우</h2>
              {realEstateArticles.length > 0 ? (
                <SectionCardList cards={realEstateArticles} />
              ) : (
                <div className="p-4 text-center text-gray-500">부동산 노하우 데이터를 불러올 수 없습니다.</div>
              )}
            </div>
          </div>

          <aside className="lg:col-span-1 space-y-10">
            <div className="bg-white p-6 rounded-xl shadow-md border border-gray-100">
              <h2 className="text-2xl font-extrabold mb-6 text-gray-900">📈 랭킹 뉴스</h2>
              {rankingArticles.length > 0 ? (
                <RankingNews ranking={rankingArticles} />
              ) : (
                <div className="p-4 text-center text-gray-500">랭킹 뉴스 데이터를 불러올 수 없습니다.</div>
              )}
            </div>

            <div className="bg-white p-6 rounded-xl shadow-md border border-gray-100">
              <h2 className="text-2xl font-extrabold mb-6 text-gray-900">🔥 실시간 피드</h2>
              {economyArticles.length > 0 ? (
                <RealTimeFeed feed={economyArticles} />
              ) : (
                <div className="p-4 text-center text-gray-500">실시간 피드 데이터를 불러올 수 없습니다.</div>
              )}
            </div>

            <div className="bg-white p-6 rounded-xl shadow-md border border-gray-100">
              <h2 className="text-2xl font-extrabold mb-6 text-gray-900">🔍 인기 키워드</h2>
              <KeywordTrends trends={keywordTrends} />
            </div>
          </aside>
        </div>
      </main>
    </div>
  );
}
