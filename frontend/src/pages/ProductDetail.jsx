// import React, { useState, useEffect, useMemo, useRef } from "react";
// import { useParams, useNavigate, Link } from "react-router-dom";
// import {
//   Star,
//   ShoppingCart,
//   Zap,
//   ShieldCheck,
//   Store,
//   Truck,
//   ArrowLeft,
//   CheckCircle2,
//   Minus,
//   Plus,
// } from "lucide-react";
// import { mockProducts } from "../data/mockProducts";
// import ProductCard from "../components/ProductCard";

// const fallbackGalleryPool = [
//   "https://images.unsplash.com/photo-1511707171634-5f897ff02aa9?auto=format&fit=crop&w=900&q=80",
//   "https://images.unsplash.com/photo-1592899677977-9c10ca588bbd?auto=format&fit=crop&w=900&q=80",
//   "https://images.unsplash.com/photo-1601593346740-925612772716?auto=format&fit=crop&w=900&q=80",
//   "https://images.unsplash.com/photo-1505740420928-5e560c06d30e?auto=format&fit=crop&w=900&q=80",
//   "https://images.unsplash.com/photo-1583394838336-acd977736f90?auto=format&fit=crop&w=900&q=80",
//   "https://images.unsplash.com/photo-1546868871-7041f2a55e12?auto=format&fit=crop&w=900&q=80",
//   "https://images.unsplash.com/photo-1616348436168-de43ad0db179?auto=format&fit=crop&w=900&q=80",
//   "https://images.unsplash.com/photo-1585060544812-6b45742d762f?auto=format&fit=crop&w=900&q=80",
// ];

// const ProductDetail = ({ onAddToCart }) => {
//   const { id } = useParams();
//   const navigate = useNavigate();

//   const product =
//     mockProducts.find((item) => String(item._id) === String(id)) ||
//     mockProducts[0];

//   const [selectedImage, setSelectedImage] = useState(0);
//   const [quantity, setQuantity] = useState(1);
//   const [addedToast, setAddedToast] = useState(false);

//   // Amazon-style cursor zoom state
//   const [isZooming, setIsZooming] = useState(false);
//   const [zoomOrigin, setZoomOrigin] = useState({ x: 50, y: 50 });

//   const touchStartX = useRef(null);
//   const touchStartY = useRef(null);
//   const touchDeltaX = useRef(0);

//   useEffect(() => {
//     setSelectedImage(0);
//     setQuantity(1);
//     setIsZooming(false);
//     setZoomOrigin({ x: 50, y: 50 });
//     window.scrollTo({ top: 0, behavior: "smooth" });
//   }, [id]);

//   const gallery = useMemo(() => {
//     if (!product) return [];

//     const baseImages = [
//       ...(Array.isArray(product.images) ? product.images : []),
//       product.image,
//     ].filter(Boolean);

//     const uniqueBase = [...new Set(baseImages)];

//     const idNum = String(product._id || "1")
//       .split("")
//       .reduce((sum, ch) => sum + ch.charCodeAt(0), 0);

//     const shift = idNum % fallbackGalleryPool.length;
//     const rotatedPool = [
//       ...fallbackGalleryPool.slice(shift),
//       ...fallbackGalleryPool.slice(0, shift),
//     ];

//     const merged = [...uniqueBase];
//     for (const img of rotatedPool) {
//       if (merged.length >= 7) break;
//       if (!merged.includes(img)) {
//         merged.push(img);
//       }
//     }

//     return merged.slice(0, 7);
//   }, [product]);

//   useEffect(() => {
//     if (selectedImage >= gallery.length && gallery.length > 0) {
//       setSelectedImage(0);
//     }
//   }, [gallery.length, selectedImage]);

//   const effectivePrice = Number(product?.sellingPrice ?? product?.price ?? 0);
//   const mrpPrice = Number(product?.mrp ?? 0);

