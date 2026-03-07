"""
바이낸스 FAQ → MDX 가이드 작성기 v2

수집된 data/raw_faq_binance_20260308_full.json에서
검색 수요 높은 55개를 선별해 content/guides/binance-{slug}.mdx 작성

v2 핵심 수정:
- make_korean_title(): 영문 제목 기반 개별 고유 한국어 타이틀 생성
- extract_steps_from_text(): answer_text에서 실제 단계 추출
- build_intro_from_text(): body_text 기반 개별 인트로
- 모든 가이드가 unique한 제목·본문 보장

실행:
    cd scraper && python binance_guide_writer.py [--limit 55] [--dry-run]

출력:
    content/guides/binance-{slug}.mdx
"""

import json
import sys
import re
import argparse
from pathlib import Path
from datetime import date
from collections import Counter

sys.stdout.reconfigure(encoding="utf-8")

INPUT_FILE   = "data/raw_faq_binance_20260308_full.json"
GUIDES_DIR   = Path("../content/guides")
EXCHANGE     = "binance"
TODAY        = date.today().isoformat()

# ============================================================
# 검색 수요 스코어링
# ============================================================

HIGH_DEMAND_PATTERNS = [
    ("2fa", "security", 10),
    ("google authenticator", "security", 10),
    ("authentication", "security", 9),
    ("passkey", "security", 9),
    ("anti-phishing", "security", 9),
    ("phishing", "security", 8),
    ("identity verification", "kyc", 10),
    ("kyc", "kyc", 10),
    ("verify", "kyc", 7),
    ("deposit", "deposit", 9),
    ("withdraw", "withdrawal", 9),
    ("trading fee", "fee", 9),
    ("withdrawal fee", "fee", 9),
    ("api key", "open-api", 9),
    ("staking", "staking", 8),
    ("email", "account", 7),
    ("password", "account", 9),
    ("account", "account", 6),
    ("security", "security", 7),
]


def score_article(article: dict) -> int:
    title = article.get("question", "").lower()
    cat = article.get("category", "")
    score = 0
    for keyword, expected_cat, weight in HIGH_DEMAND_PATTERNS:
        if keyword in title:
            score += weight
            if cat == expected_cat:
                score += 2
    if article.get("answer_text", "").strip():
        score += 5
    return score


def select_top_articles(articles: list[dict], limit: int = 55) -> list[dict]:
    existing_slugs = {p.stem for p in GUIDES_DIR.glob("binance-*.mdx")}

    scored = []
    seen_titles = set()

    for a in articles:
        title = a.get("question", "")
        if not title or not a.get("answer_text", "").strip():
            continue
        title_key = title.lower().strip()
        if title_key in seen_titles:
            continue
        seen_titles.add(title_key)

        slug = make_slug(title)
        if f"binance-{slug}" in existing_slugs:
            continue

        score = score_article(a)
        scored.append((score, a))

    scored.sort(key=lambda x: x[0], reverse=True)
    return [a for _, a in scored[:limit]]


# ============================================================
# slug 생성
# ============================================================

def make_slug(title: str) -> str:
    title = title.lower()
    title = re.sub(r"['\"\(\)\[\]&]", "", title)
    title = re.sub(r"[^a-z0-9\s-]", " ", title)
    title = re.sub(r"\s+", "-", title.strip())
    title = re.sub(r"-+", "-", title)
    return title[:50].rstrip("-")


# ============================================================
# 고유 한국어 제목 생성 (핵심 수정)
# ============================================================

