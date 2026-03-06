"""
Supabase 가이드 업로더

실행:
    python publisher.py data/guides_upbit_YYYYMMDD_HHMM.json          # dry-run
    python publisher.py data/guides_upbit_YYYYMMDD_HHMM.json --publish # 실제 업로드
"""

import json
import os
import argparse
from datetime import datetime, timezone
from dotenv import load_dotenv
from supabase import create_client

load_dotenv()

supabase = create_client(
    os.environ["SUPABASE_URL"],
    os.environ["SUPABASE_SERVICE_ROLE_KEY"],
)


def publish_guides(
    guides_file: str,
    auto_publish: bool = True,
    dry_run: bool = True,
) -> None:
    with open(guides_file, "r", encoding="utf-8") as f:
        guides = json.load(f)

    # 거래소 ID 매핑 캐시
    ex_resp = supabase.table("exchanges").select("id, name").execute()
    ex_map: dict[str, str] = {ex["name"]: ex["id"] for ex in ex_resp.data}

    print(f"\n{'=' * 50}")
    print(f"📤 Supabase 업로드 {'[DRY RUN]' if dry_run else '[실제]'}")
    print(f"   가이드: {len(guides)}개 / 자동발행: {'Yes' if auto_publish else 'No'}")
    print(f"{'=' * 50}")

    success = failed = skipped = 0

    for guide in guides:
        slug = guide.get("slug", "").strip()
        if not slug:
            print(f"  ⚠️ slug 없음 — 스킵")
            skipped += 1
            continue

        # 중복 확인
        existing = supabase.table("guides").select("id").eq("slug", slug).execute()
        if existing.data:
            print(f"  ⏭️  중복: {slug}")
            skipped += 1
            continue

        record = {
            "slug": slug,
            "title": guide["title"],
            "meta_title": guide.get("meta_title") or guide["title"],
            "meta_description": guide.get("meta_description", ""),
            "body": guide["body"],
            "exchange_id": ex_map.get(guide.get("source_exchange", "")),
            "category": guide.get("category", "general"),
            "source_exchange": guide.get("source_exchange", ""),
            "source_url": guide.get("source_url", ""),
            "source_question": guide.get("source_question", ""),
            "ai_model": guide.get("ai_model", ""),
            "ai_prompt_version": guide.get("ai_prompt_version", ""),
            "keywords": guide.get("keywords", []),
            "youtube_urls": guide.get("youtube_urls", []),
            "is_published": auto_publish,
            "is_auto_generated": True,
            "published_at": datetime.now(timezone.utc).isoformat() if auto_publish else None,
        }

        if dry_run:
            print(f"  🔍 [DRY] {slug[:50]} → {guide['title'][:40]}")
            success += 1
            continue

        try:
            supabase.table("guides").insert(record).execute()
            print(f"  ✅ {slug}")
            success += 1
        except Exception as e:
            print(f"  ❌ {slug}: {e}")
            failed += 1

    print(f"\n{'=' * 50}")
    print(f"📊 결과: 성공 {success} / 실패 {failed} / 중복/스킵 {skipped}")
    if dry_run:
        print("   ※ DRY RUN — 실제 업로드 없음. --publish 플래그로 실행하세요.")
    print(f"{'=' * 50}")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description="가이드 JSON → Supabase 업로드")
    parser.add_argument("guides_file", help="guides JSON 파일 경로")
    parser.add_argument("--publish", action="store_true", help="실제 업로드 (기본: dry-run)")
    parser.add_argument("--no-publish", dest="auto_publish", action="store_false",
                        help="발행 상태 false로 저장")
    parser.set_defaults(auto_publish=True)
    args = parser.parse_args()

    publish_guides(
        guides_file=args.guides_file,
        auto_publish=args.auto_publish,
        dry_run=not args.publish,
    )
