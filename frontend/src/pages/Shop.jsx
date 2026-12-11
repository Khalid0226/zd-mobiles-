import React, { useState, useMemo, useEffect, useCallback } from "react";
import { useSearchParams } from "react-router-dom";
import {
  Search,
  SlidersHorizontal,
  X,
  AlertCircle,
  RefreshCw,
} from "lucide-react";
import api from "../api/axios";
import { categoriesData } from "../data/mockProducts";
import ProductCard from "../components/ProductCard";

const SHOP_PRODUCTS_CACHE_KEY = "zd_shop_products_cache_v1";

const readCachedShopProducts = () => {
  try {
    const raw = sessionStorage.getItem(SHOP_PRODUCTS_CACHE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : null;
  } catch {
    return null;
  }
};

const writeCachedShopProducts = (list) => {
  try {
    sessionStorage.setItem(
      SHOP_PRODUCTS_CACHE_KEY,
      JSON.stringify(Array.isArray(list) ? list : [])
    );
  } catch {
    // Ignore storage quota errors
  }
};

const extractProductsList = (data) => {
  if (Array.isArray(data)) return data;
  if (Array.isArray(data?.products)) return data.products;
  if (Array.isArray(data?.items)) return data.items;
  if (Array.isArray(data?.data)) return data.data;
  if (Array.isArray(data?.data?.products)) return data.data.products;
  return [];
};

const brandOptions = [
  "All",
  "Apple",
  "Samsung",
  "OnePlus",
  "Vivo",
  "boAt",
  "Spigen",
  "ZD Pro",
];

const normalizeText = (val = "") =>
  String(val).replace(/\s+/g, " ").trim().toLowerCase();

const getCanonicalCategoryKey = (rawCat = "") => {
  const val = normalizeText(rawCat);
  if (!val || val === "all") return "all";
  if (val.includes("smartphone")) return "smartphones";
  if (val.includes("cover") || val.includes("case")) return "covers & cases";
  if (val.includes("charger") || val.includes("cable")) {
    return "chargers & cables";
  }
  if (
    val.includes("earbud") ||
    val.includes("audio") ||
    val.includes("smartwatch")
  ) {
    return "earbuds & audio";
  }
  return val;
};

const matchesProductCategory = (productCategory = "", selectedCat = "All") => {
  const selectedKey = getCanonicalCategoryKey(selectedCat);
  if (selectedKey === "all") return true;

  const productKey = getCanonicalCategoryKey(productCategory);
  if (productKey === selectedKey) return true;

  return normalizeText(productCategory).includes(normalizeText(selectedCat));
};

const Shop = ({ onAddToCart }) => {
  const [searchParams, setSearchParams] = useSearchParams();

  const getUrlCategory = () =>
    searchParams.get("category")?.replace(/\s+/g, " ").trim() || "All";
  const getUrlBrand = () =>
    searchParams.get("brand")?.replace(/\s+/g, " ").trim() || "All";
  const getUrlSearch = () =>
    searchParams.get("q") || searchParams.get("search") || "";

  const cachedProducts = useMemo(() => readCachedShopProducts(), []);
  const [products, setProducts] = useState(cachedProducts ?? []);
  const [loading, setLoading] = useState(cachedProducts === null);
  const [errorMsg, setErrorMsg] = useState("");
  const [selectedCategory, setSelectedCategory] = useState(getUrlCategory);
  const [selectedBrand, setSelectedBrand] = useState(getUrlBrand);
  const [searchQuery, setSearchQuery] = useState(getUrlSearch);
  const [sortBy, setSortBy] = useState("featured");
  const [showMobileFilters, setShowMobileFilters] = useState(false);

  const loadLiveProducts = useCallback(async ({ showSpinner = false } = {}) => {
    if (showSpinner) setLoading(true);
    setErrorMsg("");

    try {
      const { data } = await api.get("/products");
      const list = extractProductsList(data);

      setProducts(list);
      writeCachedShopProducts(list);
    } catch (err) {
      setErrorMsg(
        err?.response?.data?.message ||
          err?.message ||
          "Live products load nahi ho paaye. Backend API (/api/products) check karein."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadLiveProducts({ showSpinner: cachedProducts === null });
  }, [loadLiveProducts, cachedProducts]);

  useEffect(() => {
    setSelectedCategory(getUrlCategory());
    setSelectedBrand(getUrlBrand());
    setSearchQuery(getUrlSearch());
  }, [searchParams]);

  const categoryList = useMemo(() => {
    const preferredLabels = [
      "All",
      "Smartphones",
      "Trendy Back Covers",
      "Fast Chargers & Cables",
      "Earbuds & Audio",
    ];
    const fromData = Array.isArray(categoriesData)
      ? categoriesData.map((c) => c.title).filter(Boolean)
      : [];
    const fromProducts = products.map((p) => p.category).filter(Boolean);

    const seenKeys = new Set();
    const list = [];

    for (const item of [...preferredLabels, ...fromData, ...fromProducts]) {
      const cleaned = String(item).replace(/\s+/g, " ").trim();
      const canonical = getCanonicalCategoryKey(cleaned);
      if (!canonical || seenKeys.has(canonical)) continue;

      seenKeys.add(canonical);
      list.push(cleaned);
    }

    return list;
  }, [products]);

  const filteredProducts = useMemo(() => {
    let list = [...products];

    if (selectedCategory && getCanonicalCategoryKey(selectedCategory) !== "all") {
      list = list.filter((p) =>
        matchesProductCategory(p.category, selectedCategory)
      );
    }

    if (selectedBrand && normalizeText(selectedBrand) !== "all") {
      const targetBrand = normalizeText(selectedBrand);
      list = list.filter((p) => normalizeText(p.brand) === targetBrand);
    }

    if (searchQuery.trim()) {
      const q = normalizeText(searchQuery);
      list = list.filter(
        (p) =>
          normalizeText(p.title || p.name).includes(q) ||
          normalizeText(p.brand).includes(q) ||
          normalizeText(p.category).includes(q) ||
          normalizeText(p.description).includes(q)
      );
    }

    const getPrice = (item) =>
      Number(item.price ?? item.sellingPrice ?? item.offerPrice ?? 0);

    if (sortBy === "price-low") {
      list.sort((a, b) => getPrice(a) - getPrice(b));
    } else if (sortBy === "price-high") {
      list.sort((a, b) => getPrice(b) - getPrice(a));
    } else if (sortBy === "rating") {
      list.sort((a, b) => Number(b.rating || 0) - Number(a.rating || 0));
    }

    return list;
  }, [products, selectedCategory, selectedBrand, searchQuery, sortBy]);

  const updateCategory = (cat) => {
    const cleanCat = String(cat).replace(/\s+/g, " ").trim();
    setSelectedCategory(cleanCat);
    const next = new URLSearchParams(searchParams);
    if (getCanonicalCategoryKey(cleanCat) === "all") {
      next.delete("category");
    } else {
      next.set("category", cleanCat);
    }
    setSearchParams(next);
  };

  const updateBrand = (brand) => {
    const cleanBrand = String(brand).replace(/\s+/g, " ").trim();
    setSelectedBrand(cleanBrand);
    const next = new URLSearchParams(searchParams);
    if (normalizeText(cleanBrand) === "all") {
      next.delete("brand");
    } else {
      next.set("brand", cleanBrand);
    }
    setSearchParams(next);
  };

  const handleResetFilters = () => {
    setSelectedCategory("All");
    setSelectedBrand("All");
    setSearchQuery("");
    setSortBy("featured");
    setSearchParams({});
  };

  const activeCategoryKey = getCanonicalCategoryKey(selectedCategory);

  const FilterSidebarContent = () => (
    <div className="space-y-6">
      {/* Categories */}
      <div>
        <h3 className="text-xs font-extrabold uppercase tracking-wider text-gray-900 mb-2.5">
          Categories
        </h3>
        <div className="space-y-1">
          {categoryList.map((cat) => {
            const isActive = getCanonicalCategoryKey(cat) === activeCategoryKey;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => {
                  updateCategory(cat);
                  setShowMobileFilters(false);
                }}
                className={`w-full text-left px-3 py-2 rounded-lg text-xs sm:text-sm transition cursor-pointer ${
                  isActive
                    ? "!bg-orange-500 !text-white font-bold shadow-2xs"
                    : "bg-transparent text-gray-700 font-medium hover:bg-orange-50 hover:text-orange-600"
                }`}
              >
                {cat}
              </button>
            );
          })}
        </div>
      </div>

      {/* Brands */}
      <div className="border-t border-gray-200 pt-5">
        <h3 className="text-xs font-extrabold uppercase tracking-wider text-gray-900 mb-2.5">
          Brands
        </h3>
        <div className="flex flex-wrap gap-1.5">
          {brandOptions.map((brand) => {
            const active = normalizeText(selectedBrand) === normalizeText(brand);
            return (
              <button
                key={brand}
                type="button"
                onClick={() => {
                  updateBrand(brand);
                  setShowMobileFilters(false);
                }}
                className={`px-3 py-1.5 rounded-full text-xs font-semibold border transition cursor-pointer ${
                  active
                    ? "!bg-orange-500 !text-white border-orange-500"
                    : "bg-white text-gray-700 border-gray-300 hover:border-orange-500 hover:text-orange-600"
                }`}
              >
                {brand}
              </button>
            );
          })}
        </div>
      </div>

      <button
        type="button"
        onClick={handleResetFilters}
        className="w-full py-2 text-xs font-bold text-orange-600 border border-orange-300 hover:bg-orange-50 rounded-lg transition cursor-pointer"
      >
        Reset All Filters
      </button>
    </div>
  );

  return (
    <div className="bg-gray-100 min-h-screen py-6 sm:py-8">
      <div className="max-w-[1440px] mx-auto px-3 sm:px-6 lg:px-8">
        {/* Top Header + Search & Sort */}
        <div className="bg-white rounded-xl border border-gray-200 p-4 sm:p-5 mb-6 shadow-xs">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <h1 className="text-xl sm:text-2xl font-black text-gray-900">
                ZD Mobile <span className="text-orange-600">Store Catalog</span>
              </h1>
              <p className="text-xs sm:text-sm text-gray-500">
                {loading
                  ? "Loading live catalog..."
                  : `Showing ${filteredProducts.length} products • Gomtipur, Ahmedabad`}
              </p>
            </div>

            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
              {/* Search Box */}
              <div className="relative flex-1 sm:w-64">
                <Search className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search phone, cover, charger..."
                  className="w-full pl-9 pr-3 py-2 text-xs sm:text-sm border border-gray-300 rounded-lg focus:outline-none focus:border-orange-500"
                />
              </div>

              {/* Sort Dropdown */}
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
                className="px-3 py-2 text-xs sm:text-sm border border-gray-300 rounded-lg bg-white text-gray-800 font-medium focus:outline-none focus:border-orange-500 cursor-pointer"
              >
                <option value="featured">Sort: Featured</option>
                <option value="price-low">Price: Low to High</option>
                <option value="price-high">Price: High to Low</option>
                <option value="rating">Top Rated</option>
              </select>

              {/* Mobile Filter Toggle */}
              <button
                type="button"
                onClick={() => setShowMobileFilters(true)}
                className="lg:hidden inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#131921] text-white text-xs font-bold cursor-pointer"
              >
                <SlidersHorizontal className="w-4 h-4 text-orange-400" />
                Filters
              </button>
            </div>
          </div>
        </div>

        {errorMsg && (
          <div className="bg-red-50 border border-red-200 text-red-700 text-xs sm:text-sm font-bold px-4 py-3 rounded-xl mb-6 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{errorMsg}</span>
            </div>
            <button
              type="button"
              onClick={() => loadLiveProducts({ showSpinner: true })}
              className="inline-flex items-center gap-1 text-xs font-extrabold underline shrink-0 cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              Retry
            </button>
          </div>
        )}

        {/* Main Grid: Sidebar + Products */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Desktop Sidebar */}
          <aside className="hidden lg:block lg:col-span-3 bg-white rounded-xl border border-gray-200 p-5 sticky top-20">
            <FilterSidebarContent />
          </aside>

          {/* Products Grid */}
          <div className="lg:col-span-9">
            {loading && products.length === 0 ? (
              <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-3 sm:gap-5">
                {Array.from({ length: 8 }).map((_, idx) => (
                  <div
                    key={idx}
                    className="bg-white rounded-xl border border-gray-200 p-4 h-72 animate-pulse"
                  />
                ))}
              </div>
            ) : filteredProducts.length > 0 ? (
              <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-3 sm:gap-5">
                {filteredProducts.map((product, idx) => (
                  <ProductCard
                    key={product._id || product.id || idx}
                    product={product}
                    onAddToCart={onAddToCart}
                  />
                ))}
              </div>
            ) : (
              <div className="bg-white rounded-xl border border-gray-200 p-10 text-center space-y-3">
                <p className="text-base font-bold text-gray-800">
                  {products.length === 0
                    ? "Database mein abhi koi product add nahi hai"
                    : "Is filter ke hisab se koi product nahi mila"}
                </p>
                <p className="text-xs sm:text-sm text-gray-500">
                  {products.length === 0
                    ? "Admin panel se naya product add karein, ya Refresh/Network tab check karein."
                    : "Dusra keyword try karo ya filters reset karo."}
                </p>
                <div className="flex items-center justify-center gap-2.5 pt-1">
                  <button
                    type="button"
                    onClick={() => loadLiveProducts({ showSpinner: true })}
                    className="inline-flex items-center gap-1.5 bg-gray-900 hover:bg-gray-800 text-white text-xs sm:text-sm font-bold px-4 py-2.5 rounded-lg cursor-pointer"
                  >
                    <RefreshCw className="w-3.5 h-3.5" />
                    Refresh from DB
                  </button>
                  {products.length > 0 && (
                    <button
                      type="button"
                      onClick={handleResetFilters}
                      className="bg-orange-500 hover:bg-orange-600 text-white text-xs sm:text-sm font-bold px-5 py-2.5 rounded-lg cursor-pointer"
                    >
                      Show All Products
                    </button>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Mobile Filter Drawer */}
      {showMobileFilters && (
        <div className="fixed inset-0 z-50 bg-black/50 flex justify-end lg:hidden">
          <div className="w-72 max-w-[85vw] bg-white h-full p-5 overflow-y-auto space-y-4">
            <div className="flex items-center justify-between border-b border-gray-200 pb-3">
              <h2 className="text-sm font-extrabold text-gray-900">Filters</h2>
              <button
                type="button"
                onClick={() => setShowMobileFilters(false)}
                className="p-1 text-gray-600 hover:text-gray-900 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <FilterSidebarContent />
          </div>
        </div>
      )}
    </div>
  );
};

export default Shop;