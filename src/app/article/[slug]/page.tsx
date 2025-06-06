// src/app/article/[slug]/page.tsx (기사 상세 페이지 파일 - 이미지 URL 타입 오류 수정)

import { supabase } from '@/lib/supabaseClient'; // Supabase 클라이언트 임포트
import Image from 'next/image'; // Next.js Image 컴포넌트 임포트
import Link from 'next/link'; // Link 컴포넌트 임포트
import { notFound } from 'next/navigation'; // notFound 함수 임포트
import ArticleAuthorBox from '@/components/ArticleAuthorBox'; // 저자 컴포넌트 임포트
import ArticleReactionsClient from '@/components/ArticleReactionsClient'; // 반응 컴포넌트 임포트
import CommentsSectionClient from '@/components/CommentsSectionClient'; // 댓글 컴포넌트 임포트

// --- 타입 정의 ---
interface Article {
  id: string;
  created_at: string;
  title: string;
  body: string | null;
  slug: string;
  image_url: string[] | null; // <<< 이 부분을 string[]로 변경했습니다.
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
  // searchParams?: { [key: string]: string | string[] | undefined }; // 필요하다면 추가
}

// 이미지가 배열일 경우 첫 번째 이미지 또는 기본 이미지 URL을 반환하는 헬퍼 함수
const getImageUrlForDisplay = (image_url: string[] | null) => {
  if (image_url && image_url.length > 0) {
    // 배열의 첫 번째 요소만 사용합니다.
    return image_url[0];
  }
  // 대체 이미지 경로. 프로젝트에 실제 placeholder-article-image.jpg가 없으면 404가 발생할 수 있습니다.
  // 또는 이 부분을 이미지 URL이 없을 경우 아예 Image 컴포넌트를 렌더링하지 않도록 처리할 수도 있습니다.
  return '/placeholder-article-image.jpg'; 
};


// --- generateStaticParams: SSG(Static Site Generation)를 위한 동적 경로 생성 ---
// Vercel 배포 시, 이 함수는 빌드 타임에 실행되어 모든 기사 슬러그에 대한 HTML 페이지를 미리 생성합니다.
export async function generateStaticParams() {
  const { data } = await supabase.from('articles').select('slug');
  // 데이터가 없을 경우를 대비하여 빈 배열을 반환하도록 합니다.
  return (data || []).map((item) => ({ slug: item.slug }));
}

// --- generateMetadata: SEO 및 Open Graph 메타데이터 생성 ---
// 각 상세 페이지의 <head> 태그에 들어갈 메타데이터를 동적으로 생성합니다.
export async function generateMetadata({ params }: ArticlePageProps) {
  const { slug } = params;
  const { data: article } = await supabase
    .from('articles')
    .select('title, body, image_url')
    .eq('slug', slug)
    .maybeSingle(); // 단일 결과를 기대할 때 사용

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
  const description = article.body?.substring(0, 150) || article.title;

  return {
    title: `${article.title} | 나의 뉴스 사이트`,
    description,
    openGraph: {
      title: article.title,
      description,
      // 메타데이터의 images는 string 또는 { url: string } 배열을 받습니다.
      // 따라서 단일 URL을 전달하거나, 배열을 그대로 전달하되 Next.js Image 컴포넌트와 동일한 타입 문제가 발생하지 않도록 주의합니다.
      // 여기서는 getImageUrlForDisplay를 통해 단일 문자열로 변환하여 사용합니다.
      images: displayImageUrlForMetadata ? [{ url: displayImageUrlForMetadata }] : [],
      url: `https://bitsonic.co.kr/article/${slug}`, // 실제 도메인으로 변경
      type: 'article',
    },
  };
}