//   const discountPercent =
//     mrpPrice && effectivePrice && mrpPrice > effectivePrice
//       ? Math.round(((mrpPrice - effectivePrice) / mrpPrice) * 100)
//       : product?.discount || 0;

//   const relatedProducts = mockProducts
//     .filter(
//       (item) =>
//         item._id !== product._id && item.category === product.category
//     )
//     .slice(0, 4);

//   const handlePrevImage = () => {
//     if (gallery.length <= 1) return;
//     setSelectedImage((prev) => (prev === 0 ? gallery.length - 1 : prev - 1));
//   };

//   const handleNextImage = () => {
//     if (gallery.length <= 1) return;
//     setSelectedImage((prev) => (prev === gallery.length - 1 ? 0 : prev + 1));
//   };

//   const handleMouseMove = (e) => {
//     const rect = e.currentTarget.getBoundingClientRect();
//     if (!rect.width || !rect.height) return;

//     const rawX = ((e.clientX - rect.left) / rect.width) * 100;
//     const rawY = ((e.clientY - rect.top) / rect.height) * 100;

//     const clampedX = Math.max(0, Math.min(100, rawX));
//     const clampedY = Math.max(0, Math.min(100, rawY));

//     setZoomOrigin({ x: clampedX, y: clampedY });
//     if (!isZooming) setIsZooming(true);
//   };

//   const handleMouseLeave = () => {
//     setIsZooming(false);
//     setZoomOrigin({ x: 50, y: 50 });
//   };

//   const handleTouchStart = (e) => {
//     const touch = e.touches?.[0];
//     if (!touch) return;
//     touchStartX.current = touch.clientX;
//     touchStartY.current = touch.clientY;
//     touchDeltaX.current = 0;
//   };

//   const handleTouchMove = (e) => {
//     const touch = e.touches?.[0];
//     if (!touch || touchStartX.current === null) return;
//     touchDeltaX.current = touch.clientX - touchStartX.current;
//   };

//   const handleTouchEnd = (e) => {
//     if (touchStartX.current === null) return;
//     const touch = e.changedTouches?.[0];
//     const deltaX = touch
//       ? touch.clientX - touchStartX.current
//       : touchDeltaX.current;
//     const deltaY = touch
//       ? Math.abs(touch.clientY - (touchStartY.current ?? touch.clientY))
//       : 0;

//     const swipeThreshold = 45;
//     if (Math.abs(deltaX) > swipeThreshold && Math.abs(deltaX) > deltaY) {
//       if (deltaX < 0) {
//         handleNextImage();
//       } else {
//         handlePrevImage();
//       }
//     }

//     touchStartX.current = null;
//     touchStartY.current = null;
//     touchDeltaX.current = 0;
//   };

//   const handleAdd = () => {
//     if (onAddToCart) {
//       onAddToCart(product, quantity);
//     }
//     setAddedToast(true);
//     setTimeout(() => setAddedToast(false), 2000);
//   };

//   const handleBuyNow = () => {
//     handleAdd();
//     navigate("/cart");
//   };

//   if (!product) {
//     return (
//       <div className="min-h-screen bg-gray-100 flex flex-col items-center justify-center p-6 text-center">
//         <p className="text-lg font-bold text-gray-800 mb-3">
//           Product nahi mila
//         </p>
//         <Link
//           to="/shop"
//           className="bg-orange-500 text-white px-5 py-2.5 rounded-md text-sm font-bold"
//         >
//           Back to Shop
//         </Link>
//       </div>
//     );
//   }

//   return (
//     <div className="bg-gray-100 min-h-screen py-6 sm:py-8">
//       <div className="max-w-[1440px] mx-auto px-3 sm:px-6 lg:px-8">
//         {/* Top Breadcrumb / Back */}
//         <div className="flex items-center justify-between mb-4 text-xs sm:text-sm text-gray-600">
//           <button
//             type="button"
//             onClick={() => navigate(-1)}
//             className="inline-flex items-center gap-1.5 font-semibold text-gray-700 hover:text-orange-600 cursor-pointer"
//           >
//             <ArrowLeft className="w-4 h-4" />
//             Back
//           </button>

