import { supabase } from '@/lib/supabaseClient';
import Image from 'next/image';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import ArticleAuthorBox from '@/components/ArticleAuthorBox';
import ArticleReactionsClient from '@/components/ArticleReactionsClient';
import CommentsSectionClient from '@/components/CommentsSectionClient';

interface Article {
  id: string;
  created_at: string;
  title: string;
  body: string | null;
  slug: string;
  image_url: string | null;
  source: string | null;
  original_url: string | null;
  crawled_at: string | null;
  author_id: string | null;
}

interface ReactionCounts {
  likes: number;
  sads: number;
  angrys: number;
  surpriseds: number;
  uneasys: number;
}

interface Author {
  id: string;
  name: string;
  profile_picture_url: string | null;
  bio: string | null;
  email: string | null;
  website_url: string | null;
}

export async function generateStaticParams() {
  const { data } = await supabase.from('articles').select('slug');
  return (data || []).map((item) => ({ slug: item.slug }));
}

export async function generateMetadata({ params }: { params: { slug: string } }) {
  const { slug } = params;
  const { data: article } = await supabase
    .from('articles')
    .select('title, body, image_url')
    .eq('slug', slug)
    .maybeSingle();

  if (!article) {
    return {
      title: '기사를 찾을 수 없습니다.',
      description: '요청하신 기사를 찾을 수 없습니다.',
    };
  }

  return {
    title: `${article.title} | 나의 뉴스 사이트`,
    description: article.body?.substring(0, 150) || article.title,
    openGraph: {
      title: article.title,
      description: article.body?.substring(0, 150) || article.title,
      images: article.image_url ? [{ url: article.image_url }] : [],
      url: `https://bitsonic.co.kr/article/${slug}`,
      type: 'article',
    },
  };
}

import { type Metadata, type ResolvingMetadata } from 'next';

export default async function ArticlePage({
  params,
}: {
  params: { slug: string };
}) {
  const { slug } = params;
  const { data: article } = await supabase
    .from('articles')
    .select('*')
    .eq('slug', slug)
    .maybeSingle<Article>();

  if (!article) return notFound();

  const { data: ranking } = await supabase
    .from('articles')
    .select('slug, title, image_url')
    .order('created_at', { ascending: false })
    .limit(7);

  const { data: feed } = await supabase
    .from('articles')
    .select('slug, title, image_url, source')
    .order('created_at', { ascending: false })
    .range(8, 14);

  let authorProfile: Author | null = null;
  if (article.author_id) {
    const { data: authorData } = await supabase
      .from('reporters')
      .select('*')
      .eq('id', article.author_id)
      .maybeSingle<Author>();
    authorProfile = authorData || null;
  }

  const reactionTypes: Array<keyof ReactionCounts> = ['likes', 'sads', 'angrys', 'surpriseds', 'uneasys'];
  const initialReactions: ReactionCounts = { likes: 0, sads: 0, angrys: 0, surpriseds: 0, uneasys: 0 };
  for (const type of reactionTypes) {
    const { count } = await supabase
      .from('reactions')
      .select('*', { count: 'exact', head: true })
      .eq('article_id', article.id)
      .eq('reaction_type', type);
    if (count !== null) initialReactions[type] = count;
  }

  const { data: initialComments } = await supabase
    .from('comments')
    .select('*')
    .eq('article_id', article.id)
    .order('created_at', { ascending: false });

  const processedBody = article.body?.replace(/\n/g, '<br />') || '';

  return (
    <main className="bg-white py-10 px-4 md:px-0">
      <div className="max-w-6xl mx-auto grid grid-cols-1 lg:grid-cols-[2fr_1fr] gap-10">
        <article>
          <h1 className="text-3xl font-extrabold text-gray-900 mb-4 leading-snug">{article.title}</h1>
          <div className="text-sm text-gray-500 mb-6">
            <span className="font-medium text-blue-600 mr-2">{article.source}</span>
            <span>{new Date(article.created_at).toLocaleDateString('ko-KR')}</span>
          </div>
          {article.image_url && (
            <div className="relative w-full h-64 md:h-96 mb-8 rounded-lg overflow-hidden">
              <Image src={article.image_url} alt={article.title} fill className="object-cover rounded-lg" />
            </div>
          )}
          <div
            className="prose prose-lg max-w-none text-gray-800 leading-relaxed"
            dangerouslySetInnerHTML={{ __html: processedBody }}
          />
          <div className="mt-10 pt-8 border-t border-gray-200 space-y-10">
            {authorProfile && <ArticleAuthorBox author={authorProfile} />}
            <ArticleReactionsClient articleId={article.id} initialReactions={initialReactions} />
            <CommentsSectionClient articleId={article.id} initialComments={initialComments || []} />
          </div>
          <div className="mt-10 text-center">
            <Link href="/" className="inline-block px-6 py-3 text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 rounded-md">
              ← 목록으로 돌아가기
            </Link>
          </div>
        </article>

        <aside className="space-y-8">
          {ranking?.length > 0 && (
            <div className="bg-white p-5 rounded-xl shadow-sm">
              <h2 className="text-lg font-bold mb-4 border-b pb-2">📊 랭킹 뉴스</h2>
              <ul className="space-y-4">
                {ranking.map((item) => (
                  <li key={item.slug} className="flex items-start gap-3">
                    <div className="w-14 h-10 flex-shrink-0 overflow-hidden rounded-md relative">
                      <Image
                        src={item.image_url || '/placeholder.jpg'}
                        alt={item.title}
                        fill
                        className="object-cover rounded-md"
                      />
                    </div>
                    <Link href={`/article/${item.slug}`} className="text-sm text-gray-800 hover:underline line-clamp-2">
                      {item.title}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {feed?.length > 0 && (
            <div className="bg-white p-5 rounded-xl shadow-sm">
              <h2 className="text-lg font-bold mb-4 border-b pb-2">🔥 실시간 피드</h2>
              <ul className="space-y-4">
                {feed.map((item) => (
                  <li key={item.slug} className="flex items-start gap-3">
                    <div className="w-14 h-10 flex-shrink-0 overflow-hidden rounded-md relative">
                      <Image
                        src={item.image_url || '/placeholder.jpg'}
                        alt={item.title}
                        fill
                        className="object-cover rounded-md"
                      />
                    </div>
                    <Link href={`/article/${item.slug}`} className="text-sm text-gray-800 hover:underline line-clamp-2">
                      {item.title}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </aside>
      </div>
    </main>
  );
}
