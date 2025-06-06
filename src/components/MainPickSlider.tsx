'use client';

import { Swiper, SwiperSlide } from 'swiper/react';
import { Autoplay, Pagination, Navigation } from 'swiper/modules';
import 'swiper/css';
import 'swiper/css/pagination';
import 'swiper/css/navigation';
import Link from 'next/link';

// Slide 타입 정의 (page.tsx의 SlideItem과 동일하게 유지)
type Slide = {
  title: string;
  image_url: string | null;
  tag: string;
  time: string;
  summary: string;
  url: string;
};

// MainPickSliderProps 타입 정의: slides 대신 items로 변경
type MainPickSliderProps = {
  items: Slide[]; // page.tsx에서 MainPickSlider에 전달하는 prop 이름과 일치시켰습니다.
};

// MainPickSlider 컴포넌트: props를 { items }로 받도록 변경
export default function MainPickSlider({ items }: MainPickSliderProps) {
  if (!items?.length) return null; // slides 대신 items로 확인

  return (
    <section className="w-full flex justify-center">
      <div className="w-full max-w-screen-xl px-4">
        <Swiper
          modules={[Autoplay, Pagination, Navigation]}
          slidesPerView={1}
          loop
          spaceBetween={0}
          autoplay={{ delay: 5000, disableOnInteraction: false }}
          pagination={{ clickable: true }}
          navigation={true}
          className="aspect-[21/9] rounded-xl overflow-hidden shadow-md"
        >
          {items.map((slide, idx) => ( // slides 대신 items로 매핑
            <SwiperSlide key={idx} className="relative">
              {/* 배경 이미지 */}
              {slide.image_url ? (
                <img
                  src={slide.image_url}
                  alt={slide.title}
                  className="w-full h-full object-cover absolute inset-0"
                />
              ) : (
                <div className="absolute inset-0 bg-gray-700 flex items-center justify-center text-white">
                  이미지 없음
                </div>
              )}

              {/* 상단 → 하단 그라데이션 */}
              <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/30 to-transparent z-0" />

              {/* 텍스트 콘텐츠 (반투명 박스 포함) */}
              <div className="absolute bottom-0 left-0 right-0 z-10 px-6 py-6 md:px-10 md:py-8">
                <div className="bg-white/60 backdrop-blur-sm rounded-lg p-4 md:p-6 text-black">
                  <div className="mb-2">
                    <span className="text-xs bg-blue-600 text-white px-3 py-1 rounded-full font-semibold shadow-md">
                      {slide.tag}
                    </span>
                  </div>

                  <h2 className="text-xl md:text-2xl lg:text-3xl font-bold leading-snug drop-shadow-md mb-2">
                    <Link href={slide.url} className="hover:underline">
                      {slide.title}
                    </Link>
                  </h2>

                  <p className="hidden md:block text-sm text-gray-200 drop-shadow-sm line-clamp-2 mb-2">
                    {slide.summary}
                  </p>

                  <div className="text-xs text-gray-300">
                    <span>{slide.time}</span>
                    <Link
                      href={slide.url}
                      className="ml-4 font-medium text-gray-100 hover:text-white hover:underline"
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