type TrendItem = {
  name: string;
  count: number;
};

type KeywordTrendsProps = {
  trends: TrendItem[];
};

export default function KeywordTrends({ trends }: KeywordTrendsProps) {
  if (!trends || trends.length === 0) return null;

  return (
    <section className="bg-white rounded-xl shadow-sm p-4">
      <h3 className="text-base font-bold mb-3 text-gray-700">🌐 실시간 키워드</h3>
      <div className="flex flex-wrap gap-2">
        {trends.map((item: TrendItem, idx: number) => (
          <a
            key={idx}
            href="#"
            className="inline-flex items-center px-2.5 py-1 rounded-full bg-gray-100 text-xs font-medium text-gray-700 hover:bg-blue-50 hover:text-blue-600 transition"
          >
            {item.name}
            <span className="ml-2 text-[10px] text-gray-400">{item.count}</span>
          </a>
        ))}
      </div>
    </section>
  );
}
