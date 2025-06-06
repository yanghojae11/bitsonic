import React from 'react';
import Link from 'next/link';

interface TrendItem {
  name: string;
  score: number; // page.tsx의 TrendItem 정의와 일치시킴
  url?: string;
  change?: string;
}

interface KeywordTrendsProps {
  trends: TrendItem[];
}

const KeywordTrends: React.FC<KeywordTrendsProps> = ({ trends }) => {
  if (!trends || trends.length === 0) {
    return (
      <div className="bg-white p-6 rounded-xl shadow-sm text-center text-gray-500">
        인기 키워드가 없습니다.
      </div>
    );
  }

  return (
    <section className="bg-white rounded-xl shadow-sm p-5">
      {/* 이전에 중복되었던 <h3> 태그를 제거했습니다. */}
      {/* <h2>인기 키워드</h2> 제목은 page.tsx에서 이미 렌더링되고 있습니다. */}

      <div className="flex flex-wrap gap-2.5">
        {trends.map((item, idx) => (
          <Link
            key={item.url || item.name || idx}
            href={item.url || `/search?keyword=${encodeURIComponent(item.name)}`}
            className="inline-flex items-center px-3 py-1.5 rounded-full bg-blue-50 text-blue-700 text-sm font-medium hover:bg-blue-100 transition-colors"
          >
            <span>{item.name}</span>
            {item.change && (
              <span
                className={`ml-2 text-xs font-semibold ${
                  item.change.startsWith('+') ? 'text-green-600' : 'text-red-600'
                }`}
              >
                {item.change}
              </span>
            )}
            {/* 수치 출력 원할 시 아래 주석 해제 (score로 변경) */}
            <span className="ml-2 text-xs text-gray-500">({item.score})</span>
          </Link>
        ))}
      </div>
    </section>
  );
};

export default KeywordTrends;