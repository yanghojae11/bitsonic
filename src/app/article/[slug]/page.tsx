// ✅ [1] app/page.tsx — 홈화면에서 Supabase에서 요약 리스트 불러오기
import MainPickSlider from "@/components/MainPickSliderWrapper";
import RankingNews from "@/components/RankingNews";
import RealTimeFeed from "@/components/RealTimeFeed";
import SectionCardList from "@/components/SectionCardList";
import KeywordTrends from "@/components/KeywordTrends";
import EditorProfile from "@/components/EditorProfile";
import { createClient } from "@supabase/supabase-js";

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
);

async function fetchNewsData() {
  const { data: articles, error } = await supabase
    .from("articles")
    .select("slug, title, crawled_at, image_url, source")
    .order("crawled_at", { ascending: false });

  if (error || !articles) {
    console.error("[Supabase Fetch Error]", error);
    return { slides: [], ranking: [], feed: [], cards: [], trends: [] };
  }

  return {
    slides: articles.slice(0, 5),
    ranking: articles.slice(5, 10),
    feed: articles.slice(10, 20),
    cards: articles.slice(20, 30),
    trends: [],
  };
}

export default async function HomePage() {
  const { slides, ranking, feed, cards, trends } = await fetchNewsData();

  return (
    <div className="bg-[#f6f8fa] min-h-screen w-full">
      <div className="max-w-7xl mx-auto flex flex-col lg:flex-row gap-8 py-8 px-2">
        <div className="flex-1 flex flex-col gap-8">
          <MainPickSlider slides={slides} />
          <SectionCardList cards={cards} />
          <RealTimeFeed feed={feed} />
        </div>
        <aside className="w-full lg:w-[320px] flex-shrink-0 flex flex-col gap-8">
          <RankingNews ranking={ranking} />
          <KeywordTrends trends={trends} />
          <EditorProfile />
        </aside>
      </div>
    </div>
  );
}


// ✅ [2] app/article/[slug]/page.tsx — 상세 페이지에서 Supabase로 기사 1개 불러오기
import { createClient } from '@supabase/supabase-js';
import Image from 'next/image';

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
);

export default async function ArticlePage({ params }: { params: { slug: string } }) {
  const { data: article, error } = await supabase
    .from('articles')
    .select('*')
    .eq('slug', params.slug)
    .single();

  if (error || !article) {
    return <div className="text-center py-20">해당 기사를 찾을 수 없습니다.</div>;
  }

  return (
    <article className="prose prose-lg max-w-3xl mx-auto py-10 px-4">
      <h1>{article.title}</h1>
      <p className="text-sm text-gray-500">
        {article.crawled_at && new Date(article.crawled_at).toLocaleDateString()} · {article.source}
      </p>
      {article.image_url && (
        <div className="my-6">
          <Image
            src={article.image_url}
            alt={article.title}
            width={800}
            height={400}
            className="rounded-lg w-full object-cover"
          />
        </div>
      )}
      <div dangerouslySetInnerHTML={{ __html: article.content || '' }} />
    </article>
  );
}
