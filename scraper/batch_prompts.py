"""
Generate Claude Code prompts for batch guide creation.
Output: a text file with prompts to paste into Claude Code one by one.

Usage:
    python batch_prompts.py data/raw_faq_upbit_XXXXXXXX.json
    python batch_prompts.py data/raw_faq_upbit_XXXXXXXX.json --limit 10 --output prompts.txt
"""

import json
import sys
import re
import argparse


def generate_slug(faq):
    """Generate URL slug from FAQ data."""
    exchange = faq.get('exchange', 'upbit')
    category = faq.get('category', 'general')
    q = faq['question'][:30].lower()
    q_clean = re.sub(r'[^가-힣a-z0-9\s]', '', q).strip()
    words = q_clean.split()[:4]
    slug_part = '-'.join(words) if words else category
    return f"{exchange}-{slug_part}"


def generate_keyword(faq):
    """Generate target keyword from FAQ."""
    exchange_ko = {
        'upbit': '업비트', 'bithumb': '빗썸', 'coinone': '코인원',
        'binance': '바이낸스', 'bybit': '바이비트', 'gopax': '고팍스',
    }
    ex = exchange_ko.get(faq.get('exchange', ''), faq.get('exchange', ''))
    q = faq['question']
    if '출금' in q:
        return f"{ex} 출금 방법 2026"
    if '입금' in q:
        return f"{ex} 입금 방법 안내"
    if '트래블룰' in q:
        return f"{ex} 트래블룰 총정리 2026"
    if '수수료' in q:
        return f"{ex} 수수료 안내"
    if '로그인' in q or '계정' in q:
        return f"{ex} 로그인 방법"
    if '인증' in q or '고객확인' in q or 'kyc' in q.lower():
        return f"{ex} 본인인증 방법"
    if '주문' in q or '거래' in q or '매수' in q or '매도' in q:
        return f"{ex} 주문 방법 안내"
    if '보안' in q or '비밀번호' in q:
        return f"{ex} 보안 설정 방법"
    return f"{ex} {q[:15]}"


def generate_prompts(faq_file: str, output_file: str = "batch_prompts.txt", limit: int = 30):
    with open(faq_file, 'r', encoding='utf-8') as f:
        faqs = json.load(f)

    # Priority order
    priority = ['withdrawal', 'travel-rule', 'deposit', 'kyc', 'fee', 'trading', 'account', 'security', 'general']
    faqs_sorted = sorted(faqs, key=lambda x: (
        priority.index(x.get('category', 'general')) if x.get('category', 'general') in priority else 99
    ))

    prompts = []
    for i, faq in enumerate(faqs_sorted[:limit]):
        slug = generate_slug(faq)
        keyword = generate_keyword(faq)
        answer_preview = faq.get('answer_text', '')[:500]
        youtube = faq.get('youtube_urls', [])

        prompt = f"""--- GUIDE {i+1}/{min(limit, len(faqs))} ---
Question: {faq['question']}
Answer: {answer_preview}
Source URL: {faq.get('source_url', '')}
Category: {faq.get('category', 'general')}
YouTube: {youtube}

Target keyword: "{keyword}"
Slug: {slug}
Save to: content/guides/{slug}.mdx

---
"""
        prompts.append(prompt)

    with open(output_file, 'w', encoding='utf-8') as f:
        f.write('\n'.join(prompts))

    print(f"Generated {len(prompts)} prompts → {output_file}")
    print(f"\nTop 5 FAQs by priority:")
    for i, faq in enumerate(faqs_sorted[:5]):
        print(f"  {i+1}. [{faq.get('category')}] {faq['question'][:60]}")


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description='Generate Claude Code prompts from FAQ data')
    parser.add_argument('faq_file', help='raw_faq JSON file')
    parser.add_argument('--limit', '-l', type=int, default=30, help='Number of prompts (default: 30)')
    parser.add_argument('--output', '-o', default='batch_prompts.txt', help='Output file')
    args = parser.parse_args()
    generate_prompts(args.faq_file, output_file=args.output, limit=args.limit)
