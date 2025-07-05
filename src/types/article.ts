// src/types/article.ts

export interface SlideItem {
  title: string;
  image_url: string;
  tag: string;
  time: string;
  summary: string;
  url: string;
  slug: string;
}

export interface RankingItem {
  title: string;
  rank: number;
  thumbnail: string | null;
  url: string;
}

export interface FeedItem {
  title: string;
  timestamp: string;
  summary: string;
  tag: string | null;
  url: string;
  image_url: string | null;
  slug: string;
  created_at: string;
  source: string | null;
}

export interface CardItem {
  title: string;
  summary: string;
  image: string;
  url: string;
  tag?: string;
}

export interface Article {
  slug: string;
  title: string;
  created_at: string;
  image_url: string | string[] | null;
  source: string;
  body?: string;
  category?: string;
  raw_source?: string | null; // 추가된 필드
}

export interface TrendItem {
  name: string;
  score: number;
  url?: string;
  change?: string;
}