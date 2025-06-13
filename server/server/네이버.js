// ====================================================================================================
// Playwright 기반 네이버 페이 경제/부동산 탭 웹 크롤러 (최종 개선된 완성판)
//
// 이 스크립트를 실행하기 전에 다음 명령어를 터미널에서 실행하여 필요한 의존성을 설치해야 합니다.
// npm install playwright dotenv @supabase/supabase-js
//
// 주의: 아래의 사용자 정의 모듈 (imageHandler.js, supabaseDBHandler.js, deepseekAIHelper.js)은
//       프로젝트 구조에 맞게 경로를 확인하고, 각 파일 내부에서 필요한 추가 npm 패키지 (예: sharp, axios)가 있다면
//       해당 패키지들도 별도로 설치해야 합니다.
// ====================================================================================================

require('dotenv').config(); // .env 파일에서 환경 변수 로드 (SUPABASE_URL, SUPABASE_SERVICE_KEY 등)

const fs = require('fs').promises;
const path = require('path');
const os = require('os');
const { chromium } = require('playwright'); // Playwright의 기본 chromium 브라우저 모듈을 가져옵니다.

// Supabase 클라이언트 초기화를 위해 createClient 함수를 가져옵니다.
const { createClient } = require('@supabase/supabase-js');

// 사용자 정의 모듈 (프로젝트 경로에 맞게 수정 필요)
// 이 파일들이 존재하지 않거나 내부 의존성 문제가 있다면 이 부분을 수정하거나 관련 파일을 생성해야 합니다.
const { downloadAndConvertImage } = require('./processors/imageHandler.js');
const { uploadToSupabase } = require('./processors/uploadToSupabase.js');
const { saveArticleToDB } = require('./processors/supabaseDBHandler.js');
const { rewriteTextWithDeepSeek } = require('./utils/deepseekAIHelper.js');

// Supabase 클라이언트 초기화
// .env 파일에 SUPABASE_URL과 SUPABASE_SERVICE_KEY가 정의되어 있어야 합니다.
const supabase = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_KEY);

/**
 * 웹 페이지를 하단까지 자동 스크롤하여 동적으로 로드되는 모든 콘텐츠를 확보합니다.
 * 일정 시간마다 스크롤을 내리며 새로운 콘텐츠가 로드될 기회를 줍니다.
 * @param {import('playwright').Page} page - Playwright Page 객체
 */
async function autoScroll(page) {
    console.log('페이지 스크롤 시작...');
    await page.evaluate(async () => {
        await new Promise((resolve) => {
            let totalHeight = 0;
            const distance = 500; // 한 번에 스크롤할 거리 (픽셀)
            const maxScrolls = 20; // 최대 스크롤 횟수 (무한 스크롤 방지, 필요시 조절)
            let scrollCount = 0;
            const timer = setInterval(() => {
                const scrollHeight = document.body.scrollHeight;
                window.scrollBy(0, distance);
                totalHeight += distance;
                scrollCount++;

                // 스크롤이 끝에 도달했거나, 최대 스크롤 횟수에 도달했으면 중지
                if (totalHeight >= scrollHeight || scrollCount >= maxScrolls) {
                    clearInterval(timer);
                    resolve();
                }
            }, 500); // 0.5초(500ms)마다 스크롤 간격
        });
    });
    console.log('페이지 스크롤 완료.');
}

/**
 * 여러 CSS/XPath 셀렉터를 순회하며 가장 먼저 유효한 텍스트 콘텐츠를 추출합니다.
 * Locator API를 사용하여 요소의 가시성을 기다립니다.
 * @param {import('playwright').Page} page - Playwright Page 객체
 * @param {string[]} selectors - 시도할 CSS 또는 XPath 셀렉터 배열
 * @returns {Promise<string|null>} 추출된 텍스트 또는 찾지 못했을 경우 null
 */
