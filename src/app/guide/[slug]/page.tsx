// src/app/guide/[slug]/page.tsx
import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import {
  getGuideBySlug,
  getAllSlugs,
  getGuidesByExchange,
  getGuidesByCategory,
  getExchangeByName,
  getAllCategories,
} from '@/lib/content';

interface Props {
  params: { slug: string };
}

const CATEGORY_KO: Record<string, string> = {
  withdrawal: '출금', deposit: '입금', 'travel-rule': '트래블룰',
  fee: '수수료', kyc: '본인인증', tax: '세금', trading: '거래',
  security: '보안', account: '계정', general: '일반',
};

export function generateStaticParams() {
  return getAllSlugs().map((slug) => ({ slug }));
}

export function generateMetadata({ params }: Props): Metadata {
  const guide = getGuideBySlug(params.slug);
  if (!guide) return { title: '가이드를 찾을 수 없습니다' };
  const { frontmatter: fm } = guide;
  return {
    title: `${fm.meta_title || fm.title} | 비트소닉`,
    description: fm.meta_description || fm.title,
    keywords: fm.keywords?.join(', '),
    alternates: { canonical: `https://bitsonic.co.kr/guide/${fm.slug}` },
    openGraph: {
      title: fm.meta_title || fm.title,
      description: fm.meta_description || fm.title,
      url: `https://bitsonic.co.kr/guide/${fm.slug}`,
      type: 'article',
      publishedTime: fm.published_at,
    },
  };
}

export default function GuidePage({ params }: Props) {
  const guide = getGuideBySlug(params.slug);
  if (!guide) notFound();
  const { frontmatter: fm, body } = guide;

  const exchange = getExchangeByName(fm.exchange);
  const exchangeKo = exchange?.name_ko || fm.exchange || '';
  const categoryKo = CATEGORY_KO[fm.category] || fm.category || '';

  const relatedByExchange = getGuidesByExchange(fm.exchange).filter(g => g.frontmatter.slug !== fm.slug);
  const relatedByCategory = getGuidesByCategory(fm.category).filter(g => g.frontmatter.slug !== fm.slug);
  const seen = new Set<string>();
  const related = [...relatedByExchange, ...relatedByCategory]
    .filter(g => { if (seen.has(g.frontmatter.slug)) return false; seen.add(g.frontmatter.slug); return true; })
    .slice(0, 5);

  const categories = getAllCategories();

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'HowTo',
    name: fm.title,
    description: fm.meta_description,
    datePublished: fm.published_at,
    author: { '@type': 'Organization', name: '비트소닉' },
  };

  const breadcrumbLd = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: '홈', item: 'https://bitsonic.co.kr' },
      { '@type': 'ListItem', position: 2, name: '거래소별 가이드', item: 'https://bitsonic.co.kr/exchange' },
      ...(fm.exchange ? [{ '@type': 'ListItem', position: 3, name: exchangeKo, item: `https://bitsonic.co.kr/exchange/${fm.exchange}` }] : []),
      { '@type': 'ListItem', position: fm.exchange ? 4 : 3, name: fm.title, item: `https://bitsonic.co.kr/guide/${fm.slug}` },
    ],
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbLd) }} />

      <main className="max-w-4xl mx-auto py-10 px-4 sm:px-6 lg:px-8">
        {/* 브레드크럼 */}
        <nav className="text-sm text-gray-400 mb-6 flex flex-wrap gap-1">
          <Link href="/" className="hover:text-blue-600">홈</Link>
          <span>›</span>
          <Link href="/exchange" className="hover:text-blue-600">거래소별 가이드</Link>
          {fm.exchange && (
            <>
              <span>›</span>
              <Link href={`/exchange/${fm.exchange}`} className="hover:text-blue-600">{exchangeKo}</Link>
            </>
          )}
          <span>›</span>
          <span className="text-gray-600 line-clamp-1">{fm.title}</span>
        </nav>

        <div className="grid grid-cols-1 lg:grid-cols-[1fr_280px] gap-10">
          {/* 본문 */}
          <article className="bg-white rounded-xl shadow-sm border border-gray-100 p-8">
            <div className="flex flex-wrap gap-2 mb-4">
              {exchangeKo && (
                <span className="text-xs bg-blue-50 text-blue-600 px-2 py-1 rounded-full font-medium">{exchangeKo}</span>
              )}
              {categoryKo && (
                <span className="text-xs bg-gray-100 text-gray-600 px-2 py-1 rounded-full">{categoryKo}</span>
              )}
            </div>

            <h1 className="text-2xl md:text-3xl font-extrabold text-gray-900 leading-tight mb-3">
              {fm.title}
            </h1>

            <p className="text-sm text-gray-400 mb-6">
              {fm.published_at
                ? new Date(fm.published_at).toLocaleDateString('ko-KR', { year: 'numeric', month: 'long', day: 'numeric' })
                : ''}
            </p>

            {/* AdSense 상단 자리 */}
            <div className="bg-gray-100 rounded-lg h-24 flex items-center justify-center text-gray-400 text-sm mb-8">
              광고 영역
            </div>

            {/* 본문 */}
            <div
              className="prose prose-lg max-w-none text-gray-800 leading-relaxed"
              dangerouslySetInnerHTML={{ __html: body }}
            />

            {/* AdSense 하단 자리 */}
            <div className="bg-gray-100 rounded-lg h-24 flex items-center justify-center text-gray-400 text-sm mt-8">
              광고 영역
            </div>

            <div className="mt-8 pt-6 border-t border-gray-100 text-center">
              <Link
                href={fm.exchange ? `/exchange/${fm.exchange}` : '/exchange'}
                className="inline-block px-6 py-3 text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 rounded-md"
              >
                ← {exchangeKo || '거래소'} 가이드 목록
              </Link>
            </div>
          </article>

          {/* 사이드바 */}
          <aside className="space-y-6">
            {related.length > 0 && (
              <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-5">
                <h2 className="font-bold text-gray-900 mb-4 border-b pb-2">📖 관련 가이드</h2>
                <ul className="space-y-3">
                  {related.map((r) => (
                    <li key={r.frontmatter.slug}>
                      <Link
                        href={`/guide/${r.frontmatter.slug}`}
                        className="text-sm text-gray-700 hover:text-blue-600 hover:underline line-clamp-2"
                      >
                        {r.frontmatter.title}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            <div className="bg-blue-50 rounded-xl border border-blue-100 p-5">
              <h2 className="font-bold text-gray-900 mb-3">🔍 주제별 탐색</h2>
              <div className="flex flex-wrap gap-2">
                {categories.map((cat) => (
                  <Link
                    key={cat.id}
                    href={`/topic/${cat.id}`}
                    className="text-xs bg-white text-blue-600 border border-blue-200 px-2 py-1 rounded-full hover:bg-blue-600 hover:text-white transition-colors"
                  >
                    {cat.name}
                  </Link>
                ))}
              </div>
            </div>
          </aside>
        </div>
      </main>
    </div>
  );
}
