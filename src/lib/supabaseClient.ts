// src/lib/supabaseClient.ts
// 이 파일은 클라이언트 및 서버 컴포넌트 모두에서 Supabase 클라이언트를 통합하여 제공합니다.

import { createClient, SupabaseClient } from '@supabase/supabase-js';

// Supabase URL과 Anon Key는 환경 변수에서 가져옵니다.
// .env.local 파일에 다음과 같이 설정되어 있어야 합니다:
// NEXT_PUBLIC_SUPABASE_URL=YOUR_SUPABASE_URL
// NEXT_PUBLIC_SUPABASE_ANON_KEY=YOUR_SUPABASE_ANON_KEY
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

// Supabase 클라이언트 인스턴스를 한 번만 생성하고 재사용하기 위한 싱글톤 패턴.
// 개발 환경에서는 HMR(Hot Module Replacement)로 인해 여러 번 실행될 수 있으므로,
// 전역 객체를 사용하여 이미 생성된 인스턴스가 있는지 확인합니다.
declare global {
  var supabase: SupabaseClient | undefined;
}

let supabase: SupabaseClient;

if (process.env.NODE_ENV === 'production') {
  // 프로덕션 환경에서는 항상 새로운 클라이언트를 생성합니다. (엣지 캐싱 등 최적화에 유리)
  if (!supabaseUrl || !supabaseAnonKey) {
    console.error('Supabase URL 또는 Anon Key 환경 변수가 설정되지 않았습니다.');
    // 빌드 또는 런타임 오류 방지를 위해 적절히 처리
    throw new Error('Supabase 환경 변수가 설정되지 않았습니다.');
  }
  supabase = createClient(supabaseUrl, supabaseAnonKey);
} else {
  // 개발 환경에서는 전역 객체를 사용하여 클라이언트 인스턴스를 재사용합니다.
  if (!global.supabase) {
    if (!supabaseUrl || !supabaseAnonKey) {
      console.error('Supabase URL 또는 Anon Key 환경 변수가 설정되지 않았습니다.');
      throw new Error('Supabase 환경 변수가 설정되지 않았습니다.');
    }
    global.supabase = createClient(supabaseUrl, supabaseAnonKey);
  }
  supabase = global.supabase;
}

export { supabase };
