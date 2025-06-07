'use client';

import React, { useState } from 'react';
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

const INITIAL_CARD_COUNT = 6;
const CARDS_TO_LOAD = 3;

const SectionCardList: React.FC<SectionCardListProps> = ({ cards }) => {
  const [displayCount, setDisplayCount] = useState(INITIAL_CARD_COUNT);

  if (!cards || cards.length === 0) {
    return (
      <div className="bg-white p-6 rounded-xl shadow-sm text-center text-gray-500">
        표시할 기사가 없습니다.
      </div>
    );
  }

  const cardsToDisplay = cards.slice(0, displayCount);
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
                    sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
                    priority={index < 3}
                  />
                )}
              </div>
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
