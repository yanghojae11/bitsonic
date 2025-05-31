import Image from 'next/image';

type FeedItem = {
  title: string;
  timestamp: string;
  summary: string;
  tag?: string;
  url: string;
  thumbnail: string;
  time: string;
};

type RealTimeFeedProps = {
  feed: FeedItem[];
};

export default function RealTimeFeed({ feed }: RealTimeFeedProps) {
  if (!feed?.length) return null;

  return (
    <section className="bg-white rounded-xl shadow-sm p-4">
      <h3 className="text-base font-bold mb-4 text-gray-700">🕒 실시간 뉴스 피드</h3>

      <ul className="space-y-4">
        {feed.map((item, idx) => (
          <li key={idx} className="flex items-start gap-4">
            {/* 썸네일 */}
            <div className="w-20 h-14 relative flex-shrink-0">
              <Image
                src={item.thumbnail}
                alt={item.title}
                fill
                sizes="80px"
                className="object-cover rounded-md"
              />
            </div>

            {/* 본문 */}
            <div className="flex-1">
              <div className="flex items-center gap-2 mb-1">
                <a
                  href={item.url}
                  className="font-semibold text-gray-900 hover:text-blue-600 line-clamp-2"
                >
                  {item.title}
                </a>
                {item.tag && (
                  <span className="ml-1 text-xs px-2 py-0.5 bg-blue-500 text-white rounded-full font-bold">
                    {item.tag}
                  </span>
                )}
              </div>

              <p className="text-xs text-gray-600 mb-1 line-clamp-2">
                {item.summary}
              </p>
              <span className="text-[11px] text-gray-400">{item.time}</span>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}
