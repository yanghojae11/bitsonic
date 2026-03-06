"""
전체 파이프라인 오케스트레이터

실행:
    python pipeline.py                         # 업비트 전체 (테스트: 10개 FAQ)
    python pipeline.py --exchange upbit        # 업비트만
    python pipeline.py --exchange upbit --limit 5 --per-faq 2   # 테스트용
    python pipeline.py --exchange upbit --limit 5 --per-faq 2 --write  # MDX 파일 생성
"""

import argparse
import sys
from upbit_scraper import run_upbit_scraper
from ai_rewriter import process_faqs
from content_generator import publish_guides


SCRAPER_MAP = {
    "upbit": run_upbit_scraper,
    # 추후 거래소 추가:
    # "bithumb": run_bithumb_scraper,
    # "binance": run_binance_scraper,
}


def run_pipeline(
    exchange: str = "upbit",
    limit: int | None = None,
    guides_per_faq: int = 3,
    dry_run: bool = True,
) -> None:
    print("=" * 60)
    print(f"🚀 Bitsonic 콘텐츠 파이프라인 [{exchange}]")
    print("=" * 60)

    # Phase A: 스크래핑
    print(f"\n📥 Phase A: {exchange} FAQ 스크래핑...")
    scraper = SCRAPER_MAP.get(exchange)
    if not scraper:
        print(f"❌ 지원하지 않는 거래소: {exchange}")
        print(f"   지원 목록: {list(SCRAPER_MAP.keys())}")
        sys.exit(1)

    raw_file = scraper()

    # Phase B: AI 재작성
    print(f"\n🤖 Phase B: AI 재작성 (limit={limit}, per_faq={guides_per_faq})...")
    guides_file = process_faqs(
        input_file=raw_file,
        limit=limit,
        guides_per_faq=guides_per_faq,
    )

    # Phase C: MDX 파일 생성
    print(f"\n📄 Phase C: MDX 파일 생성 ({'실제' if not dry_run else 'DRY RUN'})...")
    publish_guides(
        guides_file=guides_file,
        dry_run=dry_run,
    )

    print("\n✅ 파이프라인 완료!")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description="Bitsonic 콘텐츠 파이프라인")
    parser.add_argument("--exchange", "-e", default="upbit", help="거래소 (기본: upbit)")
    parser.add_argument("--limit", "-l", type=int, help="처리할 FAQ 수 제한")
    parser.add_argument("--per-faq", "-p", type=int, default=3, help="FAQ당 가이드 수 (기본: 3)")
    parser.add_argument("--write", action="store_true", help="MDX 파일 실제 생성 (기본: dry-run)")
    args = parser.parse_args()

    run_pipeline(
        exchange=args.exchange,
        limit=args.limit,
        guides_per_faq=args.per_faq,
        dry_run=not args.write,
    )
