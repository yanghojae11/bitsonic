"""
업비트 FAQ 스크래퍼 (Zendesk 기반)

Zendesk 표준 구조:
- 카테고리 목록: /hc/ko/categories/{id}
- 섹션 목록: /hc/ko/sections/{id}
- 아티클 상세: /hc/ko/articles/{id}-{slug}

실행:
    cd scraper && python upbit_scraper.py
"""

import json
import re
import time
from datetime import datetime
from collections import Counter

import requests
from bs4 import BeautifulSoup


# ============================================
# 유튜브 URL 추출
# ============================================

def extract_youtube_urls(html: str) -> list[str]:
    """HTML 본문에서 유튜브 URL 추출 (watch URL + embed iframe 모두 처리)"""
    if not html:
        return []

    patterns = [
        r'youtube\.com/watch\?v=([a-zA-Z0-9_-]+)',
        r'youtube\.com/embed/([a-zA-Z0-9_-]+)',
        r'youtu\.be/([a-zA-Z0-9_-]+)',
    ]

    video_ids: set[str] = set()
    for pattern in patterns:
        video_ids.update(re.findall(pattern, html))

    return [f"https://www.youtube.com/watch?v={vid}" for vid in video_ids]


# ============================================
# 방법 1: Zendesk API (추천 - 가장 안정적)
# ============================================

def scrape_upbit_via_api() -> list[dict]:
    """
    Zendesk Help Center API로 업비트 FAQ 수집.
    별도 인증 없이 사용 가능 (public help center).
    API 실패 시 자동으로 scrape_upbit_via_html()로 전환.
    """
    base_url = "https://support.upbit.com/api/v2/help_center/ko"
    headers = {
        "User-Agent": "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)",
        "Accept": "application/json",
    }

    results = []

    # Step 1: 카테고리 목록
    print("📂 카테고리 목록 수집 중...")
    try:
        resp = requests.get(f"{base_url}/categories.json", headers=headers, timeout=10)
        if resp.status_code != 200:
            print(f"  ⚠️ 카테고리 API 실패 ({resp.status_code}) → HTML 스크래핑으로 전환")
            return scrape_upbit_via_html()
        categories = resp.json().get("categories", [])
        print(f"  → {len(categories)}개 카테고리 발견")
    except Exception as e:
        print(f"  ⚠️ API 접근 실패: {e} → HTML 스크래핑으로 전환")
        return scrape_upbit_via_html()

    # Step 2: 카테고리 → 섹션 → 아티클
    for cat in categories:
        cat_name = cat.get("name", "")
        cat_id = cat.get("id", "")
        print(f"\n📁 [{cat_name}] 섹션 수집 중...")

        sections_resp = requests.get(
            f"{base_url}/categories/{cat_id}/sections.json",
            headers=headers, timeout=10
        )
        if sections_resp.status_code != 200:
            print(f"  ⚠️ 섹션 실패 ({sections_resp.status_code})")
            continue

        for section in sections_resp.json().get("sections", []):
            sec_name = section.get("name", "")
            sec_id = section.get("id", "")
            print(f"  📋 [{sec_name}]")

            page = 1
            while True:
                articles_resp = requests.get(
                    f"{base_url}/sections/{sec_id}/articles.json?page={page}&per_page=30",
                    headers=headers, timeout=10
                )
                if articles_resp.status_code != 200:
                    break

                data = articles_resp.json()
                articles = data.get("articles", [])
                if not articles:
                    break

                for article in articles:
                    body_html = article.get("body", "")
                    body_text = (
                        BeautifulSoup(body_html, "html.parser").get_text(strip=True)
                        if body_html else ""
                    )

                    results.append({
                        "exchange": "upbit",
                        "question": article.get("title", ""),
                        "answer_html": body_html,
                        "answer_text": body_text[:2000],
                        "youtube_urls": extract_youtube_urls(body_html),
                        "category_name": cat_name,
                        "section_name": sec_name,
                        "category": classify_category(cat_name, sec_name, article.get("title", "")),
                        "source_url": article.get("html_url", ""),
                        "article_id": str(article.get("id", "")),
                        "scraped_at": datetime.now().isoformat(),
                    })

                print(f"    → {len(articles)}개 아티클 (page {page})")

                if data.get("next_page"):
                    page += 1
                    time.sleep(0.5)
                else:
                    break

    return results


# ============================================
# 방법 2: HTML 직접 스크래핑 (API 실패 시)
# ============================================

# 검색에서 확인된 업비트 FAQ 아티클 URL 목록
KNOWN_UPBIT_ARTICLES = [
    "https://support.upbit.com/hc/ko/articles/4498679629337",   # 트래블룰
    "https://support.upbit.com/hc/ko/articles/900005806386",    # 출금 방법
    "https://support.upbit.com/hc/ko/articles/5127215991321",   # 100만원 이상 출금
    "https://support.upbit.com/hc/ko/articles/5048002559897",   # VASP 리스트
    "https://support.upbit.com/hc/ko/articles/4758752982169",   # 입금 반환
    "https://support.upbit.com/hc/ko/articles/4406595681817",   # 고객확인절차
    "https://support.upbit.com/hc/ko/articles/11661139877913",  # 로그인
    "https://support.upbit.com/hc/ko/articles/4403838454809",   # 거래 이용 안내
    "https://support.upbit.com/hc/ko/articles/900006527463",    # 1:1 문의 방법
    "https://support.upbit.com/hc/ko/articles/4407462442009",   # 고객확인 어디서
    "https://support.upbit.com/hc/ko/articles/5127287986585",   # 100만원 판단기준
    "https://support.upbit.com/hc/ko/articles/5127139476121",   # 트래블룰 외 입금
    "https://support.upbit.com/hc/ko/articles/5440821085209",   # 채굴 이더리움 입금
    "https://support.upbit.com/hc/ko/articles/5127164757401",   # 입금 반환이란
    "https://support.upbit.com/hc/ko/articles/11877072797721",  # 다른 지갑 반환
]


