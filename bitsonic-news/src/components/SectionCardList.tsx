import Image from 'next/image';

type Card = {
  title: string;
  summary: string;
  image: string;
  url: string;
  tag?: string;
};

type SectionCardListProps = {
  cards: Card[];
};

export default function SectionCardList({ cards }: SectionCardListProps) {
  if (!cards?.length) return null;

  return (
    <section className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
      {cards.map((card, idx) => (
        <a
          key={idx}
          href={card.url}
          className="group bg-white rounded-xl shadow-sm p-4 flex flex-col gap-3 hover:shadow-md transition"
        >
          {/* ── 썸네일 + 태그 ───────────────────────────── */}
          <div className="flex items-center gap-3">
            {/* 썸네일 */}
            <div className="w-20 h-14 relative flex-shrink-0">
              <Image
                src={card.image}
                alt={card.title}
                fill
                sizes="80px"
                className="object-cover rounded-md"
              />
            </div>

            {/* 태그 */}
            {card.tag && (
              <span
                className={`text-xs px-2 py-0.5 rounded-full font-semibold ${
                  card.tag === 'ONLY'
                    ? 'bg-indigo-100 text-indigo-600'
                    : card.tag === 'PICK'
                    ? 'bg-pink-100 text-pink-600'
                    : 'bg-gray-200 text-gray-600'
                }`}
              >
                {card.tag}
              </span>
            )}
          </div>

          {/* ── 제목 & 요약 ───────────────────────────── */}
          <h4 className="text-sm font-bold text-gray-900 mb-1 group-hover:text-blue-600 line-clamp-2">
            {card.title}
          </h4>
          <p className="text-xs text-gray-600 line-clamp-2">{card.summary}</p>
        </a>
      ))}
    </section>
  );
}
