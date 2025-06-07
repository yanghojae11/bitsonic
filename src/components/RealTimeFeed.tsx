'use client'; // 클라이언트 컴포넌트로 지정

import React, { useState } from 'react'; // useState 훅 임포트
import Link from 'next/link';
import Image from 'next/image'; // next/image 임포트

interface FeedItem {
  title: string;
  timestamp: string;
  summary: string;
  tag: string | null;
  url: string;
  image_url: string | null;
  slug: string;
  created_at: string;
  source: string | null;
}

interface RealTimeFeedProps {
  feed: FeedItem[];
}

// 초기 표시 피드 항목 개수
const INITIAL_FEED_COUNT = 5;
// '더 보기' 클릭 시 추가할 피드 항목 개수
const FEED_TO_LOAD = 5;

const RealTimeFeed: React.FC<RealTimeFeedProps> = ({ feed }) => {
  // 현재 표시할 피드 항목 개수를 관리하는 상태
  const [displayCount, setDisplayCount] = useState(INITIAL_FEED_COUNT);

  if (!feed || feed.length === 0) {
    return (
      <div className="p-4 text-center text-gray-500">
        실시간 피드 데이터를 불러올 수 없습니다.
      </div>
    );
  }

  // 현재 표시할 피드 항목들
  const feedToDisplay = feed.slice(0, displayCount);
  // '더 보기' 버튼 표시 여부
  const hasMore = displayCount < feed.length;

  const handleLoadMore = () => {
    setDisplayCount(prevCount => Math.min(prevCount + FEED_TO_LOAD, feed.length));
  };

  return (
    <div>
      <ul className="space-y-4">
        {feedToDisplay.map((item, index) => (
          <li key={item.slug || index} className="flex items-start p-4 bg-gray-50 rounded-lg shadow-sm hover:shadow-md transition-shadow">
            {item.image_url && (
              <div className="relative w-20 h-20 flex-shrink-0 mr-4 rounded-md overflow-hidden">
                <Image
                  src={item.image_url}
                  alt={item.title}
                  fill
                  className="object-cover"
                  sizes="80px"
                />
              </div>
            )}
            <div className="flex-grow">
              <span className="text-xs font-medium text-gray-500">
                {new Date(item.timestamp).toLocaleTimeString('ko-KR', { hour: '2-digit', minute: '2-digit' })}
              </span>
              <h3 className="text-base font-semibold text-gray-900 mt-1 line-clamp-2">
                <Link href={item.url} className="hover:underline">
                  {item.title}
                </Link>
              </h3>
              {item.summary && (
                <p className="text-sm text-gray-600 line-clamp-2 mt-1">
                  {item.summary}
                </p>
              )}
              {item.tag && (
                <span className="inline-block bg-blue-100 text-blue-800 text-xs font-medium px-2 py-0.5 rounded-full mt-2">
                  {item.tag}
                </span>
              )}
            </div>
          </li>
        ))}
      </ul>

      {hasMore && (
        <div className="text-center mt-8">
          <button
            onClick={handleLoadMore}
            className="bg-blue-600 hover:bg-blue-700 text-white font-bold py-2 px-6 rounded-full shadow-lg transition-colors duration-300"
          >
            더 많은 피드 보기 →
          </button>
        </div>
      )}
    </div>
  );
};

export default RealTimeFeed;
