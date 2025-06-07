'use client'; // 클라이언트 컴포넌트로 지정

import React, { useState } from 'react'; // useState 훅 임포트
import Image from 'next/image';
import Link from 'next/link';
import type { StaticImageData } from 'next/image';

interface CardItem {
  title: string;
  summary: string;
  image: string | StaticImageData;
  url: string;
  tag?: string;
}

interface SectionCardListProps {
  cards: CardItem[];
}

// 초기 표시 카드 개수
const INITIAL_CARD_COUNT = 6;
// '더 보기' 클릭 시 추가할 카드 개수
const CARDS_TO_LOAD = 3;

const SectionCardList: React.FC<SectionCardListProps> = ({ cards }) => {
  // 현재 표시할 카드 개수를 관리하는 상태
  const [displayCount, setDisplayCount] = useState(INITIAL_CARD_COUNT);

  if (!cards || cards.length === 0) {
    return (
      <div className="bg-white p-6 rounded-xl shadow-sm text-center text-gray-500">
        표시할 기사가 없습니다.
      </div>
    );
  }

  // 현재 표시할 카드들
  const cardsToDisplay = cards.slice(0, displayCount);
  // '더 보기' 버튼 표시 여부 (표시할 카드가 전체 카드보다 적을 경우)
  const hasMore = displayCount < cards.length;

  const handleLoadMore = () => {
    setDisplayCount(prevCount => Math.min(prevCount + CARDS_TO_LOAD, cards.length));
  };

  return (
    <div>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {cardsToDisplay.map((card, index) => (
          <Link key={card.url || index} href={card.url} className="block group">
            <div className="bg-white rounded-xl shadow-sm hover:shadow-md transition-shadow overflow-hidden">
              
              {/* 이미지 */}
              <div className="relative w-full aspect-[16/9]">
                {typeof card.image === 'string' && card.image.startsWith('/placeholder-') ? (
                  <img
                    src={card.image}
                    alt={card.title}
                    className="absolute inset-0 w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                  />
                ) : (
                  <Image
                    src={card.image}
                    alt={card.title}
                    fill
                    className="object-cover transition-transform duration-300 group-hover:scale-105"
                    sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
                  />
                )}
              </div>

              {/* 텍스트 영역 */}
              <div className="p-4">
                {card.tag && (
                  <span className="inline-block bg-blue-100 text-blue-800 text-xs font-medium px-2.5 py-0.5 rounded-full mb-2">
                    {card.tag}
                  </span>
                )}
                <h3 className="text-base font-semibold text-gray-900 group-hover:text-blue-600 transition-colors line-clamp-2 mb-1.5">
                  {card.title}
                </h3>
                <p className="text-sm text-gray-600 line-clamp-3">
                  {card.summary}
                </p>
              </div>

            </div>
          </Link>
        ))}
      </div>

      {hasMore && (
        <div className="text-center mt-8">
          <button
            onClick={handleLoadMore}
            className="bg-blue-600 hover:bg-blue-700 text-white font-bold py-2 px-6 rounded-full shadow-lg transition-colors duration-300"
          >
            더 많은 기사 보기 →
          </button>
        </div>
      )}
    </div>
  );
};

export default SectionCardList;
