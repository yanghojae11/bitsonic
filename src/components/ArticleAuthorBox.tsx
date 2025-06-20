// src/components/ArticleAuthorBox.tsx
import React from 'react';
import Image from 'next/image';
import { getProfileImageUrl } from '@/utils/imageUtils';

interface Author {
  id: string;
  name: string;
  avatar_url: string | null;
}

interface ArticleAuthorBoxProps {
  author: Author;
}

const ArticleAuthorBox: React.FC<ArticleAuthorBoxProps> = ({ author }) => {
  if (!author) {
    return null;
  }

  // 유틸리티 함수를 사용하여 프로필 이미지 URL 처리
  const profileImageSrc = getProfileImageUrl(author.avatar_url);

  return (
    <div className="bg-gray-50 p-6 rounded-lg shadow-sm flex flex-col md:flex-row items-center space-y-4 md:space-y-0 md:space-x-6">
      {/* 작성자 프로필 사진 - 항상 Image 컴포넌트 사용 */}
      <div className="relative w-24 h-24 flex-shrink-0">
        <Image
          src={profileImageSrc}
          alt={`${author.name} 프로필`}
          width={96}
          height={96}
          className="rounded-full object-cover border-2 border-blue-500"
          priority
          onError={(e) => {
            const target = e.target as HTMLImageElement;
            target.onerror = null;
            target.src = '/placeholder-thumb.jpg';
          }}
        />
      </div>

      {/* 작성자 정보 */}
      <div className="flex-grow text-center md:text-left">
        <h3 className="text-xl font-bold text-gray-900 mb-1">{author.name}</h3>
      </div>
    </div>
  );
};

export default ArticleAuthorBox;