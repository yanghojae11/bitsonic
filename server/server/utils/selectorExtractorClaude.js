// utils/selectorExtractorClaude.js

const fetch = (...args) => import('node-fetch').then(({ default: fetch }) => fetch(...args));

const CLAUDE_API_URL = 'https://api.anthropic.com/v1/messages';
const CLAUDE_MODEL = 'claude-3-sonnet-20240229';

function normalizeSelectors(raw) {
  const result = {};
  for (const key of ['title', 'body', 'source', 'image']) {
    if (!raw[key]) continue;
    result[key] = Array.isArray(raw[key]) ? raw[key][0] : raw[key];
  }
  return result;
}

async function getSelectorMapViaClaude(html) {
  const prompt = `아래는 HTML 본문입니다. 기사 제목, 본문, 언론사, 본문 이미지의 CSS selector를 다음과 같은 JSON 형식으로 추출해주세요:

{
  "title": "",
  "body": "",
  "source": "",
  "image": ""
}

조건:
- selector는 가장 구체적이고 일치하는 단일 CSS selector만 반환
- 가능한 정확한 element를 지정
- JSON 외 텍스트를 포함하지 말 것

HTML:
${html}`;

  try {
    const response = await fetch(CLAUDE_API_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': process.env.CLAUDE_API_KEY,
        'anthropic-version': '2023-06-01'
      },
      body: JSON.stringify({
        model: CLAUDE_MODEL,
        max_tokens: 512,
        messages: [{ role: 'user', content: prompt }]
      })
    });

    const data = await response.json();
    const rawText = data?.content?.[0]?.text || '';
    const jsonBlock = rawText.match(/\{[\s\S]*\}/);
    if (!jsonBlock) throw new Error('❌ JSON 블록 추출 실패, Claude 응답 원문: ' + rawText);

    return normalizeSelectors(JSON.parse(jsonBlock[0]));
  } catch (err) {
    console.error('❌ Claude 응답 JSON 파싱 실패:', err.message);
    return {};
  }
}

module.exports = { getSelectorMapViaClaude, normalizeSelectors };
