// src/app/exchange/[name]/page.tsx
import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import {
  getGuidesByExchange,
  getExchangeByName,
  getAllExchanges,
  getAllCategories,
} from '@/lib/content';

interface Props {
  params: { name: string };
}

export function generateStaticParams() {
  return getAllExchanges().map((e) => ({ name: e.name }));
}

export function generateMetadata({ params }: Props): Metadata {
  const exchange = getExchangeByName(params.name);
  if (!exchange) return { title: '거래소를 찾을 수 없습니다' };
  return {
    title: `${exchange.name_ko} 가이드 모음 | 비트소닉`,
    description: `${exchange.name_ko} 출금, 입금, 트래블룰, 수수료 등 문제해결 방법을 총정리했습니다.`,
    alternates: { canonical: `https://bitsonic.co.kr/exchange/${params.name}` },
  };
}

const CATEGORY_KO: Record<string, string> = {
  withdrawal: '출금', deposit: '입금', 'travel-rule': '트래블룰',
  fee: '수수료', kyc: '본인인증', tax: '세금', trading: '거래',
  security: '보안', account: '계정', general: '일반',
};

export default function ExchangePage({ params }: Props) {
  const exchange = getExchangeByName(params.name);
  if (!exchange) notFound();

  const guides = getGuidesByExchange(params.name);
  const categories = getAllCategories();

  const faqSchema = guides.length > 0
    ? {
        '@context': 'https://schema.org',
        '@type': 'FAQPage',
        mainEntity: guides.slice(0, 10).map((g) => ({
          '@type': 'Question',
          name: g.frontmatter.title,
          acceptedAnswer: {
            '@type': 'Answer',
            text: g.frontmatter.meta_description || g.frontmatter.title,
          },
        })),
      }
    : null;

  return (
    <div className="min-h-screen bg-gray-50">
      {faqSchema && (
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqSchema) }} />
      )}
      <div className="max-w-4xl mx-auto py-12 px-4 sm:px-6 lg:px-8">
        {/* 브레드크럼 */}
        <nav className="text-sm text-gray-400 mb-6">
          <Link href="/" className="hover:text-blue-600">홈</Link>
          <span className="mx-2">›</span>
          <Link href="/exchange" className="hover:text-blue-600">거래소별 가이드</Link>
          <span className="mx-2">›</span>
          <span className="text-gray-700">{exchange.name_ko}</span>
        </nav>

        <h1 className="text-3xl font-extrabold text-gray-900 mb-2">{exchange.name_ko} 가이드</h1>
        <p className="text-gray-500 mb-10">
          {exchange.name_ko} 거래소 문제해결 가이드 모음 — 출금, 입금, 트래블룰, 수수료 등
        </p>

        {/* 카테고리 필터 */}
        {guides.length > 0 && (
          <div className="flex flex-wrap gap-2 mb-8">
            {categories.map((cat) => {
              const count = guides.filter(g => g.frontmatter.category === cat.id).length;
              if (count === 0) return null;
              return (
                <span key={cat.id} className="text-xs bg-white border border-gray-200 text-gray-600 px-3 py-1 rounded-full">
                  {cat.emoji} {cat.name} ({count})
                </span>
              );
            })}
          </div>
        )}

        {guides.length > 0 ? (
          <div className="space-y-4">
            {guides.map((guide) => (
              <Link
                key={guide.frontmatter.slug}
                href={`/guide/${guide.frontmatter.slug}`}
                className="block bg-white rounded-xl border border-gray-100 shadow-sm p-5 hover:shadow-md hover:border-blue-200 transition-all"
              >
                <p className="text-xs text-blue-600 font-medium mb-1 uppercase">
                  {CATEGORY_KO[guide.frontmatter.category] || guide.frontmatter.category}
                </p>
                <h2 className="font-semibold text-gray-900 text-base mb-1">{guide.frontmatter.title}</h2>
                {guide.frontmatter.meta_description && (
                  <p className="text-sm text-gray-500 line-clamp-2">{guide.frontmatter.meta_description}</p>
                )}
                <p className="text-xs text-gray-400 mt-2">
                  {guide.frontmatter.published_at
                    ? new Date(guide.frontmatter.published_at).toLocaleDateString('ko-KR')
                    : ''}
                </p>
              </Link>
            ))}
          </div>
        ) : (
          <div className="bg-white rounded-xl border border-gray-100 p-12 text-center text-gray-400">
            <p className="text-4xl mb-4">🚧</p>
            <p className="font-medium">{exchange.name_ko} 가이드를 준비 중입니다.</p>
            <p className="text-sm mt-2">곧 다양한 문제해결 가이드가 올라올 예정입니다.</p>
          </div>
        )}
      </div>
    </div>
  );
}