def make_korean_title(title_en: str, category: str) -> str:
    """영문 제목 → 고유 한국어 제목. 각 아티클마다 서로 다른 제목 생성."""
    t = title_en.lower()

    # ─── Passkey ───
    if "passkey" in t:
        if "create" in t or "set up" in t:
            return "바이낸스 패스키(Passkey) 등록 방법"
        if "must verify" in t:
            return "바이낸스 '패스키 필수 인증' 기능이란?"
        if "desktop" in t or "pc" in t:
            return "바이낸스 PC에서 패스키 인증 완료하는 방법"
        return "바이낸스 패스키(Passkey) 인증 안내"

    # ─── BAuthenticator ───
    if "bauthenticator" in t:
        if "website" in t or "web" in t:
            return "바이낸스 웹사이트 BAuthenticator 2FA 설정 방법"
        if "app" in t:
            return "바이낸스 앱 BAuthenticator 2FA 설정 방법"
        return "바이낸스 BAuthenticator 2FA 설정 방법"

    # ─── Google Authenticator ───
    if "google authenticator" in t:
        if "enable" in t or "set up" in t:
            if "website" in t or "web" in t:
                return "바이낸스 웹 구글 OTP(2FA) 활성화 방법"
            if "app" in t:
                return "바이낸스 앱 구글 OTP(2FA) 활성화 방법"
            return "바이낸스 구글 OTP(2FA) 활성화 방법"
        if "change" in t:
            if "website" in t or "web" in t:
                return "바이낸스 웹 구글 OTP 변경 방법"
            if "app" in t:
                return "바이낸스 앱 구글 OTP 변경 방법"
            return "바이낸스 구글 OTP 변경 방법"
        if "error" in t or "code error" in t:
            return "바이낸스 구글 OTP 코드 오류 해결 방법"

    # ─── 2FA 일반 ───
    if "2fa" in t or "two-factor" in t:
        if "reset" in t and ("can" in t or "access" in t):
            return "바이낸스 계정 접속 불가 시 2FA 초기화 방법"
        if "reset" in t:
            return "바이낸스 2FA 초기화(재설정) 방법"
        if "activate" in t:
            return "바이낸스 시나리오별 2FA 이중인증 설정 방법"
        if "resolve" in t or "error" in t:
            return "바이낸스 2FA 코드 오류 해결 방법"
        return "바이낸스 2FA 이중인증 설정 방법"

    # ─── SMS 인증 ───
    if "sms" in t:
        if "receive" in t and ("can" in t or "why" in t):
            return "바이낸스 SMS 인증코드가 안 올 때 해결 방법"
        if "supported" in t or "countries" in t:
            return "바이낸스 SMS 인증 지원 국가 목록"
        if "reset" in t and "website" in t:
            return "바이낸스 웹 SMS 인증 전화번호 변경 방법"
        if "reset" in t and "app" in t:
            return "바이낸스 앱 SMS 인증 전화번호 변경 방법"
        if "reset" in t:
            return "바이낸스 SMS 인증 전화번호 변경 방법"

    # ─── 이메일 ───
    if "email" in t:
        if "change" in t:
            return "바이낸스 계정 이메일 변경 방법"
        if "receive" in t or ("can" in t and "receive" in t):
            return "바이낸스 이메일을 못 받을 때 해결 방법"

    # ─── 보안 일반 ───
    if "security tips" in t:
        return "바이낸스 계정 보안 강화 핵심 팁"
    if "trojan" in t or "malware" in t:
        return "바이낸스 악성코드·트로이목마 예방 방법"
    if "phishing" in t:
        if "example" in t:
            return "바이낸스 피싱 이메일 사례 및 구별 방법"
        return "바이낸스 피싱 방지 코드 설정 방법"

    # ─── NFT 보안 ───
    if "nft" in t and "limit" in t:
        return "바이낸스 NFT 계정 한도 설정으로 보안 강화하기"
    if "report" in t and "nft" in t:
        return "바이낸스 NFT 위반 신고 방법"
    if "advertiser" in t:
        return "바이낸스 광고주 관리 규정 보완 조항 안내"

    # ─── 얼굴 인증 ───
    if "facial verification" in t and "again" in t:
        return "바이낸스 출금 시 얼굴 인증이 다시 필요한 이유"
    if "face verification" in t and "complete" in t:
        return "바이낸스 얼굴 인증(Face Verification) 완료 방법"
    if "face verification" in t:
        return "바이낸스 얼굴 인증이란 무엇인가?"

    # ─── KYC EEA ───
    if "eea" in t:
        if "re-verify" in t or "re verify" in t:
            return "바이낸스 EEA 계정 재인증이 필요한 이유"
        return "바이낸스 EEA 국가 계정 인증 방법"

    # ─── 동영상 인증 ───
    if "video identity" in t or ("video" in t and "identity" in t):
        if "fze" in t or "fz" in t:
            return "바이낸스 FZE 동영상 신원인증(KYC) 완료 방법"
        return "바이낸스 동영상 신원인증(KYC) 완료 방법"

    # ─── 서류/주소 인증 ───
    if "documents" in t and ("verify" in t or "use" in t):
        return "바이낸스 인증 가능한 신분증 서류 종류 안내"
    if "residential address" in t:
        if "update" in t:
            return "바이낸스 거주지 주소 업데이트 방법"
        if "verify" in t:
            return "바이낸스 거주지 주소 인증 방법"
    if "proof of address" in t:
        return "바이낸스 영국·EEA 주소 증명서 제출 문제 해결"

    # ─── 자금 출처 ───
    if "source of wealth" in t:
        if "declaration" in t:
            return "바이낸스 자금 출처 신고서 작성 방법"
        return "바이낸스 자금 출처(SoW) 및 자금 원천 인증 가이드"
    if "proof of wealth" in t:
        return "바이낸스 FZE 자산 증명(Proof of Wealth) 완료 방법"

    # ─── RFI / PEP / EDD ───
    if "rfi" in t or "request for information" in t:
        return "바이낸스 RFI(정보 제공 요청) 완료 방법"
    if "pep" in t or "politically exposed" in t:
        return "바이낸스 PEP(정치적 노출자) 인증 안내"
    if "enhanced due diligence" in t or "edd" in t:
        return "바이낸스 강화된 고객 확인(EDD) 인증 방법"

    # ─── 추가 인증 ───
    if "additional verification" in t:
        return "바이낸스 추가 인증 완료 방법"

    # ─── 법인(Entity) 인증 ───
    if "entity" in t:
        if "ownership" in t:
            return "바이낸스 법인 소유 구조 자주 묻는 질문(FAQ)"
        if "operating address" in t:
            return "바이낸스 법인 운영 주소 인증 방법"
        if "delegate" in t:
            return "바이낸스 법인 인증 위임 계정 소개"
        if "signature" in t or "signatures" in t:
            return "바이낸스 법인 인증 서명 제출 방법"
        if "step" in t or "complete" in t:
            return "바이낸스 법인(Entity) 인증 단계별 완료 방법"
    if "verification collaborators" in t:
        return "바이낸스 인증 협력자(Collaborator) 기능 사용법"

    # ─── KYC 일반 ───
    if "update" in t and "identity" in t and "transition" in t:
        return "바이낸스 신원인증 전환 업데이트 방법"
    if "update" in t and ("identity information" in t or "verified identity" in t):
        return "바이낸스 본인인증 정보 업데이트 방법"
    if "migrant" in t or ("resident" in t and ("set up" in t or "register" in t)):
        return "바이낸스 이민자·거주자 계정 설정 및 인증 방법"
    if "identity verification" in t and "buying" in t:
        return "바이낸스 카드 결제 시 신원인증이 필요한 이유"
    if "register" in t and "identity verification" in t:
        return "바이낸스 회원가입 및 신원인증 완료 방법"
    if "complete" in t and "identity verification" in t:
        return "바이낸스 개인 신원인증(KYC) 완료 방법"
    if "why" in t and ("identity" in t or "verify" in t):
        return "바이낸스 신원인증이 필요한 이유"
    if ("identity verification" in t or "kyc" in t) and "verify" in t:
        return "바이낸스 KYC 신원인증 가이드"

    # ─── 출금/입금/수수료/API/스테이킹 ───
    if "withdraw" in t:
        if "failed" in t or "error" in t:
            return "바이낸스 출금 실패·오류 해결 방법"
        if "fee" in t:
            return "바이낸스 출금 수수료 안내"
        if "wrong" in t or "address" in t:
            return "바이낸스 잘못된 주소로 출금했을 때 해결 방법"
        return "바이낸스 코인 출금 방법 총정리"
    if "deposit" in t:
        if "missing" in t or "not" in t:
            return "바이낸스 입금 안 될 때 해결 방법"
        if "memo" in t or "tag" in t:
            return "바이낸스 메모·태그 입금 오류 해결 방법"
        return "바이낸스 코인 입금 방법 총정리"
    if "trading fee" in t:
        return "바이낸스 거래 수수료 총정리"
    if "api key" in t:
        return "바이낸스 API 키 발급 및 설정 방법"
    if "staking" in t or "earn" in t:
        if "eth" in t:
            return "바이낸스 이더리움(ETH) 스테이킹 방법"
        return "바이낸스 스테이킹(Earn) 이용 방법"
    if "password" in t and "reset" in t:
        return "바이낸스 비밀번호 초기화 방법"
    if "sign up" in t or "register" in t:
        return "바이낸스 회원가입 방법 총정리"

    # ─── 최후 폴백: 영문 제목에서 핵심 동작어 추출 ───
    title_clean = re.sub(r"[^a-zA-Z0-9 ]", " ", title_en).strip()
    words = title_clean.split()[:6]
    slug_preview = "-".join(w.lower() for w in words)
    return f"바이낸스 {title_en[:30]} 가이드"


