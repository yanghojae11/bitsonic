// src/app/article/[slug]/page.tsx

import { supabase } from '@/lib/supabaseClient';
import Image from 'next/image';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import type { Metadata } from 'next';

import ArticleAuthorBox from '@/components/ArticleAuthorBox';
import ArticleReactionsClient from '@/components/ArticleReactionsClient';
import CommentsSectionClient from '@/components/CommentsSectionClient';

interface Article {
  id: string;
  title: string;
  content: string;
  created_at: string;
  image_url: string | null;
  source: string | null;
}

type ArticlePageProps = {
  params: {
    slug: string;
  };
};

export async function generateMetadata({
  params,
}: ArticlePageProps): Promise<Metadata> {
  const { data: article } = await supabase
    .from('articles')
    .select('title')
    .eq('id', params.slug)
    .single();

  return {
    title: article?.title || '기사 상세',
  };
}

export default async function ArticlePage({ params }: ArticlePageProps) {
  const { data: article } = await supabase
    .from('articles')
    .select('*')
    .eq('id', params.slug)
    .single();

  if (!article) {
    notFound();
  }

  return (
    <main className="max-w-3xl mx-auto px-4 py-8">
      <article className="prose lg:prose-xl">
        <h1 className="mb-4 text-3xl font-bold text-gray-900">{article.title}</h1>

        <div className="flex items-center justify-between text-sm text-gray-500 mb-6">
          <span>{new Date(article.created_at).toLocaleDateString('ko-KR')}</span>
          {article.source && (
            <Link
              href={article.source}
              target="_blank"
              rel="noopener noreferrer"
              className="text-blue-600 hover:underline"
            >
              출처 보기
            </Link>
          )}
        </div>

        {article.image_url && (
          <div className="mb-6">
            <img
              src={article.image_url}
              alt="기사 이미지"
              className="w-full h-auto rounded-lg shadow-md"
            />
          </div>
        )}

        <div
          className="prose prose-lg text-gray-800"
          dangerouslySetInnerHTML={{ __html: article.content }}
        />

        <hr className="my-10" />

        <ArticleAuthorBox />
        <ArticleReactionsClient articleId={article.id} />
        <CommentsSectionClient articleId={article.id} />
      </article>
    </main>
  );
}

