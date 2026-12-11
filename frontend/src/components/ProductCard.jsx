import React from "react";
import { Star, ShoppingCart, Store } from "lucide-react";
import { Link } from "react-router-dom";

const toSafeNumber = (val, fallback = 0) => {
  if (typeof val === "number") return Number.isFinite(val) ? val : fallback;
  if (val === undefined || val === null || String(val).trim() === "") {
    return fallback;
  }
  const num = Number(String(val).trim());
  return Number.isFinite(num) ? num : fallback;
};

const ProductCard = ({ product, onAddToCart }) => {
  if (!product) return null;

  const productId = product._id || product.id || "";
  const title = product.title || product.name || "ZD Mobile Product";
  const brand = product.brand || "ZD Mobile";
  const imageSrc =
    product.image ||
    (Array.isArray(product.images) && product.images.length > 0
      ? typeof product.images[0] === "string"
        ? product.images[0]
        : product.images[0]?.url || ""
      : "");

  const sellingPrice = Math.max(
    0,
    toSafeNumber(
      product.sellingPrice ?? product.price ?? product.offerPrice,
      0
    )
  );
  const mrp = Math.max(
    0,
    toSafeNumber(product.mrp ?? product.originalPrice, sellingPrice)
  );

  const discountPercent =
    mrp > sellingPrice && mrp > 0
      ? Math.round(((mrp - sellingPrice) / mrp) * 100)
      : Math.max(0, toSafeNumber(product.discount, 0));

  const rating = toSafeNumber(product.rating, 4.5);
  const reviewCount = Math.max(
    0,
    toSafeNumber(product.reviewCount ?? product.reviewsCount ?? product.reviews, 0)
  );

  const normalizedProduct = {
    ...product,
    _id: productId,
    title,
    brand,
    image: imageSrc,
    price: sellingPrice,
    sellingPrice,
    mrp: mrp || sellingPrice,
  };

  return (
    <div className="bg-white rounded-lg border border-gray-200 hover:border-orange-400 hover:shadow-lg transition-all duration-200 flex flex-col justify-between overflow-hidden group">
      <Link
        to={`/product/${productId}`}
        state={{ product: normalizedProduct }}
        className="relative block bg-gray-50 p-3 sm:p-4"
      >
        {discountPercent > 0 && (
          <span className="absolute top-2 left-2 bg-orange-600 text-white text-[11px] font-bold px-2 py-0.5 rounded-sm z-10">
            -{discountPercent}% OFF
          </span>
        )}
        <div className="aspect-square w-full overflow-hidden flex items-center justify-center">
          {imageSrc ? (
            <img
              src={imageSrc}
              alt={title}
              className="w-full h-full object-contain group-hover:scale-105 transition-transform duration-300"
            />
          ) : (
            <span className="text-[11px] font-bold text-gray-400">
              No Image
            </span>
          )}
        </div>
      </Link>

      <div className="p-3 sm:p-4 flex-1 flex flex-col justify-between">
        <div>
          <span className="text-[11px] font-semibold uppercase tracking-wide text-orange-600">
            {brand}
          </span>

          <Link to={`/product/${productId}`} state={{ product: normalizedProduct }}>
            <h3 className="text-xs sm:text-sm font-medium text-gray-900 line-clamp-2 hover:text-orange-600 transition mt-0.5 leading-snug">
              {title}
            </h3>
          </Link>

          {(rating > 0 || reviewCount > 0) && (
            <div className="flex items-center gap-1 mt-1.5">
              <div className="flex items-center bg-orange-500 text-white text-[11px] font-bold px-1.5 py-0.5 rounded-xs gap-0.5">
                <span>{rating}</span>
                <Star className="w-3 h-3 fill-white" />
              </div>
              {reviewCount > 0 && (
                <span className="text-xs text-gray-500">({reviewCount})</span>
              )}
            </div>
          )}

          {product.isHotDeal && (
            <span className="inline-block mt-2 bg-orange-100 text-orange-700 border border-orange-200 text-[10px] font-bold px-2 py-0.5 rounded-xs">
              ZD Hot Deal
            </span>
          )}

          <div className="mt-2 flex items-baseline gap-1.5 flex-wrap">
            <span className="text-base sm:text-lg font-extrabold text-gray-900 tabular-nums">
              ₹{sellingPrice.toLocaleString("en-IN")}
            </span>
            {mrp > sellingPrice && (
              <span className="text-xs text-gray-400 line-through tabular-nums">
                ₹{mrp.toLocaleString("en-IN")}
              </span>
            )}
          </div>

          <p className="text-[11px] text-emerald-700 font-medium flex items-center gap-1 mt-1">
            <Store className="w-3 h-3 shrink-0" /> Free Gomtipur Store Pickup
          </p>
        </div>

        <button
          type="button"
          onClick={() => onAddToCart && onAddToCart(normalizedProduct)}
          className="mt-3 w-full bg-orange-500 hover:bg-orange-600 active:scale-[0.98] text-white text-xs sm:text-sm font-semibold py-2 px-3 rounded-full flex items-center justify-center gap-1.5 transition cursor-pointer shadow-xs"
        >
          <ShoppingCart className="w-4 h-4" />
          Add to Cart
        </button>
      </div>
    </div>
  );
};

export default ProductCard;