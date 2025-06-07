    'use client';

    import { Swiper, SwiperSlide } from 'swiper/react';
    import { Autoplay, Pagination, Navigation } from 'swiper/modules';
    import 'swiper/css';
    import 'swiper/css/pagination';
    import 'swiper/css/navigation';
    import Link from 'next/link';
    import Image from 'next/image'; // next/image 임포트 유지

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
          <div className="w-full max-w-screen-xl px-0 sm:px-4">
            <Swiper
              modules={[Autoplay, Pagination, Navigation]}
              slidesPerView={1}
              loop
              spaceBetween={0}
              autoplay={{ delay: 5000, disableOnInteraction: false }}
              pagination={{ clickable: true }}
              navigation={true}
              className="w-full relative rounded-xl overflow-hidden shadow-md min-h-[200px] sm:min-h-[300px] md:min-h-[400px] lg:aspect-[21/9]"
            >
              {items.map((slide, idx) => (
                <SwiperSlide key={idx} className="relative">
                  {/* 배경 이미지: next/image 또는 일반 img 태그 사용 (플레이스홀더 여부) */}
                  {slide.image_url ? (
                    slide.image_url.startsWith('/placeholder-') ? ( // 플레이스홀더 이미지일 경우
                      <img
                        src={slide.image_url}
                        alt={slide.title}
                        className="absolute inset-0 w-full h-full object-cover" // fill 대신 직접 스타일
                      />
                    ) : ( // Supabase 등 외부 URL 이미지일 경우
                      <Image
                        src={slide.image_url}
                        alt={slide.title}
                        fill // 부모 요소를 채움
                        className="object-cover" // 이미지 비율 유지하며 채움
                        sizes="(max-width: 768px) 100vw, 100vw" // 모바일과 데스크톱에서 이미지 로딩 최적화
                        priority={idx === 0} // 첫 번째 슬라이드만 우선 로드
                      />
                    )
                  ) : (
                    <div className="absolute inset-0 bg-gray-700 flex items-center justify-center text-white text-sm">
                      이미지 없음
                    </div>
                  )}

                  {/* 상단 → 하단 그라데이션 */}
                  <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/30 to-transparent z-0" />

                  {/* 텍스트 콘텐츠 (반투명 박스 포함) */}
                  <div className="absolute bottom-0 left-0 right-0 z-10 px-4 py-4 md:px-6 md:py-6 lg:px-8 lg:py-8">
                    <div className="bg-white/60 backdrop-blur-sm rounded-lg p-3 sm:p-4 md:p-5 lg:p-6 text-black">
                      <div className="mb-2">
                        <span className="text-xs sm:text-sm bg-blue-600 text-white px-3 py-1 rounded-full font-semibold shadow-md">
                          {slide.tag}
                        </span>
                      </div>

                      <h2 className="text-lg sm:text-xl md:text-2xl lg:text-3xl font-bold leading-snug drop-shadow-md mb-1 sm:mb-2 line-clamp-2">
                        <Link href={slide.url} className="hover:underline">
                          {slide.title}
                        </Link>
                      </h2>

                      <p className="hidden sm:block text-xs sm:text-sm text-gray-700 drop-shadow-sm line-clamp-2 mb-2">
                        {slide.summary}
                      </p>

                      <div className="text-xs text-gray-600">
                        <span>{slide.time}</span>
                        <Link
                          href={slide.url}
                          className="ml-4 font-medium text-blue-700 hover:text-blue-900 hover:underline"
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
    