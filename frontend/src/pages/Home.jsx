// import React, { useState, useEffect, useRef } from "react";
// import { Link } from "react-router-dom";
// import {
//   ChevronLeft,
//   ChevronRight,
//   ShieldCheck,
//   Truck,
//   Store,
//   PhoneCall,
// } from "lucide-react";
// import ProductCard from "../components/ProductCard";
// import { categoriesData, mockProducts } from "../data/mockProducts";

// const slides = [
//   {
//     id: 1,
//     badge: "AHMEDABAD'S TRUSTED MOBILE STORE",
//     title: "Flagship Smartphones at Unbeatable Prices",
//     subtitle:
//       "iPhone 16, Samsung S24 & OnePlus 5G — Instant Store Pickup at Gomtipur",
//     cta: "Shop Smartphones",
//     link: "/shop?category=Smartphones",
//     bgGradient: "from-[#131921] via-[#232F3E] to-orange-900",
//     image:
//       "https://images.unsplash.com/photo-1511707171634-5f897ff02aa9?auto=format&fit=crop&w=800&q=80",
//   },
//   {
//     id: 2,
//     badge: "MEGA ACCESSORIES SALE",
//     title: "Fast Chargers, Earbuds & MagSafe Covers",
//     subtitle:
//       "Starting at just ₹149 • Genuine Warranty & Same-Day Ahmedabad Delivery",
//     cta: "Explore Accessories",
//     link: "/shop",
//     bgGradient: "from-orange-700 via-orange-600 to-[#131921]",
//     image:
//       "https://images.unsplash.com/photo-1505740420928-5e560c06d30e?auto=format&fit=crop&w=800&q=80",
//   },
//   {
//     id: 3,
//     badge: "GOMTIPUR EXPRESS PICKUP",
//     title: "Order Online & Pick Up in 60 Minutes",
//     subtitle:
//       "Skip the wait — reserve your phone or accessory and collect with GST bill",
//     cta: "View Store Deals",
//     link: "/shop",
//     bgGradient: "from-[#131921] via-orange-950 to-orange-700",
//     image:
//       "https://images.unsplash.com/photo-1592899677977-9c10ca588bbd?auto=format&fit=crop&w=800&q=80",
//   },
//   {
//     id: 4,
//     badge: "STYLE & PROTECTION COMBO",
//     title: "Shockproof Covers, Tempered Glass & Smartwatches",
//     subtitle:
//       "Upgrade your daily setup with trendy cases and fitness bands at combo prices",
//     cta: "Shop Covers & Audio",
//     link: "/shop?category=Covers & Cases",
//     bgGradient: "from-orange-800 via-[#232F3E] to-[#131921]",
//     image:
//       "https://images.unsplash.com/photo-1601593346740-925612772716?auto=format&fit=crop&w=800&q=80",
//   },
// ];

// const brands = [
//   "Apple",
//   "Samsung",
//   "OnePlus",
//   "Vivo",
//   "boAt",
//   "Spigen",
//   "ZD Pro",
// ];

// const Home = ({ onAddToCart }) => {
//   const [current, setCurrent] = useState(0);
//   const [isPaused, setIsPaused] = useState(false);
//   const touchStartX = useRef(null);
//   const touchEndX = useRef(null);

//   const goToNext = () => {
//     setCurrent((prev) => (prev + 1) % slides.length);
//   };

//   const goToPrev = () => {
//     setCurrent((prev) => (prev - 1 + slides.length) % slides.length);
//   };

//   useEffect(() => {
//     if (isPaused) return;

//     const timer = setInterval(() => {
//       setCurrent((prev) => (prev + 1) % slides.length);
//     }, 2500);

//     return () => clearInterval(timer);
//   }, [isPaused]);

//   const handleTouchStart = (e) => {
//     setIsPaused(true);
//     touchStartX.current = e.touches[0].clientX;
//     touchEndX.current = null;
//   };

//   const handleTouchMove = (e) => {
//     touchEndX.current = e.touches[0].clientX;
//   };

//   const handleTouchEnd = () => {
//     if (touchStartX.current !== null && touchEndX.current !== null) {
//       const diff = touchStartX.current - touchEndX.current;
//       if (Math.abs(diff) > 40) {
//         if (diff > 0) {
//           goToNext();
//         } else {
//           goToPrev();
//         }
//       }
//     }
//     touchStartX.current = null;
//     touchEndX.current = null;
//     setIsPaused(false);
//   };

