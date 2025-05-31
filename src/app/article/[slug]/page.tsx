import { notFound } from 'next/navigation';
import { mockArticles } from '@/lib/mockArticles';
import Link from 'next/link';
import type { Metadata } from 'next';
import { Twitter } from 'lucide-react';
import CopyLinkButton from '@/components/CopyLinkButton';
import Image from 'next/image';

// ── 타입 ──────────────────────────────────────────────
type PageProps = {
  params: Promise<{ slug: string }>; // Next 15 = Promise
};

// ── (선택) 정적 경로 빌드 ─────────────────────────────
export async function generateStaticParams() {
  return mockArticles.map((a) => ({ slug: a.slug }));
}

// ── SEO 메타데이터 ───────────────────────────────────
export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const article = mockArticles.find((a) => a.slug === slug);

  if (!article) {
    return {
      title: '기사 없음 | Bitsonic',
      description: '해당 기사를 찾을 수 없습니다.',
    };
  }

  return {
    title: `${article.title} | Bitsonic`,
    description: article.summary ?? article.title,
    openGraph: {
      title: article.title,
      description: article.summary ?? article.title,
      url: `https://bitsonic.com/article/${article.slug}`,
      images: [article.image],
    },
    twitter: {
      card: 'summary_large_image',
      title: article.title,
      description: article.summary ?? article.title,
      images: [article.image],
    },
  };
}

// ── 페이지 본문 ───────────────────────────────────────
export default async function ArticlePage({ params }: PageProps) {
  const { slug } = await params;
  const article = mockArticles.find((a) => a.slug === slug);
  if (!article) return notFound();

  const shareUrl = `https://bitsonic.com/article/${article.slug}`;

  return (
    <main className="max-w-3xl mx-auto px-4 py-10 prose prose-lg">
      {/* 헤더 */}
      <header className="mb-6">
        <h1 className="!mb-2">{article.title}</h1>

        <div className="flex flex-wrap items-center text-sm text-gray-500 gap-2">
          <time dateTime={article.date}>{article.date}</time>
          <span>·</span>
          <span className="font-semibold text-gray-700">{article.reporter} 기자</span>

          <span className="ml-auto flex gap-3">
            <Link
              href={`https://twitter.com/intent/tweet?url=${encodeURIComponent(shareUrl)}`}
              target="_blank"
              aria-label="Share on X"
            >
              <Twitter className="w-5 h-5 hover:text-blue-500" />
            </Link>
            <CopyLinkButton url={shareUrl} />
          </span>
        </div>
      </header>

      {/* 대표 이미지 */}
      <figure className="-mx-4 md:mx-0">
        <Image
          src={article.image}
          alt={article.title}
          width={1200}
          height={630}
          className="w-full rounded-md object-cover"
          priority /* LCP 최적화 */
        />
        <figcaption className="text-center text-xs text-gray-400 mt-1">
          자료: Unsplash
        </figcaption>
      </figure>

      {/* 본문 */}
      <article className="mt-8">{article.content}</article>

      {/* CTA */}
      <hr className="my-10" />
      <section className="space-y-4">
        <h2 className="text-xl font-bold">다음 읽을 거리</h2>

        <Link
          href={`/article/${mockArticles[0].slug}`}
          className="block p-4 border rounded hover:bg-gray-50"
        >
          {mockArticles[0].title}
        </Link>

        <div className="p-6 bg-emerald-50 rounded">
          <p className="font-semibold">주간 뉴스레터 구독하고 트렌드 놓치지 마세요!</p>
          <form className="mt-2 flex gap-2">
            <input
              type="email"
              placeholder="your@email.com"
              className="flex-1 p-2 border rounded"
              required
            />
            <button type="submit" className="px-4 py-2 bg-emerald-600 text-white rounded">
              구독
            </button>
          </form>
        </div>
      </section>

      {/* 푸터 */}
      <footer className="mt-12 text-xs text-gray-400">
        © 2025 Bitsonic. 무단 전재 및 재배포 금지.
      </footer>
    </main>
  );
}