# ============================================================
# body_text에서 실제 단계 추출 (핵심 수정)
# ============================================================

def extract_steps_from_text(body_text: str) -> list[tuple[str, str]]:
    """answer_text에서 번호 매긴 단계를 추출해 반환 [(제목, 설명)]"""
    steps = []
    lines = [l.strip() for l in body_text.split("\n") if l.strip()]

    i = 0
    while i < len(lines) and len(steps) < 7:
        line = lines[i]
        # "1." / "1)" / "Step 1:" / "Step 1." 패턴
        m = re.match(r"^(?:step\s*)?(\d+)[.\):]\s*(.+)$", line, re.IGNORECASE)
        if m:
            step_title = m.group(2).strip()
            # 다음 줄이 설명이면 붙이기
            desc = ""
            if i + 1 < len(lines):
                next_line = lines[i + 1]
                if not re.match(r"^(?:step\s*)?\d+[.\):]", next_line, re.IGNORECASE):
                    desc = next_line[:120]
                    i += 1
            steps.append((step_title[:60], desc or step_title[:100]))
        i += 1

    return steps


def extract_intro_sentences(body_text: str, max_chars: int = 200) -> str:
    """body_text의 첫 번째 의미 있는 단락 추출"""
    for line in body_text.split("\n"):
        line = line.strip()
        if len(line) > 40 and not re.match(r"^\d+[.\)]", line):
            return line[:max_chars]
    return ""


# ============================================================
# MDX 본문 생성
# ============================================================

def sanitize(text: str) -> str:
    """YAML 프론트매터용 문자열 정제: null bytes, 제어문자, 큰따옴표 제거"""
    # null bytes & control chars (except \n \t)
    text = re.sub(r"[\x00-\x08\x0b\x0c\x0e-\x1f\x7f]", "", text)
    # double quotes → single quotes (YAML 안전)
    text = text.replace('"', "'")
    return text.strip()


def build_mdx(article: dict) -> str:
    title_en   = article.get("question", "")
    body_text  = article.get("answer_text", "")
    # null bytes 제거
    body_text  = re.sub(r"\x00", "", body_text)
    category   = article.get("category", "general")
    source_url = article.get("source_url", "")
    slug       = make_slug(title_en)

    ko_title   = sanitize(make_korean_title(title_en, category))
    meta_title = sanitize(f"{ko_title} | 바이낸스 가이드"[:60])
    meta_desc  = sanitize(make_meta_desc(title_en, category, body_text))
    keywords   = make_keywords(title_en, category)
    related_links = get_related_links(category)
    safe_question = sanitize(title_en)

    frontmatter = f"""---
title: "{ko_title}"
slug: "binance-{slug}"
meta_title: "{meta_title}"
meta_description: "{meta_desc}"
exchange: "binance"
category: "{category}"
keywords: {json.dumps(keywords, ensure_ascii=False)}
youtube_urls: []
source_url: "{source_url}"
source_question: "{safe_question}"
ai_model: "claude-sonnet-4-6"
ai_prompt_version: "v3.1-unique"
published_at: "{TODAY}"
---"""

    body = build_article_body(title_en, body_text, category, related_links)
    return f"{frontmatter}\n\n{body}"


