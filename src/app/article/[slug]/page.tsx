import { supabase } from '../../lib/supabaseClient'; // Supabase 클라이언트 경로 확인
import { useRouter } from 'next/router';
import Link from 'next/link';
import Image from 'next/image';
import type { GetServerSideProps, InferGetServerSidePropsType, NextPage } from 'next';
import Head from 'next/head'; // Head 컴포넌트 임포트 (메타데이터용)

// Article 데이터 타입 정의 (실제 테이블 컬럼에 맞게 조정)
interface Article {
  id: string; // 또는 number, uuid 등 실제 타입에 맞게
  created_at: string;
  title: string;
  body: string | null;
  slug: string;
  image_url: string | null;
  source: string | null;
  original_url: string | null;
  crawled_at: string | null;
  // 필요한 다른 컬럼들...
}

// getServerSideProps에서 반환할 props 타입 정의
type ArticlePageProps = {
  article: Article;
};

// 서버 사이드에서 데이터 가져오기
export const getServerSideProps: GetServerSideProps<ArticlePageProps, { slug: string }> = async (context) => {
  const slug = context.params?.slug;

  if (!slug) {
    return { notFound: true };
  }

  // 'articles' 테이블에서 slug가 일치하는 기사 데이터 가져오기
  const { data: article, error } = await supabase
    .from('articles')
    .select('*') // 필요한 모든 컬럼 가져오기
    .eq('slug', slug)
    .single(); // 단일 행 가져오기

  if (error || !article) {
    console.error(`Error fetching article (slug: ${slug}):`, error?.message);
    return { notFound: true }; // 기사가 없으면 404 페이지 표시
  }

  return {
    props: {
      article: article as Article, // Supabase에서 반환된 타입을 Article로 단언
    },
  };
};

// 페이지 컴포넌트
const ArticlePage: NextPage<InferGetServerSidePropsType<typeof getServerSideProps>> = ({ article }) => {
  const router = useRouter();

  // 데이터 로딩 중 처리 (getServerSideProps는 서버에서 데이터를 가져오므로, isFallback은 보통 SSG에서 사용)
  if (router.isFallback) {
    return <div>기사를 불러오는 중입니다...</div>;
  }

  // article 객체가 없을 경우 (notFound:true로 인해 이 부분은 실행되지 않지만, 방어 코드)
  if (!article) {
    return <div>기사를 찾을 수 없습니다.</div>;
  }

  // 본문 내용을 HTML로 렌더링하기 위해 줄바꿈 문자를 <br />로 변경
  const processedBody = article.body?.replace(/\n/g, '<br />') || '';

  return (
    <>
      <Head>
        <title>{`${article.title} | 나의 뉴스 사이트`}</title>
        <meta name="description" content={article.body?.substring(0, 150) || article.title} />
        {/* Open Graph 메타 태그 (SEO 및 소셜 공유용) */}
        <meta property="og:title" content={article.title} />
        <meta property="og:description" content={article.body?.substring(0, 150) || article.title} />
        {article.image_url && <meta property="og:image" content={article.image_url} />}
        <meta property="og:url" content={`https://<나의웹사이트주소>/article/${article.slug}`} />
        <meta property="og:type" content="article" />
        {/* 기타 필요한 메타 태그 추가 */}
      </Head>

      <div style={{ maxWidth: '800px', margin: '0 auto', padding: '20px' }}>
        <h1>{article.title}</h1> {/* Supabase에서 가져온 제목 */}
        
        {article.image_url && (
          <div style={{ margin: '20px 0' }}>
            <Image
              src={article.image_url}
              alt={article.title}
              width={1200} // 원본 이미지 비율 또는 디자인에 맞게 조정
              height={630} // 예시 비율 (1.91:1), 실제 이미지 비율에 맞게 조정
              layout="responsive" // 또는 "intrinsic", "fixed", "fill" 등 상황에 맞게
              objectFit="cover" // 또는 "contain" 등
              priority // LCP(Largest Contentful Paint) 최적화를 위해 중요한 이미지는 priority 설정
              className="w-full rounded-md" // Tailwind CSS 예시, 실제 스타일에 맞게
            />
            {/* <figcaption className="text-center text-xs text-gray-400 mt-1">이미지 출처: {article.source}</figcaption> */}
          </div>
        )}
        
        <p style={{ fontSize: '0.9em', color: '#555', marginTop: '10px' }}>
          <strong>출처:</strong> {article.source || '정보 없음'}
          <br />
          <strong>원본 URL:</strong>{' '}
          {article.original_url ? (
            <a href={article.original_url} target="_blank" rel="noopener noreferrer" style={{ color: '#007bff', textDecoration: 'underline' }}>
              {article.original_url}
            </a>
          ) : (
            '정보 없음'
          )}
          <br />
          <strong>수집일:</strong> {article.crawled_at ? new Date(article.crawled_at).toLocaleString() : '정보 없음'}
        </p>
        
        <hr style={{ margin: '20px 0' }} />
        
        {/* Supabase에서 가져온 본문 */}
        <article className="prose lg:prose-xl mt-8" dangerouslySetInnerHTML={{ __html: processedBody }} />
        
        <div style={{ marginTop: '40px' }}>
          <Link href="/">
            <a style={{ color: '#007bff', textDecoration: 'underline' }}>&larr; 목록으로 돌아가기</a>
          </Link>
        </div>
      </div>
    </>
  );
};

export default ArticlePage;