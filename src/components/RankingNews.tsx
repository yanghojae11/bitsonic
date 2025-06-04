'use client';

import Link from 'next/link';

type RankingItem = {
  title: string;
  rank: number;
  thumbnail: string | null;
  url: string;
};

type RankingNewsProps = {
  ranking: RankingItem[];
};

export default function RankingNews({ ranking }: RankingNewsProps) {
  if (!ranking?.length) return null;

  return (
    <section className="bg-white rounded-xl shadow-sm p-5">
      <h3 className="text-lg font-bold text-gray-900 pb-3 border-b border-gray-200">
        📈 랭킹 뉴스
      </h3>

      <ol className="mt-4 space-y-3">
        {ranking.map((item) => (
          <li
            key={item.url}
            className="flex items-center gap-3 group hover:bg-gray-50 px-2 py-2 rounded-md transition"
          >
            {/* 랭킹 숫자 */}
            <span
              className={`text-lg font-bold min-w-[24px] text-center ${
                item.rank <= 3 ? 'text-primary' : 'text-gray-400'
              }`}
            >
              {item.rank}
            </span>

            {/* 썸네일 */}
            <div className="w-16 h-12 rounded-md overflow-hidden flex-shrink-0 bg-gray-100">
              {item.thumbnail ? (
                <img
                  src={item.thumbnail}
                  alt={item.title}
                  className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                />
              ) : (
                <div className="w-full h-full flex items-center justify-center text-xs text-gray-400">
                  N/A
                </div>
              )}
            </div>

            {/* 제목 */}
            <div className="flex-1 min-w-0">
              <Link
                href={item.url}
                className="block text-sm font-medium text-gray-800 truncate group-hover:text-primary group-hover:underline"
                title={item.title}
              >
                {item.title}
              </Link>
            </div>
          </li>
        ))}
      </ol>
    </section>
  );
}
