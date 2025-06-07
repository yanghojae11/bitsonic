'use client';

import React, { useState } from 'react'; // useState 훅 임포트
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

// 초기 표시 랭킹 항목 개수
const INITIAL_RANK_COUNT = 7; // 기존 랭킹뉴스 표시 개수
// '더 보기' 클릭 시 추가할 랭킹 항목 개수
const RANK_TO_LOAD = 5;

export default function RankingNews({ ranking }: RankingNewsProps) {
  // 현재 표시할 랭킹 항목 개수를 관리하는 상태
  const [displayCount, setDisplayCount] = useState(INITIAL_RANK_COUNT);

  if (!ranking?.length) {
    return (
      <div className="p-4 text-center text-gray-500">
        랭킹 뉴스 데이터를 불러올 수 없습니다.
      </div>
    );
  }

  // 현재 표시할 랭킹 항목들
  const rankingToDisplay = ranking.slice(0, displayCount);
  // '더 보기' 버튼 표시 여부
  const hasMore = displayCount < ranking.length;

  const handleLoadMore = () => {
    setDisplayCount(prevCount => Math.min(prevCount + RANK_TO_LOAD, ranking.length));
  };

  return (
    <section className="bg-white rounded-xl shadow-sm p-5">
      {/* 랭킹 뉴스 제목을 제거했습니다. page.tsx에서 이미 렌더링하고 있습니다. */}

      <ol className="mt-4 space-y-3">
        {rankingToDisplay.map((item) => (
          <li
            key={item.url}
            className="flex items-center gap-3 group hover:bg-gray-50 px-2 py-2 rounded-md transition"
          >
            {/* 랭킹 숫자 */}
            <span
              className={`text-lg font-bold min-w-[24px] text-center ${
                item.rank <= 3 ? 'text-blue-600' : 'text-gray-400' // 'text-primary' 대신 구체적인 Tailwind 색상 사용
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
                className="block text-sm font-medium text-gray-800 truncate group-hover:text-blue-700 group-hover:underline transition-colors" // 'text-primary' 대신 구체적인 Tailwind 색상 사용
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