//           <div className="truncate">
//             <Link to="/" className="hover:text-orange-600">
//               Home
//             </Link>
//             <span className="mx-1.5">/</span>
//             <Link
//               to={`/shop?category=${encodeURIComponent(product.category || "")}`}
//               className="hover:text-orange-600"
//             >
//               {product.category || "Products"}
//             </Link>
//             <span className="mx-1.5">/</span>
//             <span className="text-gray-900 font-semibold">{product.title}</span>
//           </div>
//         </div>

//         {/* Main Product Box */}
//         <div className="bg-white rounded-xl border border-gray-200 shadow-sm p-4 sm:p-7 grid grid-cols-1 lg:grid-cols-12 gap-7">
//           {/* Left: Image & Thumbnails */}
//           <div className="lg:col-span-5 flex flex-col-reverse sm:flex-row gap-3.5">
//             <div className="flex sm:flex-col gap-2.5 overflow-x-auto sm:overflow-y-auto sm:max-h-[430px] pr-1">
//               {gallery.map((imgUrl, idx) => (
//                 <button
//                   key={idx}
//                   type="button"
//                   onClick={() => setSelectedImage(idx)}
//                   className={`w-16 h-16 sm:w-18 sm:h-18 rounded-lg border-2 overflow-hidden shrink-0 bg-gray-50 cursor-pointer transition ${
//                     selectedImage === idx
//                       ? "border-orange-500 ring-2 ring-orange-200"
//                       : "border-gray-200 hover:border-gray-400"
//                   }`}
//                 >
//                   <img
//                     src={imgUrl}
//                     alt={`${product.title} view ${idx + 1}`}
//                     className="w-full h-full object-cover"
//                   />
//                 </button>
//               ))}
//             </div>

//             <div
//               onMouseMove={handleMouseMove}
//               onMouseLeave={handleMouseLeave}
//               onTouchStart={handleTouchStart}
//               onTouchMove={handleTouchMove}
//               onTouchEnd={handleTouchEnd}
//               className="flex-1 aspect-square rounded-xl bg-gray-50 border border-gray-100 flex items-center justify-center p-4 relative overflow-hidden select-none touch-pan-y cursor-crosshair"
//             >
//               {discountPercent > 0 && !isZooming && (
//                 <span className="absolute top-3 left-3 z-10 bg-orange-500 text-white text-xs font-extrabold px-2.5 py-1 rounded">
//                   {discountPercent}% OFF
//                 </span>
//               )}

//               <img
//                 src={gallery[selectedImage] || product.image}
//                 alt={product.title}
//                 draggable={false}
//                 style={{
//                   transformOrigin: `${zoomOrigin.x}% ${zoomOrigin.y}%`,
//                   transform: isZooming ? "scale(2.1)" : "scale(1)",
//                 }}
//                 className="w-full h-full object-contain transition-transform duration-150 ease-out"
//               />

//               {gallery.length > 1 && !isZooming && (
//                 <div className="sm:hidden absolute bottom-2.5 inset-x-0 flex items-center justify-center gap-1.5 z-10">
//                   {gallery.map((_, idx) => (
//                     <button
//                       key={idx}
//                       type="button"
//                       onClick={() => setSelectedImage(idx)}
//                       aria-label={`View image ${idx + 1}`}
//                       className={`h-1.5 rounded-full transition-all cursor-pointer ${
//                         selectedImage === idx
//                           ? "w-4 bg-orange-500"
//                           : "w-1.5 bg-gray-400/80"
//                       }`}
//                     />
//                   ))}
//                 </div>
//               )}
//             </div>
//           </div>

