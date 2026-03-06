"""
AI 재작성 모듈 (Claude Sonnet 사용)

1개 FAQ → 롱테일 키워드 3개 확장 → 3개 가이드 생성

실행:
    python ai_rewriter.py data/raw_faq_upbit_YYYYMMDD_HHMM.json
    python ai_rewriter.py data/raw_faq_upbit_YYYYMMDD_HHMM.json --limit 5 --per-faq 2
"""

import json
import os
import sys
import time
import argparse
from datetime import datetime
from dotenv import load_dotenv
from anthropic import Anthropic

load_dotenv()

client = Anthropic()

PROMPT_VERSION = "v2.0"
MODEL = "claude-sonnet-4-5-20250514"

EXCHANGE_KO = {
    "upbit": "업비트", "bithumb": "빗썸", "coinone": "코인원",
    "binance": "바이낸스", "bybit": "바이비트", "gopax": "고팍스",
}


# ============================================
# Step 1: 롱테일 키워드 확장
# ============================================

def expand_keywords(faq_item: dict, max_keywords: int = 3) -> list[dict]:
    exchange = faq_item["exchange"]
    exchange_ko = EXCHANGE_KO.get(exchange, exchange)
    question = faq_item["question"]
    answer = faq_item.get("answer_text", "")[:800]

    prompt = f"""한국어 SEO 전문가로서 {exchange_ko} 거래소 FAQ 기반으로
한국인이 구글/네이버에서 실제 검색할 롱테일 키워드를 {max_keywords}개 생성하세요.

[원본 FAQ]
질문: {question}
답변 요약: {answer}

[규칙]
- "{exchange_ko}" + 구체적 문제/행동 조합
- "~방법", "~안될때", "~해결방법", "~총정리", "~하는법" 등 한국어 검색 패턴
- 2026년 포함 키워드 1개 이상
- slug는 영문 소문자+하이픈, "{exchange}-"로 시작

JSON 배열로만 응답 (다른 텍스트 없이):
[{{"keyword": "{exchange_ko} ...", "search_intent": "...", "slug": "{exchange}-..."}}]"""

    try:
        resp = client.messages.create(
            model=MODEL, max_tokens=800,
            messages=[{"role": "user", "content": prompt}]
        )
        raw = resp.content[0].text.strip().replace("```json", "").replace("```", "").strip()
        return json.loads(raw)
    except Exception as e:
        print(f"    ⚠️ 키워드 확장 실패: {e}")
        return []


# ============================================
# Step 2: 가이드 본문 생성
# ============================================

def generate_guide(faq_item: dict, keyword_data: dict) -> dict | None:
    exchange = faq_item["exchange"]
    exchange_ko = EXCHANGE_KO.get(exchange, exchange)
    question = faq_item["question"]
    answer = faq_item.get("answer_text", "")[:1000]
    keyword = keyword_data["keyword"]

    youtube_info = ""
    if faq_item.get("youtube_urls"):
        youtube_info = f"유튜브 영상: {faq_item['youtube_urls']}"

    youtube_embed_rule = ""
    if faq_item.get("youtube_urls"):
        youtube_embed_rule = f"""
10. 유튜브 영상이 있으면 본문 적절한 위치에 삽입:
   <div class="video-embed">
     <iframe src="https://www.youtube.com/embed/VIDEO_ID"
       frameborder="0" allowfullscreen
       allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture">
     </iframe>
   </div>
   사용 가능한 유튜브 영상: {faq_item['youtube_urls']}
   - youtube.com/watch?v=XXX 형식이면 youtube.com/embed/XXX 로 변환해서 삽입
   - 영상 위에 "📺 영상으로 보기" 안내 문구 추가"""

    prompt = f"""당신은 암호화폐 거래소를 직접 사용해본 경험이 풍부한 전문 블로거입니다.
아래 정보를 바탕으로 SEO 최적화된 가이드를 작성하세요.

[원본 정보]
거래소: {exchange_ko}
원본 FAQ 질문: {question}
원본 FAQ 답변 요약: {answer}
{youtube_info}

[타겟 키워드]
{keyword}

[작성 규칙]
1. 제목(title): 타겟 키워드 자연스럽게 포함, 25~35자
2. SEO 타이틀(meta_title): 60자 이내, 키워드 앞부분 배치
3. 메타 디스크립션(meta_description): 100~130자, 키워드 포함
4. 본문(body): HTML 형식, 1800~3000자
5. 톤앤매너:
   - "제가 직접 {exchange_ko}를 사용하면서 겪었던 경험을 바탕으로" 느낌
   - 딱딱한 공식 FAQ가 아닌, 친근하면서도 정확한 설명
   - "~해요", "~거든요", "~했더라고요" 등 자연스러운 한국어

6. ⚠️ 원본 FAQ 문장을 그대로 복사하지 마세요. 100% 재작성.

7. 본문 구조 (반드시 이 순서로):
   <h2>도입</h2> — 이 문제를 겪는 상황 공감 (2~3문장)
   <h2>원인/배경</h2> — 왜 이런 상황이 생기는지
   <h2>해결 방법</h2> — 단계별 스텝 카드로 설명
   <h2>주의사항</h2> — 알림/경고 박스로 강조
   <h2>한눈에 보기</h2> — 비교표로 핵심 정리
   <p>마무리 한줄 요약</p>

8. ✅ 반드시 아래 3가지 HTML 비주얼 요소를 본문에 포함하세요:

   ① 단계별 스텝 카드 (절차 설명 시 필수):
   <div class="step-cards">
     <div class="step-card">
       <div class="step-number">1</div>
       <div class="step-content">
         <h3>단계 제목</h3>
         <p>구체적 설명. 어디를 클릭하고 뭘 입력하는지.</p>
       </div>
     </div>
     <div class="step-card">
       <div class="step-number">2</div>
       <div class="step-content">
         <h3>단계 제목</h3>
         <p>구체적 설명.</p>
       </div>
     </div>
   </div>

   ② 비교표 (조건/옵션 비교 시 필수):
   <div class="compare-table">
     <table>
       <thead>
         <tr><th>구분</th><th>조건A</th><th>조건B</th></tr>
       </thead>
       <tbody>
         <tr><td>항목1</td><td>내용</td><td>내용</td></tr>
         <tr><td>항목2</td><td>내용</td><td>내용</td></tr>
       </tbody>
     </table>
   </div>

   ③ 알림/경고 박스 (주의사항, 꿀팁 시 필수):
   <div class="alert-box alert-warning">
     <strong>⚠️ 주의</strong>
     <p>경고 내용</p>
   </div>
   <div class="alert-box alert-tip">
     <strong>💡 꿀팁</strong>
     <p>유용한 팁 내용</p>
   </div>
   <div class="alert-box alert-info">
     <strong>ℹ️ 참고</strong>
     <p>부가 정보</p>
   </div>

9. 내부 링크 2~3개 자연스럽게 삽입:
   <a href="/exchange/{exchange}">{exchange_ko} 전체 가이드 보기</a>
   <a href="/guide/관련-slug">관련 가이드</a>
{youtube_embed_rule}

JSON으로만 응답 (다른 텍스트 없이):
{{
  "title": "제목",
  "meta_title": "SEO 타이틀 (60자 이내)",
  "meta_description": "메타 디스크립션 (100~130자)",
  "body": "<article>HTML 본문 (위 비주얼 요소 3가지 필수 포함)</article>",
  "keywords": ["키워드1", "키워드2", "키워드3", "키워드4"],
  "category": "withdrawal|deposit|travel-rule|fee|kyc|account|trading|security|general"
}}"""

    try:
        resp = client.messages.create(
            model=MODEL, max_tokens=4000,
            messages=[{"role": "user", "content": prompt}]
        )
        raw = resp.content[0].text.strip().replace("```json", "").replace("```", "").strip()
        data = json.loads(raw)

        data["slug"] = keyword_data["slug"]
        data["source_exchange"] = exchange
        data["source_url"] = faq_item.get("source_url", "")
        data["source_question"] = question
        data["target_keyword"] = keyword
        data["ai_model"] = MODEL
        data["ai_prompt_version"] = PROMPT_VERSION

        return data

    except json.JSONDecodeError as e:
        print(f"    ⚠️ JSON 파싱 실패: {e}")
        return None
    except Exception as e:
        print(f"    ❌ API 에러: {e}")
        return None


