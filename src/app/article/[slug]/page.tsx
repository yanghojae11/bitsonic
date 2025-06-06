// src/app/article/[slug]/page.tsx (기사 상세 페이지 파일 - 빌드 타임아웃 및 데이터 유효성 강화 V2)

import { supabase } from '@/lib/supabaseClient'; // Supabase 클라이언트 임포트
import Image from 'next/image'; // Next.js Image 컴포넌트 임포트
import Link from 'next/link'; // Link 컴포넌트 임포트
import { notFound } from 'next/navigation'; // notFound 함수 임포트
import ArticleAuthorBox from '@/components/ArticleAuthorBox'; // 저자 컴포넌트 임포트
import ArticleReactionsClient from '@/components/ArticleReactionsClient'; // 반응 컴포넌트 임포트
import CommentsSectionClient from '@/components/CommentsSectionClient'; // 댓글 컴포넌트 임포트
import { formatKoreanDate } from '@/lib/utils'; // 날짜 포맷팅 유틸리티 임포트

// --- 타입 정의 ---
interface Article {
  id: string;
  created_at: string;
  title: string;
  body: string | null;
  slug: string;
  image_url: string | string[] | null; // 이미지 URL은 단일 문자열 또는 문자열 배열일 수 있음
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

// Next.js App Router의 페이지 컴포넌트 Props를 위한 타입 정의
interface ArticlePageProps {
  params: {
    slug: string;
  };
}

// 이미지가 배열일 경우 첫 번째 이미지 또는 단일 문자열 이미지, 또는 기본 이미지 URL을 반환하는 헬퍼 함수
const getImageUrlForDisplay = (image_url: string | string[] | null) => {
  if (Array.isArray(image_url) && image_url.length > 0) {
    // image_url이 배열이고 비어있지 않으면 첫 번째 요소 반환
    return image_url[0];
  } else if (typeof image_url === 'string' && image_url.length > 0) {
    // image_url이 단일 문자열이면 그대로 반환
    return image_url;
  }
  // 그 외의 경우 (null, 빈 배열 등) 대체 이미지 경로 반환
  return '/placeholder-article-image.jpg';
};

// --- generateStaticParams: SSG(Static Site Generation)를 위한 동적 경로 생성 ---
// Vercel 배포 시, 이 함수는 빌드 타임에 실행되어 모든 기사 슬러그에 대한 HTML 페이지를 미리 생성합니다.
// 'TypeError [ERR_INVALID_ARG_TYPE]' 및 타임아웃 오류를 방지하기 위해 데이터를 최적화하고 유효성을 강화합니다.
export async function generateStaticParams() {
  // 캐싱을 방지하고 항상 최신 데이터를 가져오도록 fetch 캐시를 no-store로 설정합니다.
  // 이 쿼리가 Vercel 빌드 타임아웃의 원인일 수 있으므로, 신중하게 접근해야 합니다.
  const { data, error } = await supabase.from('articles')
    .select('slug')
    .order('created_at', { ascending: false }) // 최신 슬러그부터 가져와서 우선적으로 처리 (옵션)
    .limit(50); // ✨ 빌드 타임아웃 방지를 위해 가져오는 슬러그 수를 제한합니다.
               //    만약 모든 251개 슬러그가 빌드 시 미리 생성되어야 한다면,
               //    이 제한을 풀고 아래 "ISR 또는 On-demand Revalidation" 섹션을 고려해야 합니다.
               //    현재 오류가 타임아웃이므로, 이 제한을 먼저 테스트해봅니다.

  if (error) {
    console.error('Error fetching slugs for generateStaticParams:', error);
    // 오류 발생 시 빈 배열을 반환하여 빌드가 중단되지 않도록 합니다.
    return [];
  }

  // 데이터가 없을 경우를 대비하여 빈 배열을 반환하도록 하며,
  // 각 item.slug가 'string' 타입인지, 그리고 비어있지 않은지 명확히 필터링합니다.
  // 이 부분은 'ERR_INVALID_ARG_TYPE' 오류를 해결하는 데 결정적입니다.
  const validSlugs = (data || [])
    .filter(item => typeof item.slug === 'string' && item.slug.length > 0)
    .map((item) => ({ slug: item.slug as string })); // 타입 단언을 통해 string임을 명시

  // 디버깅을 위해 생성된 슬러그 수를 로깅할 수 있습니다.
  console.log(`Generated ${validSlugs.length} slugs for static params.`);

  return validSlugs;
}

// --- generateMetadata: SEO 및 Open Graph 메타데이터 생성 ---
// 각 상세 페이지의 <head> 태그에 들어갈 메타데이터를 동적으로 생성합니다.
export async function generateMetadata({ params }: ArticlePageProps) {
  const { slug } = params;
  
  // slug가 유효한 문자열이 아니면 기본 메타데이터 반환
  if (typeof slug !== 'string' || !slug) {
    return {
      title: '유효하지 않은 기사',
      description: '요청하신 기사 슬러그가 유효하지 않습니다.',
    };
  }

  // 메타데이터 페칭 시에도 캐싱 전략을 고려할 수 있습니다. (예: revalidate: 3600)
  const { data: article, error } = await supabase
    .from('articles')
    .select('title, body, image_url')
    .eq('slug', slug)
    .maybeSingle(); // 단일 결과를 기대할 때 사용

  if (error) {
    console.error(`Error fetching metadata for slug "${slug}":`, error);
    return {
      title: '기사 로딩 오류',
      description: '기사 메타데이터를 가져오는 중 오류가 발생했습니다.',
    };
  }

  // 기사가 없는 경우의 메타데이터 처리
  if (!article) {
    return {
      title: '기사를 찾을 수 없습니다.',
      description: '요청하신 기사를 찾을 수 없습니다.',
    };
  }

  // image_url이 배열일 수 있으므로 getImageUrlForDisplay를 사용하여 단일 URL을 가져옵니다.
  const displayImageUrlForMetadata = getImageUrlForDisplay(article.image_url);

  // 기사 본문에서 설명을 추출하거나, 본문이 없으면 제목을 사용
  const description = article.body ? article.body.substring(0, 150) + (article.body.length > 150 ? '...' : '') : article.title;

  return {
    title: `${article.title} | 나의 뉴스 사이트`, // 실제 사이트 이름으로 변경
    description,
    openGraph: {
      title: article.title,
      description,
      // 메타데이터의 images는 string 또는 { url: string } 배열을 받습니다.
      // 여기서는 getImageUrlForDisplay를 통해 단일 문자열로 변환하여 사용합니다.
      images: displayImageUrlForMetadata ? [{ url: displayImageUrlForMetadata }] : [],
      url: `https://bitsonic.co.kr/article/${slug}`, // 실제 도메인으로 변경 (예: process.env.NEXT_PUBLIC_SITE_URL)
      type: 'article',
    },
  };
}

// --- ArticlePage 컴포넌트: 실제 기사 상세 페이지 렌더링 ---
// Next.js 13+ App Router에서 async/await를 사용하여 서버 컴포넌트로 데이터를 가져옵니다.
export default async function ArticlePage({ params }: ArticlePageProps) {
  const { slug } = params;

  // 1. 기사 데이터 가져오기
  // slug가 유효한 문자열이 아니면 early return
  if (typeof slug !== 'string' || !slug) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-100 p-8">
        <div className="text-center text-red-500 text-2xl font-bold">
          유효하지 않은 아티클 슬러그입니다.
        </div>
      </div>
    );
  }

  // revalidate 옵션을 사용하여 데이터를 주기적으로 재검증합니다.
  // 0은 캐시하지 않음을 의미하지만, 일반적으로 60 (1분) 또는 3600 (1시간) 등을 사용합니다.
  // 빌드 타임아웃 문제의 근본적인 해결책은 아니지만, 런타임 동작에는 영향을 줍니다.
  const { data: article, error: articleError } = await supabase
    .from('articles')
    .select('*')
    .eq('slug', slug)
    .maybeSingle<Article>();

  if (articleError) {
    console.error(`Error fetching article for slug "${slug}":`, articleError);
  }

  // 기사가 없으면 notFound() 호출하여 404 페이지 렌더링
  if (!article) {
    return notFound();
  }

  // 2. 랭킹 뉴스 가져오기 (사이드바용)
  // 사이드바 데이터도 revalidate 옵션을 사용하여 캐싱 전략을 적용할 수 있습니다.
  const { data: ranking, error: rankingError } = await supabase
    .from('articles')
    .select('slug, title, image_url')
    .order('created_at', { ascending: false })
    .limit(7);

  if (rankingError) {
    console.error('Error fetching ranking news:', rankingError);
  }

  // ranking 변수에 초기값 설정 (null일 경우 빈 배열 할당) 및 이미지 URL 처리
  const articlesRanking = (ranking || []).map(item => ({
      ...item,
      image_url: getImageUrlForDisplay(item.image_url) // 이미지 URL 처리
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

  // feed 변수에도 초기값 설정 (null일 경우 빈 배열 할당) 및 이미지 URL 처리
  const articlesFeed = (feed || []).map(item => ({
      ...item,
      image_url: getImageUrlForDisplay(item.image_url) // 이미지 URL 처리
  }));

  // 4. 저자 프로필 가져오기 (article.author_id가 있을 경우)
  let authorProfile: Author | null = null;
  if (article.author_id) {
    const { data: authorData, error: authorError } = await supabase
      .from('reporters')
      .select('*')
      .eq('id', article.author_id)
      .maybeSingle<Author>();
    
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
      .select('*', { count: 'exact', head: true }) // head: true는 데이터 없이 count만 가져옴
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
            {/* 날짜 형식 변환: 'ko-KR' 로케일 사용 */}
            <span>{new Date(article.created_at).toLocaleDateString('ko-KR')}</span>
          </div>
          {displayImageUrl && ( // displayImageUrl이 유효할 때만 Image 컴포넌트 렌더링
            <div className="relative w-full h-64 md:h-96 mb-8 rounded-lg overflow-hidden">
              <Image
                src={displayImageUrl} // getImageUrlForDisplay를 통해 단일 문자열 전달
                alt={article.title || '기사 이미지'}
                fill // 부모 div에 맞춰 채움
                className="object-cover rounded-lg"
                sizes="(max-width: 768px) 100vw, (max-width: 1200px) 66vw, 750px" // 이미지 최적화 및 로딩 성능 향상
                priority // LCP를 위해 주요 이미지는 우선 로딩
              />
            </div>
          )}
          <div
            className="prose prose-lg max-w-none text-gray-800 leading-relaxed"
            dangerouslySetInnerHTML={{ __html: processedBody }}
          />
          <div className="mt-10 pt-8 border-t border-gray-200 space-y-10">
            {/* ArticleAuthorBox, ArticleReactionsClient, CommentsSectionClient는 별도의 컴포넌트로 가정 */}
            {authorProfile && <ArticleAuthorBox author={authorProfile} />}
            {/* 클라이언트 컴포넌트들은 CSR(Client Side Rendering)로 렌더링되므로 서버 컴포넌트에서 초기 데이터 전달 */}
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
          {/* 랭킹 뉴스 섹션 */}
          {articlesRanking.length > 0 && (
            <div className="bg-white p-5 rounded-xl shadow-sm">
              <h2 className="text-lg font-bold mb-4 border-b pb-2">📊 랭킹 뉴스</h2>
              <ul className="space-y-4">
                {articlesRanking.map((item) => (
                  <li key={item.slug} className="flex items-start gap-3">
                    <div className="w-14 h-10 flex-shrink-0 overflow-hidden rounded-md relative">
                      <Image
                        src={getImageUrlForDisplay(item.image_url) || '/placeholder.jpg'} // 이미지 URL 처리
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

          {/* 실시간 피드 섹션 */}
          {articlesFeed.length > 0 && (
            <div className="bg-white p-5 rounded-xl shadow-sm">
              <h2 className="text-lg font-bold mb-4 border-b pb-2">🔥 실시간 피드</h2>
              <ul className="space-y-4">
                {articlesFeed.map((item) => (
                  <li key={item.slug} className="flex items-start gap-3">
                    <div className="w-14 h-10 flex-shrink-0 overflow-hidden rounded-md relative">
                      <Image
                        src={getImageUrlForDisplay(item.image_url) || '/placeholder.jpg'} // 이미지 URL 처리
                        alt={item.title}
                        fill
                        className="object-cover rounded-md"
                        sizes="56px"
                      />
                      <noscript>
                         <img src={getImageUrlForDisplay(item.image_url) || '/placeholder.jpg'} alt={item.title} className="object-cover rounded-md w-full h-full" />
                      </noscript>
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
