"""
Converts generated guide JSON → MDX files in content/guides/
Replaces publisher.py (no more Supabase).

Usage:
    python content_generator.py data/guides_upbit_YYYYMMDD_HHMM.json --dry-run
    python content_generator.py data/guides_upbit_YYYYMMDD_HHMM.json
"""

import json
import os
import sys
from datetime import datetime


def generate_mdx(guide: dict) -> str:
    """Convert a guide dict to MDX with YAML frontmatter."""
    title = guide['title'].replace('"', '\\"')
    meta_title = guide.get('meta_title', guide['title']).replace('"', '\\"')
    meta_desc = guide.get('meta_description', '').replace('"', '\\"')
    source_q = guide.get('source_question', '').replace('"', '\\"')

    return f"""---
title: "{title}"
slug: "{guide['slug']}"
meta_title: "{meta_title}"
meta_description: "{meta_desc}"
exchange: "{guide.get('source_exchange', '')}"
category: "{guide.get('category', 'general')}"
keywords: {json.dumps(guide.get('keywords', []), ensure_ascii=False)}
youtube_urls: {json.dumps(guide.get('youtube_urls', []), ensure_ascii=False)}
source_url: "{guide.get('source_url', '')}"
source_question: "{source_q}"
ai_model: "{guide.get('ai_model', '')}"
ai_prompt_version: "{guide.get('ai_prompt_version', '')}"
published_at: "{datetime.now().strftime('%Y-%m-%d')}"
---

{guide.get('body', '')}
"""


def publish_guides(guides_file: str, content_dir: str = None, dry_run: bool = False):
    """Convert guide JSON to MDX files."""
    if content_dir is None:
        project_root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
        content_dir = os.path.join(project_root, 'content', 'guides')

    os.makedirs(content_dir, exist_ok=True)

    with open(guides_file, 'r', encoding='utf-8') as f:
        guides = json.load(f)

    print(f"\n{'=' * 50}")
    print(f"📄 MDX Generator {'(DRY RUN)' if dry_run else ''}")
    print(f"   Guides: {len(guides)}")
    print(f"   Output: {content_dir}")
    print(f"{'=' * 50}")

    success, skipped = 0, 0
    for guide in guides:
        slug = guide.get('slug', '')
        if not slug:
            continue
        filepath = os.path.join(content_dir, f"{slug}.mdx")
        if os.path.exists(filepath):
            print(f"  ⏭️ exists: {slug}")
            skipped += 1
            continue
        if dry_run:
            print(f"  🔍 [DRY] {slug} → {guide['title'][:40]}")
            success += 1
            continue
        with open(filepath, 'w', encoding='utf-8') as f:
            f.write(generate_mdx(guide))
        print(f"  ✅ {slug}.mdx")
        success += 1

    print(f"\n📊 Result: created {success} / skipped {skipped}")
    if dry_run:
        print("   ※ DRY RUN — 실제 파일 생성 없음. --dry-run 없이 재실행하세요.")
    print(f"{'=' * 50}")


if __name__ == '__main__':
    import argparse
    parser = argparse.ArgumentParser(description='Guide JSON → MDX 파일 생성')
    parser.add_argument('guides_file', help='guides JSON 파일 경로')
    parser.add_argument('--dry-run', action='store_true', help='시뮬레이션 (파일 생성 안 함)')
    parser.add_argument('--output', '-o', help='출력 디렉토리 (기본: content/guides/)')
    args = parser.parse_args()
    publish_guides(args.guides_file, content_dir=args.output, dry_run=args.dry_run)
