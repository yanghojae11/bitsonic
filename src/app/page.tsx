// src/app/page.tsx
import Link from 'next/link';
import { getAllGuides, getAllExchanges, getAllCategories } from '@/lib/content';

export default function Home() {
  const guides = getAllGuides();
  const exchanges = getAllExchanges();
  const categories = getAllCategories();
  const latestGuides = guides.slice(0, 6);

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Hero */}
      <section className="bg-white border-b border-gray-200 py-14 px-4">
        <div className="max-w-4xl mx-auto text-center">
          <h1 className="text-3xl md:text-4xl font-extrabold text-gray-900 mb-4">
            코인 거래소 문제, 바로 해결하세요
          </h1>
          <p className="text-lg text-gray-500 mb-8">
            업비트·빗썸·바이낸스 등 거래소별 출금, 입금, 트래블룰, 수수료 가이드
          </p>
          <div className="flex flex-wrap justify-center gap-3">
            {categories.slice(0, 5).map((cat) => (
              <Link
                key={cat.id}
                href={`/topic/${cat.id}`}
                className="px-4 py-2 bg-blue-50 text-blue-700 rounded-full text-sm font-medium hover:bg-blue-100 transition-colors"
              >
                {cat.emoji} {cat.name}
              </Link>
            ))}
          </div>
        </div>
      </section>

      <div className="max-w-5xl mx-auto py-12 px-4 sm:px-6 lg:px-8 space-y-14">
        {/* 거래소별 가이드 */}
        <section>
          <h2 className="text-xl font-bold text-gray-900 mb-6">🏦 거래소별 가이드</h2>
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-3">
            {exchanges.map((ex) => (
              <Link
                key={ex.name}
                href={`/exchange/${ex.name}`}
                className="bg-white border border-gray-100 rounded-xl p-4 text-center hover:shadow-md hover:border-blue-200 transition-all"
              >
                <p className="font-semibold text-gray-800 text-sm">{ex.name_ko}</p>
                <p className="text-xs text-gray-400 mt-1">{ex.name}</p>
              </Link>
            ))}
          </div>
        </section>

        {/* 주제별 탐색 */}
        <section>
          <h2 className="text-xl font-bold text-gray-900 mb-6">🔍 주제별 탐색</h2>
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-3">
            {categories.map((cat) => (
              <Link
                key={cat.id}
                href={`/topic/${cat.id}`}
                className="bg-white border border-gray-100 rounded-xl p-4 text-center hover:shadow-md hover:border-blue-200 transition-all"
              >
                <p className="text-2xl mb-1">{cat.emoji}</p>
                <p className="font-medium text-gray-800 text-sm">{cat.name}</p>
              </Link>
            ))}
          </div>
        </section>

        {/* 최신 가이드 */}
        {latestGuides.length > 0 && (
          <section>
            <h2 className="text-xl font-bold text-gray-900 mb-6">📖 최신 가이드</h2>
            <div className="space-y-3">
              {latestGuides.map((guide) => (
                <Link
                  key={guide.frontmatter.slug}
                  href={`/guide/${guide.frontmatter.slug}`}
                  className="block bg-white rounded-xl border border-gray-100 shadow-sm p-5 hover:shadow-md hover:border-blue-200 transition-all"
                >
                  <p className="text-xs text-blue-600 font-medium mb-1">
                    {guide.frontmatter.exchange} · {guide.frontmatter.category}
                  </p>
                  <h3 className="font-semibold text-gray-900 mb-1">{guide.frontmatter.title}</h3>
                  {guide.frontmatter.meta_description && (
                    <p className="text-sm text-gray-500 line-clamp-2">{guide.frontmatter.meta_description}</p>
                  )}
                </Link>
              ))}
            </div>
          </section>
        )}
      </div>
    </div>
  );
}
