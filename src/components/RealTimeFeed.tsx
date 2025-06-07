    import React from 'react';
    import Image from 'next/image';
    import Link from 'next/link';

    interface FeedItem {
      slug: string;
      title: string;
      created_at: string;
      image_url: string | null;
      source: string | null;
    }

    interface RealTimeFeedProps {
      feed: FeedItem[];
    }

    const RealTimeFeed: React.FC<RealTimeFeedProps> = ({ feed }) => {
      if (!feed || feed.length === 0) {
        return (
          <div className="bg-white p-6 rounded-xl shadow-sm text-center text-gray-500">
            실시간 피드 기사가 없습니다.
          </div>
        );
      }

      return (
        <section className="space-y-4">
          {feed
            .filter((item) => !!item.slug)
            .map((item) => (
              <Link
                key={`${item.slug}-${item.created_at}`}
                href={`/article/${item.slug}`}
                className="block group"
              >
                <div className="flex items-start gap-4 p-3 rounded-lg hover:bg-gray-50 transition">
                  {/* 썸네일 */}
                  {item.image_url && (
                    <div className="w-24 h-20 flex-shrink-0 relative rounded-md overflow-hidden bg-gray-100">
                      {item.image_url.startsWith('/placeholder-') ? ( // 플레이스홀더 이미지일 경우
                        <img
                          src={item.image_url}
                          alt={item.title}
                          className="absolute inset-0 w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                        />
                      ) : ( // Supabase 등 외부 URL 이미지일 경우
                        <Image
                          src={item.image_url}
                          alt={item.title}
                          fill
                          className="object-cover transition-transform duration-300 group-hover:scale-105"
                        />
                      )}
                    </div>
                  )}

                  {/* 텍스트 */}
                  <div className="flex flex-col justify-center flex-grow">
                    <h3 className="text-sm md:text-base font-semibold text-gray-800 group-hover:text-blue-600 transition-colors line-clamp-2">
                      {item.title}
                    </h3>

                    <p className="text-xs text-gray-500 mt-1">
                      {item.source && <span className="font-medium">{item.source}</span>}
                      {item.source && item.created_at && <span className="mx-1">·</span>}
                      {item.created_at && (
                        <span>
                          {new Date(item.created_at).toLocaleDateString('ko-KR', {
                            month: 'short',
                            day: 'numeric',
                          })}
                        </span>
                      )}
                    </p>
                  </div>
                </div>
              </Link>
            ))}
        </section>
      );
    };

    export default RealTimeFeed;
    