import Link from "next/link";

export default function Footer() {
  return (
    <footer className="bg-gray-900 text-gray-300 py-8 px-4 text-sm">
      <div className="max-w-5xl mx-auto flex flex-col md:flex-row justify-between gap-4">
        <div>
          <strong>Bitsonic</strong>은 최신 암호화폐 뉴스와 분석을 제공합니다.<br />
          문의: <a href="mailto:yyygun@gmail.com" className="underline">yyygun@gmail.com</a>
        </div>
        <div className="flex gap-4">
          <Link href="/about" className="hover:underline">소개</Link>
          <Link href="/terms" className="hover:underline">이용약관</Link>
          <Link href="/privacy" className="hover:underline">개인정보처리방침</Link>
          <Link href="/contact" className="hover:underline">문의</Link>
        </div>
      </div>
      <div className="mt-4 text-center text-xs text-gray-500">
        © 2025 Bitsonic. All rights reserved.
      </div>
    </footer>
  );
}