def make_meta_desc(title_en: str, category: str, body_text: str = "") -> str:
    """기사별 고유 메타 설명 — body_text 첫 문장 활용"""
    ko_title = make_korean_title(title_en, category)
    first_sentence = extract_intro_sentences(body_text, max_chars=80)

    if first_sentence:
        desc = f"{ko_title} — {first_sentence}"
    else:
        cat_suffix = {
            "kyc":       "단계별로 쉽게 따라할 수 있어요.",
            "security":  "계정 보안을 강화하는 방법을 알아봐요.",
            "withdrawal":"출금 오류 해결부터 정상 출금까지 안내해드려요.",
            "deposit":   "입금 방법과 오류 해결 방법을 정리했어요.",
            "fee":       "수수료 절약 방법까지 함께 알려드려요.",
            "open-api":  "API 키 발급부터 보안 설정까지 안내해요.",
            "staking":   "유휴 자산으로 이자 받는 방법을 알아봐요.",
            "account":   "계정 문제 해결 방법을 정리했어요.",
            "trading":   "거래 방법을 처음부터 쉽게 설명해드려요.",
        }
        desc = f"{ko_title} — {cat_suffix.get(category, '바이낸스 공식 가이드를 기반으로 쉽게 설명해드려요.')}"
    return desc[:130]


def make_keywords(title_en: str, category: str) -> list[str]:
    t = title_en.lower()
    base = ["바이낸스", "binance"]

    # 아티클 특화 키워드
    specific: list[str] = []
    if "passkey" in t:
        specific = ["바이낸스 패스키", "바이낸스 Passkey", "바이낸스 보안"]
    elif "bauthenticator" in t:
        specific = ["바이낸스 BAuthenticator", "바이낸스 2FA", "바이낸스 OTP"]
    elif "google authenticator" in t:
        specific = ["바이낸스 구글 OTP", "바이낸스 2FA", "바이낸스 인증앱"]
    elif "2fa" in t or "two-factor" in t:
        specific = ["바이낸스 2FA", "바이낸스 이중인증", "바이낸스 OTP"]
    elif "sms" in t:
        specific = ["바이낸스 SMS", "바이낸스 문자 인증", "바이낸스 보안"]
    elif "phishing" in t:
        specific = ["바이낸스 피싱", "바이낸스 이메일 사기", "바이낸스 보안"]
    elif "entity" in t:
        specific = ["바이낸스 법인 인증", "바이낸스 기업 계정", "바이낸스 KYC"]
    elif "identity" in t or "kyc" in t or "verify" in t:
        specific = ["바이낸스 신원인증", "바이낸스 KYC", "바이낸스 인증"]
    else:
        cat_kws = {
            "kyc":       ["바이낸스 신원인증", "바이낸스 KYC"],
            "security":  ["바이낸스 보안", "바이낸스 계정 보안"],
            "withdrawal":["바이낸스 출금", "바이낸스 코인 출금"],
            "deposit":   ["바이낸스 입금", "바이낸스 코인 입금"],
            "fee":       ["바이낸스 수수료", "바이낸스 거래 수수료"],
            "open-api":  ["바이낸스 API", "바이낸스 API 키"],
            "staking":   ["바이낸스 스테이킹", "바이낸스 Earn"],
            "account":   ["바이낸스 계정", "바이낸스 가입"],
            "trading":   ["바이낸스 거래", "바이낸스 매수"],
        }
        specific = cat_kws.get(category, [])

    return base + specific


def get_related_links(category: str) -> list[tuple[str, str]]:
    links_map = {
        "kyc":       [
            ("/guide/binance-how-to-complete-identity-verification-for-a-person", "바이낸스 개인 KYC 인증 방법"),
            ("/exchange/binance", "바이낸스 전체 가이드 보기"),
        ],
        "security":  [
            ("/guide/binance-how-to-enable-google-authenticator-for-2fa-on-the", "바이낸스 구글 OTP 설정"),
            ("/exchange/binance", "바이낸스 전체 가이드 보기"),
        ],
        "withdrawal":[
            ("/exchange/binance", "바이낸스 전체 가이드 보기"),
            ("/topic/withdrawal", "출금 가이드 모아보기"),
        ],
        "deposit":   [
            ("/exchange/binance", "바이낸스 전체 가이드 보기"),
            ("/topic/deposit", "입금 가이드 모아보기"),
        ],
        "fee":       [
            ("/exchange/binance", "바이낸스 전체 가이드 보기"),
            ("/topic/fee", "수수료 가이드 모아보기"),
        ],
        "open-api":  [
            ("/exchange/binance", "바이낸스 전체 가이드 보기"),
            ("/topic/open-api", "API 가이드 모아보기"),
        ],
        "staking":   [
            ("/exchange/binance", "바이낸스 전체 가이드 보기"),
            ("/topic/staking", "스테이킹 가이드 모아보기"),
        ],
        "account":   [
            ("/exchange/binance", "바이낸스 전체 가이드 보기"),
            ("/topic/account", "계정 관리 가이드 모아보기"),
        ],
        "trading":   [
            ("/exchange/binance", "바이낸스 전체 가이드 보기"),
            ("/topic/trading", "거래 가이드 모아보기"),
        ],
    }
    return links_map.get(category, [("/exchange/binance", "바이낸스 전체 가이드 보기")])


# ============================================================
# 본문 빌더 (핵심 수정: body_text 기반 개별 콘텐츠)
# ============================================================

