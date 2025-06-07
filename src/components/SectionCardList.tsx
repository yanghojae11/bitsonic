    import React from 'react';
    import Image from 'next/image';
    import Link from 'next/link';

    interface CardItem {
      title: string;
      summary: string;
      image: string; // page.tsx에서 이미 string으로 처리되므로 | null 제거
      url: string;
      tag?: string;
    }

    interface SectionCardListProps {
      cards: CardItem[];
    }

    const SectionCardList: React.FC<SectionCardListProps> = ({ cards }) => {
      if (!cards || cards.length === 0) {
        return (
          <div className="bg-white p-6 rounded-xl shadow-sm text-center text-gray-500">
            표시할 기사가 없습니다.
          </div>
        );
      }

      return (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {cards.map((card, index) => (
            <Link key={card.url || index} href={card.url} className="block group">
              <div className="bg-white rounded-xl shadow-sm hover:shadow-md transition-shadow overflow-hidden">
                
                {/* 이미지 */}
                <div className="relative w-full aspect-[16/9]">
                  {card.image.startsWith('/placeholder-') ? ( // 플레이스홀더 이미지일 경우
                    <img
                      src={card.image}
                      alt={card.title}
                      className="absolute inset-0 w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                    />
                  ) : ( // Supabase 등 외부 URL 이미지일 경우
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
      );
    };

    export default SectionCardList;
    