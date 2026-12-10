import React, { useState } from "react";
import { Link, useNavigate, useLocation } from "react-router-dom";
import {
  ArrowLeft,
  Home,
  ShoppingBag,
  Package,
  Store,
  Settings,
  MapPin,
} from "lucide-react";

const QUICK_CATEGORIES = [
  { label: "Smartphones", to: "/shop?category=Smartphones" },
  { label: "Chargers & Cables", to: "/shop?category=Chargers" },
  { label: "Audio & Earbuds", to: "/shop?category=Audio" },
  { label: "Cases & Covers", to: "/shop?category=Covers" },
];

const NotFound = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const [logoError, setLogoError] = useState(false);

  const isAdminPath = location.pathname.startsWith("/admin");

  return (
    <div className="bg-gray-100 min-h-[75vh] flex items-center justify-center px-4 py-10">
      <div className="w-full max-w-xl bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden">
        {/* Top Store / Admin Header Bar */}
        <div className="bg-slate-900 text-white px-5 sm:px-6 py-3.5 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-lg bg-white p-1 flex items-center justify-center shrink-0 overflow-hidden">
              {!logoError ? (
                <img
                  src="/zd-logo.jpeg"
                  alt="ZD Mobile & Accessories"
                  onError={() => setLogoError(true)}
                  className="w-full h-full object-contain"
                />
              ) : (
                <Store className="w-4 h-4 text-orange-600" />
              )}
            </div>
            <div className="min-w-0">
              <p className="text-xs sm:text-sm font-black tracking-tight truncate">
                ZD Mobile &amp; Accessories
              </p>
              <p className="text-[11px] text-slate-400 inline-flex items-center gap-1">
                <MapPin className="w-3 h-3 text-orange-400 shrink-0" />
                <span>Gomtipur, Ahmedabad</span>
              </p>
            </div>
          </div>

          <span className="text-[11px] font-extrabold px-2.5 py-1 rounded-full bg-orange-500/15 text-orange-400 border border-orange-500/30 shrink-0">
            {isAdminPath ? "Admin Route" : "Page Not Found"}
          </span>
        </div>

        {/* Center 4⚙4 Hero + Message */}
        <div className="p-6 sm:p-8 text-center space-y-6">
          <div className="space-y-3">
            <div
              aria-label="404"
              className="inline-flex items-center justify-center gap-2 sm:gap-3 text-6xl sm:text-7xl font-black text-slate-900 select-none leading-none"
            >
              <span>4</span>
              <span className="w-13 h-13 sm:w-16 sm:h-16 rounded-2xl bg-orange-50 border-2 border-orange-200 flex items-center justify-center text-orange-500 shadow-2xs">
                <Settings
                  className="w-8 h-8 sm:w-10 sm:h-10 animate-spin"
                  style={{ animationDuration: "9s" }}
                />
              </span>
              <span>4</span>
            </div>

            <h1 className="text-xl sm:text-2xl font-black text-gray-900 pt-1">
              {isAdminPath
                ? "Admin route available nahi hai"
                : "Yeh page yahan nahi mila"}
            </h1>

            <p className="text-xs sm:text-sm text-gray-600 max-w-md mx-auto leading-relaxed">
              {isAdminPath
                ? "Aapne jo admin URL open kiya hai woh maujood nahi hai ya change ho gaya hai."
                : "Lagta hai link broken hai ya galat address khul gaya hai. Neeche diye gaye options se wapas jayein."}
            </p>

            <p className="inline-block text-[11px] font-mono text-gray-500 bg-gray-50 border border-gray-200 rounded-lg px-3 py-1 max-w-full truncate">
              {location.pathname}
            </p>
          </div>

          {/* Action Buttons */}
          <div className="flex flex-wrap items-center justify-center gap-2.5">
            <button
              type="button"
              onClick={() => navigate(-1)}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl border border-gray-300 bg-white hover:bg-gray-50 text-xs sm:text-sm font-bold text-gray-800 transition cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Go Back</span>
            </button>

            <Link
              to={isAdminPath ? "/admin" : "/"}
              className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-orange-500 hover:bg-orange-600 text-white text-xs sm:text-sm font-extrabold shadow-xs transition"
            >
              <Home className="w-4 h-4" />
              <span>{isAdminPath ? "Admin Home" : "Back to Home"}</span>
            </Link>

            {!isAdminPath ? (
              <>
                <Link
                  to="/shop"
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs sm:text-sm font-bold transition"
                >
                  <ShoppingBag className="w-4 h-4 text-orange-400" />
                  <span>Shop</span>
                </Link>

                <Link
                  to="/orders"
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl border border-gray-200 bg-gray-50 hover:bg-gray-100 text-xs sm:text-sm font-bold text-gray-700 transition"
                >
                  <Package className="w-4 h-4 text-gray-500" />
                  <span>Orders</span>
                </Link>
              </>
            ) : (
              <Link
                to="/admin/orders"
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs sm:text-sm font-bold transition"
              >
                <Package className="w-4 h-4 text-orange-400" />
                <span>Orders</span>
              </Link>
            )}
          </div>

          {/* Quick Categories (Customer Side) */}
          {!isAdminPath && (
            <div className="pt-4 border-t border-gray-100 space-y-2">
              <p className="text-[11px] font-extrabold uppercase tracking-wider text-gray-400">
                Quick Categories
              </p>
              <div className="flex flex-wrap justify-center gap-2">
                {QUICK_CATEGORIES.map((cat) => (
                  <Link
                    key={cat.label}
                    to={cat.to}
                    className="px-3 py-1.5 rounded-lg bg-orange-50/70 hover:bg-orange-100 text-orange-800 border border-orange-200/80 text-xs font-bold transition"
                  >
                    {cat.label}
                  </Link>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default NotFound;