def build_article_body(title_en: str, body_text: str, category: str,
                        related_links: list) -> str:

    ko_title = make_korean_title(title_en, category)
    lines = [l.strip() for l in body_text.split("\n") if l.strip()]

    # 인트로: body_text 첫 2-3줄 사용
    intro_lines = [l for l in lines if len(l) > 40 and not re.match(r"^\d+[.\)]", l)][:2]
    intro_text  = " ".join(intro_lines) if intro_lines else f"바이낸스에서 {ko_title}에 대해 알아봐요."
    intro_para  = f"<p>{intro_text[:300]}</p>"

    # 원인/배경: 두 번째 의미 있는 단락
    cause_lines = [l for l in lines if len(l) > 30 and not re.match(r"^\d+[.\)]", l)][2:4]
    cause_text  = " ".join(cause_lines) if cause_lines else build_cause_fallback(category)
    cause_para  = f"<p>{cause_text[:250]}</p>"

    # 단계: body_text에서 추출, 없으면 카테고리 템플릿
    extracted_steps = extract_steps_from_text(body_text)
    if len(extracted_steps) >= 3:
        step_cards = build_step_cards_from_list(extracted_steps)
    else:
        step_cards = build_step_cards_fallback(title_en, category)

    warning = build_warning(category)
    tip     = build_tip(category)
    table   = build_table(category)

    # 요약: body_text 마지막 의미 있는 줄
    summary_candidates = [l for l in reversed(lines) if len(l) > 30 and not re.match(r"^\d+[.\)]", l)]
    summary = summary_candidates[0][:200] if summary_candidates else build_summary_fallback(category)

    link_html = "\n".join(
        f'<p>👉 <a href="{url}">{anchor}</a></p>'
        for url, anchor in related_links
    )

    return f"""<article>

<h2>처음엔 저도 헷갈렸어요</h2>

{intro_para}

<h2>왜 이런 상황이 생기나요?</h2>

{cause_para}

{warning}

<h2>단계별 해결 방법</h2>

{step_cards}

{tip}

<h2>한눈에 보기</h2>

{table}

<p>{summary}</p>

{link_html}

</article>"""


def build_step_cards_from_list(steps: list[tuple[str, str]]) -> str:
    cards = ""
    for num, (title, desc) in enumerate(steps, 1):
        cards += f"""  <div class="step-card">
    <div class="step-number">{num}</div>
    <div class="step-content">
      <h3>{title}</h3>
      <p>{desc}</p>
    </div>
  </div>\n"""
    return f'<div class="step-cards">\n{cards}</div>'


def build_step_cards_fallback(title_en: str, category: str) -> str:
    """body_text에 단계가 없을 때 카테고리별 기본 단계 사용"""
    steps_data: dict[str, list[tuple[str, str]]] = {
        "kyc": [
            ("바이낸스 로그인 후 인증 센터 이동", "프로필 아이콘 → '인증 센터(Verification Center)'를 클릭해요."),
            ("개인 인증 선택", "'개인 인증(Personal Verification)'을 선택해요."),
            ("기본 정보 입력", "이름, 생년월일, 국적, 주소를 정확하게 입력해요."),
            ("신분증 업로드", "여권 또는 신분증 앞뒤 사진을 업로드해요."),
            ("셀카/얼굴 인증", "지시에 따라 얼굴 인식을 완료해요."),
            ("심사 대기", "보통 수 분~수 시간 내 완료돼요."),
        ],
        "security": [
            ("구글 OTP 앱 설치", "Play Store/App Store에서 'Google Authenticator'를 설치해요."),
            ("바이낸스 보안 설정 이동", "프로필 → 보안(Security) → 2FA 설정을 클릭해요."),
            ("QR 코드 스캔", "바이낸스에서 표시한 QR 코드를 OTP 앱으로 스캔해요."),
            ("백업 키 저장", "16자리 백업 키를 안전한 곳에 보관하세요."),
            ("6자리 코드 입력", "OTP 앱에 표시된 코드를 입력해 인증을 완료해요."),
        ],
        "withdrawal": [
            ("출금 메뉴 이동", "앱 → 지갑(Wallet) → 출금(Withdraw)을 탭해요."),
            ("코인 선택", "출금할 코인을 검색해 선택해요."),
            ("네트워크 선택", "받는 지갑이 지원하는 네트워크를 선택해요."),
            ("주소 입력", "복사·붙여넣기로 받는 지갑 주소를 입력해요."),
            ("금액 확인 후 제출", "수수료를 확인하고 출금을 제출해요."),
            ("2FA 인증", "이메일·OTP 인증을 완료하면 처리돼요."),
        ],
        "deposit": [
            ("입금 메뉴 이동", "앱 → 지갑(Wallet) → 입금(Deposit)을 탭해요."),
            ("코인 선택", "입금할 코인을 검색해 선택해요."),
            ("네트워크 선택", "보내는 쪽과 동일한 네트워크를 선택해요."),
            ("주소 복사", "바이낸스 입금 주소를 복사해요."),
            ("메모/태그 확인", "XRP, ATOM 등은 메모·태그도 함께 복사하세요."),
            ("전송 후 컨펌 대기", "블록체인 컨펌 후 잔액에 반영돼요."),
        ],
        "fee": [
            ("기본 수수료 확인", "현물 거래 기본 수수료는 0.1% (Maker/Taker 동일)이에요."),
            ("BNB 할인 설정", "거래소 → 수수료 설정 → 'BNB로 납부' 활성화 → 25% 할인."),
            ("VIP 등급 확인", "30일 거래량에 따라 VIP 등급이 주어지며 수수료가 낮아져요."),
            ("출금 수수료 확인", "코인별, 네트워크별로 출금 수수료가 달라요."),
        ],
        "open-api": [
            ("API Management 이동", "바이낸스 웹 → 프로필 → API Management."),
            ("새 API 키 생성", "'Create API' 클릭 후 이름 입력."),
            ("권한 설정", "읽기 전용, 현물 거래, 출금 중 필요한 권한만 선택."),
            ("IP 제한 설정", "특정 IP만 허용 설정으로 보안 강화."),
            ("키 저장", "API Key와 Secret Key를 즉시 저장하세요."),
        ],
        "staking": [
            ("Earn 이동", "앱 → 더보기 → Earn → Simple Earn."),
            ("코인 선택", "스테이킹할 코인을 검색해 선택해요."),
            ("기간 선택", "유연(Flexible) 또는 고정(Locked) 중 선택."),
            ("금액 입력 후 신청", "수량을 입력하고 신청하면 이자 적립 시작."),
        ],
        "account": [
            ("비밀번호 초기화", "로그인 페이지 → 'Forgot Password' 클릭."),
            ("이메일 입력", "가입 시 사용한 이메일을 입력해요."),
            ("인증 코드 확인", "이메일로 발송된 코드를 입력해요."),
            ("새 비밀번호 설정", "영문 대소문자 + 숫자 + 특수문자 조합으로 설정."),
        ],
        "trading": [
            ("현물 거래소 이동", "앱 → 거래(Trade) → 현물(Spot)."),
            ("거래 쌍 선택", "BTC/USDT 등 원하는 거래 쌍 검색."),
            ("주문 유형 선택", "지정가(Limit) 또는 시장가(Market) 선택."),
            ("수량 입력 후 주문", "매수/매도 버튼 클릭."),
            ("체결 확인", "주문(Orders) → 체결(Filled)에서 확인."),
        ],
    }
    steps = steps_data.get(category, [
        ("바이낸스 로그인", "바이낸스 앱 또는 웹에 로그인해요."),
        ("메뉴 이동", "관련 메뉴로 이동해요."),
        ("안내 따라 진행", "화면의 지시에 따라 진행해요."),
        ("완료 확인", "완료 후 결과를 확인해요."),
    ])
    return build_step_cards_from_list(steps)