//           {/* Middle: Product Info & Specs */}
//           <div className="lg:col-span-4 space-y-4">
//             <div>
//               <span className="text-xs font-bold uppercase tracking-wider text-orange-600">
//                 {product.brand || "ZD Mobile"} •{" "}
//                 {product.category || "Accessories"}
//               </span>
//               <h1 className="text-xl sm:text-2xl font-black text-gray-900 mt-1 leading-snug">
//                 {product.title}
//               </h1>
//             </div>

//             {/* Rating */}
//             <div className="flex items-center gap-2 pb-3 border-b border-gray-100">
//               <span className="inline-flex items-center gap-1 bg-orange-500 text-white text-xs font-bold px-2 py-0.5 rounded">
//                 {product.rating || "4.5"}{" "}
//                 <Star className="w-3 h-3 fill-current" />
//               </span>
//               <span className="text-xs text-gray-500">
//                 {product.reviewCount || product.reviewsCount || 128} verified
//                 store ratings
//               </span>
//             </div>

//             {/* Price */}
//             <div className="space-y-1">
//               <div className="flex items-baseline gap-2.5">
//                 <span className="text-2xl sm:text-3xl font-black text-gray-900">
//                   ₹{effectivePrice.toLocaleString("en-IN")}
//                 </span>
//                 {mrpPrice > effectivePrice && (
//                   <span className="text-sm text-gray-400 line-through">
//                     MRP ₹{mrpPrice.toLocaleString("en-IN")}
//                   </span>
//                 )}
//               </div>
//               <p className="text-xs text-emerald-700 font-semibold">
//                 Inclusive of all taxes • GST Invoice Available
//               </p>
//             </div>

//             {/* Description */}
//             <p className="text-xs sm:text-sm text-gray-600 leading-relaxed">
//               {product.description ||
//                 "Original product available at ZD Mobile & Accessories, Gomtipur, Ahmedabad with quick store pickup and reliable local support."}
//             </p>

//             {/* Highlights */}
//             <div className="bg-orange-50/70 border border-orange-100 rounded-lg p-3.5 space-y-2 text-xs text-gray-700">
//               <p className="font-bold text-gray-900">Key Highlights:</p>
//               <div className="flex items-center gap-2">
//                 <CheckCircle2 className="w-4 h-4 text-orange-600 shrink-0" />
//                 <span>100% Genuine Stock with Official Warranty</span>
//               </div>
//               <div className="flex items-center gap-2">
//                 <CheckCircle2 className="w-4 h-4 text-orange-600 shrink-0" />
//                 <span>Fast 1-Hour Pickup at Gomtipur, Ahmedabad</span>
//               </div>
//               <div className="flex items-center gap-2">
//                 <CheckCircle2 className="w-4 h-4 text-orange-600 shrink-0" />
//                 <span>Easy UPI, Card &amp; Cash on Delivery options</span>
//               </div>
//             </div>
//           </div>

//           {/* Right: Purchase Action Card */}
//           <div className="lg:col-span-3">
//             <div className="border border-gray-200 rounded-xl p-4 sm:p-5 bg-gray-50/60 space-y-4 sticky top-20">
//               <div className="text-lg font-black text-gray-900">
//                 ₹{effectivePrice.toLocaleString("en-IN")}
//               </div>

//               <div className="text-xs font-bold text-emerald-700">
//                 In Stock — Ready for Dispatch &amp; Pickup
//               </div>

//               {/* Quantity Selector */}
//               <div className="flex items-center justify-between text-xs font-semibold text-gray-700">
//                 <span>Quantity:</span>
//                 <div className="inline-flex items-center border border-gray-300 rounded-md bg-white">
//                   <button
//                     type="button"
//                     onClick={() => setQuantity((q) => Math.max(1, q - 1))}
//                     className="p-2 hover:bg-gray-100 cursor-pointer"
//                     aria-label="Decrease quantity"
//                   >
//                     <Minus className="w-3.5 h-3.5" />
//                   </button>
//                   <span className="px-3 font-bold text-gray-900">
//                     {quantity}
//                   </span>
//                   <button
//                     type="button"
//                     onClick={() => setQuantity((q) => Math.min(10, q + 1))}
//                     className="p-2 hover:bg-gray-100 cursor-pointer"
//                     aria-label="Increase quantity"
//                   >
//                     <Plus className="w-3.5 h-3.5" />
//                   </button>
//                 </div>
//               </div>