//   const slide = slides[current];

//   return (
//     <div className="bg-gray-100 min-h-screen pb-14">
//       {/* 1. HERO BANNER SLIDER */}
//       <div
//         className="relative w-full overflow-hidden select-none"
//         onMouseEnter={() => setIsPaused(true)}
//         onMouseLeave={() => setIsPaused(false)}
//         onTouchStart={handleTouchStart}
//         onTouchMove={handleTouchMove}
//         onTouchEnd={handleTouchEnd}
//       >
//         <div
//           className={`bg-gradient-to-r ${slide.bgGradient} text-white transition-all duration-500 min-h-[280px] sm:min-h-[340px] lg:min-h-[410px] flex items-center`}
//         >
//           <div className="max-w-[1440px] mx-auto px-9 sm:px-12 lg:px-14 w-full grid grid-cols-1 md:grid-cols-2 gap-6 items-center py-7 pb-16 sm:pb-24">
//             <div className="space-y-2.5 sm:space-y-4 z-10">
//               <span className="inline-block bg-orange-500/20 border border-orange-400 text-orange-300 text-[10px] sm:text-xs font-bold px-3 py-1 rounded-full tracking-wider">
//                 {slide.badge}
//               </span>
//               <h1 className="text-xl sm:text-4xl lg:text-5xl font-black leading-tight">
//                 {slide.title}
//               </h1>
//               <p className="text-xs sm:text-base text-gray-200 max-w-lg">
//                 {slide.subtitle}
//               </p>
//               <div className="pt-1">
//                 <Link
//                   to={slide.link}
//                   className="inline-block bg-orange-500 hover:bg-orange-600 text-white font-bold text-xs sm:text-sm px-5 sm:px-6 py-2.5 sm:py-3 rounded-md shadow-lg transition"
//                 >
//                   {slide.cta} →
//                 </Link>
//               </div>
//             </div>

//             <div className="hidden md:flex justify-end">
//               <img
//                 src={slide.image}
//                 alt={slide.title}
//                 className="w-80 lg:w-96 h-56 lg:h-64 object-cover rounded-xl shadow-2xl border-2 border-orange-400/40"
//               />
//             </div>
//           </div>

//           {/* Slide Dots (Visible on Mobile & Desktop) */}
//           <div className="flex items-center gap-2 absolute bottom-12 sm:bottom-24 left-1/2 -translate-x-1/2 z-30">
//             {slides.map((item, index) => (
//               <button
//                 key={item.id}
//                 type="button"
//                 onClick={() => setCurrent(index)}
//                 aria-label={`Go to slide ${index + 1}`}
//                 className={`h-2.5 rounded-full transition-all cursor-pointer ${
//                   current === index
//                     ? "w-7 bg-orange-500"
//                     : "w-2.5 bg-white/60 hover:bg-white/90"
//                 }`}
//               />
//             ))}
//           </div>

//           <div className="absolute bottom-0 inset-x-0 h-16 sm:h-24 bg-gradient-to-t from-gray-100 to-transparent pointer-events-none" />
//         </div>

//         <button
//           type="button"
//           onClick={goToPrev}
//           aria-label="Previous slide"
//           className="z-30 absolute left-2 top-1/2 -translate-y-1/2 sm:top-1/3 bg-black/45 hover:bg-black/70 text-white p-1.5 sm:p-2 rounded-full cursor-pointer"
//         >
//           <ChevronLeft className="w-5 h-5" />
//         </button>
//         <button
//           type="button"
//           onClick={goToNext}
//           aria-label="Next slide"
//           className="z-30 absolute right-2 top-1/2 -translate-y-1/2 sm:top-1/3 bg-black/45 hover:bg-black/70 text-white p-1.5 sm:p-2 rounded-full cursor-pointer"
//         >
//           <ChevronRight className="w-5 h-5" />
//         </button>
//       </div>

//       {/* MAIN CONTAINER */}
//       <div className="max-w-[1440px] mx-auto px-3 sm:px-6 lg:px-8">
//         {/* 2. OVERLAPPING 4 CATEGORY CARDS */}
//         <div className="relative z-20 -mt-9 sm:-mt-20 grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-5">
//           {categoriesData.map((cat) => (
//             <Link
//               key={cat.id}
//               to={cat.link}
//               className="bg-white p-3.5 sm:p-5 rounded-lg shadow-md hover:shadow-xl transition flex flex-col justify-between group"
//             >
//               <div>
//                 <h2 className="text-sm sm:text-lg font-extrabold text-gray-900 group-hover:text-orange-600 transition">
//                   {cat.title}
//                 </h2>
//                 <span className="inline-block text-[11px] font-semibold text-orange-600 mt-0.5">
//                   {cat.tag}
//                 </span>
//               </div>

