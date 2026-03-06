// src/app/topic/[category]/page.tsx
import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import {
  getGuidesByCategory,
  getAllCategories,
  getAllExchanges,
} from '@/lib/content';

interface Props {
  params: { category: string };
}

export function generateStaticParams() {
  return getAllCategories().map((c) => ({ category: c.id }));
}

export function generateMetadata({ params }: Props): Metadata {
  const categories = getAllCategories();
  const cat = categories.find((c) => c.id === params.category);
  if (!cat) return { title: '주제를 찾을 수 없습니다' };
  return {
    title: `${cat.name} 가이드 모음 | 비트소닉`,
    description: `거래소 ${cat.name} 관련 문제해결 가이드 모음`,
    alternates: { canonical: `https://bitsonic.co.kr/topic/${params.category}` },
  };
}

const CATEGORY_DESC: Record<string, string> = {
  withdrawal: '거래소 출금이 안될 때 원인과 해결방법',
  deposit: '거래소 입금 지연, 미반영 문제 해결',
  'travel-rule': '거래소 간 트래블룰 적용 방법 총정리',
  fee: '거래소별 수수료 안내 및 절약 방법',
  kyc: '거래소 본인인증(KYC) 절차 가이드',
  account: '계정 생성, 탈퇴, 보안 설정 가이드',
  trading: '거래소 매수·매도·지정가 주문 방법',
  security: '거래소 보안 설정 및 해킹 예방 가이드',
  tax: '암호화폐 양도소득세 및 과세 안내',
  general: '거래소 이용 전반 안내',
};

export default function TopicPage({ params }: Props) {
  const categories = getAllCategories();
  const cat = categories.find((c) => c.id === params.category);
  if (!cat) notFound();

  const guides = getGuidesByCategory(params.category);
  const exchanges = getAllExchanges();
  const exchangeMap = Object.fromEntries(exchanges.map((e) => [e.name, e.name_ko]));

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
          <span className="text-gray-700">{cat.emoji} {cat.name}</span>
        </nav>

        <h1 className="text-3xl font-extrabold text-gray-900 mb-2">{cat.emoji} {cat.name} 가이드</h1>
        <p className="text-gray-500 mb-10">{CATEGORY_DESC[params.category] || `거래소 ${cat.name} 관련 가이드 모음`}</p>

        {guides.length > 0 ? (
          <div className="space-y-4">
            {guides.map((guide) => (
              <Link
                key={guide.frontmatter.slug}
                href={`/guide/${guide.frontmatter.slug}`}
                className="block bg-white rounded-xl border border-gray-100 shadow-sm p-5 hover:shadow-md hover:border-blue-200 transition-all"
              >
                {guide.frontmatter.exchange && (
                  <p className="text-xs text-blue-600 font-medium mb-1">
                    {exchangeMap[guide.frontmatter.exchange] || guide.frontmatter.exchange}
                  </p>
                )}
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
            <p className="font-medium">{cat.name} 가이드를 준비 중입니다.</p>
          </div>
        )}
      </div>
    </div>
  );
}
