// MainPickSlider.tsx (최적화 및 모바일 대응 개선 완료)
import React from 'react';
import Image from 'next/image';
import Link from 'next/link';

interface MainPickSliderProps {
  slideItems: any[];
  slides: {
    slug: string;
    title: string;
    image_url: string;
  }[];
}

const MainPickSlider: React.FC<MainPickSliderProps> = ({ slides }) => {
  return (
    <div className="w-full overflow-hidden rounded-xl aspect-[21/9] sm:aspect-[16/9] lg:aspect-[21/9] min-h-[250px]">
      <div className="relative w-full h-full">
        {slides.map((slide, index) => (
          <div
            key={slide.slug}
            className={`absolute top-0 left-0 w-full h-full transition-opacity duration-700 ease-in-out ${
              index === 0 ? 'opacity-100 z-10' : 'opacity-0'
            }`}
          >
            <Link href={`/article/${slide.slug}`} className="block w-full h-full">
              <Image
                src={slide.image_url}
                alt={slide.title}
                fill
                className="object-cover rounded-xl"
                priority={index === 0}
                sizes="(max-width: 640px) 100vw, (max-width: 1024px) 80vw, 60vw"
              />
              <div className="absolute bottom-0 left-0 w-full bg-gradient-to-t from-black/70 to-transparent text-white p-4 sm:p-6">
                <h2 className="text-sm sm:text-lg md:text-xl font-semibold leading-snug line-clamp-2">
                  {slide.title}
                </h2>
              </div>
            </Link>
          </div>
        ))}
      </div>
    </div>
  );
};

export default MainPickSlider;