//               <div className="my-3 aspect-[4/3] w-full overflow-hidden rounded-md bg-gray-100">
//                 <img
//                   src={cat.image}
//                   alt={cat.title}
//                   className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
//                 />
//               </div>

//               <span className="text-xs font-bold text-orange-600 group-hover:underline">
//                 See all deals →
//               </span>
//             </Link>
//           ))}
//         </div>

//         {/* 3. TRUST STRIP */}
//         <div className="mt-6 bg-white rounded-lg border border-gray-200 p-4 grid grid-cols-2 lg:grid-cols-4 gap-4">
//           <div className="flex items-center gap-3">
//             <div className="p-2.5 bg-orange-100 text-orange-600 rounded-full shrink-0">
//               <Store className="w-5 h-5" />
//             </div>
//             <div>
//               <p className="text-xs sm:text-sm font-bold text-gray-900">
//                 Gomtipur Store Pickup
//               </p>
//               <p className="text-[11px] text-gray-500">
//                 Order online, pick up in 1 hr
//               </p>
//             </div>
//           </div>

//           <div className="flex items-center gap-3">
//             <div className="p-2.5 bg-orange-100 text-orange-600 rounded-full shrink-0">
//               <Truck className="w-5 h-5" />
//             </div>
//             <div>
//               <p className="text-xs sm:text-sm font-bold text-gray-900">
//                 Ahmedabad Express Delivery
//               </p>
//               <p className="text-[11px] text-gray-500">
//                 Same-day local dispatch
//               </p>
//             </div>
//           </div>

//           <div className="flex items-center gap-3">
//             <div className="p-2.5 bg-orange-100 text-orange-600 rounded-full shrink-0">
//               <ShieldCheck className="w-5 h-5" />
//             </div>
//             <div>
//               <p className="text-xs sm:text-sm font-bold text-gray-900">
//                 100% Genuine &amp; GST Bill
//               </p>
//               <p className="text-[11px] text-gray-500">
//                 Official brand warranty
//               </p>
//             </div>
//           </div>

//           <div className="flex items-center gap-3">
//             <div className="p-2.5 bg-orange-100 text-orange-600 rounded-full shrink-0">
//               <PhoneCall className="w-5 h-5" />
//             </div>
//             <div>
//               <p className="text-xs sm:text-sm font-bold text-gray-900">
//                 WhatsApp Order Support
//               </p>
//               <p className="text-[11px] text-gray-500">
//                 Direct help from shop team
//               </p>
//             </div>
//           </div>
//         </div>

//         {/* 4. TODAY'S HOT DEALS */}
//         <section className="mt-8">
//           <div className="flex items-center justify-between mb-4">
//             <div>
//               <h2 className="text-lg sm:text-2xl font-black text-gray-900">
//                 Today&apos;s <span className="text-orange-600">Hot Deals</span>
//               </h2>
//               <p className="text-xs sm:text-sm text-gray-500">
//                 Best prices on smartphones &amp; accessories in Ahmedabad
//               </p>
//             </div>
//             <Link
//               to="/shop"
//               className="text-xs sm:text-sm font-bold text-orange-600 hover:underline"
//             >
//               View All →
//             </Link>
//           </div>

//           <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-3 sm:gap-5">
//             {mockProducts.map((product) => (
//               <ProductCard
//                 key={product._id}
//                 product={product}
//                 onAddToCart={onAddToCart}
//               />
//             ))}
//           </div>
//         </section>

//         {/* 5. SHOP BY BRAND STRIP */}
//         <section className="mt-10 bg-white rounded-lg border border-gray-200 p-5">
//           <h3 className="text-base sm:text-lg font-extrabold text-gray-900 mb-3">
//             Shop by Top Brands
//           </h3>
//           <div className="flex flex-wrap gap-2.5">
//             {brands.map((brand) => (
//               <Link
//                 key={brand}
//                 to={`/shop?brand=${brand}`}
//                 className="px-4 py-2 rounded-full border border-gray-300 hover:border-orange-500 hover:bg-orange-50 hover:text-orange-600 text-xs sm:text-sm font-semibold text-gray-700 transition"
//               >
//                 {brand}
//               </Link>
//             ))}
//           </div>
//         </section>
//       </div>
//     </div>
//   );
// };