# ============================================
# 메인 처리
# ============================================

def generate_guide_from_faq(faq_item: dict, max_guides: int = 3) -> list[dict]:
    """1개 FAQ → 최대 max_guides개 가이드 생성"""
    print(f"  🔑 키워드 확장 중...")
    keywords = expand_keywords(faq_item, max_keywords=max_guides)
    if not keywords:
        return []

    guides = []
    for i, kw in enumerate(keywords[:max_guides]):
        print(f"  📝 가이드 {i+1}/{len(keywords)}: {kw['keyword'][:40]}...")
        guide = generate_guide(faq_item, kw)
        if guide:
            guides.append(guide)
            print(f"    ✅ 완료 ({len(guide['body'])}자)")
        time.sleep(1)  # 레이트 리밋 방지

    return guides


def process_faqs(
    input_file: str,
    output_file: str | None = None,
    limit: int | None = None,
    guides_per_faq: int = 3,
) -> str:
    with open(input_file, "r", encoding="utf-8") as f:
        faqs = json.load(f)

    if limit:
        faqs = faqs[:limit]

    if not output_file:
        output_file = input_file.replace("raw_faq", "guides")

    print(f"\n{'=' * 50}")
    print(f"🤖 AI 재작성 시작: {len(faqs)}개 FAQ → 가이드")
    print(f"   모델: {MODEL} / FAQ당 {guides_per_faq}개")
    print(f"{'=' * 50}")

    all_guides: list[dict] = []
    for i, faq in enumerate(faqs):
        print(f"\n[{i+1}/{len(faqs)}] {faq['question'][:60]}...")
        guides = generate_guide_from_faq(faq, max_guides=guides_per_faq)
        all_guides.extend(guides)
        print(f"  → {len(guides)}개 생성 (누적: {len(all_guides)})")

    with open(output_file, "w", encoding="utf-8") as f:
        json.dump(all_guides, f, ensure_ascii=False, indent=2)

    print(f"\n{'=' * 50}")
    print(f"✅ 완료: {len(faqs)}개 FAQ → {len(all_guides)}개 가이드")
    print(f"📄 저장: {output_file}")
    print(f"{'=' * 50}")

    return output_file


# ============================================
# CLI
# ============================================

if __name__ == "__main__":
    parser = argparse.ArgumentParser(description="FAQ → AI 가이드 생성")
    parser.add_argument("input_file", help="raw_faq JSON 파일 경로")
    parser.add_argument("--output", "-o", help="출력 파일 경로 (기본: guides_...json)")
    parser.add_argument("--limit", "-l", type=int, help="처리할 FAQ 수 제한 (테스트용)")
    parser.add_argument("--per-faq", "-p", type=int, default=3, help="FAQ당 가이드 수 (기본: 3)")
    args = parser.parse_args()

    process_faqs(
        input_file=args.input_file,
        output_file=args.output,
        limit=args.limit,
        guides_per_faq=args.per_faq,
    )
