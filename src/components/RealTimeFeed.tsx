'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';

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

const INITIAL_FEED_COUNT = 5;
const FEED_TO_LOAD = 5;

const RealTimeFeed: React.FC<RealTimeFeedProps> = ({ feed }) => {
  const [displayCount, setDisplayCount] = useState(INITIAL_FEED_COUNT);

  if (!feed || feed.length === 0) {
    return (
      <div className="p-4 text-center text-gray-500">
        실시간 피드 데이터를 불러올 수 없습니다.
      </div>
    );
  }

  const feedToDisplay = feed.slice(0, displayCount);
  const hasMore = displayCount < feed.length;

  const handleLoadMore = () => {
    setDisplayCount((prev) => Math.min(prev + FEED_TO_LOAD, feed.length));
  };

  return (
    <section className="bg-white rounded-xl shadow-md p-4 sm:p-6">
      <h2 className="text-lg font-bold text-gray-900 mb-4 border-b pb-2">
        🔥 실시간 피드
      </h2>

      <ul className="space-y-4">
        {feedToDisplay.map((item, index) => (
          <li
            key={item.slug || index}
            className="flex flex-col sm:flex-row items-start bg-gray-50 rounded-lg shadow-sm hover:shadow-md transition-shadow p-4"
          >
            {item.image_url && (
              <div className="relative w-full sm:w-24 h-40 sm:h-24 mb-4 sm:mb-0 sm:mr-4 rounded-md overflow-hidden">
                <Image
                  src={item.image_url}
                  alt={item.title}
                  fill
                  className="object-cover"
                  sizes="(max-width: 640px) 100vw, 96px"
                  priority={index === 0}
                />
              </div>
            )}
            <div className="flex-grow">
              <span className="text-xs font-medium text-gray-500 block mb-1">
                {new Date(item.timestamp).toLocaleTimeString('ko-KR', {
                  hour: '2-digit',
                  minute: '2-digit',
                })}
              </span>
              <h3 className="text-base font-semibold text-gray-900 line-clamp-2">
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
        <div className="text-center mt-6">
          <button
            onClick={handleLoadMore}
            className="bg-blue-600 hover:bg-blue-700 text-white font-semibold py-2 px-6 rounded-full shadow transition-colors duration-300"
          >
            더 많은 피드 보기 →
          </button>
        </div>
      )}
    </section>
  );
};

export default RealTimeFeed;