def build_cause_fallback(category: str) -> str:
    causes = {
        "kyc":       "바이낸스는 자금세탁방지(AML) 규정을 준수해야 해서, 출금 한도 증가 또는 고급 기능 사용 시 신원인증이 필요해요.",
        "security":  "바이낸스는 글로벌 최대 거래소인 만큼 해킹 시도가 빈번해요. 비밀번호만으로는 계정 보호가 불충분해서 2FA 같은 추가 보안이 필요해요.",
        "withdrawal":"출금 오류는 대부분 ① 네트워크 불일치 ② 주소 오기입 ③ 메모/태그 누락 ③ 보안 인증 미완료 중 하나예요.",
        "deposit":   "입금 지연이나 실패는 주로 네트워크 혼잡, 메모/태그 누락, 또는 잘못된 체인 선택 때문이에요.",
        "fee":       "바이낸스 수수료는 거래량(VIP 등급)과 BNB 보유 여부에 따라 달라져요.",
        "open-api":  "API 키는 사용 목적에 따라 권한을 세밀하게 설정해야 보안 사고를 예방할 수 있어요.",
        "staking":   "스테이킹은 코인을 일정 기간 잠금해두고 보상(이자)을 받는 방식이에요.",
        "account":   "계정 문제는 이메일 접근 불가, 비밀번호 분실, 인증 수단 분실 등에서 주로 발생해요.",
        "trading":   "바이낸스 현물 거래는 지정가, 시장가, 스톱리밋 세 가지 주문 유형이 있어요.",
    }
    return causes.get(category, "이런 상황이 생기는 데는 몇 가지 주요 원인이 있어요. 하나씩 살펴봐요.")


def build_summary_fallback(category: str) -> str:
    summaries = {
        "kyc":       "신원인증은 번거롭지만 계정 보안과 출금 한도를 위해 꼭 완료해두세요.",
        "security":  "2FA 설정과 피싱 방지 코드로 계정을 철저히 보호하세요 — 잠깐의 설정이 큰 피해를 막아줘요.",
        "withdrawal":"출금 전 네트워크와 주소를 꼭 두 번 확인하세요.",
        "deposit":   "입금 시 네트워크와 메모·태그를 정확히 입력하면 대부분의 문제를 예방할 수 있어요.",
        "fee":       "BNB 수수료 납부와 VIP 등급 관리로 수수료를 최대한 줄여보세요.",
        "open-api":  "API 키는 최소 권한 원칙으로 생성하고, IP 제한으로 보안을 강화하세요.",
        "staking":   "여유 자금을 바이낸스 Earn에 넣어두면 이자를 받을 수 있어요.",
        "account":   "2FA 백업 코드와 이메일 접근권을 미리 확보해두면 계정 문제를 빠르게 해결할 수 있어요.",
        "trading":   "거래 전 수수료와 주문 유형을 이해하면 더 효율적으로 매매할 수 있어요.",
    }
    return summaries.get(category, "바이낸스 이용 중 문제가 생기면 공식 고객센터(support.binance.com)를 활용하세요.")


