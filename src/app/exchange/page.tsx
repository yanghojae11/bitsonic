// src/app/exchange/page.tsx
import type { Metadata } from 'next';
import Link from 'next/link';

export const metadata: Metadata = {
  title: '거래소별 가이드 | 비트소닉',
  description: '업비트, 빗썸, 바이낸스, 바이비트 등 국내외 암호화폐 거래소별 문제해결 가이드 모음',
  alternates: { canonical: 'https://bitsonic.co.kr/exchange' },
};

const EXCHANGES = [
  { name: 'upbit', name_ko: '업비트', desc: '국내 1위 거래소 출금·입금·트래블룰 가이드', color: 'bg-blue-500' },
  { name: 'bithumb', name_ko: '빗썸', desc: '빗썸 거래소 사용법 및 오류 해결', color: 'bg-orange-500' },
  { name: 'coinone', name_ko: '코인원', desc: '코인원 입출금·KYC·수수료 안내', color: 'bg-indigo-500' },
  { name: 'binance', name_ko: '바이낸스', desc: '바이낸스 한국어 가이드 및 출금 방법', color: 'bg-yellow-500' },
  { name: 'bybit', name_ko: '바이비트', desc: '바이비트 가입부터 출금까지 완전 정복', color: 'bg-orange-400' },
  { name: 'gopax', name_ko: '고팍스', desc: '고팍스 거래소 이용 안내', color: 'bg-green-500' },
  { name: 'korbit', name_ko: '코빗', desc: '코빗 사용법 및 문제해결', color: 'bg-purple-500' },
  { name: 'okx', name_ko: 'OKX', desc: 'OKX 한국어 가이드', color: 'bg-sky-500' },
];

export default function ExchangeListPage() {
  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-5xl mx-auto py-12 px-4 sm:px-6 lg:px-8">
        <h1 className="text-3xl font-extrabold text-gray-900 mb-2">🏦 거래소별 가이드</h1>
        <p className="text-gray-500 mb-10">원하는 거래소를 선택해 문제해결 가이드를 찾아보세요.</p>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {EXCHANGES.map((ex) => (
            <Link
              key={ex.name}
              href={`/exchange/${ex.name}`}
              className="bg-white rounded-xl shadow-sm border border-gray-100 p-6 hover:shadow-md hover:border-blue-200 transition-all flex items-start gap-4"
            >
              <div className={`w-12 h-12 ${ex.color} rounded-full flex-shrink-0 flex items-center justify-center text-white font-bold text-lg`}>
                {ex.name_ko[0]}
              </div>
              <div>
                <p className="font-bold text-gray-900">{ex.name_ko}</p>
                <p className="text-sm text-gray-500 mt-1">{ex.desc}</p>
              </div>
            </Link>
          ))}
        </div>
      </div>
    </div>
  );
}
