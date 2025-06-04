import { supabase } from '@/lib/supabaseClient';
import Image from 'next/image';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import type { Metadata } from 'next';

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
  const { data, error } = await supabase.from('articles').select('slug');
  if (error) {
    console.error('Error fetching slugs for static params:', error.message);
    return [];
  }
  return (data || []).map((item) => ({ slug: item.slug }));
}

export async function generateMetadata({ params }: { params: { slug: string } }): Promise<Metadata> {
  const { slug } = params;
  const { data: article, error } = await supabase
    .from('articles')
    .select('title, body, image_url')
    .eq('slug', slug)
    .maybeSingle();

  if (error) {
    console.error(`Error fetching metadata for slug ${slug}:`, error.message);
  }

  if (!article) {
    return {
      title: '기사를 찾을 수 없습니다.',
      description: '요청하신 기사를 찾을 수 없습니다.',
    };
  }

  const siteUrl = 'https://bitsonic.co.kr'; // 사용자님의 사이트 주소로 설정

  return {
    title: `${article.title} | 나의 뉴스 사이트`, // '나의 뉴스 사이트' 부분도 실제 사이트 이름으로 변경하시는 것이 좋습니다.
    description: article.body?.substring(0, 150) || article.title,
    openGraph: {
      title: article.title,
      description: article.body?.substring(0, 150) || article.title,
      images: article.image_url ? [{ url: article.image_url }] : [],
      url: `${siteUrl}/article/${slug}`,
      type: 'article',
    },
  };
}

interface Props {
  params: { slug: string };
}

