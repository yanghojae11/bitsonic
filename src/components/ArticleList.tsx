// src/components/ArticleList.tsx (수정된 버전)
import Link from 'next/link';
import Image from 'next/image'; // 이미지 표시를 위해 추가

// Article 타입 정의 (실제 Supabase 테이블 컬럼과 일치해야 함)
interface Article {
  slug: string;
  title: string;
  crawled_at: string | null; // Supabase에서 timestamptz는 문자열로 올 수 있음
  source: string | null;
  image_url: string | null; // 이미지 URL 컬럼
  // id, reporter, date 등 필요한 다른 필드들...
}

interface ArticleListProps {
  articles: Article[];
}

export default function ArticleList({ articles }: ArticleListProps) {
  if (!articles || articles.length === 0) {
    return <p>표시할 기사가 없습니다.</p>;
  }

  return (
    <section className="grid gap-6">
      {articles.map((article) => (
        <article
          key={article.slug} // 또는 article.id 사용
          className="p-4 border rounded shadow-sm hover:shadow-md transition flex gap-4" // flex 레이아웃 추가
        >
          {article.image_url && (
            <div className="w-32 h-20 relative flex-shrink-0"> {/* 이미지 크기 고정 예시 */}
              <Image
                src={article.image_url}
                alt={article.title}
                fill
                sizes="128px"
                className="rounded object-cover"
              />
            </div>
          )}
          <div className="flex-grow">
            <h2 className="text-lg font-bold leading-snug">
              <Link href={`/article/${article.slug}`} className="hover:underline">
                {article.title}
              </Link>
            </h2>
            <p className="text-sm text-gray-500 mt-1">
              {/* Supabase에서 가져온 'crawled_at'과 'source' 사용 */}
              {article.crawled_at ? new Date(article.crawled_at).toLocaleDateString() : '날짜 정보 없음'}
              {article.source && ` · ${article.source}`}
              {/* 만약 'reporter' 컬럼이 있다면: {article.reporter && ` · ${article.reporter} 기자`} */}
            </p>
          </div>
        </article>
      ))}
    </section>
  );
}
