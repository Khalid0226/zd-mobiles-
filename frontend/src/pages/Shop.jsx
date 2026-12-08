import React, { useState, useMemo, useEffect } from "react";
import { useSearchParams } from "react-router-dom";
import { Search, SlidersHorizontal, X } from "lucide-react";
import { mockProducts, categoriesData } from "../data/mockProducts";
import ProductCard from "../components/ProductCard";

const brandOptions = ["All", "Apple", "Samsung", "OnePlus", "Vivo", "boAt", "Spigen", "ZD Pro"];

const Shop = ({ onAddToCart }) => {
  const [searchParams, setSearchParams] = useSearchParams();

  const initialCategory = searchParams.get("category") || "All";
  const initialBrand = searchParams.get("brand") || "All";
  const initialSearch = searchParams.get("search") || "";

  const [selectedCategory, setSelectedCategory] = useState(initialCategory);
  const [selectedBrand, setSelectedBrand] = useState(initialBrand);
  const [searchQuery, setSearchQuery] = useState(initialSearch);
  const [sortBy, setSortBy] = useState("featured");
  const [showMobileFilters, setShowMobileFilters] = useState(false);

  useEffect(() => {
    setSelectedCategory(searchParams.get("category") || "All");
    setSelectedBrand(searchParams.get("brand") || "All");
    setSearchQuery(searchParams.get("search") || "");
  }, [searchParams]);

  const categoryList = useMemo(() => {
    const fromData = categoriesData.map((c) => c.title).filter(Boolean);
    const fromProducts = mockProducts.map((p) => p.category).filter(Boolean);
    return ["All", ...new Set([...fromData, ...fromProducts])];
  }, []);

  const filteredProducts = useMemo(() => {
    let list = [...mockProducts];

    if (selectedCategory && selectedCategory !== "All") {
      list = list.filter(
        (p) => p.category?.toLowerCase() === selectedCategory.toLowerCase()
      );
    }

    if (selectedBrand && selectedBrand !== "All") {
      list = list.filter(
        (p) => p.brand?.toLowerCase() === selectedBrand.toLowerCase()
      );
    }

    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase().trim();
      list = list.filter(
        (p) =>
          p.title?.toLowerCase().includes(q) ||
          p.brand?.toLowerCase().includes(q) ||
          p.category?.toLowerCase().includes(q) ||
          p.description?.toLowerCase().includes(q)
      );
    }

    if (sortBy === "price-low") {
      list.sort((a, b) => Number(a.price) - Number(b.price));
    } else if (sortBy === "price-high") {
      list.sort((a, b) => Number(b.price) - Number(a.price));
    } else if (sortBy === "rating") {
      list.sort((a, b) => Number(b.rating || 0) - Number(a.rating || 0));
    }

    return list;
  }, [selectedCategory, selectedBrand, searchQuery, sortBy]);

  const updateCategory = (cat) => {
    setSelectedCategory(cat);
    const next = new URLSearchParams(searchParams);
    if (cat === "All") next.delete("category");
    else next.set("category", cat);
    setSearchParams(next);
  };

  const updateBrand = (brand) => {
    setSelectedBrand(brand);
    const next = new URLSearchParams(searchParams);
    if (brand === "All") next.delete("brand");
    else next.set("brand", brand);
    setSearchParams(next);
  };

  const handleResetFilters = () => {
    setSelectedCategory("All");
    setSelectedBrand("All");
    setSearchQuery("");
    setSortBy("featured");
    setSearchParams({});
  };

  const FilterSidebarContent = () => (
    <div className="space-y-6">
      {/* Categories */}
      <div>
        <h3 className="text-xs font-extrabold uppercase tracking-wider text-gray-900 mb-2.5">
          Categories
        </h3>
        <div className="space-y-1">
          {categoryList.map((cat) => {
            const active = selectedCategory.toLowerCase() === cat.toLowerCase();
            return (
              <button
                key={cat}
                type="button"
                onClick={() => {
                  updateCategory(cat);
                  setShowMobileFilters(false);
                }}
                className={`w-full text-left px-3 py-2 rounded-lg text-xs sm:text-sm font-medium transition cursor-pointer ${
                  active
                    ? "bg-orange-500 text-white font-bold"
                    : "text-gray-700 hover:bg-orange-50 hover:text-orange-600"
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
            const active = selectedBrand.toLowerCase() === brand.toLowerCase();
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
                    ? "bg-orange-500 text-white border-orange-500"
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
                Showing {filteredProducts.length} products • Gomtipur, Ahmedabad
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

        {/* Main Grid: Sidebar + Products */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Desktop Sidebar */}
          <aside className="hidden lg:block lg:col-span-3 bg-white rounded-xl border border-gray-200 p-5 sticky top-20">
            <FilterSidebarContent />
          </aside>

          {/* Products Grid */}
          <div className="lg:col-span-9">
            {filteredProducts.length > 0 ? (
              <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-3 sm:gap-5">
                {filteredProducts.map((product) => (
                  <ProductCard
                    key={product._id}
                    product={product}
                    onAddToCart={onAddToCart}
                  />
                ))}
              </div>
            ) : (
              <div className="bg-white rounded-xl border border-gray-200 p-10 text-center space-y-3">
                <p className="text-base font-bold text-gray-800">
                  Is filter ke hisab se koi product nahi mila
                </p>
                <p className="text-xs sm:text-sm text-gray-500">
                  Dusra keyword try karo ya filters reset karo.
                </p>
                <button
                  type="button"
                  onClick={handleResetFilters}
                  className="bg-orange-500 hover:bg-orange-600 text-white text-xs sm:text-sm font-bold px-5 py-2.5 rounded-lg cursor-pointer"
                >
                  Show All Products
                </button>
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