export default async function ArticlePage({ params }: Props) {
  const { slug } = params;

  // 1. 기본 기사 데이터 가져오기
  const { data: article, error: articleError } = await supabase
    .from('articles')
    .select('*')
    .eq('slug', slug)
    .maybeSingle<Article>();

  if (articleError) {
    console.error(`Error fetching article (slug: ${slug}):`, articleError.message);
  }

  if (!article) {
    notFound();
  }

  // 2. 병렬로 가져올 다른 데이터들의 프로미스 준비
  const rankingPromise = supabase
    .from('articles')
    .select('slug, title, image_url')
    .order('created_at', { ascending: false })
    .limit(7);

  const feedPromise = supabase
    .from('articles')
    .select('slug, title, image_url, source')
    .order('created_at', { ascending: false })
    .range(8, 14);

  const authorPromise = article.author_id
    ? supabase
        .from('reporters')
        .select('*')
        .eq('id', article.author_id)
        .maybeSingle<Author>()
    : Promise.resolve({ data: null, error: null });

  const reactionTypes: Array<keyof ReactionCounts> = ['likes', 'sads', 'angrys', 'surpriseds', 'uneasys'];
  const reactionCountPromises = reactionTypes.map(type =>
    supabase
      .from('reactions')
      .select('*', { count: 'exact', head: true })
      .eq('article_id', article.id)
      .eq('reaction_type', type)
  );

  const commentsPromise = supabase
    .from('comments')
    .select('*')
    .eq('article_id', article.id)
    .order('created_at', { ascending: false });

  // 3. 모든 프로미스를 병렬로 실행
  const [
    rankingResult,
    feedResult,
    authorResult,
    commentsResult,
    ...reactionCountResults
  ] = await Promise.all([
    rankingPromise,
    feedPromise,
    authorPromise,
    commentsPromise,
    ...reactionCountPromises,
  ]);

  // 4. 결과 처리 및 오류 로깅
  const ranking = rankingResult.data || [];
  if (rankingResult.error) console.error("Error fetching ranking:", rankingResult.error.message);

  const feed = feedResult.data || [];
  if (feedResult.error) console.error("Error fetching feed:", feedResult.error.message);

  let authorProfile: Author | null = null;
  if (authorResult.error) {
    console.error("Error fetching author:", authorResult.error.message);
  } else {
    authorProfile = authorResult.data;
  }

  const initialComments = commentsResult.data || [];
  if (commentsResult.error) console.error("Error fetching comments:", commentsResult.error.message);

  const initialReactions: ReactionCounts = { likes: 0, sads: 0, angrys: 0, surpriseds: 0, uneasys: 0 };
  reactionCountResults.forEach((result, index) => {
    const type = reactionTypes[index];
    if (result.error) {
      console.error(`Error fetching reaction count for ${type}:`, result.error.message);
    } else if (result.count !== null) {
      initialReactions[type] = result.count;
    }
  });

  // 5. 기사 본문 처리
  const processedBody = article.body?.replace(/\n/g, '<br />') || '';

  return (
    <main className="bg-white py-10 px-4 md:px-0">
      <div className="max-w-6xl mx-auto grid grid-cols-1 lg:grid-cols-[2fr_1fr] gap-10">
        <article>
          <h1 className="text-3xl font-extrabold text-gray-900 mb-4 leading-snug">{article.title}</h1>
          <div className="text-sm text-gray-500 mb-6">
            {article.source && <span className="font-medium text-blue-600 mr-2">{article.source}</span>}
            <span>{new Date(article.created_at).toLocaleDateString('ko-KR')}</span>
          </div>
          {article.image_url && (
            <div className="relative w-full h-64 md:h-96 mb-8 rounded-lg overflow-hidden">
              <Image
                src={article.image_url}
                alt={article.title}
                fill
                className="object-cover rounded-lg"
                priority
                sizes="(max-width: 768px) 100vw, (max-width: 1200px) 70vw, 800px"
              />
            </div>
          )}
          <div
            className="prose prose-lg max-w-none text-gray-800 leading-relaxed"
            dangerouslySetInnerHTML={{ __html: processedBody }}
          />
          <div className="mt-10 pt-8 border-t border-gray-200 space-y-10">
            {authorProfile && <ArticleAuthorBox author={authorProfile} />}
            <ArticleReactionsClient articleId={article.id} initialReactions={initialReactions} />
            <CommentsSectionClient articleId={article.id} initialComments={initialComments} />
          </div>
          <div className="mt-10 text-center">
            <Link href="/" className="inline-block px-6 py-3 text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 rounded-md">
              ← 목록으로 돌아가기
            </Link>
          </div>
        </article>

        <aside className="space-y-8">
          {ranking && ranking.length > 0 && (
            <div className="bg-white p-5 rounded-xl shadow-sm">
              <h2 className="text-lg font-bold mb-4 border-b pb-2">📊 랭킹 뉴스</h2>
              <ul className="space-y-4">
                {ranking.map((item) => (
                  <li key={item.slug} className="flex items-start gap-3">
                    <div className="w-14 h-10 flex-shrink-0 relative overflow-hidden rounded-md">
                      <Image
                        src={item.image_url || '/placeholder.jpg'}
                        alt={item.title}
                        fill
                        className="object-cover"
                        sizes="56px"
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

          {feed && feed.length > 0 && (
            <div className="bg-white p-5 rounded-xl shadow-sm">
              <h2 className="text-lg font-bold mb-4 border-b pb-2">🔥 실시간 피드</h2>
              <ul className="space-y-4">
                {feed.map((item) => (
                  <li key={item.slug} className="flex items-start gap-3">
                    <div className="w-14 h-10 flex-shrink-0 relative overflow-hidden rounded-md">
                       <Image
                        src={item.image_url || '/placeholder.jpg'}
                        alt={item.title}
                        fill
                        className="object-cover"
                        sizes="56px"
                      />
                    </div>
                    <div>
                      <Link href={`/article/${item.slug}`} className="text-sm text-gray-800 hover:underline line-clamp-2 font-medium">
                        {item.title}
                      </Link>
                      {item.source && <p className="text-xs text-gray-500 mt-0.5">{item.source}</p>}
                    </div>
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