// export default Home;




import React, { useState, useEffect, useRef, useMemo } from "react";
import { Link } from "react-router-dom";
import { ChevronLeft, ChevronRight } from "lucide-react";
import ProductCard from "../components/ProductCard";
import { categoriesData, mockProducts } from "../data/mockProducts";

const slides = [
  {
    id: 1,
    badge: "AHMEDABAD'S TRUSTED MOBILE STORE",
    title: "Flagship Smartphones at Unbeatable Prices",
    subtitle:
      "iPhone 16, Samsung S24 & OnePlus 5G — Instant Store Pickup at Gomtipur",
    cta: "Shop Smartphones",
    link: "/shop?category=Smartphones",
    bgGradient: "from-[#131921] via-[#232F3E] to-orange-900",
    image:
      "https://images.unsplash.com/photo-1511707171634-5f897ff02aa9?auto=format&fit=crop&w=800&q=80",
  },
  {
    id: 2,
    badge: "MEGA ACCESSORIES SALE",
    title: "Fast Chargers, Earbuds & MagSafe Covers",
    subtitle:
      "Starting at just ₹149 • Genuine Warranty & Same-Day Ahmedabad Delivery",
    cta: "Explore Accessories",
    link: "/shop",
    bgGradient: "from-orange-700 via-orange-600 to-[#131921]",
    image:
      "https://images.unsplash.com/photo-1505740420928-5e560c06d30e?auto=format&fit=crop&w=800&q=80",
  },
  {
    id: 3,
    badge: "GOMTIPUR EXPRESS PICKUP",
    title: "Order Online & Pick Up in 60 Minutes",
    subtitle:
      "Skip the wait — reserve your phone or accessory and collect with GST bill",
    cta: "View Store Deals",
    link: "/shop",
    bgGradient: "from-[#131921] via-orange-950 to-orange-700",
    image:
      "https://images.unsplash.com/photo-1592899677977-9c10ca588bbd?auto=format&fit=crop&w=800&q=80",
  },
  {
    id: 4,
    badge: "STYLE & PROTECTION COMBO",
    title: "Shockproof Covers, Tempered Glass & Smartwatches",
    subtitle:
      "Upgrade your daily setup with trendy cases and fitness bands at combo prices",
    cta: "Shop Covers & Audio",
    link: "/shop?category=Covers & Cases",
    bgGradient: "from-orange-800 via-[#232F3E] to-[#131921]",
    image:
      "https://images.unsplash.com/photo-1601593346740-925612772716?auto=format&fit=crop&w=800&q=80",
  },
];

const categoryFilters = [
  { label: "All", value: "All" },
  { label: "Phone", value: "Phone" },
  { label: "Earbuds", value: "Earbuds" },
  { label: "Smartwatch", value: "Smartwatch" },
  { label: "Chargers", value: "Chargers" },
  { label: "Covers", value: "Covers" },
];

