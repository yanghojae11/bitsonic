# 🪙 코인 인사이트 - 실시간 암호화폐 뉴스 플랫폼

> Next.js 14 + Supabase 기반의 현대적인 암호화폐 뉴스 웹사이트

## 📋 목차

- [프로젝트 소개](#-프로젝트-소개)
- [주요 기능](#-주요-기능)
- [기술 스택](#-기술-스택)
- [시작하기](#-시작하기)
- [프로젝트 구조](#-프로젝트-구조)
- [배포](#-배포)
- [기여하기](#-기여하기)

## 🎯 프로젝트 소개

코인 인사이트는 **실시간 암호화폐 뉴스와 시장 분석**을 제공하는 현대적인 웹 플랫폼입니다.

### ✨ 주요 특징

- 🚀 **빠른 성능**: Next.js 14 App Router + ISR 최적화
- 📱 **반응형 디자인**: 모든 디바이스에서 완벽한 사용자 경험
- 🔍 **SEO 최적화**: 구조화 데이터 + 메타태그 자동 생성
- 🛡️ **타입 안전성**: TypeScript 엄격 모드 적용
- 📊 **실시간 데이터**: Supabase Realtime 연동
- 🎨 **모던 UI**: Tailwind CSS + 커스텀 애니메이션

## 🎮 주요 기능

### 📰 뉴스 시스템
- **메인 슬라이더**: 주요 뉴스 캐러셀
- **카테고리별 뉴스**: 경제, 부동산, 암호화폐 분류
- **랭킹 뉴스**: 인기 기사 순위
- **실시간 피드**: 최신 뉴스 업데이트

### 🔗 소셜 기능
- **반응 시스템**: 좋아요, 슬픔, 분노 등 5가지 반응
- **댓글 시스템**: 실시간 댓글 및 답글
- **공유 기능**: 소셜 미디어 공유

### 📊 데이터 시각화
- **키워드 트렌드**: 인기 검색어 추적
- **시장 분석**: 가격 변동 및 차트

## 🛠️ 기술 스택

### Frontend
- **Framework**: Next.js 14 (App Router)
- **Language**: TypeScript 5.4+
- **Styling**: Tailwind CSS 3.4
- **Icons**: Lucide React
- **Carousel**: Swiper.js

### Backend & Database
- **Database**: Supabase (PostgreSQL)
- **Authentication**: Supabase Auth
- **Storage**: Supabase Storage
- **Real-time**: Supabase Realtime

### DevOps & Tools
- **Package Manager**: npm
- **Linting**: ESLint + Prettier
- **CI/CD**: GitHub Actions
- **Deployment**: Vercel
- **Monitoring**: Web Vitals

## 🚀 시작하기

### 사전 요구사항

- Node.js 18.0.0 이상
- npm 8.0.0 이상
- Supabase 프로젝트

### 설치 및 실행

1. **저장소 클론**
```bash
git clone https://github.com/your-username/coin-insight.git
cd coin-insight
```

2. **의존성 설치**
```bash
npm install
```

3. **환경변수 설정**
```bash
cp .env.example .env.local
```

`.env.local` 파일에 다음 값을 입력:
```env
NEXT_PUBLIC_SITE_URL=http://localhost:3000
NEXT_PUBLIC_SUPABASE_URL=your_supabase_url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_supabase_anon_key
```

4. **개발 서버 실행**
```bash
npm run dev
```

5. **브라우저에서 확인**
http://localhost:3000 에서 확인

### 빌드 및 배포

```bash
# 프로덕션 빌드
npm run build

# 프로덕션 서버 실행
npm start

# 타입 체크
npm run type-check

# 린팅
npm run lint
```

## 📁 프로젝트 구조

```
src/
├── app/                    # Next.js 14 App Router
│   ├── layout.tsx         # 루트 레이아웃
│   ├── page.tsx           # 홈페이지
│   └── article/[slug]/    # 기사 상세 페이지
├── components/            # 재사용 가능한 컴포넌트
│   ├── ui/               # 기본 UI 컴포넌트
│   ├── LoadingSkeleton.tsx
│   ├── MainPickSlider.tsx
│   └── ...
├── lib/                  # 유틸리티 및 설정
│   ├── supabaseClient.ts
│   └── utils.ts
├── types/                # TypeScript 타입 정의
├── config/              # 전역 설정
└── styles/              # 전역 스타일
```

## 🔧 Supabase 데이터베이스 스키마

### articles 테이블
```sql
CREATE TABLE articles (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    created_at TIMESTAMPTZ DEFAULT NOW(),
    title TEXT NOT NULL,
    body TEXT,
    slug TEXT UNIQUE NOT NULL,
    image_url JSONB,
    source TEXT,
    original_url TEXT,
    crawled_at TIMESTAMPTZ,
    author_id UUID REFERENCES reporters(id),
    raw_source TEXT,
    category TEXT
);
```

### 기타 테이블
- `reporters`: 기자 정보
- `reactions`: 기사 반응 (좋아요 등)
- `comments`: 댓글 시스템

## 🚀 배포

### Vercel 배포 (권장)

1. **Vercel에 프로젝트 연결**
```bash
npm i -g vercel
vercel --prod
```

2. **환경변수 설정**
- Vercel 대시보드에서 환경변수 추가
- Supabase URL과 키 설정

### Docker 배포

```bash
# Docker 이미지 빌드
docker build -t coin-insight .

# 컨테이너 실행
docker run -p 3000:3000 coin-insight
```

## 📊 성능 최적화

### 이미지 최적화
- Next.js Image 컴포넌트 사용
- WebP/AVIF 형식 지원
- 지연 로딩 구현

### 코드 분할
- 동적 import 활용
- React.lazy + Suspense
- 번들 사이즈 분석

### 캐싱 전략
- ISR (Incremental Static Regeneration)
- SWR 데이터 페칭
- 브라우저 캐시 최적화

### PageSpeed Insights 개선 예시

```tsx
// src/components/OptimizedImage.tsx
import Image from 'next/image';

export default function OptimizedImage({ src, alt }: { src: string; alt: string }) {
  return (
    <Image
      src={src}
      alt={alt}
      width={800}
      height={450}
      sizes="(max-width: 768px) 100vw, 800px"
      className="rounded-lg"
    />
  );
}

// Hero 섹션 우선 로딩
<Image src="/hero.jpg" alt="hero" fill priority sizes="100vw" />

// 무거운 컴포넌트 동적 로딩
const RealTimeFeed = dynamic(() => import('./RealTimeFeed'), { ssr: false });

// _document.tsx 예시
<link rel="preload" href="/globals.css" as="style" onLoad="this.rel='stylesheet'" />
<script src="/analytics.js" defer />
```

## 🧪 테스트

```bash
# 단위 테스트 실행
npm test

# 테스트 감시 모드
npm run test:watch

# 커버리지 리포트
npm run test:coverage
```

## 🤝 기여하기

1. 포크 생성
2. 피처 브랜치 생성 (`git checkout -b feature/amazing-feature`)
3. 변경사항 커밋 (`git commit -m 'Add amazing feature'`)
4. 브랜치에 푸시 (`git push origin feature/amazing-feature`)
5. Pull Request 생성

### 코딩 스타일

- ESLint + Prettier 설정 준수
- TypeScript 엄격 모드 사용
- 컴포넌트는 함수형으로 작성
- CSS는 Tailwind 유틸리티 클래스 사용

## 📝 라이센스

이 프로젝트는 MIT 라이센스 하에 있습니다. 자세한 내용은 [LICENSE](LICENSE) 파일을 참조하세요.

## 📞 연락처

- 프로젝트 링크: [https://github.com/your-username/coin-insight](https://github.com/your-username/coin-insight)
- 이슈 제출: [GitHub Issues](https://github.com/your-username/coin-insight/issues)
- 이메일: contact@coininsight.kr

## 🙏 감사의 말

이 프로젝트는 다음 오픈소스 프로젝트들 덕분에 가능했습니다:

- [Next.js](https://nextjs.org/) - React 프레임워크
- [Supabase](https://supabase.com/) - 오픈소스 Firebase 대안
- [Tailwind CSS](https://tailwindcss.com/) - 유틸리티 기반 CSS 프레임워크
- [Lucide](https://lucide.dev/) - 아름다운 오픈소스 아이콘

---

⭐ 이 프로젝트가 도움이 되었다면 스타를 눌러주세요!