import Image from 'next/image';

export default function EditorProfile() {
  return (
    <section className="bg-white rounded-xl shadow-sm p-4 flex flex-col items-center text-center">
      {/* 아바타 이미지 */}
      <Image
        src="/hero.jpg"                          /* 필요 시 실제 아바타 경로로 변경 */
        alt="Bitsonic Editor Avatar"
        width={96}
        height={96}
        className="w-24 h-24 rounded-full object-cover mb-3"
        priority                                  /* LCP 최적화 */
      />

      <h4 className="text-sm font-bold text-gray-800 mb-1">Bitsonic Editor</h4>

      <p className="text-xs text-gray-600 mb-2">
        빠르고 신뢰할 수 있는 암호화폐 뉴스, 비트소닉 뉴스 에디터가 직접 큐레이션합니다.
      </p>

      <a href="#" className="text-xs text-blue-600 font-medium hover:underline">
        문의하기
      </a>

      <div className="mt-4 w-full">
        <div className="bg-blue-50 border border-blue-100 text-blue-700 rounded-md px-3 py-2 text-xs font-semibold">
          [공지] 새로워진 비트소닉 오픈!
        </div>
      </div>
    </section>
  );
}
