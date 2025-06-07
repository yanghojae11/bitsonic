'use client';

import { supabase } from "@/lib/supabaseClient";
import Image from "next/image";
import MainPickSlider from "@/components/MainPickSlider";
import RankingNews from "@/components/RankingNews";
import RealTimeFeed from "@/components/RealTimeFeed";
import SectionCardList from "@/components/SectionCardList";
import KeywordTrends from "@/components/KeywordTrends";
import type { StaticImageData } from 'next/image';

interface Article {
  slug: string;
  title: string;
  created_at: string;
  image_url: string | string[] | null;
  source: string | null;
  body: string | null;
  category: string | null;
}

// 이미지 URL 추출 함수
const getImageUrlForDisplay = (rawImageUrl: string | string[] | null): string => {
  if (typeof rawImageUrl === 'string') return rawImageUrl;
  if (Array.isArray(rawImageUrl) && rawImageUrl.length > 0) return rawImageUrl[0];
  return '/placeholder-main.jpg';
};

// 최적화 이미지 렌더링
const renderOptimizedImage = (src: string, alt: string) => (
  <div className="relative w-full h-48 sm:h-60 md:h-72 lg:h-80 rounded overflow-hidden">
    <Image
      src={src}
      alt={alt}
      fill
      sizes="(max-width: 768px) 100vw, 50vw"
      className="object-cover"
      loading="lazy"
    />
  </div>
);

export default async function Home() {
  let slideItems: any[] = [],
      rankingArticles: any[] = [],
      economyArticles: any[] = [],
      cryptoArticles: any[] = [],
      realEstateArticles: any[] = [],
      allArticles: Article[] = [];

  try {
    const { data, error } = await supabase
      .from('articles')
      .select('slug, title, created_at, image_url, source, body, category')
      .order('created_at', { ascending: false });

    if (error) throw error;
    if (data) allArticles = data;
  } catch (error) {
    console.error("모든 기사 데이터 로딩 실패:", error);
  }

  if (allArticles.length > 0) {
    allArticles.forEach((article) => {
      const imageUrl = getImageUrlForDisplay(article.image_url);
      const image = renderOptimizedImage(imageUrl, article.title);

      const commonProps = {
        title: article.title,
        description: article.body ? `${article.body.substring(0, 150)}...` : '내용 없음',
        summary: article.body ? `${article.body.substring(0, 100)}...` : '요약 없음',
        image_url: imageUrl,
        image,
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
            rank: rankingArticles.length + 1,
            thumbnail: imageUrl,
            url: `/article/${article.slug}`,
          });
          break;

        case 'bloomingbit':
          cryptoArticles.push({ ...commonProps, tag: '코인' });
          break;

        case 'naver-category10':
          realEstateArticles.push({ ...commonProps, tag: '부동산' });
          break;

        default:
          slideItems.push({
            title: article.title,
            image_url: imageUrl,
            tag: article.source || '주요 뉴스',
            time: new Date(article.created_at).toLocaleDateString('ko-KR', {
              year: 'numeric', month: 'long', day: 'numeric'
            }),
            summary: article.body ? `${article.body.substring(0, 100)}...` : '요약 없음',
            url: `/article/${article.slug}`,
          });
      }
    });
  }

  // 슬라이더 보완용 예비 채우기
  const categoriesHandled = ['naver-money', 'nate-top10', 'bloomingbit', 'naver-category10'];
  if (slideItems.length < 5) {
    allArticles
      .filter(a => !categoriesHandled.includes(a.category || ''))
      .slice(0, 5 - slideItems.length)
      .forEach(article => {
        if (!slideItems.some(item => item.url === `/article/${article.slug}`)) {
          slideItems.push({
            title: article.title,
            image_url: getImageUrlForDisplay(article.image_url),
            tag: article.source || '주요 뉴스',
            time: new Date(article.created_at).toLocaleDateString('ko-KR', {
              year: 'numeric', month: 'long', day: 'numeric'
            }),
            summary: article.body ? `${article.body.substring(0, 100)}...` : '요약 없음',
            url: `/article/${article.slug}`,
          });
        }
      });
  }

  rankingArticles = rankingArticles.slice(0, 7);

  const keywordTrends = [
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
            <MainPickSlider slides={slideItems} />
          ) : (
            <div className="p-4 text-center text-gray-500">슬라이더 없음</div>
          )}
        </div>
      </section>

      <main className="max-w-7xl mx-auto py-10 px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-10">
          <div className="lg:col-span-2 space-y-10">
            <div className="bg-white p-6 rounded-xl shadow-md border border-gray-100">
              <h2 className="text-2xl font-extrabold mb-6">🪙 코인 뉴스</h2>
              {cryptoArticles.length > 0 ? <SectionCardList cards={cryptoArticles} /> : <p>코인 뉴스 없음</p>}
            </div>

            <div className="bg-white p-6 rounded-xl shadow-md border border-gray-100">
              <h2 className="text-2xl font-extrabold mb-6">🏠 부동산 노하우</h2>
              {realEstateArticles.length > 0 ? <SectionCardList cards={realEstateArticles} /> : <p>부동산 없음</p>}
            </div>
          </div>

          <aside className="lg:col-span-1 space-y-10">
            <div className="bg-white p-6 rounded-xl shadow-md border border-gray-100">
              <h2 className="text-2xl font-extrabold mb-6">📈 랭킹 뉴스</h2>
              {rankingArticles.length > 0 ? <RankingNews ranking={rankingArticles} /> : <p>랭킹 없음</p>}
            </div>

            <div className="bg-white p-6 rounded-xl shadow-md border border-gray-100">
              <h2 className="text-2xl font-extrabold mb-6">🔥 실시간 피드</h2>
              {economyArticles.length > 0 ? <RealTimeFeed feed={economyArticles} /> : <p>피드 없음</p>}
            </div>

            <div className="bg-white p-6 rounded-xl shadow-md border border-gray-100">
              <h2 className="text-2xl font-extrabold mb-6">🔍 인기 키워드</h2>
              <KeywordTrends trends={keywordTrends} />
            </div>
          </aside>
        </div>
      </main>
    </div>
  );
}
