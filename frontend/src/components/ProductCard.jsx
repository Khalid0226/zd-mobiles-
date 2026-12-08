import React from "react";
import { Star, ShoppingCart, Store } from "lucide-react";
import { Link } from "react-router-dom";

const ProductCard = ({ product, onAddToCart }) => {
  const discountPercent = Math.round(
    ((product.mrp - product.sellingPrice) / product.mrp) * 100
  );

  return (
    <div className="bg-white rounded-lg border border-gray-200 hover:border-orange-400 hover:shadow-lg transition-all duration-200 flex flex-col justify-between overflow-hidden group">
      <Link to={`/product/${product._id}`} className="relative block bg-gray-50 p-3 sm:p-4">
        {discountPercent > 0 && (
          <span className="absolute top-2 left-2 bg-orange-600 text-white text-[11px] font-bold px-2 py-0.5 rounded-sm z-10">
            -{discountPercent}% OFF
          </span>
        )}
        <div className="aspect-square w-full overflow-hidden flex items-center justify-center">
          <img
            src={product.image}
            alt={product.title}
            className="w-full h-full object-contain group-hover:scale-105 transition-transform duration-300"
          />
        </div>
      </Link>

      <div className="p-3 sm:p-4 flex-1 flex flex-col justify-between">
        <div>
          <span className="text-[11px] font-semibold uppercase tracking-wide text-orange-600">
            {product.brand}
          </span>

          <Link to={`/product/${product._id}`}>
            <h3 className="text-xs sm:text-sm font-medium text-gray-900 line-clamp-2 hover:text-orange-600 transition mt-0.5 leading-snug">
              {product.title}
            </h3>
          </Link>

          <div className="flex items-center gap-1 mt-1.5">
            <div className="flex items-center bg-orange-500 text-white text-[11px] font-bold px-1.5 py-0.5 rounded-xs gap-0.5">
              <span>{product.rating}</span>
              <Star className="w-3 h-3 fill-white" />
            </div>
            <span className="text-xs text-gray-500">({product.reviewCount})</span>
          </div>

          {product.isHotDeal && (
            <span className="inline-block mt-2 bg-orange-100 text-orange-700 border border-orange-200 text-[10px] font-bold px-2 py-0.5 rounded-xs">
              ZD Hot Deal
            </span>
          )}

          <div className="mt-2 flex items-baseline gap-1.5 flex-wrap">
            <span className="text-base sm:text-lg font-extrabold text-gray-900">
              ₹{product.sellingPrice.toLocaleString("en-IN")}
            </span>
            <span className="text-xs text-gray-400 line-through">
              ₹{product.mrp.toLocaleString("en-IN")}
            </span>
          </div>

          <p className="text-[11px] text-emerald-700 font-medium flex items-center gap-1 mt-1">
            <Store className="w-3 h-3 shrink-0" /> Free Gomtipur Store Pickup
          </p>
        </div>

        <button
          onClick={() => onAddToCart && onAddToCart(product)}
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