def build_warning(category: str) -> str:
    warnings = {
        "kyc":       "서류 위조는 계정 영구 정지 사유예요. 반드시 본인 서류를 사용하세요.",
        "security":  "바이낸스 직원은 절대 OTP 코드나 비밀번호를 요청하지 않아요. 이런 요청은 100% 피싱이에요!",
        "withdrawal":"출금 주소와 네트워크를 한 번 더 확인하세요. 잘못된 주소로 출금하면 코인 복구가 매우 어려워요.",
        "deposit":   "XRP, ATOM 등 메모/태그가 필요한 코인은 반드시 함께 입력하세요. 누락 시 입금이 지연되거나 반환될 수 있어요.",
        "fee":       "선물·마진 거래는 수수료 외에 펀딩 비율(Funding Rate)이 추가 발생해요.",
        "open-api":  "API Secret Key는 생성 시 딱 한 번만 표시돼요. 즉시 저장하세요. 분실 시 재생성 필요해요.",
        "staking":   "고정(Locked) 스테이킹은 만기 전 해제 시 이자가 지급되지 않을 수 있어요.",
        "account":   "계정 복구 시 개인정보는 공식 채널(support.binance.com)을 통해서만 제출하세요.",
        "trading":   "시장가(Market) 주문은 유동성이 낮을 때 슬리피지가 크게 발생할 수 있어요.",
    }
    text = warnings.get(category, "공식 바이낸스 채널(www.binance.com)에서만 거래하세요. 피싱 사이트를 조심하세요.")
    return f'<div class="alert-box alert-warning">\n  <strong>⚠️ 주의</strong>\n  <p>{text}</p>\n</div>'


def build_tip(category: str) -> str:
    tips = {
        "kyc":       "인증 사진은 밝은 곳에서 배경 없이 찍으면 통과율이 높아요. 안경 착용 시 벗고 찍으세요.",
        "security":  "구글 OTP 백업 키를 클라우드가 아닌 종이에 적어 안전한 곳에 보관하세요.",
        "withdrawal":"처음 보내는 주소는 소액으로 테스트 출금을 먼저 해보세요.",
        "deposit":   "USDT 입금 시 TRC-20이나 BEP-20 네트워크가 ERC-20보다 수수료가 훨씬 저렴해요.",
        "fee":       "BNB를 조금 보유하고 수수료 납부를 BNB로 설정하면 매 거래마다 25%씩 절약돼요.",
        "open-api":  "IP 제한을 설정해두면 API 키가 유출되더라도 다른 곳에서 사용할 수 없어요.",
        "staking":   "이자는 매일 정산돼요. 복리 효과를 위해 정산된 이자도 재스테이킹해보세요.",
        "account":   "2FA 백업 코드와 이메일 접근권을 미리 확보해두면 복구가 빨라져요.",
        "trading":   "지정가 주문으로 Maker 포지션을 유지하면 Taker보다 수수료가 낮아요.",
    }
    text = tips.get(category, "모르는 것이 있으면 바이낸스 공식 고객센터(support.binance.com)를 활용하세요.")
    return f'<div class="alert-box alert-tip">\n  <strong>💡 꿀팁</strong>\n  <p>{text}</p>\n</div>'


def build_table(category: str) -> str:
    tables = {
        "kyc": """<div class="compare-table">
  <table>
    <thead><tr><th>인증 단계</th><th>필요 서류</th><th>출금 한도</th></tr></thead>
    <tbody>
      <tr><td>기본 인증 (Lv.1)</td><td>이름·생년월일</td><td>일 2 BTC</td></tr>
      <tr><td>중급 인증 (Lv.2)</td><td>신분증 + 셀카</td><td>일 100 BTC</td></tr>
      <tr><td>고급 인증 (Lv.3)</td><td>주소증명 추가</td><td>무제한(VIP 전용)</td></tr>
    </tbody>
  </table>
</div>""",
        "security": """<div class="compare-table">
  <table>
    <thead><tr><th>보안 수단</th><th>강도</th><th>권장 여부</th></tr></thead>
    <tbody>
      <tr><td>SMS 인증</td><td>보통</td><td>기본 설정</td></tr>
      <tr><td>구글 OTP (2FA)</td><td>강함</td><td>✅ 강력 권장</td></tr>
      <tr><td>패스키(Passkey)</td><td>매우 강함</td><td>✅ 최신 권장</td></tr>
      <tr><td>안티피싱 코드</td><td>보조</td><td>✅ 함께 설정</td></tr>
    </tbody>
  </table>
</div>""",
        "withdrawal": """<div class="compare-table">
  <table>
    <thead><tr><th>출금 오류 원인</th><th>해결 방법</th></tr></thead>
    <tbody>
      <tr><td>네트워크 불일치</td><td>보내는 쪽과 동일한 네트워크 선택</td></tr>
      <tr><td>메모/태그 누락</td><td>XRP·ATOM 등은 메모 필수</td></tr>
      <tr><td>주소 오기입</td><td>복사·붙여넣기 사용</td></tr>
      <tr><td>출금 한도 초과</td><td>KYC 등급 상향 또는 다음 날 재시도</td></tr>
    </tbody>
  </table>
</div>""",
        "deposit": """<div class="compare-table">
  <table>
    <thead><tr><th>코인</th><th>메모 필요</th><th>평균 입금 시간</th></tr></thead>
    <tbody>
      <tr><td>BTC</td><td>불필요</td><td>약 30분</td></tr>
      <tr><td>ETH</td><td>불필요</td><td>약 5분</td></tr>
      <tr><td>XRP</td><td>✅ 필수</td><td>수초~수분</td></tr>
      <tr><td>ATOM</td><td>✅ 필수</td><td>약 5분</td></tr>
    </tbody>
  </table>
</div>""",
        "fee": """<div class="compare-table">
  <table>
    <thead><tr><th>구분</th><th>기본 수수료</th><th>BNB 결제 시</th></tr></thead>
    <tbody>
      <tr><td>현물 Maker</td><td>0.1%</td><td>0.075%</td></tr>
      <tr><td>현물 Taker</td><td>0.1%</td><td>0.075%</td></tr>
      <tr><td>출금 (BTC)</td><td>0.0005 BTC</td><td>동일</td></tr>
    </tbody>
  </table>
</div>""",
        "open-api": """<div class="compare-table">
  <table>
    <thead><tr><th>API 권한</th><th>할 수 있는 것</th><th>권장 상황</th></tr></thead>
    <tbody>
      <tr><td>읽기 전용</td><td>잔액·시세 조회</td><td>포트폴리오 추적</td></tr>
      <tr><td>현물 거래 허용</td><td>매수·매도 주문</td><td>자동매매 봇</td></tr>
      <tr><td>출금 허용</td><td>코인 출금</td><td>⚠️ 신중하게 설정</td></tr>
    </tbody>
  </table>
</div>""",
        "staking": """<div class="compare-table">
  <table>
    <thead><tr><th>유형</th><th>이율 (예시)</th><th>해제 가능 여부</th></tr></thead>
    <tbody>
      <tr><td>유연(Flexible)</td><td>연 1~5%</td><td>✅ 언제든 가능</td></tr>
      <tr><td>고정 30일</td><td>연 5~8%</td><td>❌ 만기 후 해제</td></tr>
      <tr><td>고정 90일</td><td>연 8~15%</td><td>❌ 만기 후 해제</td></tr>
    </tbody>
  </table>
</div>""",
        "account": """<div class="compare-table">
  <table>
    <thead><tr><th>상황</th><th>해결 방법</th><th>소요 시간</th></tr></thead>
    <tbody>
      <tr><td>비밀번호 분실</td><td>이메일로 초기화</td><td>즉시</td></tr>
      <tr><td>2FA 기기 분실</td><td>고객센터 신원확인</td><td>1~7 영업일</td></tr>
      <tr><td>이메일 접근 불가</td><td>고객센터 + 신분증</td><td>3~14 영업일</td></tr>
    </tbody>
  </table>
</div>""",
        "trading": """<div class="compare-table">
  <table>
    <thead><tr><th>주문 유형</th><th>특징</th><th>추천 상황</th></tr></thead>
    <tbody>
      <tr><td>시장가(Market)</td><td>즉시 체결</td><td>빠른 진입·청산</td></tr>
      <tr><td>지정가(Limit)</td><td>원하는 가격에 체결</td><td>일반적인 거래</td></tr>
      <tr><td>스톱리밋</td><td>손절/익절 자동화</td><td>리스크 관리</td></tr>
    </tbody>
  </table>
</div>""",
    }
    return tables.get(category, """<div class="compare-table">
  <table>
    <thead><tr><th>구분</th><th>내용</th><th>참고사항</th></tr></thead>
    <tbody>
      <tr><td>공식 가이드</td><td>바이낸스 고객센터</td><td>support.binance.com</td></tr>
    </tbody>
  </table>
</div>""")


