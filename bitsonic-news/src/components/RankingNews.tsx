import Image from 'next/image';

type RankingItem = {
  title: string;
  rank: number;
  thumbnail: string;
  url: string;
};

type RankingNewsProps = {
  ranking: RankingItem[];
};

export default function RankingNews({ ranking }: RankingNewsProps) {
  if (!ranking?.length) return null;

  return (
    <section className="bg-white rounded-xl shadow-sm p-4">
      <h3 className="text-base font-bold mb-3 text-gray-700">🔥 랭킹 뉴스</h3>

      <ol className="space-y-2">
        {ranking.map((item, idx) => (
          <li key={idx} className="flex items-start gap-3">
            <span className="text-lg font-bold text-gray-400 min-w-[18px] text-right">
              {idx + 1}
            </span>

            {/* 썸네일 */}
            <div className="w-14 h-10 relative flex-shrink-0">
              <Image
                src={item.thumbnail}
                alt={item.title}
                fill                               /* 부모 div 채우기 */
                sizes="56px"                       /* 고정 크기 */
                className="object-cover rounded-md"
              />
            </div>

            {/* 제목 */}
            <a
              href={item.url}
              className="flex-1 text-xs text-gray-800 hover:text-blue-600 leading-tight font-medium truncate"
              title={item.title}
            >
              {item.title}
            </a>
          </li>
        ))}
      </ol>
    </section>
  );
}
