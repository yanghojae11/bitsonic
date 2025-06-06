// src/app/article/[slug]/page.tsx (기사 상세 페이지 파일 - 스키마 반영)

import { supabase } from '@/lib/supabaseClient';
import Image from 'next/image';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import ArticleAuthorBox from '@/components/ArticleAuthorBox';
import ArticleReactionsClient from '@/components/ArticleReactionsClient';
import CommentsSectionClient from '@/components/CommentsSectionClient';
import { formatKoreanDate } from '@/lib/utils'; // 날짜 포맷팅 유틸리티 임포트 (만약 사용한다면)

// --- 타입 정의 ---
interface Article {
  id: string;
  created_at: string;
  title: string;
  body: string | null;
  slug: string;
  image_url: string | string[] | null;
  source: string | null;
  original_url: string | null;
  crawled_at: string | null;
  author_id: string | null; // articles 테이블에 author_id 필드 존재
}

interface ReactionCounts {
  likes: number;
  sads: number;
  angrys: number;
  surpriseds: number;
  uneasys: number;
}

// Author 인터페이스 업데이트: profile_picture_url 대신 avatar_url 사용
interface Author {
  id: string;
  name: string;
  avatar_url: string | null; // reporters 테이블의 'avatar_url' 필드에 맞춤
  bio: string | null; // reporters 테이블에는 bio 필드가 없으므로, 필요 시 추가하거나 제거
  email: string | null; // reporters 테이블에는 email 필드가 없으므로, 필요 시 추가하거나 제거
  website_url: string | null; // reporters 테이블에는 website_url 필드가 없으므로, 필요 시 추가하거나 제거
}

// Next.js App Router의 페이지 컴포넌트 Props를 위한 타입 정의
interface ArticlePageProps {
  params: {
    slug: string;
  };
}

// 이미지가 배열일 경우 첫 번째 이미지 또는 단일 문자열 이미지, 또는 기본 이미지 URL을 반환하는 헬퍼 함수
const getImageUrlForDisplay = (image_url: string | string[] | null) => {
  if (Array.isArray(image_url) && image_url.length > 0) {
    return image_url[0];
  } else if (typeof image_url === 'string' && image_url.length > 0) {
    return image_url;
  }
  return '/placeholder-article-image.jpg';
};

// --- generateStaticParams: SSG(Static Site Generation)를 위한 동적 경로 생성 ---
export async function generateStaticParams() {
  const { data, error } = await supabase.from('articles')
    .select('slug')
    .order('created_at', { ascending: false })
    .limit(50); // 빌드 타임아웃 방지를 위해 제한

  if (error) {
    console.error('Error fetching slugs for generateStaticParams:', error);
    return [];
  }

  const validSlugs = (data || [])
    .filter(item => typeof item.slug === 'string' && item.slug.length > 0)
    .map((item) => ({ slug: item.slug as string }));

  console.log(`Generated ${validSlugs.length} slugs for static params.`);
  return validSlugs;
}

// --- generateMetadata: SEO 및 Open Graph 메타데이터 생성 ---
export async function generateMetadata({ params }: ArticlePageProps) {
  const { slug } = params;
  if (typeof slug !== 'string' || !slug) {
    return {
      title: '유효하지 않은 기사',
      description: '요청하신 기사 슬러그가 유효하지 않습니다.',
    };
  }

  const { data: article, error } = await supabase
    .from('articles')
    .select('title, body, image_url')
    .eq('slug', slug)
    .maybeSingle();

  if (error) {
    console.error(`Error fetching metadata for slug "${slug}":`, error);
    return {
      title: '기사 로딩 오류',
      description: '기사 메타데이터를 가져오는 중 오류가 발생했습니다.',
    };
  }
  if (!article) {
    return {
      title: '기사를 찾을 수 없습니다.',
      description: '요청하신 기사를 찾을 수 없습니다.',
    };
  }

  const displayImageUrlForMetadata = getImageUrlForDisplay(article.image_url);
  const description = article.body ? article.body.substring(0, 150) + (article.body.length > 150 ? '...' : '') : article.title;

  return {
    title: `${article.title} | 나의 뉴스 사이트`,
    description,
    openGraph: {
      title: article.title,
      description,
      images: displayImageUrlForMetadata ? [{ url: displayImageUrlForMetadata }] : [],
      url: `https://bitsonic.co.kr/article/${slug}`, // 실제 도메인으로 변경
      type: 'article',
    },
  };
}

