# SEO Guidelines — Bitsonic

## Target Keywords Pattern
- [거래소명] + [문제/행동] + [수식어]
- Examples:
  - "업비트 출금 안될 때 해결방법"
  - "업비트 트래블룰 총정리 2026"
  - "빗썸 입금 시간 얼마나 걸리나"

## Content Structure (MANDATORY)
Every guide MUST include these HTML elements in the body:

### Step Cards (for procedures)
```html
<div class="step-cards">
  <div class="step-card">
    <div class="step-number">1</div>
    <div class="step-content">
      <h3>Step title</h3>
      <p>Description</p>
    </div>
  </div>
</div>
```

### Comparison Tables (for conditions/options)
```html
<div class="compare-table">
  <table>
    <thead><tr><th>구분</th><th>Option A</th><th>Option B</th></tr></thead>
    <tbody><tr><td>Item</td><td>Value</td><td>Value</td></tr></tbody>
  </table>
</div>
```

### Alert Boxes (for warnings/tips)
```html
<div class="alert-box alert-warning">
  <strong>⚠️ 주의</strong>
  <p>Warning content</p>
</div>

<div class="alert-box alert-tip">
  <strong>💡 꿀팁</strong>
  <p>Tip content</p>
</div>

<div class="alert-box alert-info">
  <strong>ℹ️ 참고</strong>
  <p>Info content</p>
</div>
```

### YouTube Embeds (if source has video)
```html
<div class="video-embed">
  <iframe src="https://www.youtube.com/embed/VIDEO_ID" frameborder="0" allowfullscreen></iframe>
</div>
```

## Meta Tags
- Title: 25-35 chars, keyword at front
- Meta title: max 60 chars
- Meta description: 100-130 chars, include keyword, call to action

## Internal Links
Every guide must include 2-3 internal links:
```html
<a href="/guide/[related-slug]">anchor text</a>
<a href="/exchange/upbit">업비트 전체 가이드 보기</a>
```

## Content Length
- Minimum 1,800 characters
- Target 2,000-3,000 characters
- Quality over quantity

## Section Structure (MANDATORY ORDER)
1. **도입** — 이 문제를 겪는 상황 공감 (2~3문장)
2. **원인/배경** — 왜 이런 상황이 생기는지
3. **해결 방법** — 단계별 step-cards로 설명
4. **주의사항** — alert-box로 강조
5. **한눈에 보기** — compare-table로 핵심 정리
6. **마무리** — 한줄 요약

## MDX Frontmatter (Required Fields)
```yaml
---
title: "제목 (25-35자)"
slug: "exchange-topic-keyword-year"
meta_title: "SEO 타이틀 (60자 이내)"
meta_description: "메타 디스크립션 (100-130자)"
exchange: "upbit"
category: "withdrawal|deposit|travel-rule|fee|kyc|account|trading|security|general"
keywords: ["키워드1", "키워드2", "키워드3"]
youtube_urls: []
source_url: "https://..."
source_question: "원본 FAQ 질문"
ai_model: "claude-code"
ai_prompt_version: "v3.0-manual"
published_at: "2026-03-06"
---
```
