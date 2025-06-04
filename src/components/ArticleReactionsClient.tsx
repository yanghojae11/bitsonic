'use client';

import { useState } from 'react';
import { supabase } from '@/lib/supabaseClient';
import {
  ThumbsUp,
  Frown,
  Flame,
  Zap,
  HelpCircle,
} from 'lucide-react';

interface ReactionCounts {
  likes: number;
  sads: number;
  angrys: number;
  surpriseds: number;
  uneasys: number;
}

interface ArticleReactionsClientProps {
  articleId: string;
  initialReactions?: Partial<ReactionCounts>;
}

const defaultReactions: ReactionCounts = {
  likes: 0,
  sads: 0,
  angrys: 0,
  surpriseds: 0,
  uneasys: 0,
};

const ArticleReactionsClient: React.FC<ArticleReactionsClientProps> = ({
  articleId,
  initialReactions = {},
}) => {
  const [reactions, setReactions] = useState<ReactionCounts>({
    ...defaultReactions,
    ...initialReactions,
  });
  const [loading, setLoading] = useState(false);

  const handleReaction = async (type: keyof ReactionCounts) => {
    if (loading) return;
    setLoading(true);

    try {
      const { data, error } = await supabase
        .from('reactions')
        .insert([{ article_id: articleId, reaction_type: type }])
        .select()
        .single();

      if (error) {
        console.error('❌ Supabase insert error:', error.message);
        alert('반응 추가 중 오류가 발생했습니다.');
        return;
      }

      if (!data) {
        console.warn('⚠️ 반응 추가 실패: 응답 데이터 없음. RLS 정책을 확인하세요.');
        alert('반응 추가 실패: 서버 응답이 없습니다.');
        return;
      }

      setReactions((prev) => ({
        ...prev,
        [type]: (prev[type] ?? 0) + 1,
      }));
    } catch (e) {
      console.error('❌ 반응 추가 오류:', e);
      alert('반응 추가 중 예외가 발생했습니다.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="bg-white p-6 rounded-lg shadow-sm">
      <h2 className="text-xl font-bold text-gray-900 mb-4">이 기사 어떠셨나요?</h2>
      <div className="flex justify-around items-center space-x-4">
        <ReactionButton
          label="좋아요"
          icon={<ThumbsUp size={24} />}
          count={reactions.likes}
          onClick={() => handleReaction('likes')}
          loading={loading}
        />
        <ReactionButton
          label="슬퍼요"
          icon={<Frown size={24} />}
          count={reactions.sads}
          onClick={() => handleReaction('sads')}
          loading={loading}
        />
        <ReactionButton
          label="화나요"
          icon={<Flame size={24} />}
          count={reactions.angrys}
          onClick={() => handleReaction('angrys')}
          loading={loading}
        />
        <ReactionButton
          label="놀랐어요"
          icon={<Zap size={24} />}
          count={reactions.surpriseds}
          onClick={() => handleReaction('surpriseds')}
          loading={loading}
        />
        <ReactionButton
          label="찜찜해요"
          icon={<HelpCircle size={24} />}
          count={reactions.uneasys}
          onClick={() => handleReaction('uneasys')}
          loading={loading}
        />
      </div>
    </div>
  );
};

interface ReactionButtonProps {
  label: string;
  icon: React.ReactNode;
  count: number;
  onClick: () => void;
  loading: boolean;
}

const ReactionButton: React.FC<ReactionButtonProps> = ({
  label,
  icon,
  count,
  onClick,
  loading,
}) => (
  <button
    onClick={onClick}
    className="flex flex-col items-center p-3 rounded-lg bg-gray-100 text-gray-600 hover:bg-gray-200 disabled:opacity-50"
    disabled={loading}
  >
    {icon}
    <span className="mt-1 text-sm">{label} ({count})</span>
  </button>
);

export default ArticleReactionsClient;
