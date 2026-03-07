# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Content Writing Rules (ALWAYS FOLLOW)

When creating or editing ANY guide in `content/guides/`:

1. **Read first**: Always read `context/seomachine/brand-voice.md` and `context/seomachine/seo-guidelines.md` before writing
2. **100% Korean**: All body content must be in Korean (한국어). No English sentences.
3. **Friendly tone**: Use ~해요, ~거든요, ~했더라고요 — like a knowledgeable friend, not a corporate FAQ
4. **Bilingual technical terms**: 패스키(Passkey), 트래블룰(Travel Rule), 얼굴 인증(Face Verification)
5. **Required HTML elements** (all three must appear in every guide):
   - `<div class="step-cards">` with `<div class="step-card">` items
   - `<div class="compare-table"><table>` comparison table
   - `<div class="alert-box alert-warning">` and `<div class="alert-box alert-tip">`
6. **Internal links**: Minimum 2 internal links per guide
7. **Minimum length**: 1,800 characters body content
8. **Unique titles**: Each guide must have a completely unique title

### Content Writing Method
- **Do NOT use Python scripts** to generate guide content
- **Claude Code writes each guide directly**, one by one
- Use `content/guides/upbit-travel-rule-guide-2026.mdx` as quality reference
- Write in batches of 10, verify build, then continue

### SEO Tools Location
- `context/seomachine/brand-voice.md` — tone and voice guidelines
- `context/seomachine/seo-guidelines.md` — structure and SEO rules
- `context/seomachine/` — all SEO reference files



## Development Commands

### Core Development
- `npm run dev` - Start development server on localhost:3000
- `npm run build` - Create production build
- `npm run start` - Start production server
- `npm run lint` - Run ESLint with auto-fix
- `npm run lint:check` - Run ESLint without auto-fix
- `npm run type-check` - Run TypeScript compiler check (use this to verify types before committing)

### Testing & Analysis
- `npm test` - Run Jest tests with React Testing Library
- `npm run test:watch` - Run tests in watch mode
- `npm run test:coverage` - Generate test coverage report
- `npm run analyze` - Analyze bundle size with webpack-bundle-analyzer (requires ANALYZE=true env var)

### Maintenance
- `npm run clean` - Remove .next and out directories
- `npm run postbuild` - Generate sitemap (runs automatically after build)

## Architecture Overview

### Tech Stack
- **Framework**: Next.js 14 with App Router
- **Language**: TypeScript with strict mode enabled
- **Database**: Supabase (PostgreSQL) with real-time subscriptions
- **Styling**: Tailwind CSS with custom components (@tailwindcss/typography, @tailwindcss/forms, @tailwindcss/aspect-ratio)
- **UI Components**: Custom components with class-variance-authority for variants
- **Icons**: Lucide React
- **Carousel**: Swiper.js
- **Markdown**: react-markdown with remark-gfm for GitHub-flavored markdown
- **Testing**: Jest with React Testing Library

### Project Structure
- `/src/app/` - Next.js 14 App Router pages and layouts
- `/src/components/` - Reusable React components (many have Client/Wrapper patterns)
- `/src/lib/` - Utilities, Supabase clients, and helper functions
- `/src/types/` - TypeScript type definitions
- `/src/config/` - Global configuration constants
- `/src/contexts/` - React contexts (Auth, etc.)
- `/src/utils/` - Utility functions for dates, images, etc.

### Key Architectural Patterns

#### Supabase Integration
- **Client Setup**: Uses both SSR client (`/src/lib/supabase/client.ts`) and singleton client (`/src/lib/supabaseClient.ts`)
- **Type Safety**: Database types are defined in `/src/lib/supabaseClient.ts` with complete table schemas
- **Auth**: Managed through `/src/contexts/AuthContext.tsx` with `useUser()` and `useAuthStatus()` hooks

#### Component Architecture
- **Client/Wrapper Pattern**: Many components use `ComponentName` + `ComponentNameWrapper` pattern to separate client and server concerns
- **Loading States**: Extensive use of `LoadingSkeleton.tsx` for better UX
- **Error Boundaries**: `ErrorBoundary.tsx` for graceful error handling

#### Data Management
- **Articles**: Central entity with slug-based routing, supports multiple image formats
- **Reactions**: 5-type reaction system (likes, sads, angrys, surpriseds, uneasys)
- **Comments**: Nested comment system with real-time updates
- **Sources**: Configurable source types in `/src/config/index.ts` with display names, icons, and categories

### Environment Variables Required
- `NEXT_PUBLIC_SITE_URL` - Site base URL
- `NEXT_PUBLIC_SUPABASE_URL` - Supabase project URL
- `NEXT_PUBLIC_SUPABASE_ANON_KEY` - Supabase anonymous key
- `NEXT_PUBLIC_ADSENSE_CLIENT` - Google AdSense client ID

### Image Handling
- Uses Next.js Image component with optimization
- Supports Supabase Storage, Unsplash, Pexels, Cloudinary
- WebP/AVIF format conversion enabled
- 24-hour cache TTL configured

### SEO & Performance
- Comprehensive SEO setup in `/src/app/layout.tsx` with OpenGraph, Twitter Cards, JSON-LD
- ISR (Incremental Static Regeneration) with revalidation periods in `/src/config/index.ts`
- Bundle optimization for lucide-react and swiper
- DNS prefetching for external resources

### API Routes
- `/src/app/api/articles/route.ts` - Article management API with bearer token auth
- Uses Next.js 14 App Router API format

### Important Development Notes
- **Node.js Requirements**: Node >=18.0.0, npm >=8.0.0
- **TypeScript Configuration**: Strict mode with additional strict options (`noUnusedLocals`, `noUnusedParameters`, `exactOptionalPropertyTypes`, `noUncheckedIndexedAccess`, `noImplicitReturns`, `noFallthroughCasesInSwitch`)
- **Build Process**: ESLint and TypeScript errors are intentionally ignored during builds (see next.config.js) - this allows deployment even with type errors
- **Path Aliases**: Comprehensive path mapping configured in tsconfig.json:
  - `@/*` → `./src/*`
  - `@/components/*` → `./src/components/*`
  - `@/lib/*` → `./src/lib/*`
  - `@/types/*` → `./src/types/*`
  - `@/config/*` → `./src/config/*`
  - `@/utils/*` → `./src/utils/*`
- **Internationalization**: Uses Korean language content (ko-KR locale)
- **Security**: Comprehensive security headers, CSP, and X-Frame-Options configured
- **Performance**: Image optimization for WebP/AVIF, 24-hour cache TTL, bundle optimization for lucide-react and swiper
- **Project Name**: coin-insight-frontend (cryptocurrency news & market analysis platform)
- **URL Rewrites**: Legacy `/news/` and `/posts/` routes redirect to `/article/` for SEO

### Database Schema
Key tables with complete type definitions in `/src/lib/supabaseClient.ts`:
- `articles` - Main content with slug, title, body, image_url (can be string or array), source, category, summary
- `reporters` - Author information with name and avatar_url
- `reactions` - Article reactions with 5 types (likes, sads, angrys, surpriseds, uneasys)
- `comments` - Comment system with content, user_id, and article_id relationships

### Component Conventions
- Client components marked with 'use client' directive
- Wrapper components handle server-side logic
- Loading skeletons for all async operations
- Error boundaries for graceful failure handling
- Consistent naming: ComponentName + ComponentNameClient/Wrapper pattern