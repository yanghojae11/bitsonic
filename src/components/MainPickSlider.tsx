'use client';

import { Swiper, SwiperSlide } from 'swiper/react';
import { Autoplay, Pagination, Navigation } from 'swiper/modules';
import 'swiper/css';
import 'swiper/css/pagination';
import 'swiper/css/navigation';
import Link from 'next/link';
import Image from 'next/image'; // next/image 임포트 추가

// Slide 타입 정의 (page.tsx의 SlideItem과 동일하게 유지)
type Slide = {
  title: string;
  image_url: string; // page.tsx에서 이미 string으로 처리되므로 | null 제거
  tag: string;
  time: string;
  summary: string;
  url: string;
};

// MainPickSliderProps 타입 정의
type MainPickSliderProps = {
  items: Slide[];
};

export default function MainPickSlider({ items }: MainPickSliderProps) {
  if (!items?.length) {
    return (
      <section className="w-full h-64 flex items-center justify-center bg-gray-100 rounded-xl shadow-lg text-gray-500">
        메인 뉴스를 불러올 수 없습니다.
      </section>
    );
  }

  return (
    <section className="w-full flex justify-center">
      <div className="w-full max-w-screen-xl px-0 sm:px-4"> {/* sm:px-4를 통해 작은 화면에서 좌우 여백 추가 */}
        <Swiper
          modules={[Autoplay, Pagination, Navigation]}
          slidesPerView={1}
          loop
          spaceBetween={0}
          autoplay={{ delay: 5000, disableOnInteraction: false }}
          pagination={{ clickable: true }}
          navigation={true}
          // aspect-[21/9] 대신 반응형 aspect-ratio 클래스 사용 또는 고정 높이 지정
          // 여기서는 모바일에서 높이가 너무 낮아지지 않도록 최소 높이를 지정하고, 데스크톱에서 비율을 유지하도록 합니다.
          className="w-full relative rounded-xl overflow-hidden shadow-md min-h-[200px] sm:min-h-[300px] md:min-h-[400px] lg:aspect-[21/9]"
          // Swiper의 navigation 버튼 스타일을 커스터마이징하기 위한 클래스 추가
          // 이 클래스 정의는 global.css에 추가해야 합니다.
          // 'main-pick-slider'
        >
          {items.map((slide, idx) => (
            <SwiperSlide key={idx} className="relative">
              {/* 배경 이미지: next/image 사용 */}
              {slide.image_url ? (
                <Image
                  src={slide.image_url}
                  alt={slide.title}
                  fill // 부모 요소를 채움
                  className="object-cover" // 이미지 비율 유지하며 채움
                  sizes="(max-width: 768px) 100vw, 100vw" // 모바일과 데스크톱에서 이미지 로딩 최적화
                  priority={idx === 0} // 첫 번째 슬라이드만 우선 로드
                />
              ) : (
                <div className="absolute inset-0 bg-gray-700 flex items-center justify-center text-white text-sm">
                  이미지 없음
                </div>
              )}

              {/* 상단 → 하단 그라데이션 */}
              <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/30 to-transparent z-0" />

              {/* 텍스트 콘텐츠 (반투명 박스 포함) */}
              {/* 모바일에서 p-4, md:p-6, lg:p-8 처럼 패딩 조정 */}
              <div className="absolute bottom-0 left-0 right-0 z-10 px-4 py-4 md:px-6 md:py-6 lg:px-8 lg:py-8">
                <div className="bg-white/60 backdrop-blur-sm rounded-lg p-3 sm:p-4 md:p-5 lg:p-6 text-black"> {/* 패딩 조정 */}
                  <div className="mb-2">
                    <span className="text-xs sm:text-sm bg-blue-600 text-white px-3 py-1 rounded-full font-semibold shadow-md"> {/* 폰트 크기 조정 */}
                      {slide.tag}
                    </span>
                  </div>

                  {/* 제목: 모바일에서 더 작은 글꼴 사용 */}
                  <h2 className="text-lg sm:text-xl md:text-2xl lg:text-3xl font-bold leading-snug drop-shadow-md mb-1 sm:mb-2 line-clamp-2"> {/* line-clamp-2 유지 */}
                    <Link href={slide.url} className="hover:underline">
                      {slide.title}
                    </Link>
                  </h2>

                  {/* 요약: 모바일에서 숨기거나 줄 수 제한 */}
                  <p className="hidden sm:block text-xs sm:text-sm text-gray-700 drop-shadow-sm line-clamp-2 mb-2"> {/* md:block 대신 sm:block으로 변경하여 모바일에서도 제한적으로 보이도록 */}
                    {slide.summary}
                  </p>

                  <div className="text-xs text-gray-600"> {/* 폰트 색상 조정 */}
                    <span>{slide.time}</span>
                    <Link
                      href={slide.url}
                      className="ml-4 font-medium text-blue-700 hover:text-blue-900 hover:underline" // 링크 색상 조정
                    >
                      자세히 보기 →
                    </Link>
                  </div>
                </div>
              </div>
            </SwiperSlide>
          ))}
        </Swiper>
      </div>
    </section>
  );
}