//               {/* Buttons */}
//               <div className="space-y-2.5 pt-1">
//                 <button
//                   type="button"
//                   onClick={handleAdd}
//                   className="w-full bg-orange-500 hover:bg-orange-600 text-white font-bold text-xs sm:text-sm py-3 rounded-lg flex items-center justify-center gap-2 transition cursor-pointer shadow-sm"
//                 >
//                   <ShoppingCart className="w-4 h-4" />
//                   Add to Cart
//                 </button>

//                 <button
//                   type="button"
//                   onClick={handleBuyNow}
//                   className="w-full bg-[#131921] hover:bg-[#232F3E] text-white font-bold text-xs sm:text-sm py-3 rounded-lg flex items-center justify-center gap-2 transition cursor-pointer"
//                 >
//                   <Zap className="w-4 h-4 text-orange-400" />
//                   Buy Now
//                 </button>
//               </div>

//               {addedToast && (
//                 <p className="text-xs font-bold text-emerald-700 text-center bg-emerald-50 border border-emerald-200 rounded py-1.5">
//                   Cart me add ho gaya!
//                 </p>
//               )}

//               {/* Store & Delivery Info */}
//               <div className="border-t border-gray-200 pt-3.5 space-y-2.5 text-xs text-gray-600">
//                 <div className="flex items-start gap-2">
//                   <Store className="w-4 h-4 text-orange-600 shrink-0 mt-0.5" />
//                   <span>
//                     <strong className="text-gray-800">Store Pickup:</strong>{" "}
//                     Gomtipur, Ahmedabad
//                   </span>
//                 </div>
//                 <div className="flex items-start gap-2">
//                   <Truck className="w-4 h-4 text-orange-600 shrink-0 mt-0.5" />
//                   <span>
//                     <strong className="text-gray-800">Delivery:</strong> Same-day
//                     in Ahmedabad
//                   </span>
//                 </div>
//                 <div className="flex items-start gap-2">
//                   <ShieldCheck className="w-4 h-4 text-orange-600 shrink-0 mt-0.5" />
//                   <span>
//                     <strong className="text-gray-800">Warranty:</strong> Brand /
//                     Store assured
//                   </span>
//                 </div>
//               </div>
//             </div>
//           </div>
//         </div>

//         {/* Related Products */}
//         {relatedProducts.length > 0 && (
//           <section className="mt-10">
//             <h2 className="text-lg sm:text-xl font-black text-gray-900 mb-4">
//               More in{" "}
//               <span className="text-orange-600">{product.category}</span>
//             </h2>
//             <div className="grid grid-cols-2 md:grid-cols-4 gap-3 sm:gap-5">
//               {relatedProducts.map((item) => (
//                 <ProductCard
//                   key={item._id}
//                   product={item}
//                   onAddToCart={onAddToCart}
//                 />
//               ))}
//             </div>
//           </section>
//         )}
//       </div>
//     </div>
//   );
// };

// export default ProductDetail;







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

const ZOOM_SCALE = 2.4;

const formatSpecLabel = (key) =>
  String(key || "")
    .replace(/([A-Z])/g, " $1")
    .replace(/[_-]+/g, " ")
    .replace(/^\w/, (c) => c.toUpperCase());

const getProductDescription = (product) => {
  const customDesc = product?.description || product?.desc;
  if (typeof customDesc === "string" && customDesc.trim()) {
    return customDesc.trim();
  }
  const title = product?.title || product?.name || "This product";
  const brand = product?.brand || "ZD Mobile";
  const category = product?.category || "Accessories";
  return `${title} by ${brand} is available under ${category} at ZD Mobile & Accessories, Gomtipur, Ahmedabad. Verified quality, transparent pricing, GST invoice option, and fast local pickup or delivery.`;
};

