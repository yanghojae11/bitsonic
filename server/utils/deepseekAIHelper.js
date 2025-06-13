require('dotenv').config(); // ← .env 파일 로딩
const axios = require('axios');
const { createClient } = require('@supabase/supabase-js');

const DEEPSEEK_API_KEY = process.env.DEEPSEEK_API_KEY;
const DEEPSEEK_API_URL = 'https://api.deepseek.com/chat/completions';
const SUPABASE_URL = process.env.SUPABASE_URL;
const SUPABASE_KEY = process.env.SUPABASE_SERVICE_KEY;

const supabase = createClient(SUPABASE_URL, SUPABASE_KEY);

/**
 * DeepSeek API를 사용해 텍스트를 재작성합니다.
 * @param {string} title - 원본 제목
 * @param {string} body - 원본 본문
 * @returns {Promise<{rewrittenTitle: string, rewrittenBody: string}>}
 */
async function rewriteTextWithDeepSeek(title, body) {
  if (!DEEPSEEK_API_KEY) {
    console.warn('⚠️ DeepSeek API 키 없음');
    return { rewrittenTitle: '', rewrittenBody: '' };
  }

  if (!title || !body) {
    console.warn('⚠️ 제목 또는 본문 누락');
    return { rewrittenTitle: '', rewrittenBody: '' };
  }

  const systemPrompt = `당신은 전문 온라인 뉴스 편집자입니다. 아래 뉴스 기사 제목과 본문을 온라인 독자들에게 더욱 매력적이고 간결하게 전달될 수 있도록 재작성해주세요. 응답 형식은 반드시 다음과 같이 해주세요:

1. 첫 줄에 재작성된 제목을 출력하세요.
2. 둘째 줄에는 정확히 다음 구분자를 출력하세요: ###BODY###
3. 셋째 줄부터는 재작성된 본문을 출력하세요.

❌ 추가 설명, 인사말, 여는 말 없이 위 형식을 정확히 따르세요.`;

  const userPrompt = `원본 제목: ${title}\n\n원본 본문:\n${body}`;

  try {
    const response = await axios.post(DEEPSEEK_API_URL, {
      model: 'deepseek-chat',
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: userPrompt },
      ],
      max_tokens: 2000,
      temperature: 0.7,
    }, {
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${DEEPSEEK_API_KEY}`,
      },
      timeout: 45000,
    });

    const content = response?.data?.choices?.[0]?.message?.content?.trim() || '';
    if (!content) return { rewrittenTitle: '', rewrittenBody: '' };

    const parts = content.split('###BODY###');
    let rewrittenTitle = '', rewrittenBody = '';

    if (parts.length >= 2) {
      rewrittenTitle = parts[0].trim();
      rewrittenBody = parts.slice(1).join('###BODY###').trim();
    } else {
      const lines = content.split('\n').filter(l => l.trim());
      if (lines.length >= 2) {
        rewrittenTitle = lines[0].trim();
        rewrittenBody = lines.slice(1).join('\n').trim();
      } else {
        rewrittenBody = content;
      }
    }

    return { rewrittenTitle, rewrittenBody };
  } catch (error) {
    const errMsg = error.response?.data?.error?.message || error.message;
    console.error('❌ DeepSeek 오류:', errMsg);
    return { rewrittenTitle: '', rewrittenBody: '' };
  }
}

/**
 * 중복 여부를 확인하고 Supabase에 저장합니다.
 * @param {object} param0 - 기사 정보
 */
async function saveRewrittenToSupabase({ originalTitle, originalBody, url, source }) {
  const { rewrittenTitle, rewrittenBody } = await rewriteTextWithDeepSeek(originalTitle, originalBody);

  const isInvalid =
    !rewrittenTitle || !rewrittenBody ||
    rewrittenTitle.trim() === originalTitle.trim() ||
    rewrittenBody.trim() === originalBody.trim();

  if (isInvalid) {
    console.warn('⚠️ 재작성 실패 또는 원본과 동일 — 저장 생략');
    return;
  }

  const { data, error } = await supabase
    .from('articles')
    .insert([{
      title: rewrittenTitle,
      content: rewrittenBody,
      source,
      original_url: url,
      created_at: new Date().toISOString(),
    }]);

  if (error) {
    console.error('❌ Supabase 저장 실패:', error.message);
  } else {
    console.log('✅ Supabase 저장 완료:', data);
  }
}

module.exports = {
  rewriteTextWithDeepSeek,
  saveRewrittenToSupabase,
};
