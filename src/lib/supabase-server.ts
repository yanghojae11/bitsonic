import { createClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.SUPABASE_URL!;
const supabaseKey = process.env.SUPABASE_ANON_KEY!;

if (!supabaseUrl || !supabaseKey) {
  console.error("❌ process.env 상태 확인:", {
    SUPABASE_URL: process.env.SUPABASE_URL,
    SUPABASE_ANON_KEY: process.env.SUPABASE_ANON_KEY,
  });
  throw new Error("❌ .env 또는 next.config.js에서 SUPABASE 환경변수를 불러오지 못했습니다.");
}

export const supabase = createClient(supabaseUrl, supabaseKey);