const getDetailRows = (product, effectivePrice, mrpPrice) => {
  if (!product) return [];

  const rows = [];
  const pushRow = (label, value) => {
    if (value === undefined || value === null || String(value).trim() === "") {
      return;
    }
    if (!rows.some((r) => r.label.toLowerCase() === label.toLowerCase())) {
      rows.push({ label, value: String(value) });
    }
  };

  if (
    product.specs &&
    typeof product.specs === "object" &&
    !Array.isArray(product.specs)
  ) {
    Object.entries(product.specs).forEach(([k, v]) => {
      if (v !== null && v !== undefined && typeof v !== "object") {
        pushRow(formatSpecLabel(k), v);
      }
    });
  }

  const stockNum = Number(product.stock ?? 10);

  pushRow("Product ID / SKU", product._id || product.id || "ZD-ITEM");
  pushRow("Brand", product.brand || "ZD Mobile");
  pushRow("Category", product.category || "Accessories");
  pushRow("Model / Title", product.title || product.name);
  pushRow("Color / Variant", product.color || product.variant || "Standard");
  pushRow("RAM / Storage", product.storage || product.ram || "Standard");
  pushRow(
    "Connectivity / Power",
    product.connectivity || product.wattage || product.battery || "Standard"
  );
  pushRow("Selling Price", `₹${effectivePrice.toLocaleString("en-IN")}`);
  if (mrpPrice > effectivePrice) {
    pushRow("M.R.P.", `₹${mrpPrice.toLocaleString("en-IN")}`);
    pushRow(
      "You Save",
      `₹${(mrpPrice - effectivePrice).toLocaleString("en-IN")} (${Math.round(
        ((mrpPrice - effectivePrice) / mrpPrice) * 100
      )}%)`
    );
  }
  pushRow(
    "Availability",
    stockNum === 0 ? "Out of Stock" : `In Stock (${stockNum} units)`
  );
  pushRow("Badge / Tag", product.badge || "Store Verified");
  pushRow("Warranty", product.warranty || "Brand / Store Warranty Applicable");
  pushRow(
    "In The Box",
    product.inTheBox || "1 Main Unit, Accessories & GST Invoice"
  );
  pushRow("Store Location", "ZD Mobile & Accessories, Gomtipur, Ahmedabad");

  const skipKeys = new Set([
    "_id",
    "id",
    "title",
    "name",
    "brand",
    "category",
    "price",
    "sellingPrice",
    "offerPrice",
    "mrp",
    "originalPrice",
    "discount",
    "stock",
    "image",
    "images",
    "badge",
    "rating",
    "reviews",
    "reviewCount",
    "reviewsCount",
    "description",
    "desc",
    "specs",
    "color",
    "variant",
    "storage",
    "ram",
    "connectivity",
    "wattage",
    "battery",
    "warranty",
    "inTheBox",
  ]);

  Object.entries(product).forEach(([key, val]) => {
    if (!skipKeys.has(key) && val !== null && val !== undefined && val !== "") {
      if (typeof val !== "object") {
        pushRow(formatSpecLabel(key), val);
      }
    }
  });

  return rows;
};

