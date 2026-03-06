// src/lib/structured-data.ts

interface Guide {
  title: string;
  meta_title?: string;
  meta_description?: string;
  body?: string;
  slug: string;
  published_at?: string;
  updated_at?: string;
}

interface Exchange {
  name_ko: string;
}

function extractFirstParagraph(html: string): string {
  const match = html.match(/<p[^>]*>([\s\S]*?)<\/p>/i);
  if (!match) return html.replace(/<[^>]+>/g, '').slice(0, 300);
  return match[1].replace(/<[^>]+>/g, '').slice(0, 300);
}

export function generateGuideSchema(guide: Guide, exchange?: Exchange) {
  return {
    '@context': 'https://schema.org',
    '@type': 'HowTo',
    name: guide.title,
    description: guide.meta_description ?? guide.title,
    datePublished: guide.published_at,
    dateModified: guide.updated_at ?? guide.published_at,
    author: { '@type': 'Organization', name: '비트소닉' },
    publisher: {
      '@type': 'Organization',
      name: '비트소닉',
      url: 'https://bitsonic.co.kr',
    },
  };
}

export function generateFAQSchema(guides: Guide[]) {
  return {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: guides.slice(0, 10).map((g) => ({
      '@type': 'Question',
      name: g.title,
      acceptedAnswer: {
        '@type': 'Answer',
        text: g.meta_description ?? (g.body ? extractFirstParagraph(g.body) : g.title),
      },
    })),
  };
}

export function generateArticleSchema(guide: Guide) {
  return {
    '@context': 'https://schema.org',
    '@type': 'Article',
    headline: guide.meta_title ?? guide.title,
    datePublished: guide.published_at,
    dateModified: guide.updated_at ?? guide.published_at,
    author: { '@type': 'Organization', name: '비트소닉' },
    publisher: {
      '@type': 'Organization',
      name: '비트소닉',
      url: 'https://bitsonic.co.kr',
    },
  };
}

export function generateBreadcrumbSchema(items: Array<{ name: string; url: string }>) {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: items.map((item, i) => ({
      '@type': 'ListItem',
      position: i + 1,
      name: item.name,
      item: item.url,
    })),
  };
}
