import React, { useState } from "react";
import {
  Search,
  ShoppingCart,
  MapPin,
  Menu,
  X,
  User,
  Smartphone,
  Headphones,
  Watch,
  ShieldCheck,
  ChevronDown,
} from "lucide-react";
import { Link } from "react-router-dom";

const Navbar = ({ cartCount = 0 }) => {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState("All");
  const [searchQuery, setSearchQuery] = useState("");

  const categories = [
    "All",
    "Smartphones",
    "Covers & Cases",
    "Chargers & Cables",
    "Earbuds & Audio",
    "Smartwatches",
  ];

  return (
    <header className="sticky top-0 z-50 w-full shadow-md">
      {/* MAIN TOP NAVBAR */}
      <div className="bg-[#131921] text-white px-3 lg:px-6 py-2.5">
        <div className="max-w-[1440px] mx-auto flex items-center justify-between gap-3">
          {/* Left: Hamburger + Logo */}
          <div className="flex items-center gap-2">
            <button
              onClick={() => setMobileMenuOpen(true)}
              className="lg:hidden p-1.5 rounded hover:bg-gray-800 text-white"
            >
              <Menu className="w-6 h-6" />
            </button>

            <Link to="/" className="flex items-center gap-1.5 group">
              <div className="bg-orange-500 text-white font-black text-xl px-2 py-0.5 rounded-md group-hover:bg-orange-600 transition">
                ZD
              </div>
              <div className="leading-tight">
                <span className="font-bold text-lg tracking-wide block">
                  MOBILE
                </span>
                <span className="text-[10px] text-orange-400 font-medium block -mt-1">
                  & ACCESSORIES
                </span>
              </div>
            </Link>
          </div>

          {/* Delivery Location (Desktop) */}
          <div className="hidden xl:flex items-center gap-1.5 px-2 py-1 rounded border border-transparent hover:border-gray-600 cursor-pointer">
            <MapPin className="w-4 h-4 text-orange-400 shrink-0 mt-2" />
            <div className="text-xs leading-tight">
              <span className="text-gray-300 block">Deliver to Ahmedabad</span>
              <span className="font-bold text-white">Gomtipur 380021</span>
            </div>
          </div>

          {/* Search Bar (Desktop & Tablet) */}
          <div className="hidden md:flex flex-1 max-w-3xl h-10 rounded-md overflow-hidden focus-within:ring-2 focus-within:ring-orange-500 bg-white">
            <div className="relative bg-gray-100 border-r border-gray-300 flex items-center">
              <select
                value={selectedCategory}
                onChange={(e) => setSelectedCategory(e.target.value)}
                className="appearance-none bg-transparent text-gray-700 text-xs font-medium pl-3 pr-7 h-full outline-none cursor-pointer"
              >
                {categories.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
              <ChevronDown className="w-3.5 h-3.5 text-gray-500 absolute right-2 pointer-events-none" />
            </div>

            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search iPhone, Samsung, Fast Chargers, Covers..."
              className="flex-1 px-3 text-sm text-gray-900 outline-none"
            />

            <button className="bg-orange-500 hover:bg-orange-600 text-white px-5 flex items-center justify-center transition cursor-pointer">
              <Search className="w-5 h-5" />
            </button>
          </div>

          {/* Right: Account, Orders, Cart */}
          <div className="flex items-center gap-2 sm:gap-4">
            <Link
              to="/login"
              className="flex items-center gap-1 px-2 py-1 rounded border border-transparent hover:border-gray-600"
            >
              <User className="w-5 h-5 md:hidden text-orange-400" />
              <div className="hidden md:block text-xs leading-tight">
                <span className="text-gray-300 block">Hello, Sign in</span>
                <span className="font-bold text-white">Account & Lists</span>
              </div>
            </Link>

            <Link
              to="/orders"
              className="hidden lg:block px-2 py-1 rounded border border-transparent hover:border-gray-600 text-xs leading-tight"
            >
              <span className="text-gray-300 block">Returns</span>
              <span className="font-bold text-white">& Orders</span>
            </Link>

            <Link
              to="/cart"
              className="relative flex items-end gap-1 px-2 py-1 rounded border border-transparent hover:border-gray-600"
            >
              <div className="relative">
                <ShoppingCart className="w-7 h-7 text-white" />
                <span className="absolute -top-1.5 -right-1.5 bg-orange-500 text-white text-xs font-bold w-5 h-5 rounded-full flex items-center justify-center">
                  {cartCount}
                </span>
              </div>
              <span className="hidden sm:inline font-bold text-sm">Cart</span>
            </Link>
          </div>
        </div>

        {/* Mobile Search Bar */}
        <div className="md:hidden mt-2.5 flex h-10 rounded-lg overflow-hidden bg-white focus-within:ring-2 focus-within:ring-orange-500">
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search mobiles, covers, chargers..."
            className="flex-1 px-3 text-sm text-gray-900 outline-none"
          />
          <button className="bg-orange-500 active:bg-orange-600 text-white px-4 flex items-center justify-center">
            <Search className="w-5 h-5" />
          </button>
        </div>
      </div>

      {/* SUB-NAVBAR */}
      <div className="bg-[#232F3E] text-white text-xs sm:text-sm px-3 lg:px-6 py-2">
        <div className="max-w-[1440px] mx-auto flex items-center gap-4 overflow-x-auto no-scrollbar whitespace-nowrap">
          <button
            onClick={() => setMobileMenuOpen(true)}
            className="hidden lg:flex items-center gap-1 font-bold hover:text-orange-400 cursor-pointer"
          >
            <Menu className="w-4 h-4" /> All Categories
          </button>
          <Link to="/shop" className="text-orange-400 font-semibold hover:underline">
            Today's Hot Deals
          </Link>
          <Link to="/shop?category=Smartphones" className="hover:text-orange-300">
            Smartphones
          </Link>
          <Link to="/shop?category=Covers & Cases" className="hover:text-orange-300">
            Trendy Covers
          </Link>
          <Link to="/shop?category=Chargers & Cables" className="hover:text-orange-300">
            Fast Chargers
          </Link>
          <Link to="/shop?category=Earbuds & Audio" className="hover:text-orange-300">
            Earbuds & Audio
          </Link>
          <span className="ml-auto hidden sm:flex items-center gap-1 text-orange-300 font-medium">
            <MapPin className="w-3.5 h-3.5" /> Gomtipur Store, Ahmedabad
          </span>
        </div>
      </div>

      {/* MOBILE DRAWER */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 flex">
          <div
            onClick={() => setMobileMenuOpen(false)}
            className="fixed inset-0 bg-black/60"
          />
          <div className="relative w-72 max-w-[80vw] bg-white h-full z-10 flex flex-col shadow-2xl">
            <div className="bg-[#131921] text-white p-4 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-full bg-orange-500 flex items-center justify-center font-bold">
                  <User className="w-5 h-5" />
                </div>
                <span className="font-bold text-base">Hello, Sign In</span>
              </div>
              <button onClick={() => setMobileMenuOpen(false)}>
                <X className="w-6 h-6" />
              </button>
            </div>

            <div className="p-4 space-y-4 text-gray-800 text-sm">
              <p className="text-xs font-bold uppercase text-orange-600">
                Categories
              </p>
              <div className="space-y-3 font-medium">
                <p className="flex items-center gap-2">
                  <Smartphone className="w-4 h-4 text-orange-500" /> Smartphones
                </p>
                <p className="flex items-center gap-2">
                  <ShieldCheck className="w-4 h-4 text-orange-500" /> Covers & Tempered Glass
                </p>
                <p className="flex items-center gap-2">
                  <Headphones className="w-4 h-4 text-orange-500" /> Earbuds & Audio
                </p>
                <p className="flex items-center gap-2">
                  <Watch className="w-4 h-4 text-orange-500" /> Smartwatches
                </p>
              </div>
            </div>
          </div>
        </div>
      )}
    </header>
  );
};

export default Navbar;