// --- ArticlePage 컴포넌트: 실제 기사 상세 페이지 렌더링 ---
// Next.js 13+ App Router에서 async/await를 사용하여 서버 컴포넌트로 데이터를 가져옵니다.
export default async function ArticlePage({ params }: ArticlePageProps) {
  const { slug } = params;

  // 1. 기사 데이터 가져오기
  const { data: article } = await supabase
    .from('articles')
    .select('*')
    .eq('slug', slug)
    .maybeSingle<Article>();

  // 기사가 없으면 notFound() 호출하여 404 페이지 렌더링
  if (!article) return notFound();

  // 2. 랭킹 뉴스 가져오기 (사이드바용)
  const { data: ranking } = await supabase
    .from('articles')
    .select('slug, title, image_url')
    .order('created_at', { ascending: false })
    .limit(7);

  // 변경된 부분: ranking 변수에 초기값 설정 (null일 경우 빈 배열 할당)
  const articlesRanking = (ranking || []).map(item => ({
      ...item,
      image_url: getImageUrlForDisplay(item.image_url as string[] | null) // 랭킹 뉴스에서도 이미지 URL 처리
  }));

  // 3. 실시간 피드 가져오기 (사이드바용)
  const { data: feed } = await supabase
    .from('articles')
    .select('slug, title, image_url, source')
    .order('created_at', { ascending: false })
    .range(8, 14);

  // 변경된 부분: feed 변수에도 초기값 설정 (null일 경우 빈 배열 할당)
  const articlesFeed = (feed || []).map(item => ({
      ...item,
      image_url: getImageUrlForDisplay(item.image_url as string[] | null) // 실시간 피드에서도 이미지 URL 처리
  }));

  // 4. 저자 프로필 가져오기 (article.author_id가 있을 경우)
  let authorProfile: Author | null = null;
  if (article.author_id) {
    const { data: authorData } = await supabase
      .from('reporters')
      .select('*')
      .eq('id', article.author_id)
      .maybeSingle<Author>();
    authorProfile = authorData || null;
  }

  // 5. 초기 반응(Reaction) 카운트 가져오기
  const reactionTypes: Array<keyof ReactionCounts> = ['likes', 'sads', 'angrys', 'surpriseds', 'uneasys'];
  const initialReactions: ReactionCounts = { likes: 0, sads: 0, angrys: 0, surpriseds: 0, uneasys: 0 };

  for (const type of reactionTypes) {
    const { count } = await supabase
      .from('reactions')
      .select('*', { count: 'exact', head: true }) // head: true는 데이터 없이 count만 가져옴
      .eq('article_id', article.id)
      .eq('reaction_type', type);
    if (count !== null) initialReactions[type] = count;
  }

  // 6. 초기 댓글 데이터 가져오기
  const { data: initialComments } = await supabase
    .from('comments')
    .select('*')
    .eq('article_id', article.id)
    .order('created_at', { ascending: false });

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
          {/* 변경된 부분: articlesRanking 사용 */}
          {articlesRanking.length > 0 && (
            <div className="bg-white p-5 rounded-xl shadow-sm">
              <h2 className="text-lg font-bold mb-4 border-b pb-2">📊 랭킹 뉴스</h2>
              <ul className="space-y-4">
                {articlesRanking.map((item) => ( // 변경된 부분
                  <li key={item.slug} className="flex items-start gap-3">
                    <div className="w-14 h-10 flex-shrink-0 overflow-hidden rounded-md relative">
                      <Image
                        src={getImageUrlForDisplay(item.image_url as string[] | null) || '/placeholder.jpg'} // 이미지 URL 처리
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

          {/* 변경된 부분: articlesFeed 사용 */}
          {articlesFeed.length > 0 && (
            <div className="bg-white p-5 rounded-xl shadow-sm">
              <h2 className="text-lg font-bold mb-4 border-b pb-2">🔥 실시간 피드</h2>
              <ul className="space-y-4">
                {articlesFeed.map((item) => ( // 변경된 부분
                  <li key={item.slug} className="flex items-start gap-3">
                    <div className="w-14 h-10 flex-shrink-0 overflow-hidden rounded-md relative">
                      <Image
                        src={getImageUrlForDisplay(item.image_url as string[] | null) || '/placeholder.jpg'} // 이미지 URL 처리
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