async function trySelectors(page, selectors) {
    for (const sel of selectors) {
        try {
            const locator = sel.startsWith('//') ? page.locator(`xpath=${sel}`) : page.locator(sel);
            const el = await locator.first().waitFor({ state: 'visible', timeout: 5000 }); // 요소가 'visible' 상태가 될 때까지 최대 5초 대기
            
            // 메타 태그의 content 속성에서 직접 값을 가져오는 경우를 처리합니다.
            // Playwright의 Locator는 `::attr(content)`와 같은 CSS 확장자를 직접 파싱하지 않으므로,
            // getAttribute 메서드를 사용하여 해당 속성값을 명시적으로 가져옵니다.
            if (sel.includes('::attr(content)')) {
                const attrName = sel.split('::attr(')[1].slice(0, -1); // 'content)'에서 'content' 추출
                const attrValue = await el.getAttribute(attrName);
                if (attrValue && attrValue.trim()) return attrValue.trim();
            }
            
            const text = await el.textContent();
            if (text?.trim()) return text.trim();
        } catch (e) {
            // console.warn(`[trySelectors] 셀렉터 실패 (${sel}): ${e.message}`); // 디버깅 시에만 주석 해제
        }
    }
    return null;
}

/**
 * 여러 CSS/XPath 셀렉터를 순회하며 일치하는 모든 요소들의 텍스트 콘텐츠를 결합하여 추출합니다.
 * Locator API를 사용하여 요소의 존재 여부를 기다립니다.
 * @param {import('playwright').Page} page - Playwright Page 객체
 * @param {string[]} selectors - 시도할 CSS 또는 XPath 셀렉터 배열
 * @returns {Promise<string|null>} 결합된 텍스트 또는 찾지 못했을 경우 null
 */
async function tryAllText(page, selectors) {
    for (const sel of selectors) {
        try {
            const locator = sel.startsWith('//') ? page.locator(`xpath=${sel}`) : page.locator(sel);
            await locator.first().waitFor({ state: 'attached', timeout: 5000 }); // 최소 하나의 요소가 'attached' 상태가 될 때까지 대기
            const els = await locator.all();
            if (els.length) {
                const texts = await Promise.all(els.map(el => el.textContent()));
                const joined = texts.map(t => t?.trim()).filter(Boolean).join('\n\n');
                if (joined) return joined;
            }
        } catch (e) {
            // console.warn(`[tryAllText] 셀렉터 실패 (${sel}): ${e.message}`); // 디버깅 시에만 주석 해제
        }
    }
    return null;
}

/**
 * 여러 CSS/XPath 셀렉터를 순회하며 이미지 URL을 추출합니다.
 * Locator API를 사용하여 이미지 요소의 가시성을 기다립니다.
 * @param {import('playwright').Page} page - Playwright Page 객체
 * @param {string[]} selectors - 시도할 CSS 또는 XPath 셀렉터 배열
 * @returns {Promise<string[]>} 추출된 이미지 URL 배열
 */
async function tryImages(page, selectors) {
    for (const sel of selectors) {
        try {
            const locator = sel.startsWith('//') ? page.locator(`xpath=${sel}`) : page.locator(sel);
            await locator.first().waitFor({ state: 'visible', timeout: 5000 }); // 이미지가 'visible' 상태가 될 때까지 대기
            const imgs = await locator.all();
            for (const img of imgs) {
                let src = await img.getAttribute('src');
                // 메타 태그의 content 속성에서 직접 값을 가져오는 경우를 처리합니다.
                if (sel.includes('::attr(content)')) {
                    const attrName = sel.split('::attr(')[1].slice(0, -1); // 'content)'에서 'content' 추출
                    const attrValue = await img.getAttribute(attrName);
                    if (attrValue && attrValue.startsWith('http')) return [attrValue.trim()];
                }
                
                if (src?.startsWith('//')) src = 'https:' + src; // 상대 경로 처리
                if (src?.startsWith('http')) return [src]; // 첫 번째 유효한 HTTP/HTTPS 이미지 URL 발견 시 반환
            }
        } catch (e) {
            // console.warn(`[tryImages] 셀렉터 실패 (${sel}): ${e.message}`); // 디버깅 시에만 주석 해제
        }
    }
    return [];
}