const Home = ({ onAddToCart }) => {
  const [current, setCurrent] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState("All");
  const touchStartX = useRef(null);
  const touchEndX = useRef(null);

  const goToNext = () => {
    setCurrent((prev) => (prev + 1) % slides.length);
  };

  const goToPrev = () => {
    setCurrent((prev) => (prev - 1 + slides.length) % slides.length);
  };

  useEffect(() => {
    if (isPaused) return;

    const timer = setInterval(() => {
      setCurrent((prev) => (prev + 1) % slides.length);
    }, 2500);

    return () => clearInterval(timer);
  }, [isPaused]);

  const handleTouchStart = (e) => {
    setIsPaused(true);
    touchStartX.current = e.touches[0].clientX;
    touchEndX.current = null;
  };

  const handleTouchMove = (e) => {
    touchEndX.current = e.touches[0].clientX;
  };

  const handleTouchEnd = () => {
    if (touchStartX.current !== null && touchEndX.current !== null) {
      const diff = touchStartX.current - touchEndX.current;
      if (Math.abs(diff) > 40) {
        if (diff > 0) {
          goToNext();
        } else {
          goToPrev();
        }
      }
    }
    touchStartX.current = null;
    touchEndX.current = null;
    setIsPaused(false);
  };

  const filteredProducts = useMemo(() => {
    if (selectedCategory === "All") return mockProducts;

    const filterKey = selectedCategory.toLowerCase();

    return mockProducts.filter((item) => {
      const cat = String(item.category || "").toLowerCase();
      const title = String(item.title || "").toLowerCase();

      if (filterKey === "phone") {
        return (
          cat.includes("smartphone") ||
          cat.includes("phone") ||
          title.includes("iphone") ||
          title.includes("galaxy") ||
          title.includes("nord") ||
          title.includes("redmi") ||
          title.includes("iqoo")
        );
      }
      if (filterKey === "earbuds") {
        return (
          title.includes("earbuds") ||
          title.includes("airdopes") ||
          title.includes("neckband") ||
          title.includes("headphones") ||
          cat.includes("audio")
        );
      }
      if (filterKey === "smartwatch") {
        return (
          title.includes("smartwatch") ||
          title.includes("watch") ||
          title.includes("band")
        );
      }
      if (filterKey === "chargers") {
        return (
          cat.includes("charger") ||
          title.includes("charger") ||
          title.includes("cable") ||
          title.includes("power bank")
        );
      }
      if (filterKey === "covers") {
        return (
          cat.includes("cover") ||
          cat.includes("case") ||
          title.includes("cover") ||
          title.includes("case") ||
          title.includes("tempered")
        );
      }

      return cat.includes(filterKey) || title.includes(filterKey);
    });
  }, [selectedCategory]);

  const slide = slides[current];

  return (
    <div className="bg-gray-100 min-h-screen pb-14">
      {/* 1. HERO BANNER SLIDER */}
      <div
        className="relative w-full overflow-hidden select-none"
        onMouseEnter={() => setIsPaused(true)}
        onMouseLeave={() => setIsPaused(false)}
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleTouchEnd}
      >
        <div
          className={`bg-gradient-to-r ${slide.bgGradient} text-white transition-all duration-500 min-h-[280px] sm:min-h-[340px] lg:min-h-[410px] flex items-center`}
        >
          <div className="max-w-[1440px] mx-auto px-9 sm:px-12 lg:px-14 w-full grid grid-cols-1 md:grid-cols-2 gap-6 items-center py-7 pb-16 sm:pb-24">
            <div className="space-y-2.5 sm:space-y-4 z-10">
              <span className="inline-block bg-orange-500/20 border border-orange-400 text-orange-300 text-[10px] sm:text-xs font-bold px-3 py-1 rounded-full tracking-wider">
                {slide.badge}
              </span>
              <h1 className="text-xl sm:text-4xl lg:text-5xl font-black leading-tight">
                {slide.title}
              </h1>
              <p className="text-xs sm:text-base text-gray-200 max-w-lg">
                {slide.subtitle}
              </p>
              <div className="pt-1">
                <Link
                  to={slide.link}
                  className="inline-block bg-orange-500 hover:bg-orange-600 text-white font-bold text-xs sm:text-sm px-5 sm:px-6 py-2.5 sm:py-3 rounded-md shadow-lg transition"
                >
                  {slide.cta} →
                </Link>
              </div>
            </div>

            <div className="hidden md:flex justify-end">
              <img
                src={slide.image}
                alt={slide.title}
                className="w-80 lg:w-96 h-56 lg:h-64 object-cover rounded-xl shadow-2xl border-2 border-orange-400/40"
              />
            </div>
          </div>

          {/* Slide Dots (Visible on Mobile & Desktop) */}
          <div className="flex items-center gap-2 absolute bottom-12 sm:bottom-24 left-1/2 -translate-x-1/2 z-30">
            {slides.map((item, index) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setCurrent(index)}
                aria-label={`Go to slide ${index + 1}`}
                className={`h-2.5 rounded-full transition-all cursor-pointer ${
                  current === index
                    ? "w-7 bg-orange-500"
                    : "w-2.5 bg-white/60 hover:bg-white/90"
                }`}
              />
            ))}
          </div>

          <div className="absolute bottom-0 inset-x-0 h-16 sm:h-24 bg-gradient-to-t from-gray-100 to-transparent pointer-events-none" />
        </div>

        <button
          type="button"
          onClick={goToPrev}
          aria-label="Previous slide"
          className="z-30 absolute left-2 top-1/2 -translate-y-1/2 sm:top-1/3 bg-black/45 hover:bg-black/70 text-white p-1.5 sm:p-2 rounded-full cursor-pointer"
        >
          <ChevronLeft className="w-5 h-5" />
        </button>
        <button
          type="button"
          onClick={goToNext}
          aria-label="Next slide"
          className="z-30 absolute right-2 top-1/2 -translate-y-1/2 sm:top-1/3 bg-black/45 hover:bg-black/70 text-white p-1.5 sm:p-2 rounded-full cursor-pointer"
        >
          <ChevronRight className="w-5 h-5" />
        </button>
      </div>

      {/* MAIN CONTAINER */}
      <div className="max-w-[1440px] mx-auto px-3 sm:px-6 lg:px-8">
        {/* 2. OVERLAPPING 4 CATEGORY CARDS */}
        <div className="relative z-20 -mt-9 sm:-mt-20 grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-5">
          {categoriesData.map((cat) => (
            <Link
              key={cat.id}
              to={cat.link}
              className="bg-white p-3.5 sm:p-5 rounded-lg shadow-md hover:shadow-xl transition flex flex-col justify-between group"
            >
              <div>
                <h2 className="text-sm sm:text-lg font-extrabold text-gray-900 group-hover:text-orange-600 transition">
                  {cat.title}
                </h2>
                <span className="inline-block text-[11px] font-semibold text-orange-600 mt-0.5">
                  {cat.tag}
                </span>
              </div>

              <div className="my-3 aspect-[4/3] w-full overflow-hidden rounded-md bg-gray-100">
                <img
                  src={cat.image}
                  alt={cat.title}
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                />
              </div>

              <span className="text-xs font-bold text-orange-600 group-hover:underline">
                See all deals →
              </span>
            </Link>
          ))}
        </div>

        {/* 3. CATEGORY FILTER BAR */}
        <div className="mt-6 bg-white rounded-xl border border-gray-200 shadow-sm p-2 sm:p-4 flex items-center justify-start sm:justify-center flex-nowrap overflow-x-auto sm:overflow-visible gap-1 sm:gap-2">
          {categoryFilters.map((cat) => {
            const isActive = selectedCategory === cat.value;
            return (
              <button
                key={cat.value}
                type="button"
                onClick={() => setSelectedCategory(cat.value)}
                className={`px-2 sm:px-4 py-1.5 sm:py-2 rounded-lg text-[10.5px] sm:text-sm font-bold whitespace-nowrap shrink-0 transition cursor-pointer ${
                  isActive
                    ? "bg-orange-500 text-white shadow-sm"
                    : "bg-gray-100 text-gray-700 hover:bg-orange-50 hover:text-orange-600"
                }`}
              >
                {cat.label}
              </button>
            );
          })}
        </div>

        
        {/* 4. TODAY'S HOT DEALS */}
        <section className="mt-8">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-lg sm:text-2xl font-black text-gray-900">
                {selectedCategory === "All" ? (
                  <>
                    Today&apos;s{" "}
                    <span className="text-orange-600">Hot Deals</span>
                  </>
                ) : (
                  <>
                    <span className="text-orange-600">{selectedCategory}</span>{" "}
                    Collection
                  </>
                )}
              </h2>
              <p className="text-xs sm:text-sm text-gray-500">
                Best prices on smartphones &amp; accessories in Ahmedabad
              </p>
            </div>
            <Link
              to="/shop"
              className="text-xs sm:text-sm font-bold text-orange-600 hover:underline"
            >
              View All →
            </Link>
          </div>

          {filteredProducts.length > 0 ? (
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-3 sm:gap-5">
              {filteredProducts.map((product) => (
                <ProductCard
                  key={product._id}
                  product={product}
                  onAddToCart={onAddToCart}
                />
              ))}
            </div>
          ) : (
            <div className="bg-white rounded-xl border border-gray-200 p-8 text-center">
              <p className="text-sm font-bold text-gray-700 mb-3">
                Is category mein abhi koi item nahi mila
              </p>
              <button
                type="button"
                onClick={() => setSelectedCategory("All")}
                className="bg-orange-500 hover:bg-orange-600 text-white text-xs font-bold px-4 py-2 rounded-md cursor-pointer"
              >
                Show All Products
              </button>
            </div>
          )}
        </section>
      </div>
    </div>
  );
};

export default Home;