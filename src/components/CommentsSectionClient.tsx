'use client';

import { useState } from 'react';
import { supabase } from '@/lib/supabaseClient';

interface Comment {
  id: string;
  author_name: string;
  comment_text: string;
  created_at: string;
}

interface CommentsSectionClientProps {
  articleId: string;
  initialComments: Comment[];
}

const CommentsSectionClient: React.FC<CommentsSectionClientProps> = ({
  articleId,
  initialComments,
}) => {
  const [comments, setComments] = useState<Comment[]>(initialComments || []);
  const [commentText, setCommentText] = useState('');
  const [authorName, setAuthorName] = useState('익명');

  const handleSubmit = async () => {
    if (!commentText.trim()) return;

    const { data, error } = await supabase
  .from('comments')
  .insert([
    {
      article_id: articleId,
      comment_text: commentText,
      author_name: authorName,
    },
  ])
  .select()
  .single(); // ✅ 이거 꼭 추가

    if (error) {
      alert('댓글 등록 실패');
      console.error(error);
      return;
    }

    // 댓글 즉시 반영
    setComments([
      { ...data },
      ...comments,
    ]);
    setCommentText('');
  };

  return (
    <div className="mt-10">
      <h3 className="text-xl font-bold text-gray-900 mb-4">💬 댓글</h3>

      {/* 입력 폼 */}
      <div className="mb-4">
        <input
          type="text"
          value={authorName}
          onChange={(e) => setAuthorName(e.target.value)}
          placeholder="이름 (선택)"
          className="w-full mb-2 p-2 border rounded"
        />
        <textarea
          value={commentText}
          onChange={(e) => setCommentText(e.target.value)}
          placeholder="댓글을 입력하세요"
          rows={3}
          className="w-full p-2 border rounded"
        />
        <button
          onClick={handleSubmit}
          className="mt-2 bg-blue-600 text-white px-4 py-2 rounded hover:bg-blue-700"
        >
          댓글 작성
        </button>
      </div>

      {/* 댓글 목록 */}
      <div className="space-y-4">
        {comments.map((comment) => (
          <div key={comment.id} className="border rounded p-3">
            <p className="text-sm text-gray-600">{comment.author_name || '익명'}</p>
            <p className="text-gray-900">{comment.comment_text}</p>
            <p className="text-xs text-gray-400 mt-1">
              {new Date(comment.created_at).toLocaleString('ko-KR')}
            </p>
          </div>
        ))}
      </div>
    </div>
  );
};

export default CommentsSectionClient;
