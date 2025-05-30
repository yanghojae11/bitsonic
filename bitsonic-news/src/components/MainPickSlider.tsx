'use client';

import Image from 'next/image';                            // ✅ Image 불러오기
import { Swiper, SwiperSlide } from 'swiper/react';
import 'swiper/css';

type Slide = {
  title: string;
  image: string;   // 썸네일 URL
  tag: string;
  time: string;
  summary: string;
  url: string;
};

type MainPickSliderProps = {
  slides: Slide[];
};

export default function MainPickSlider({ slides }: MainPickSliderProps) {
  if (!slides?.length) return null;

  return (
    <section className="bg-white rounded-2xl shadow-sm overflow-hidden">
      <Swiper slidesPerView={1} spaceBetween={0} loop className="w-full">
        {slides.map((slide, idx) => (
          <SwiperSlide key={idx}>
            <div className="flex flex-col md:flex-row">
              {/* ── 썸네일 이미지 ─────────────────────────────── */}
              <div className="md:w-1/2 w-full h-[180px] md:h-[240px] relative">
                <Image
                  src={slide.image}
                  alt={slide.title}
                  fill                                            /* 부모 div 꽉 채우기 */
                  sizes="(min-width: 768px) 50vw, 100vw"          /* 반응형 */
                  className="object-cover"
                  priority={idx === 0}                           /* 첫 슬라이드 LCP 최적화 */
                />
              </div>

              {/* ── 텍스트 영역 ─────────────────────────────── */}
              <div className="flex-1 flex flex-col justify-between p-4 md:p-6">
                <div className="flex gap-2 items-center mb-2">
                  <span className="text-xs bg-blue-500 text-white px-2 py-1 rounded-full font-semibold">
                    {slide.tag}
                  </span>
                  <span className="text-xs text-gray-400">{slide.time}</span>
                </div>

                <h2 className="text-lg md:text-xl font-bold leading-snug mb-2">
                  {slide.title}
                </h2>

                <p className="text-sm text-gray-600 mb-3 line-clamp-2">
                  {slide.summary}
                </p>

                <a
                  href={slide.url}
                  className="text-blue-600 hover:underline text-xs font-medium"
                >
                  기사 전체 보기 →
                </a>
              </div>
            </div>
          </SwiperSlide>
        ))}
      </Swiper>
    </section>
  );
}