const ProductDetail = ({ onAddToCart }) => {
  const { id } = useParams();
  const navigate = useNavigate();

  const product =
    mockProducts.find((item) => String(item._id) === String(id)) ||
    mockProducts[0];

  const [selectedImage, setSelectedImage] = useState(0);
  const [quantity, setQuantity] = useState(1);
  const [addedToast, setAddedToast] = useState(false);

  // Amazon-style hover zoom preview state inside product detail area
  const imgBoxRef = useRef(null);
  const zoomPanelRef = useRef(null);
  const [isZooming, setIsZooming] = useState(false);
  const [zoomOrigin, setZoomOrigin] = useState({ x: 50, y: 50 });
  const [boxSize, setBoxSize] = useState({ width: 400, height: 400 });
  const [cursorPos, setCursorPos] = useState({ x: 200, y: 200 });
  const [panelSize, setPanelSize] = useState({ width: 680, height: 460 });

  const touchStartX = useRef(null);
  const touchStartY = useRef(null);
  const touchDeltaX = useRef(0);

  useEffect(() => {
    setSelectedImage(0);
    setQuantity(1);
    setIsZooming(false);
    setZoomOrigin({ x: 50, y: 50 });
    window.scrollTo({ top: 0, behavior: "smooth" });
  }, [id]);

  useEffect(() => {
    if (!isZooming || !zoomPanelRef.current) return;
    const rect = zoomPanelRef.current.getBoundingClientRect();
    if (rect.width && rect.height) {
      setPanelSize({ width: rect.width, height: rect.height });
    }
  }, [isZooming]);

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

  const descriptionText = useMemo(
    () => getProductDescription(product),
    [product]
  );

  const detailRows = useMemo(
    () => getDetailRows(product, effectivePrice, mrpPrice),
    [product, effectivePrice, mrpPrice]
  );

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

  const handleMouseMove = (e) => {
    const boxRect = imgBoxRef.current?.getBoundingClientRect();
    if (!boxRect || !boxRect.width || !boxRect.height) return;

    const cx = Math.max(0, Math.min(boxRect.width, e.clientX - boxRect.left));
    const cy = Math.max(0, Math.min(boxRect.height, e.clientY - boxRect.top));

    setBoxSize({ width: boxRect.width, height: boxRect.height });
    setCursorPos({ x: cx, y: cy });
    setZoomOrigin({
      x: (cx / boxRect.width) * 100,
      y: (cy / boxRect.height) * 100,
    });
    if (!isZooming) setIsZooming(true);
  };

  const handleMouseLeave = () => {
    setIsZooming(false);
    setZoomOrigin({ x: 50, y: 50 });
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

  const activeImageSrc = gallery[selectedImage] || product.image;
  const lensPercent = Math.round(100 / ZOOM_SCALE);
  const translateX = panelSize.width / 2 - cursorPos.x * ZOOM_SCALE;
  const translateY = panelSize.height / 2 - cursorPos.y * ZOOM_SCALE;

  return (
    <div className="bg-gray-100 min-h-screen py-6 sm:py-8">
      <div className="max-w-[1440px] mx-auto px-3 sm:px-6 lg:px-8">
        {/* Top Back Button + Desktop Breadcrumb */}
        <div className="flex items-center justify-between gap-3 mb-4 text-xs sm:text-sm text-gray-600">
          <button
            type="button"
            onClick={() => navigate(-1)}
            className="inline-flex items-center gap-1.5 font-semibold text-gray-700 hover:text-orange-600 cursor-pointer shrink-0"
          >
            <ArrowLeft className="w-4 h-4" />
            Back
          </button>

          <nav
            aria-label="Breadcrumb"
            className="hidden sm:flex items-center truncate"
          >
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
            <span className="text-gray-900 font-semibold truncate">
              {product.title}
            </span>
          </nav>
        </div>

        {/* Main Product Box */}
        <div className="bg-white rounded-xl border border-gray-200 shadow-sm p-4 sm:p-7 grid grid-cols-1 lg:grid-cols-12 gap-7 relative">
          {/* Left: Image & Thumbnails */}
          <div className="lg:col-span-5 flex flex-col-reverse sm:flex-row gap-3.5 relative">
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
              ref={imgBoxRef}
              onMouseMove={handleMouseMove}
              onMouseLeave={handleMouseLeave}
              onTouchStart={handleTouchStart}
              onTouchMove={handleTouchMove}
              onTouchEnd={handleTouchEnd}
              className={`flex-1 aspect-square rounded-xl bg-gray-50 border border-gray-100 flex items-center justify-center p-4 relative overflow-hidden select-none touch-pan-y ${
                isZooming ? "cursor-none" : "cursor-default"
              }`}
            >
              {discountPercent > 0 && (
                <span className="absolute top-3 left-3 z-10 bg-orange-500 text-white text-xs font-extrabold px-2.5 py-1 rounded">
                  {discountPercent}% OFF
                </span>
              )}

              <img
                src={activeImageSrc}
                alt={product.title}
                draggable={false}
                className="w-full h-full object-contain pointer-events-none"
              />

              {/* Subtle lens box on main image during desktop hover zoom */}
              {isZooming && (
                <div
                  style={{
                    width: `${lensPercent}%`,
                    height: `${lensPercent}%`,
                    left: `${Math.max(
                      0,
                      Math.min(100 - lensPercent, zoomOrigin.x - lensPercent / 2)
                    )}%`,
                    top: `${Math.max(
                      0,
                      Math.min(100 - lensPercent, zoomOrigin.y - lensPercent / 2)
                    )}%`,
                  }}
                  className="hidden lg:block absolute border border-orange-500/80 bg-orange-500/10 pointer-events-none z-10"
                />
              )}

              {gallery.length > 1 && (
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
              )}
            </div>
          </div>

          {/* Right 7 Columns: Product Info + Purchase Card (Zoom Preview Opens Right Here on Hover) */}
          <div className="lg:col-span-7 grid grid-cols-1 lg:grid-cols-7 gap-7 relative">
            {/* Borderless Zoom Preview Inside Product Detail Area */}
            {isZooming && (
              <div
                ref={zoomPanelRef}
                aria-hidden="true"
                className="hidden lg:block absolute inset-0 rounded-xl bg-gray-50 border-0 shadow-none overflow-hidden pointer-events-none z-30"
              >
                <div
                  style={{
                    width: `${boxSize.width}px`,
                    height: `${boxSize.height}px`,
                    transform: `translate(${translateX}px, ${translateY}px) scale(${ZOOM_SCALE})`,
                    transformOrigin: "0 0",
                  }}
                  className="p-4 flex items-center justify-center"
                >
                  <img
                    src={activeImageSrc}
                    alt=""
                    draggable={false}
                    className="w-full h-full object-contain select-none pointer-events-none"
                  />
                </div>
              </div>
            )}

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
                {descriptionText}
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
        </div>

        {/* Product Description & Complete Specifications */}
        <section className="mt-6 bg-white rounded-xl border border-gray-200 shadow-sm p-4 sm:p-7 space-y-6">
          <div>
            <h2 className="text-lg sm:text-xl font-black text-gray-900 mb-2">
              Product Description
            </h2>
            <p className="text-xs sm:text-sm text-gray-700 leading-relaxed whitespace-pre-line">
              {descriptionText}
            </p>
          </div>

          {detailRows.length > 0 && (
            <div className="border-t border-gray-200 pt-5">
              <h3 className="text-base sm:text-lg font-black text-gray-900 mb-3.5">
                Product Information &amp; Specifications
              </h3>
              <div className="rounded-xl border border-gray-200 overflow-hidden">
                <table className="w-full text-left border-collapse text-xs sm:text-sm">
                  <tbody className="divide-y divide-gray-200">
                    {detailRows.map((row, idx) => (
                      <tr
                        key={`${row.label}_${idx}`}
                        className={
                          idx % 2 === 0 ? "bg-gray-50/70" : "bg-white"
                        }
                      >
                        <th className="py-2.5 px-4 font-bold text-gray-600 w-2/5 sm:w-1/3 border-r border-gray-200/80">
                          {row.label}
                        </th>
                        <td className="py-2.5 px-4 font-semibold text-gray-900 break-words">
                          {row.value}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </section>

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