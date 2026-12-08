import React, { useState, useEffect, useMemo, useRef } from "react";
import { useParams, useNavigate, Link } from "react-router-dom";
import {
  Star,
  ShoppingCart,
  Zap,
  ShieldCheck,
  Store,
  Truck,
  ArrowLeft,
  CheckCircle2,
  Minus,
  Plus,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import { mockProducts } from "../data/mockProducts";
import ProductCard from "../components/ProductCard";

const fallbackGalleryPool = [
  "https://images.unsplash.com/photo-1511707171634-5f897ff02aa9?auto=format&fit=crop&w=900&q=80",
  "https://images.unsplash.com/photo-1592899677977-9c10ca588bbd?auto=format&fit=crop&w=900&q=80",
  "https://images.unsplash.com/photo-1601593346740-925612772716?auto=format&fit=crop&w=900&q=80",
  "https://images.unsplash.com/photo-1505740420928-5e560c06d30e?auto=format&fit=crop&w=900&q=80",
  "https://images.unsplash.com/photo-1583394838336-acd977736f90?auto=format&fit=crop&w=900&q=80",
  "https://images.unsplash.com/photo-1546868871-7041f2a55e12?auto=format&fit=crop&w=900&q=80",
  "https://images.unsplash.com/photo-1616348436168-de43ad0db179?auto=format&fit=crop&w=900&q=80",
  "https://images.unsplash.com/photo-1585060544812-6b45742d762f?auto=format&fit=crop&w=900&q=80",
];

const ProductDetail = ({ onAddToCart }) => {
  const { id } = useParams();
  const navigate = useNavigate();

  const product =
    mockProducts.find((item) => String(item._id) === String(id)) ||
    mockProducts[0];

  const [selectedImage, setSelectedImage] = useState(0);
  const [quantity, setQuantity] = useState(1);
  const [addedToast, setAddedToast] = useState(false);

  const touchStartX = useRef(null);
  const touchStartY = useRef(null);
  const touchDeltaX = useRef(0);

  useEffect(() => {
    setSelectedImage(0);
    setQuantity(1);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }, [id]);

  const gallery = useMemo(() => {
    if (!product) return [];

    const baseImages = [
      ...(Array.isArray(product.images) ? product.images : []),
      product.image,
    ].filter(Boolean);

    const uniqueBase = [...new Set(baseImages)];

    const idNum = String(product._id || "1")
      .split("")
      .reduce((sum, ch) => sum + ch.charCodeAt(0), 0);

    const shift = idNum % fallbackGalleryPool.length;
    const rotatedPool = [
      ...fallbackGalleryPool.slice(shift),
      ...fallbackGalleryPool.slice(0, shift),
    ];

    const merged = [...uniqueBase];
    for (const img of rotatedPool) {
      if (merged.length >= 7) break;
      if (!merged.includes(img)) {
        merged.push(img);
      }
    }

    return merged.slice(0, 7);
  }, [product]);

  useEffect(() => {
    if (selectedImage >= gallery.length && gallery.length > 0) {
      setSelectedImage(0);
    }
  }, [gallery.length, selectedImage]);

  const effectivePrice = Number(product?.sellingPrice ?? product?.price ?? 0);
  const mrpPrice = Number(product?.mrp ?? 0);

  const discountPercent =
    mrpPrice && effectivePrice && mrpPrice > effectivePrice
      ? Math.round(((mrpPrice - effectivePrice) / mrpPrice) * 100)
      : product?.discount || 0;

  const relatedProducts = mockProducts
    .filter(
      (item) =>
        item._id !== product._id && item.category === product.category
    )
    .slice(0, 4);

  const handlePrevImage = () => {
    if (gallery.length <= 1) return;
    setSelectedImage((prev) => (prev === 0 ? gallery.length - 1 : prev - 1));
  };

  const handleNextImage = () => {
    if (gallery.length <= 1) return;
    setSelectedImage((prev) => (prev === gallery.length - 1 ? 0 : prev + 1));
  };

  const handleTouchStart = (e) => {
    const touch = e.touches?.[0];
    if (!touch) return;
    touchStartX.current = touch.clientX;
    touchStartY.current = touch.clientY;
    touchDeltaX.current = 0;
  };

  const handleTouchMove = (e) => {
    const touch = e.touches?.[0];
    if (!touch || touchStartX.current === null) return;
    touchDeltaX.current = touch.clientX - touchStartX.current;
  };

  const handleTouchEnd = (e) => {
    if (touchStartX.current === null) return;
    const touch = e.changedTouches?.[0];
    const deltaX = touch
      ? touch.clientX - touchStartX.current
      : touchDeltaX.current;
    const deltaY = touch
      ? Math.abs(touch.clientY - (touchStartY.current ?? touch.clientY))
      : 0;

    const swipeThreshold = 45;
    if (Math.abs(deltaX) > swipeThreshold && Math.abs(deltaX) > deltaY) {
      if (deltaX < 0) {
        handleNextImage();
      } else {
        handlePrevImage();
      }
    }

    touchStartX.current = null;
    touchStartY.current = null;
    touchDeltaX.current = 0;
  };

  const handleAdd = () => {
    if (onAddToCart) {
      onAddToCart(product, quantity);
    }
    setAddedToast(true);
    setTimeout(() => setAddedToast(false), 2000);
  };

  const handleBuyNow = () => {
    handleAdd();
    navigate("/cart");
  };

  if (!product) {
    return (
      <div className="min-h-screen bg-gray-100 flex flex-col items-center justify-center p-6 text-center">
        <p className="text-lg font-bold text-gray-800 mb-3">
          Product nahi mila
        </p>
        <Link
          to="/shop"
          className="bg-orange-500 text-white px-5 py-2.5 rounded-md text-sm font-bold"
        >
          Back to Shop
        </Link>
      </div>
    );
  }

  return (
    <div className="bg-gray-100 min-h-screen py-6 sm:py-8">
      <div className="max-w-[1440px] mx-auto px-3 sm:px-6 lg:px-8">
        {/* Top Breadcrumb / Back */}
        <div className="flex items-center justify-between mb-4 text-xs sm:text-sm text-gray-600">
          <button
            type="button"
            onClick={() => navigate(-1)}
            className="inline-flex items-center gap-1.5 font-semibold text-gray-700 hover:text-orange-600 cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            Back
          </button>

          <div className="truncate">
            <Link to="/" className="hover:text-orange-600">
              Home
            </Link>
            <span className="mx-1.5">/</span>
            <Link
              to={`/shop?category=${encodeURIComponent(product.category || "")}`}
              className="hover:text-orange-600"
            >
              {product.category || "Products"}
            </Link>
            <span className="mx-1.5">/</span>
            <span className="text-gray-900 font-semibold">{product.title}</span>
          </div>
        </div>

        {/* Main Product Box */}
        <div className="bg-white rounded-xl border border-gray-200 shadow-sm p-4 sm:p-7 grid grid-cols-1 lg:grid-cols-12 gap-7">
          {/* Left: Image & Thumbnails */}
          <div className="lg:col-span-5 flex flex-col-reverse sm:flex-row gap-3.5">
            <div className="flex sm:flex-col gap-2.5 overflow-x-auto sm:overflow-y-auto sm:max-h-[430px] pr-1">
              {gallery.map((imgUrl, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => setSelectedImage(idx)}
                  className={`w-16 h-16 sm:w-18 sm:h-18 rounded-lg border-2 overflow-hidden shrink-0 bg-gray-50 cursor-pointer transition ${
                    selectedImage === idx
                      ? "border-orange-500 ring-2 ring-orange-200"
                      : "border-gray-200 hover:border-gray-400"
                  }`}
                >
                  <img
                    src={imgUrl}
                    alt={`${product.title} view ${idx + 1}`}
                    className="w-full h-full object-cover"
                  />
                </button>
              ))}
            </div>

            <div
              onTouchStart={handleTouchStart}
              onTouchMove={handleTouchMove}
              onTouchEnd={handleTouchEnd}
              className="flex-1 aspect-square rounded-xl bg-gray-50 border border-gray-100 flex items-center justify-center p-4 relative overflow-hidden select-none touch-pan-y"
            >
              {discountPercent > 0 && (
                <span className="absolute top-3 left-3 z-10 bg-orange-500 text-white text-xs font-extrabold px-2.5 py-1 rounded">
                  {discountPercent}% OFF
                </span>
              )}

              {gallery.length > 1 && (
                <span className="sm:hidden absolute top-3 right-3 z-10 bg-black/65 text-white text-[11px] font-semibold px-2 py-0.5 rounded-full">
                  {selectedImage + 1} / {gallery.length}
                </span>
              )}

              <img
                src={gallery[selectedImage] || product.image}
                alt={product.title}
                draggable={false}
                className="w-full h-full object-contain hover:scale-105 transition-transform duration-300"
              />

              {gallery.length > 1 && (
                <>
                  <button
                    type="button"
                    onClick={handlePrevImage}
                    aria-label="Previous product image"
                    className="hidden sm:flex absolute left-2 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-white/90 hover:bg-white border border-gray-200 items-center justify-center text-gray-800 shadow-xs cursor-pointer"
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={handleNextImage}
                    aria-label="Next product image"
                    className="hidden sm:flex absolute right-2 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-white/90 hover:bg-white border border-gray-200 items-center justify-center text-gray-800 shadow-xs cursor-pointer"
                  >
                    <ChevronRight className="w-4 h-4" />
                  </button>

                  <div className="sm:hidden absolute bottom-2.5 inset-x-0 flex items-center justify-center gap-1.5 z-10">
                    {gallery.map((_, idx) => (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => setSelectedImage(idx)}
                        aria-label={`View image ${idx + 1}`}
                        className={`h-1.5 rounded-full transition-all cursor-pointer ${
                          selectedImage === idx
                            ? "w-4 bg-orange-500"
                            : "w-1.5 bg-gray-400/80"
                        }`}
                      />
                    ))}
                  </div>
                </>
              )}
            </div>
          </div>

          {/* Middle: Product Info & Specs */}
          <div className="lg:col-span-4 space-y-4">
            <div>
              <span className="text-xs font-bold uppercase tracking-wider text-orange-600">
                {product.brand || "ZD Mobile"} •{" "}
                {product.category || "Accessories"}
              </span>
              <h1 className="text-xl sm:text-2xl font-black text-gray-900 mt-1 leading-snug">
                {product.title}
              </h1>
            </div>

            {/* Rating */}
            <div className="flex items-center gap-2 pb-3 border-b border-gray-100">
              <span className="inline-flex items-center gap-1 bg-orange-500 text-white text-xs font-bold px-2 py-0.5 rounded">
                {product.rating || "4.5"}{" "}
                <Star className="w-3 h-3 fill-current" />
              </span>
              <span className="text-xs text-gray-500">
                {product.reviewCount || product.reviewsCount || 128} verified
                store ratings
              </span>
            </div>

            {/* Price */}
            <div className="space-y-1">
              <div className="flex items-baseline gap-2.5">
                <span className="text-2xl sm:text-3xl font-black text-gray-900">
                  ₹{effectivePrice.toLocaleString("en-IN")}
                </span>
                {mrpPrice > effectivePrice && (
                  <span className="text-sm text-gray-400 line-through">
                    MRP ₹{mrpPrice.toLocaleString("en-IN")}
                  </span>
                )}
              </div>
              <p className="text-xs text-emerald-700 font-semibold">
                Inclusive of all taxes • GST Invoice Available
              </p>
            </div>

            {/* Description */}
            <p className="text-xs sm:text-sm text-gray-600 leading-relaxed">
              {product.description ||
                "Original product available at ZD Mobile & Accessories, Gomtipur, Ahmedabad with quick store pickup and reliable local support."}
            </p>

            {/* Highlights */}
            <div className="bg-orange-50/70 border border-orange-100 rounded-lg p-3.5 space-y-2 text-xs text-gray-700">
              <p className="font-bold text-gray-900">Key Highlights:</p>
              <div className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-orange-600 shrink-0" />
                <span>100% Genuine Stock with Official Warranty</span>
              </div>
              <div className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-orange-600 shrink-0" />
                <span>Fast 1-Hour Pickup at Gomtipur, Ahmedabad</span>
              </div>
              <div className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-orange-600 shrink-0" />
                <span>Easy UPI, Card &amp; Cash on Delivery options</span>
              </div>
            </div>
          </div>

          {/* Right: Purchase Action Card */}
          <div className="lg:col-span-3">
            <div className="border border-gray-200 rounded-xl p-4 sm:p-5 bg-gray-50/60 space-y-4 sticky top-20">
              <div className="text-lg font-black text-gray-900">
                ₹{effectivePrice.toLocaleString("en-IN")}
              </div>

              <div className="text-xs font-bold text-emerald-700">
                In Stock — Ready for Dispatch &amp; Pickup
              </div>

              {/* Quantity Selector */}
              <div className="flex items-center justify-between text-xs font-semibold text-gray-700">
                <span>Quantity:</span>
                <div className="inline-flex items-center border border-gray-300 rounded-md bg-white">
                  <button
                    type="button"
                    onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                    className="p-2 hover:bg-gray-100 cursor-pointer"
                    aria-label="Decrease quantity"
                  >
                    <Minus className="w-3.5 h-3.5" />
                  </button>
                  <span className="px-3 font-bold text-gray-900">
                    {quantity}
                  </span>
                  <button
                    type="button"
                    onClick={() => setQuantity((q) => Math.min(10, q + 1))}
                    className="p-2 hover:bg-gray-100 cursor-pointer"
                    aria-label="Increase quantity"
                  >
                    <Plus className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              {/* Buttons */}
              <div className="space-y-2.5 pt-1">
                <button
                  type="button"
                  onClick={handleAdd}
                  className="w-full bg-orange-500 hover:bg-orange-600 text-white font-bold text-xs sm:text-sm py-3 rounded-lg flex items-center justify-center gap-2 transition cursor-pointer shadow-sm"
                >
                  <ShoppingCart className="w-4 h-4" />
                  Add to Cart
                </button>

                <button
                  type="button"
                  onClick={handleBuyNow}
                  className="w-full bg-[#131921] hover:bg-[#232F3E] text-white font-bold text-xs sm:text-sm py-3 rounded-lg flex items-center justify-center gap-2 transition cursor-pointer"
                >
                  <Zap className="w-4 h-4 text-orange-400" />
                  Buy Now
                </button>
              </div>

              {addedToast && (
                <p className="text-xs font-bold text-emerald-700 text-center bg-emerald-50 border border-emerald-200 rounded py-1.5">
                  Cart me add ho gaya!
                </p>
              )}

              {/* Store & Delivery Info */}
              <div className="border-t border-gray-200 pt-3.5 space-y-2.5 text-xs text-gray-600">
                <div className="flex items-start gap-2">
                  <Store className="w-4 h-4 text-orange-600 shrink-0 mt-0.5" />
                  <span>
                    <strong className="text-gray-800">Store Pickup:</strong>{" "}
                    Gomtipur, Ahmedabad
                  </span>
                </div>
                <div className="flex items-start gap-2">
                  <Truck className="w-4 h-4 text-orange-600 shrink-0 mt-0.5" />
                  <span>
                    <strong className="text-gray-800">Delivery:</strong> Same-day
                    in Ahmedabad
                  </span>
                </div>
                <div className="flex items-start gap-2">
                  <ShieldCheck className="w-4 h-4 text-orange-600 shrink-0 mt-0.5" />
                  <span>
                    <strong className="text-gray-800">Warranty:</strong> Brand /
                    Store assured
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Related Products */}
        {relatedProducts.length > 0 && (
          <section className="mt-10">
            <h2 className="text-lg sm:text-xl font-black text-gray-900 mb-4">
              More in{" "}
              <span className="text-orange-600">{product.category}</span>
            </h2>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3 sm:gap-5">
              {relatedProducts.map((item) => (
                <ProductCard
                  key={item._id}
                  product={item}
                  onAddToCart={onAddToCart}
                />
              ))}
            </div>
          </section>
        )}
      </div>
    </div>
  );
};

export default ProductDetail;