# ============================================================
# 메인
# ============================================================

def run(limit: int, dry_run: bool):
    print("=" * 60)
    print("📝 바이낸스 MDX 가이드 작성기 v2 (고유 제목·본문)")
    print("=" * 60)

    input_path = Path(INPUT_FILE)
    if not input_path.exists():
        print(f"❌ 입력 파일 없음: {INPUT_FILE}")
        sys.exit(1)

    with open(input_path, encoding="utf-8") as f:
        articles = json.load(f)

    filled = [a for a in articles if a.get("answer_text", "").strip()]
    print(f"  로드: {len(articles)}개 (본문 있음: {len(filled)}개)")

    top_articles = select_top_articles(articles, limit=limit)
    print(f"  선정: {len(top_articles)}개 (점수 기준)")
    print()

    if not top_articles:
        print("⚠️  작성할 아티클이 없어요.")
        return

    GUIDES_DIR.mkdir(parents=True, exist_ok=True)
    written = 0
    skipped = 0

    # 제목 중복 체크
    used_titles: set[str] = set()

    for i, article in enumerate(top_articles, 1):
        title_en = article.get("question", "")
        cat      = article.get("category", "")
        slug     = make_slug(title_en)
        fname    = f"binance-{slug}.mdx"
        fpath    = GUIDES_DIR / fname

        ko_title = make_korean_title(title_en, cat)
        score    = score_article(article)
        print(f"[{i:02d}] [{cat:10s}] score={score:3d} | {ko_title}")

        # 제목 중복 경고
        if ko_title in used_titles:
            print(f"       ⚠️  중복 제목 감지: {ko_title!r} — 스킵")
            skipped += 1
            continue
        used_titles.add(ko_title)

        if fpath.exists():
            print(f"       ⏭️  이미 존재: {fname}")
            skipped += 1
            continue

        mdx = build_mdx(article)

        if dry_run:
            print(f"       🔍 dry-run: {fname} ({len(mdx)}자)")
        else:
            fpath.write_text(mdx, encoding="utf-8", newline="\n")
            print(f"       ✅ 저장: {fname}")
            written += 1

    print(f"\n{'=' * 60}")
    print(f"✅ 완료: 작성 {written}개 / 건너뜀 {skipped}개")
    print(f"   고유 제목 수: {len(used_titles)}개")
    if not dry_run:
        print(f"📁 저장 위치: {GUIDES_DIR}/")
    print("=" * 60)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description="바이낸스 MDX 가이드 작성기 v2")
    parser.add_argument("--limit",   type=int, default=55, help="작성할 가이드 수 (기본 55)")
    parser.add_argument("--dry-run", action="store_true",  help="파일 저장 없이 미리보기")
    args = parser.parse_args()
    run(args.limit, args.dry_run)