def scrape_upbit_via_html() -> list[dict]:
    """알려진 URL을 직접 방문해 콘텐츠 수집."""
    print("\n🔍 HTML 직접 스크래핑 모드...")

    headers = {
        "User-Agent": (
            "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) "
            "AppleWebKit/537.36 (KHTML, like Gecko) "
            "Chrome/120.0.0.0 Safari/537.36"
        ),
        "Accept-Language": "ko-KR,ko;q=0.9",
    }

    results = []
    for url in KNOWN_UPBIT_ARTICLES:
        print(f"  📄 {url.split('/')[-1][:40]}...")
        try:
            resp = requests.get(url, headers=headers, timeout=10)
            if resp.status_code != 200:
                print(f"    ⚠️ HTTP {resp.status_code}")
                continue

            soup = BeautifulSoup(resp.text, "html.parser")

            title_el = soup.select_one("h1.article-title, .article-header h1, h1")
            body_el = soup.select_one(
                ".article-body, .article__body, [itemprop='articleBody']"
            )

            if not title_el:
                print("    ⚠️ 제목 없음")
                continue

            title = title_el.get_text(strip=True)
            body_html = str(body_el) if body_el else ""
            body_text = body_el.get_text(strip=True) if body_el else ""

            # youtube_urls: URL 패턴 + iframe src 모두 추출
            youtube_urls = extract_youtube_urls(body_html)
            if body_el:
                for iframe in body_el.select("iframe"):
                    src = iframe.get("src", "")
                    if "youtube" in src:
                        vid_match = re.search(r'/embed/([a-zA-Z0-9_-]+)', src)
                        if vid_match:
                            youtube_urls.append(
                                f"https://www.youtube.com/watch?v={vid_match.group(1)}"
                            )
            youtube_urls = list(set(youtube_urls))

            breadcrumbs = [
                bc.get_text(strip=True)
                for bc in soup.select(".breadcrumbs li, .breadcrumb li")
            ]
            cat_name = breadcrumbs[1] if len(breadcrumbs) > 1 else ""
            sec_name = breadcrumbs[2] if len(breadcrumbs) > 2 else ""

            results.append({
                "exchange": "upbit",
                "question": title,
                "answer_html": body_html[:5000],
                "answer_text": body_text[:2000],
                "youtube_urls": youtube_urls,
                "category_name": cat_name,
                "section_name": sec_name,
                "category": classify_category(cat_name, sec_name, title),
                "source_url": url,
                "scraped_at": datetime.now().isoformat(),
            })
            print(f"    ✅ {title[:50]}")
            time.sleep(2)  # 차단 방지

        except Exception as e:
            print(f"    ❌ 에러: {e}")

    return results


# ============================================
# 카테고리 분류
# ============================================

def classify_category(cat_name: str, sec_name: str, title: str) -> str:
    text = f"{cat_name} {sec_name} {title}".lower()

    rules = {
        "withdrawal":   ["출금", "withdraw", "송금", "전송"],
        "deposit":      ["입금", "deposit", "충전"],
        "travel-rule":  ["트래블룰", "travel", "vasp", "사업자"],
        "fee":          ["수수료", "fee", "commission"],
        "kyc":          ["본인인증", "고객확인", "kyc", "신분증", "인증"],
        "account":      ["계정", "로그인", "login", "비밀번호", "가입"],
        "trading":      ["거래", "trading", "매수", "매도", "주문", "체결"],
        "security":     ["보안", "security", "2fa", "otp", "사기", "피싱"],
    }

    for category, keywords in rules.items():
        if any(kw in text for kw in keywords):
            return category
    return "general"


# ============================================
# 메인
# ============================================

def run_upbit_scraper() -> str:
    print("=" * 50)
    print("🏦 업비트 FAQ 스크래퍼 시작")
    print("=" * 50)

    results = scrape_upbit_via_api()

    timestamp = datetime.now().strftime("%Y%m%d_%H%M")
    output_file = f"data/raw_faq_upbit_{timestamp}.json"

    with open(output_file, "w", encoding="utf-8") as f:
        json.dump(results, f, ensure_ascii=False, indent=2)

    print(f"\n{'=' * 50}")
    print(f"✅ 수집 완료: {len(results)}개 FAQ")
    print(f"📄 저장: {output_file}")

    cats = Counter(r["category"] for r in results)
    print("\n📊 카테고리별:")
    for cat, cnt in cats.most_common():
        print(f"  {cat}: {cnt}개")
    print("=" * 50)

    return output_file


if __name__ == "__main__":
    run_upbit_scraper()