(async () => {
    // 크롤링할 탭 및 카테고리 정의
    // 'tabButtonText'는 페이지 내에서 해당 탭을 나타내는 텍스트입니다.
    const categoriesToCrawl = [
        { tab: '1', category: 'econ', label: '네이버 경제탭', tabButtonText: '경제 브리핑' },
        { tab: '10', category: 'realestate', label: '네이버 부동산탭', tabButtonText: '부동산 노하우' }
    ];

    // 각 카테고리별로 크롤링을 수행합니다.
    for (const { tab, category, label, tabButtonText } of categoriesToCrawl) {
        console.log(`\n⚙️ ${label} 크롤러 시작`);
        
        // Playwright의 기본 Chromium 브라우저를 실행합니다.
        // headless: true: 브라우저 UI 없이 백그라운드에서 실행 (운영 환경 권장)
        // headless: false: 브라우저 UI를 띄워 실행 (디버깅 시 유용)
        // slowMo: 각 Playwright 동작마다 지정된 시간(ms)만큼 지연 (디버깅 시 유용)
        const browser = await chromium.launch({ 
            headless: true, 
            // slowMo: 50 
        });
        
        // 브라우저 컨텍스트 생성 및 설정
        // 각 컨텍스트는 격리된 브라우저 환경을 제공합니다 (쿠키, 로컬 스토리지 등 분리).
        const context = await browser.newContext({
            // User-Agent를 설정하여 일반적인 웹 브라우저처럼 보이게 합니다. (봇 탐지 회피)
            userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/125.0.0.0 Safari/537.36',
            // 추가 HTTP 헤더를 설정하여 요청을 더 자연스럽게 만듭니다.
            extraHTTPHeaders: {
                'Accept-Language': 'ko-KR,ko;q=0.9,en-US;q=0.8,en;q=0.7',
                'Referer': 'https://www.google.com/', // 이전 방문 페이지를 구글로 위장
                'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,image/apng,*/*;q=0.8,application/signed-exchange;v=b3;q=0.7',
                'Sec-Fetch-Dest': 'document',
                'Sec-Fetch-Mode': 'navigate',
                'Sec-Fetch-Site': 'none',
                'Sec-Fetch-User': '?1',
                'Upgrade-Insecure-Requests': '1',
            },
            // 크롤링 실패 시 디버깅을 위해 비디오를 기록합니다.
            recordVideo: { dir: `test-results/videos/${category}/` }, // 카테고리별 비디오 저장 디렉토리
        });

        // 불필요한 리소스(이미지, 폰트, CSS 등) 및 특정 광고 도메인을 차단하여
        // 페이지 로딩 속도를 높이고 서버 부하를 줄이며 봇 탐지 가능성을 낮춥니다.
        // 폰트 차단 시 스크린샷에 문제가 발생할 수 있으므로, 폰트 확장자(woff2, ttf, otf)는 차단 목록에서 제외했습니다.
        await context.route('**/*.{png,jpg,jpeg,webp,gif,css,svg}', route => route.abort());
        await context.route(/google-analytics\.com|adservice\.google\.com|doubleclick\.net|facebook\.com|criteo\.com/, route => route.abort());

        // 새로운 페이지를 생성하고, 페이지 내에서 발생하는 콘솔 로그 및 오류를 감지합니다.
        const page = await context.newPage();
        page.on('console', msg => console.log(`[페이지 콘솔]: ${msg.text()}`));
        page.on('pageerror', error => console.error(`[페이지 오류]: ${error.message}`));


        const targetUrl = `https://story.pay.naver.com/?categoryTab=${tab}`;
        let articleLinks = []; // 수집된 기사 링크를 저장할 배열

        try {
            console.log(`페이지 이동 중: ${targetUrl}`);
            // 페이지로 이동하고, DOM 콘텐츠가 완전히 로드될 때까지 기다립니다.
            // timeout: 60000 (60초)는 페이지 로딩에 충분한 시간을 부여합니다.
            await page.goto(targetUrl, { waitUntil: 'domcontentloaded', timeout: 60000 });
            
            // 초기 DOM 렌더링 후, 동적으로 로드될 수 있는 콘텐츠를 위해 잠시 대기합니다.
            await page.waitForTimeout(3000);

            // 해당 탭의 버튼을 클릭하여 콘텐츠가 정확히 활성화되도록 합니다.
            // 'label:has-text("...")' 셀렉터를 사용합니다.
            const tabButtonLocator = page.locator(`label:has-text("${tabButtonText}")`);
            await tabButtonLocator.waitFor({ state: 'visible', timeout: 10000 }); // 버튼이 보일 때까지 대기
            await tabButtonLocator.click();
            console.log(`${tabButtonText} 탭 클릭 완료.`);
            
            // 탭 클릭 후 동적으로 콘텐츠가 로드될 수 있으므로, 추가 대기합니다.
            await page.waitForTimeout(3000);

            // 페이지 하단까지 스크롤하여 동적으로 로드되는 모든 기사 링크를 확보합니다.
            await autoScroll(page);
            await page.waitForTimeout(3000); // 스크롤 후 새로운 콘텐츠 로딩 및 DOM 안정화 대기

            // --- 탭별 기사 목록 셀렉터 강화 (수정된 최종 전략) ---
            // 'label:has-text("...")'로 탭 버튼을 찾고, 그에 '인접한 형제 div' 중 'Post_area-information' 클래스를 포함하는 요소 안에서
            // 'ul.Post_article_Sw8dzn.Post_type-two-column__Big4C'를 찾아 그 안의 링크를 탐색합니다.
            // 이 셀렉터는 이전 이미지에서 확인된 DOM 구조 (`label`과 기사 목록 컨테이너 `div`의 관계)를 기반으로 합니다.
            const tabSpecificArticleListSelector = `label:has-text("${tabButtonText}") + div[class*="Post_area-information"] ul.Post_article_Sw8dzn.Post_type-two-column__Big4C a[href*="/content/"]`;


            // 'a[href*="/content/"]' 셀렉터를 가진 요소들이 최소 5개 이상 존재할 때까지 대기합니다.
            // Playwright Test의 expect().toHaveCount() 기능을 수동으로 구현하여 안정성을 확보합니다.
            const minLinksExpected = 5; // 최소한 이 개수 이상의 링크를 기대
            const maxLinkCheckAttempts = 10; // 링크 개수 확인 최대 재시도 횟수 (총 30초 대기)
            let currentLinksCount = 0;
            let attempts = 0;

            while (currentLinksCount < minLinksExpected && attempts < maxLinkCheckAttempts) {
                const allLinksLocator = page.locator(tabSpecificArticleListSelector); // 강화된 셀렉터 사용
                currentLinksCount = await allLinksLocator.count();
                console.log(`현재 링크 수: ${currentLinksCount}. 목표: 최소 ${minLinksExpected}개. (시도 ${attempts + 1}/${maxLinkCheckAttempts})`);
                if (currentLinksCount < minLinksExpected) {
                    await page.waitForTimeout(3000); // 3초 대기 후 다시 시도
                }
                attempts++;
            }

            if (currentLinksCount < minLinksExpected) {
                throw new Error(`필수 링크 수 (${minLinksExpected}개) 확보 실패. 현재 ${currentLinksCount}개.`);
            }

            // 모든 기사 링크를 추출하고, 중복을 제거하며, 유효한 링크만 필터링합니다.
            articleLinks = await page.$$eval(tabSpecificArticleListSelector, as =>
                as.map(a => a.href)
                  .filter(href => href && href.includes('/content/')) // /content/를 포함하는 유효한 href만 추출
                  .filter((value, index, self) => self.indexOf(value) === index) // 중복 제거
            );

            console.log(`🔗 추출된 총 기사 수: ${articleLinks.length}`);
            // 수집된 링크 중 처음 10개만 출력하여 확인합니다.
            console.log("   -- 상위 10개 링크 --");
            console.log(articleLinks.slice(0, Math.min(articleLinks.length, 10)).map((url, idx) => `   ${idx + 1}. ${url}`).join('\n'));
            console.log("   -----------------");

        } catch (e) {
            console.error(`❌ 초기 페이지 로드 또는 링크 수집 실패 (${targetUrl}):`, e);
            // 오류 발생 시 스크린샷을 저장하여 문제 원인 분석에 활용합니다.
            await page.screenshot({ path: `error_initial_load_${category}_${Date.now()}.png`, fullPage: true, timeout: 60000 }); // 스크린샷 타임아웃 60초로 늘림
            // 브라우저 종료 후 다음 카테고리로 넘어갑니다.
            await browser.close(); 
            continue; 
        }

        // 각 기사에서 제목, 본문, 이미지 등을 추출하기 위한 셀렉터 정의
        // 페이지 구조 변경에 대비하여 여러 대체 셀렉터를 포함합니다.
        const titleSelectors = [
            'h1.components_contents-title__WrSde',
            'h2.components_contents-title__WrSde',
            'h3.components_contents-title__WrSde', // H3도 고려
            "//h2[contains(@class, 'components_contents-title__')]", // XPath로 클래스명 패턴 매칭
            "//h3[contains(@class, 'components_contents-title__')]",
            '.title_area h2', // 다른 일반적인 타이틀 영역
            'meta[property="og:title"]::attr(content)' // Open Graph 메타 태그의 content 속성 (trySelectors 내부에서 getAttribute 처리)
        ];

        const bodySelectors = [
            'div[data-viewer] p', // 데이터 뷰어 속성을 가진 div 내부 p 태그
            'div[id^="SE-"] p', // SE 에디터의 ID 패턴 (예: SE-XXXX) 내부 p 태그
            '.storyCard_storyCardContents__9ZFFp p', // 스토리 카드 콘텐츠의 p 태그
            'div.se-main-container p', // SE 에디터의 다른 메인 컨테이너 p 태그
            'div[itemprop="articleBody"] p', // schema.org 'articleBody' 속성 활용
            'div.article_body_content p' // 일반적인 기사 본문 컨테이너 p 태그
        ];

        const imageSelectors = [
            'img[alt="커버 이미지"]', // '커버 이미지' alt 텍스트를 가진 img 태그
            'img[src*="/postFiles/"]', // src 속성에 '/postFiles/'를 포함하는 img 태그
            'img.se-image-resource', // 'se-image-resource' 클래스를 가진 img 태그
            'figure.se-image img', // figure.se-image 내부의 img 태그
            'meta[property="og:image"]::attr(content)' // Open Graph 메타 태그의 content 속성 (tryImages 내부에서 getAttribute 처리)
        ];
        
        // 수집된 각 기사 링크를 순회하며 상세 데이터를 추출하고 저장합니다.
        // articleLinks.slice(0, 5)는 테스트 및 개발 목적으로 처음 5개 기사만 처리합니다.
        // 실제 운영 시에는 slice()를 제거하거나, 처리할 기사 수를 조절하세요.
        for (const url of articleLinks.slice(0, 5)) { 
            const slug = path.basename(url.split('?')[0]); // URL에서 기사의 고유 슬러그 추출

            // Supabase 데이터베이스에서 해당 슬러그를 가진 기사가 이미 저장되어 있는지 확인
            const { data: existing } = await supabase.from('articles').select('id').eq('slug', slug).maybeSingle();
            if (existing) {
                console.log(`⏭️ 이미 저장된 기사: ${slug}`);
                continue; // 이미 저장된 기사는 건너뜁니다.
            }

            const articlePage = await context.newPage(); // 각 기사별 새로운 페이지 생성
            try {
                console.log(`기사 페이지 이동 중: ${url}`);
                await articlePage.goto(url, { waitUntil: 'domcontentloaded', timeout: 60000 });
                await articlePage.waitForTimeout(2000); // 페이지 콘텐츠 로딩 및 안정화 대기

                // 제목, 본문, 이미지 URL 추출 시도
                const title = await trySelectors(articlePage, titleSelectors);
                const body = await tryAllText(articlePage, bodySelectors);
                const imageUrls = await tryImages(articlePage, imageSelectors);

                console.log(`📌 추출된 제목: ${title}`);
                console.log(`📝 추출된 본문 일부: ${body?.slice(0, 100).replace(/\n/g, ' ')}...`);

                // 필수 데이터(제목, 본문)가 누락된 경우 경고를 출력하고 해당 기사 처리를 건너뜁니다.
                if (!title || !body) {
                    console.warn(`❌ 필수 데이터 누락 (제목/본문) for ${slug}. 스크린샷 저장: error_data_missing_${slug}_${Date.now()}.png`);
                    await articlePage.screenshot({ path: `error_data_missing_${slug}_${Date.now()}.png`, fullPage: true, timeout: 60000 });
                    continue; // 현재 기사 처리를 건너뜁니다.
                }

                // DeepSeek AI를 활용하여 제목과 본문을 재작성합니다.
                const rewritten = await rewriteTextWithDeepSeek(title, body);
                if (!rewritten?.rewrittenTitle || !rewritten?.rewrittenBody) {
                    console.warn(`❌ 딥시크 AI 텍스트 재작성 실패 for ${slug}.`);
                    continue; // AI 재작성 실패 시 현재 기사 처리를 건너뜁니다.
                }
                console.log(`✏️ 제목 재작성 완료`);
                console.log(`✏️ 본문 재작성 완료`);

                let image_url = null;
                // 추출된 이미지 URL 목록을 순회하며 첫 번째 유효한 이미지를 다운로드, 변환, 업로드합니다.
                for (const src of imageUrls) {
                    try {
                        const tmpPath = path.join(os.tmpdir(), `${category}_${slug}_${Date.now()}.webp`);
                        await downloadAndConvertImage(src, tmpPath); // 이미지 다운로드 및 WebP 변환
                        const uploadedUrl = await uploadToSupabase(tmpPath, path.basename(tmpPath), `naver-${category}`); // Supabase에 업로드
                        await fs.unlink(tmpPath); // 임시 파일 삭제
                        image_url = uploadedUrl;
                        break; // 이미지 업로드 성공 시 루프 중단
                    } catch (e) {
                        console.warn(`이미지 다운로드/업로드 실패 (${src}) for ${slug}:`, e);
                    }
                }

                // 모든 데이터가 준비되면 Supabase DB에 기사를 저장합니다.
                await saveArticleToDB({
                    title: rewritten.rewrittenTitle,
                    body: rewritten.rewrittenBody,
                    slug,
                    image_url: image_url ? [image_url] : [], // 이미지 URL은 배열 형태로 저장
                    source: 'naver-pay',
                    original_url: url,
                    crawled_at: new Date().toISOString(), // 현재 크롤링 시간 기록
                    category,
                    raw_source: label // 원본 출처 레이블
                });

                console.log(`✅ 데이터 저장 완료: ${slug}`);
            } catch (e) {
                // 기사 페이지 처리 중 발생하는 치명적인 예외를 처리하고 스크린샷을 저장합니다.
                console.error(`❌ 기사 페이지 (${url}) 처리 중 치명적인 오류 발생:`, e);
                await articlePage.screenshot({ path: `error_article_fatal_${slug}_${Date.now()}.png`, fullPage: true, timeout: 60000 });
            } finally {
                // 어떤 상황에서든 현재 기사 페이지를 닫아 리소스를 해제합니다.
                if (articlePage && !articlePage.isClosed()) {
                    await articlePage.close();
                }
            }
        }

        // 현재 탭 크롤링이 완료되면 브라우저 컨텍스트와 브라우저를 닫습니다.
        await context.close();
        await browser.close();
        console.log(`✅ ${label} 크롤러 종료`);
    }

    console.log('\n🌟 모든 크롤링 작업이 완료되었습니다! 🌟');
})();