// --- ArticlePage 컴포넌트: 실제 기사 상세 페이지 렌더링 ---
export default async function ArticlePage({ params }: ArticlePageProps) {
  const { slug } = params;

  if (typeof slug !== 'string' || !slug) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-100 p-8">
        <div className="text-center text-red-500 text-2xl font-bold">
          유효하지 않은 아티클 슬러그입니다.
        </div>
      </div>
    );
  }

  const { data: article, error: articleError } = await supabase
    .from('articles')
    .select('*')
    .eq('slug', slug)
    .maybeSingle<Article>();

  if (articleError) {
    console.error(`Error fetching article for slug "${slug}":`, articleError);
  }
  if (!article) {
    return notFound();
  }

  // 2. 랭킹 뉴스 가져오기 (사이드바용)
  const { data: ranking, error: rankingError } = await supabase
    .from('articles')
    .select('slug, title, image_url')
    .order('created_at', { ascending: false })
    .limit(7);

  if (rankingError) {
    console.error('Error fetching ranking news:', rankingError);
  }

  const articlesRanking = (ranking || []).map(item => ({
      ...item,
      image_url: getImageUrlForDisplay(item.image_url)
  }));

  // 3. 실시간 피드 가져오기 (사이드바용)
  const { data: feed, error: feedError } = await supabase
    .from('articles')
    .select('slug, title, image_url, source')
    .order('created_at', { ascending: false })
    .range(8, 14);

  if (feedError) {
    console.error('Error fetching feed news:', feedError);
  }

  const articlesFeed = (feed || []).map(item => ({
      ...item,
      image_url: getImageUrlForDisplay(item.image_url)
  }));

  // 4. 저자 프로필 가져오기 (article.author_id가 있을 경우)
  let authorProfile: Author | null = null;
  if (article.author_id) {
    // reporters 테이블의 필드에 맞춰 select합니다. (bio, email, website_url은 스키마에 없으므로 제거)
    const { data: authorData, error: authorError } = await supabase
      .from('reporters')
      .select('id, name, avatar_url') // 스키마에 있는 필드만 선택
      .eq('id', article.author_id)
      .maybeSingle<Author>(); // Author 인터페이스에 맞게 타입 단언

    if (authorError) {
      console.error(`Error fetching author profile for ID "${article.author_id}":`, authorError);
    }
    authorProfile = authorData || null;
  }

  // 5. 초기 반응(Reaction) 카운트 가져오기
  const reactionTypes: Array<keyof ReactionCounts> = ['likes', 'sads', 'angrys', 'surpriseds', 'uneasys'];
  const initialReactions: ReactionCounts = { likes: 0, sads: 0, angrys: 0, surpriseds: 0, uneasys: 0 };

  for (const type of reactionTypes) {
    const { count, error: reactionCountError } = await supabase
      .from('reactions')
      .select('*', { count: 'exact', head: true })
      .eq('article_id', article.id)
      .eq('reaction_type', type);
    
    if (reactionCountError) {
      console.error(`Error fetching reaction count for article ${article.id} and type ${type}:`, reactionCountError);
    }
    if (count !== null) initialReactions[type] = count;
  }

  // 6. 초기 댓글 데이터 가져오기
  const { data: initialComments, error: commentsError } = await supabase
    .from('comments')
    .select('*')
    .eq('article_id', article.id)
    .order('created_at', { ascending: false });
  
  if (commentsError) {
    console.error(`Error fetching comments for article ${article.id}:`, commentsError);
  }

  // 기사 본문의 줄바꿈을 HTML <br /> 태그로 변환
  const processedBody = article.body?.replace(/\n/g, '<br />') || '';

  // 이미지 URL을 getImageUrlForDisplay 헬퍼 함수를 통해 단일 문자열로 변환
  const displayImageUrl = getImageUrlForDisplay(article.image_url);

  return (
    <main className="bg-white py-10 px-4 md:px-0">
      <div className="max-w-6xl mx-auto grid grid-cols-1 lg:grid-cols-[2fr_1fr] gap-10">
        <article>
          <h1 className="text-3xl font-extrabold text-gray-900 mb-4 leading-snug">{article.title}</h1>
          <div className="text-sm text-gray-500 mb-6">
            <span className="font-medium text-blue-600 mr-2">{article.source}</span>
            <span>{new Date(article.created_at).toLocaleDateString('ko-KR')}</span>
          </div>
          {displayImageUrl && (
            <div className="relative w-full h-64 md:h-96 mb-8 rounded-lg overflow-hidden">
              <Image
                src={displayImageUrl}
                alt={article.title || '기사 이미지'}
                fill
                className="object-cover rounded-lg"
                sizes="(max-width: 768px) 100vw, (max-width: 1200px) 66vw, 750px"
                priority
              />
            </div>
          )}
          <div
            className="prose prose-lg max-w-none text-gray-800 leading-relaxed"
            dangerouslySetInnerHTML={{ __html: processedBody }}
          />
          <div className="mt-10 pt-8 border-t border-gray-200 space-y-10">
            {authorProfile && <ArticleAuthorBox author={authorProfile} />} {/* 저자 정보가 있을 때만 ArticleAuthorBox 렌더링 */}
            <ArticleReactionsClient articleId={article.id} initialReactions={initialReactions} />
            <CommentsSectionClient articleId={article.id} initialComments={initialComments || []} />
          </div>
          <div className="mt-10 text-center">
            <Link href="/" className="inline-block px-6 py-3 text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 rounded-md">
              ← 목록으로 돌아가기
            </Link>
          </div>
        </article>

        {/* --- 사이드바 영역 --- */}
        <aside className="space-y-8">
          {articlesRanking.length > 0 && (
            <div className="bg-white p-5 rounded-xl shadow-sm">
              <h2 className="text-lg font-bold mb-4 border-b pb-2">📊 랭킹 뉴스</h2>
              <ul className="space-y-4">
                {articlesRanking.map((item) => (
                  <li key={item.slug} className="flex items-start gap-3">
                    <div className="w-14 h-10 flex-shrink-0 overflow-hidden rounded-md relative">
                      <Image
                        src={getImageUrlForDisplay(item.image_url) || '/placeholder.jpg'}
                        alt={item.title}
                        fill
                        className="object-cover rounded-md"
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

          {articlesFeed.length > 0 && (
            <div className="bg-white p-5 rounded-xl shadow-sm">
              <h2 className="text-lg font-bold mb-4 border-b pb-2">🔥 실시간 피드</h2>
              <ul className="space-y-4">
                {articlesFeed.map((item) => (
                  <li key={item.slug} className="flex items-start gap-3">
                    <div className="w-14 h-10 flex-shrink-0 overflow-hidden rounded-md relative">
                      <Image
                        src={getImageUrlForDisplay(item.image_url) || '/placeholder.jpg'}
                        alt={item.title}
                        fill
                        className="object-cover rounded-md"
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
        </aside>
      </div>
    </main>
  );
}