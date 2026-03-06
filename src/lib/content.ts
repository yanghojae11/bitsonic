import fs from 'fs';
import path from 'path';
import matter from 'gray-matter';

const GUIDES_DIR = path.join(process.cwd(), 'content', 'guides');
const EXCHANGES_FILE = path.join(process.cwd(), 'content', 'exchanges.json');
const CATEGORIES_FILE = path.join(process.cwd(), 'content', 'categories.json');

export interface GuideFrontmatter {
  title: string;
  slug: string;
  meta_title: string;
  meta_description: string;
  exchange: string;
  category: string;
  keywords: string[];
  youtube_urls: string[];
  source_url: string;
  source_question: string;
  ai_model: string;
  ai_prompt_version: string;
  published_at: string;
}

export interface Guide {
  frontmatter: GuideFrontmatter;
  body: string;
}

export interface Exchange {
  name: string;
  name_ko: string;
  website_url: string;
  faq_source_url: string;
}

export interface Category {
  id: string;
  name: string;
  emoji: string;
}

export function getAllGuides(): Guide[] {
  if (!fs.existsSync(GUIDES_DIR)) return [];
  const files = fs.readdirSync(GUIDES_DIR).filter(f => f.endsWith('.mdx'));
  return files.map(file => {
    const raw = fs.readFileSync(path.join(GUIDES_DIR, file), 'utf-8');
    const { data, content } = matter(raw);
    return { frontmatter: data as GuideFrontmatter, body: content.trim() };
  }).sort((a, b) =>
    new Date(b.frontmatter.published_at).getTime() - new Date(a.frontmatter.published_at).getTime()
  );
}

export function getGuideBySlug(slug: string): Guide | null {
  const filePath = path.join(GUIDES_DIR, `${slug}.mdx`);
  if (!fs.existsSync(filePath)) return null;
  const raw = fs.readFileSync(filePath, 'utf-8');
  const { data, content } = matter(raw);
  return { frontmatter: data as GuideFrontmatter, body: content.trim() };
}

export function getGuidesByExchange(exchange: string): Guide[] {
  return getAllGuides().filter(g => g.frontmatter.exchange === exchange);
}

export function getGuidesByCategory(category: string): Guide[] {
  return getAllGuides().filter(g => g.frontmatter.category === category);
}

export function getAllSlugs(): string[] {
  if (!fs.existsSync(GUIDES_DIR)) return [];
  return fs.readdirSync(GUIDES_DIR).filter(f => f.endsWith('.mdx')).map(f => f.replace('.mdx', ''));
}

export function getAllExchanges(): Exchange[] {
  if (!fs.existsSync(EXCHANGES_FILE)) return [];
  return JSON.parse(fs.readFileSync(EXCHANGES_FILE, 'utf-8'));
}

export function getExchangeByName(name: string): Exchange | null {
  return getAllExchanges().find(e => e.name === name) || null;
}

export function getAllCategories(): Category[] {
  if (!fs.existsSync(CATEGORIES_FILE)) return [];
  return JSON.parse(fs.readFileSync(CATEGORIES_FILE, 'utf-8'));
}
