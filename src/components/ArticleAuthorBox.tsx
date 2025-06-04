import React from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { Mail, Globe } from 'lucide-react'; // 이메일, 웹사이트 아이콘 (lucide-react 사용)

// 작성자(Author) 데이터 타입을 정의합니다.
// Supabase의 'reporters' 테이블 스키마에 맞게 조정해야 합니다.
interface Author {
  id: string;
  name: string;
  profile_picture_url: string | null; // 프로필 사진 URL
  bio: string | null; // 작성자 소개
  email: string | null; // 이메일 주소 (선택 사항)
  website_url: string | null; // 웹사이트 URL (선택 사항)
  // 필요한 경우 다른 필드 추가 (예: social_media_links 등)
}

interface ArticleAuthorBoxProps {
  author: Author;
}

const ArticleAuthorBox: React.FC<ArticleAuthorBoxProps> = ({ author }) => {
  if (!author) {
    return null; // 작성자 데이터가 없으면 아무것도 렌더링하지 않습니다.
  }

  return (
    <div className="bg-gray-50 p-6 rounded-lg shadow-sm flex flex-col md:flex-row items-center space-y-4 md:space-y-0 md:space-x-6">
      {/* 작성자 프로필 사진 */}
      <div className="relative w-24 h-24 flex-shrink-0">
        {author.profile_picture_url ? (
          <Image
            src={author.profile_picture_url}
            alt={`${author.name} 프로필`}
            width={96} // 이미지의 고정 너비
            height={96} // 이미지의 고정 높이
            className="rounded-full object-cover border-2 border-blue-500"
            priority // 중요한 이미지이므로 priority 설정
          />
        ) : (
          // 프로필 사진이 없을 경우 기본 아바타 (예: lucide-react의 User 아이콘 또는 SVG)
          <div className="w-24 h-24 rounded-full bg-gray-200 flex items-center justify-center text-gray-500 text-3xl">
            <svg
              xmlns="http://www.w3.org/2000/svg"
              width="48"
              height="48"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="lucide lucide-user"
            >
              <path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2" />
              <circle cx="12" cy="7" r="4" />
            </svg>
          </div>
        )}
      </div>

      {/* 작성자 정보 */}
      <div className="flex-grow text-center md:text-left">
        <h3 className="text-xl font-bold text-gray-900 mb-1">{author.name}</h3>
        {author.bio && <p className="text-gray-700 text-sm mb-3">{author.bio}</p>}

        {/* 연락처 및 웹사이트 링크 */}
        <div className="flex justify-center md:justify-start space-x-4 mt-2">
          {author.email && (
            <Link href={`mailto:${author.email}`} className="text-blue-600 hover:text-blue-800 flex items-center space-x-1 text-sm">
              <Mail size={16} />
              <span>이메일</span>
            </Link>
          )}
          {author.website_url && (
            <Link href={author.website_url} target="_blank" rel="noopener noreferrer" className="text-blue-600 hover:text-blue-800 flex items-center space-x-1 text-sm">
              <Globe size={16} />
              <span>웹사이트</span>
            </Link>
          )}
        </div>
      </div>
    </div>
  );
};

export default ArticleAuthorBox;