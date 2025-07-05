// src/lib/supabaseClient.ts - 최적화된 Supabase 클라이언트
import { createClient, SupabaseClient } from '@supabase/supabase-js';

import { API_CONFIG } from '@/config/index';

// Supabase 클라이언트 인스턴스를 한 번만 생성하고 재사용하기 위한 싱글톤 패턴
declare global {
  // eslint-disable-next-line no-var
  var supabase: SupabaseClient | undefined;
}

let supabase: SupabaseClient;

if (process.env.NODE_ENV === 'production') {
  // 프로덕션 환경에서는 항상 새로운 클라이언트를 생성
  if (!API_CONFIG.supabase.url || !API_CONFIG.supabase.anonKey) {
    throw new Error('Supabase 환경 변수가 설정되지 않았습니다.');
  }
  
  supabase = createClient(API_CONFIG.supabase.url, API_CONFIG.supabase.anonKey, {
    auth: {
      persistSession: true,
      autoRefreshToken: true,
      detectSessionInUrl: true,
    },
    global: {
      headers: {
        'X-Client-Info': 'coin-insight-frontend',
      },
    },
  });
} else {
  // 개발 환경에서는 전역 객체를 사용하여 클라이언트 인스턴스를 재사용
  if (!global.supabase) {
    if (!API_CONFIG.supabase.url || !API_CONFIG.supabase.anonKey) {
      throw new Error('Supabase 환경 변수가 설정되지 않았습니다.');
    }
    
    global.supabase = createClient(API_CONFIG.supabase.url, API_CONFIG.supabase.anonKey, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
      },
      global: {
        headers: {
          'X-Client-Info': 'coin-insight-frontend-dev',
        },
      },
    });
  }
  supabase = global.supabase;
}

export { supabase };

// 타입 안전성을 위한 데이터베이스 타입 정의
export type Database = {
  public: {
    Tables: {
      articles: {
        Row: {
          id: string;
          created_at: string;
          title: string;
          body: string | null;
          slug: string;
          image_url: string | string[] | null;
          source: string | null;
          original_url: string | null;
          crawled_at: string | null;
          author_id: string | null;
          raw_source: string | null;
          category: string | null;
          summary?: string | null;
        };
        Insert: {
          id?: string;
          created_at?: string;
          title: string;
          body?: string | null;
          slug: string;
          image_url?: string | string[] | null;
          source?: string | null;
          original_url?: string | null;
          crawled_at?: string | null;
          author_id?: string | null;
          raw_source?: string | null;
          category?: string | null;
          summary?: string | null;
        };
        Update: {
          id?: string;
          created_at?: string;
          title?: string;
          body?: string | null;
          slug?: string;
          image_url?: string | string[] | null;
          source?: string | null;
          original_url?: string | null;
          crawled_at?: string | null;
          author_id?: string | null;
          raw_source?: string | null;
          category?: string | null;
          summary?: string | null;
        };
      };
      reporters: {
        Row: {
          id: string;
          name: string;
          avatar_url: string | null;
        };
        Insert: {
          id?: string;
          name: string;
          avatar_url?: string | null;
        };
        Update: {
          id?: string;
          name?: string;
          avatar_url?: string | null;
        };
      };
      reactions: {
        Row: {
          id: string;
          article_id: string;
          reaction_type: 'likes' | 'sads' | 'angrys' | 'surpriseds' | 'uneasys';
          user_id: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          article_id: string;
          reaction_type: 'likes' | 'sads' | 'angrys' | 'surpriseds' | 'uneasys';
          user_id?: string | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          article_id?: string;
          reaction_type?: 'likes' | 'sads' | 'angrys' | 'surpriseds' | 'uneasys';
          user_id?: string | null;
          created_at?: string;
        };
      };
      comments: {
        Row: {
          id: string;
          article_id: string;
          content: string;
          user_id: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          article_id: string;
          content: string;
          user_id?: string | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          article_id?: string;
          content?: string;
          user_id?: string | null;
          created_at?: string;
        };
      };
    };
  };
};