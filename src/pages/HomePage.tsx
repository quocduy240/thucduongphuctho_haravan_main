import React, { useState, useEffect } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import type { StoreSettings, Collection, Product } from '../types/haravan';
import { ProductCard } from '../components/ProductCard';

interface HomePageProps {
  settings: StoreSettings;
  featuredBanners: Collection[];
  newProducts: Product[];
  bestSellingProducts: Product[];
  onNavigate: (path: string) => void;
  onRequestAddToCart: (product: Product, quantity: number) => void;
}

export const HomePage: React.FC<HomePageProps> = ({
  settings,
  featuredBanners,
  newProducts,
  bestSellingProducts,
  onNavigate,
  onRequestAddToCart,
}) => {
  const [activeSlide, setActiveSlide] = useState(0);
  const slides = settings.hero_slides || [];

  useEffect(() => {
    if (slides.length <= 1) return;
    const timer = setInterval(() => {
      setActiveSlide((prev) => (prev + 1) % slides.length);
    }, 6000);
    return () => clearInterval(timer);
  }, [slides.length]);

  const currentSlide = slides[activeSlide] || slides[0];

  // Ensure exact order of 3 featured banners: Gia Vị Tự Nhiên, Gạo Sạch Hữu Cơ, Thức Uống Dưỡng Sinh
  const orderedBannerHandles = [
    'gia-vi-tu-nhien',
    'gao-sach-huu-co',
    'thuc-uong-duong-sinh',
  ];
  const threeBanners = orderedBannerHandles
    .map((h) => featuredBanners.find((b) => b.handle === h))
    .filter((b): b is Collection => Boolean(b));

  const handleImageFallback = (
    e: React.SyntheticEvent<HTMLImageElement>,
    fallbackUrl?: string
  ) => {
    const img = e.currentTarget;
    if (fallbackUrl && img.dataset.fallbackApplied !== '1') {
      img.dataset.fallbackApplied = '1';
      img.src = fallbackUrl;
    }
  };

  return (
    <div className="w-full bg-white">
      {/* 3. Hero Slider (Full-Width) */}
      {currentSlide && (
        <section aria-label="Banner chính" className="relative w-full overflow-hidden bg-[#0B3B24]">
          <div className="relative w-full h-[280px] sm:h-[360px] lg:h-[440px]">
            <img
              key={`${currentSlide.id}-${currentSlide.image_url}`}
              src={currentSlide.image_url}
              alt={currentSlide.title}
              referrerPolicy="no-referrer"
              loading="eager"
              onError={(e) => handleImageFallback(e, currentSlide.fallback_image_url)}
              className="w-full h-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-r from-black/70 via-black/40 to-transparent flex items-center">
              <div className="max-w-[1280px] mx-auto w-full px-6 md:px-12">
                <div className="max-w-xl space-y-3 text-white">
                  {currentSlide.badge_text && (
                    <p className="text-xs md:text-sm font-bold uppercase tracking-widest text-[#A7F3D0]">
                      {currentSlide.badge_text}
                    </p>
                  )}
                  <h1 className="text-2xl sm:text-3xl lg:text-4xl font-extrabold leading-tight balance">
                    {currentSlide.title}
                  </h1>
                  <p className="text-sm sm:text-base text-white/90 leading-relaxed">
                    {currentSlide.subtitle}
                  </p>
                  <div className="pt-2">
                    <button
                      type="button"
                      onClick={() => onNavigate(currentSlide.cta_link)}
                      className="px-6 py-2.5 bg-[#00A63F] hover:bg-[#008A34] text-white text-xs sm:text-sm font-bold uppercase tracking-wider transition-colors cursor-pointer whitespace-nowrap"
                    >
                      {currentSlide.cta_text}
                    </button>
                  </div>
                </div>
              </div>
            </div>

            {/* Left / Right Arrows */}
            {slides.length > 1 && (
              <>
                <button
                  type="button"
                  onClick={() =>
                    setActiveSlide((prev) => (prev - 1 + slides.length) % slides.length)
                  }
                  aria-label="Slide trước"
                  className="absolute left-3 top-1/2 -translate-y-1/2 w-10 h-10 bg-black/35 hover:bg-[#00A63F] text-white flex items-center justify-center transition-colors cursor-pointer"
                >
                  <ChevronLeft className="w-6 h-6" />
                </button>
                <button
                  type="button"
                  onClick={() => setActiveSlide((prev) => (prev + 1) % slides.length)}
                  aria-label="Slide tiếp theo"
                  className="absolute right-3 top-1/2 -translate-y-1/2 w-10 h-10 bg-black/35 hover:bg-[#00A63F] text-white flex items-center justify-center transition-colors cursor-pointer"
                >
                  <ChevronRight className="w-6 h-6" />
                </button>

                {/* Pagination Dots */}
                <div className="absolute bottom-4 inset-x-0 flex items-center justify-center gap-2">
                  {slides.map((s, idx) => (
                    <button
                      key={s.id}
                      type="button"
                      onClick={() => setActiveSlide(idx)}
                      aria-label={`Chuyển tới slide ${idx + 1}`}
                      className={`h-2.5 transition-all cursor-pointer ${
                        idx === activeSlide
                          ? 'w-7 bg-[#00A63F]'
                          : 'w-2.5 bg-white/60 hover:bg-white'
                      }`}
                    />
                  ))}
                </div>
              </>
            )}
          </div>
        </section>
      )}

      {/* 4. Khối Banner Danh Mục Nổi Bật (3 cột ngang) */}
      <section aria-label="Danh mục nổi bật" className="max-w-[1280px] mx-auto px-4 md:px-6 pt-8 pb-6">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {threeBanners.map((banner) => (
            <div
              key={banner.id}
              onClick={() => onNavigate(`/collections/${banner.handle}`)}
              className="group relative aspect-[16/10] w-full overflow-hidden bg-[#1E3A5F] cursor-pointer border border-[#EDEDED]"
            >
              <img
                src={banner.banner_url}
                alt={banner.title}
                referrerPolicy="no-referrer"
                loading="lazy"
                onError={(e) => handleImageFallback(e, banner.fallback_banner_url)}
                className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/35 to-transparent flex flex-col justify-end p-5">
                <h2 className="text-lg md:text-xl font-bold text-white mb-2.5">
                  {banner.title}
                </h2>
                <div>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onNavigate(`/collections/${banner.handle}`);
                    }}
                    aria-label={`Xem ngay danh mục ${banner.title}`}
                    className="px-4 py-1.5 bg-white text-[#1E3A5F] group-hover:bg-[#00A63F] group-hover:text-white text-xs font-bold uppercase tracking-wider transition-colors cursor-pointer whitespace-nowrap"
                  >
                    XEM NGAY
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* 5A. Khối "Sản phẩm mới" (5 cột trên desktop) */}
      <section aria-label="Sản phẩm mới" className="max-w-[1280px] mx-auto px-4 md:px-6 py-8">
        <div className="text-center mb-6">
          <h2 className="text-[24px] md:text-[28px] font-bold text-[#1E3A5F]">
            Sản phẩm mới
          </h2>
          <div className="w-16 h-0.5 bg-[#00A63F] mx-auto mt-2" />
        </div>

        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4">
          {newProducts.map((product) => (
            <ProductCard
              key={product.id}
              product={product}
              onNavigateProduct={(handle) => onNavigate(`/products/${handle}`)}
              onRequestAddToCart={onRequestAddToCart}
            />
          ))}
        </div>
      </section>

      {/* 5B. Khối "Sản phẩm bán chạy" (5 cột trên desktop) */}
      <section
        aria-label="Sản phẩm bán chạy"
        className="max-w-[1280px] mx-auto px-4 md:px-6 py-8 border-t border-[#EDEDED]"
      >
        <div className="text-center mb-6">
          <h2 className="text-[24px] md:text-[28px] font-bold text-[#1E3A5F]">
            Sản phẩm bán chạy
          </h2>
          <div className="w-16 h-0.5 bg-[#00A63F] mx-auto mt-2" />
        </div>

        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4">
          {bestSellingProducts.map((product) => (
            <ProductCard
              key={product.id}
              product={product}
              onNavigateProduct={(handle) => onNavigate(`/products/${handle}`)}
              onRequestAddToCart={onRequestAddToCart}
            />
          ))}
        </div>
      </section>

      {/* 6. Khối "Về chúng tôi" (Split 50/50, không khoảng cách giữa 2 cột) */}
      <section aria-label="Về chúng tôi" className="w-full mt-6">
        <div className="grid grid-cols-1 lg:grid-cols-2 items-stretch">
          {/* Cột trái: Ảnh kệ hàng cửa hàng thực dưỡng + tiêu đề trắng + nút XEM NGAY */}
          <div className="relative min-h-[320px] lg:min-h-[420px] overflow-hidden bg-[#1B4332]">
            <img
              src={settings.about_image_url}
              alt="Cửa hàng Thực Dưỡng Hiện Đại Phúc Thọ"
              referrerPolicy="no-referrer"
              loading="lazy"
              onError={(e) => handleImageFallback(e, settings.about_fallback_image_url)}
              className="w-full h-full object-cover"
            />
            <div className="absolute inset-0 bg-black/45 flex flex-col items-center justify-center p-8 text-center">
              <h2 className="text-2xl md:text-3xl font-bold text-white mb-4">
                {settings.about_heading}
              </h2>
              <button
                type="button"
                onClick={() => onNavigate('/pages/ve-chung-toi')}
                aria-label="Xem ngay Về chúng tôi"
                className="px-6 py-2.5 bg-white text-[#1E3A5F] hover:bg-[#00A63F] hover:text-white text-xs font-bold uppercase tracking-wider transition-colors cursor-pointer whitespace-nowrap"
              >
                XEM NGAY
              </button>
            </div>
          </div>

          {/* Cột phải: Nền #F8F9FA, padding rộng (48px), đoạn văn bản in hoa màu #1E3A5F */}
          <div className="bg-[#F8F9FA] p-8 md:p-12 flex flex-col justify-center">
            <div className="space-y-4 text-[#1E3A5F] uppercase font-bold text-[14px] md:text-[15px] leading-relaxed">
              {settings.about_paragraphs.map((para, index) => (
                <p
                  key={index}
                  className={
                    index === 0
                      ? 'text-lg md:text-xl font-extrabold text-[#00A63F]'
                      : index === 1
                      ? 'text-sm md:text-base font-extrabold text-[#1E3A5F]'
                      : 'font-semibold text-[#1E3A5F]'
                  }
                >
                  {para}
                </p>
              ))}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};
