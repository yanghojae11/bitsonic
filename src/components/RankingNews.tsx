'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';

export type RankingItem = {
  title: string;
  rank: number;
  thumbnail: string | null;
  url: string;
};

type RankingNewsProps = {
  ranking: RankingItem[];
};

const INITIAL_RANK_COUNT = 7;
const RANK_TO_LOAD = 5;

export default function RankingNews({ ranking }: RankingNewsProps) {
  const [displayCount, setDisplayCount] = useState(INITIAL_RANK_COUNT);

  if (!ranking?.length) {
    return (
      <div className="p-4 text-center text-gray-500">
        랭킹 뉴스 데이터를 불러올 수 없습니다.
      </div>
    );
  }

  const rankingToDisplay = ranking.slice(0, displayCount);
  const hasMore = displayCount < ranking.length;

  const handleLoadMore = () => {
    setDisplayCount((prev) => Math.min(prev + RANK_TO_LOAD, ranking.length));
  };

  return (
    <section className="bg-white rounded-xl shadow-sm p-5">
      <ol className="mt-4 space-y-3">
        {rankingToDisplay.map((item) => (
          <li
            key={item.url}
            className="flex items-center gap-3 group hover:bg-gray-50 px-2 py-2 rounded-md transition"
          >
            <span
              className={`text-lg font-bold min-w-[24px] text-center ${
                item.rank <= 3 ? 'text-blue-600' : 'text-gray-400'
              }`}
            >
              {item.rank}
            </span>

            <div className="relative w-16 h-12 rounded-md overflow-hidden flex-shrink-0 bg-gray-100">
              {item.thumbnail ? (
                <Image
                  src={item.thumbnail}
                  alt={item.title}
                  fill
                  className="object-cover group-hover:scale-105 transition-transform duration-300"
                  sizes="64px"
                  priority={item.rank <= 3}
                />
              ) : (
                <div className="w-full h-full flex items-center justify-center text-xs text-gray-400">
                  N/A
                </div>
              )}
            </div>

            <div className="flex-1 min-w-0">
              <Link
                href={item.url}
                className="block text-sm font-medium text-gray-800 truncate group-hover:text-blue-700 group-hover:underline transition-colors"
                title={item.title}
              >
                {item.title}
              </Link>
            </div>
          </li>
        ))}
      </ol>

      {hasMore && (
        <div className="text-center mt-8">
          <button
            onClick={handleLoadMore}
            className="bg-blue-600 hover:bg-blue-700 text-white font-bold py-2 px-6 rounded-full shadow-lg transition-colors duration-300"
          >
            더 많은 랭킹 보기 →
          </button>
        </div>
      )}
    </section>
  );
}
