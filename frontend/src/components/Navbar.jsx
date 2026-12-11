import React, { useState, useRef, useEffect } from "react";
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
  Package,
  LayoutGrid,
} from "lucide-react";
import { Link, useNavigate, useLocation } from "react-router-dom";

const DEFAULT_DELIVERY_TOP = "All-India Delivery";
const DEFAULT_DELIVERY_BOTTOM = "Enter Pincode";

const getDeliveryLocationDisplay = (user) => {
  const rawAddress =
    typeof user?.address === "string"
      ? user.address.trim()
      : typeof user?.address === "object" && user?.address !== null
      ? String(
          user.address.area ||
            user.address.city ||
            user.address.street ||
            ""
        ).trim()
      : "";

  const rawPin = String(
    user?.pincode ?? user?.address?.pincode ?? user?.address?.zip ?? ""
  ).trim();

  if (!rawAddress && !rawPin) {
    return {
      topLabel: DEFAULT_DELIVERY_TOP,
      bottomLabel: DEFAULT_DELIVERY_BOTTOM,
      fullTitle: "All-India Delivery Available — Set your address & pincode",
    };
  }

  const addressParts = rawAddress
    ? rawAddress
        .split(",")
        .map((p) => p.trim())
        .filter(Boolean)
    : [];

  const primaryPlace = addressParts[0] || "India";
  const topLabel = rawPin ? `Deliver to ${rawPin}` : DEFAULT_DELIVERY_TOP;
  const bottomLabel = rawAddress ? primaryPlace : "India";
  const fullTitle = rawPin
    ? `${rawAddress ? `${rawAddress} - ` : ""}${rawPin} (All-India Delivery)`
    : `${rawAddress} (All-India Delivery)`;

  return {
    topLabel,
    bottomLabel,
    fullTitle,
  };
};

const Navbar = ({ cartCount = 0, user = null }) => {
  const navigate = useNavigate();
  const location = useLocation();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState("All");
  const [searchQuery, setSearchQuery] = useState("");
  const [isMarqueePaused, setIsMarqueePaused] = useState(false);

  const mobileMarqueeRef = useRef(null);
  const resumeTimerRef = useRef(null);

  const pauseMarquee = (resumeAfterMs = 0) => {
    setIsMarqueePaused(true);
    if (resumeTimerRef.current) {
      clearTimeout(resumeTimerRef.current);
      resumeTimerRef.current = null;
    }
    if (resumeAfterMs > 0) {
      resumeTimerRef.current = setTimeout(() => {
        setIsMarqueePaused(false);
      }, resumeAfterMs);
    }
  };

  const resumeMarquee = () => {
    if (resumeTimerRef.current) {
      clearTimeout(resumeTimerRef.current);
      resumeTimerRef.current = null;
    }
    setIsMarqueePaused(false);
  };

  useEffect(() => {
    const el = mobileMarqueeRef.current;
    if (!el) return;

    let rafId;
    let lastTime = performance.now();

    const step = (now) => {
      const dt = now - lastTime;
      lastTime = now;

      if (!isMarqueePaused) {
        el.scrollLeft += dt * 0.04;
        const halfWidth = el.scrollWidth / 2;
        if (halfWidth > 0 && el.scrollLeft >= halfWidth) {
          el.scrollLeft -= halfWidth;
        }
      }

      rafId = requestAnimationFrame(step);
    };

    rafId = requestAnimationFrame(step);
    return () => cancelAnimationFrame(rafId);
  }, [isMarqueePaused]);

  useEffect(() => {
    return () => {
      if (resumeTimerRef.current) {
        clearTimeout(resumeTimerRef.current);
      }
    };
  }, []);

  const categories = [
    "All",
    "Smartphones",
    "Covers & Cases",
    "Chargers & Cables",
    "Earbuds & Audio",
    "Smartwatches",
  ];

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    setMobileMenuOpen(false);
    const params = new URLSearchParams();
    if (selectedCategory && selectedCategory !== "All") {
      params.set("category", selectedCategory);
    }
    if (searchQuery.trim()) {
      params.set("q", searchQuery.trim());
    }
    const queryStr = params.toString();
    navigate(queryStr ? `/shop?${queryStr}` : "/shop");
  };

  const firstName = user?.name ? user.name.split(" ")[0] : null;
  const accountTarget = user ? "/account" : "/login";
  const deliveryInfo = getDeliveryLocationDisplay(user);
  const currentPath = location.pathname;
  const searchParams = new URLSearchParams(location.search);
  const activeCategory = (searchParams.get("category") || "")
    .trim()
    .toLowerCase();

  const isShopPage = currentPath === "/shop";
  const isHotDealsActive = isShopPage && !activeCategory;
  const isSmartphonesActive = isShopPage && activeCategory === "smartphones";
  const isCoversActive =
    isShopPage &&
    (activeCategory === "covers & cases" || activeCategory.includes("cover"));
  const isChargersActive =
    isShopPage &&
    (activeCategory === "chargers & cables" ||
      activeCategory.includes("charger"));
  const isAudioActive =
    isShopPage &&
    (activeCategory === "earbuds & audio" ||
      activeCategory.includes("earbud") ||
      activeCategory.includes("audio"));

  const subNavLinks = [
    {
      label: "Today's Hot Deals",
      to: "/shop",
      isActive: isHotDealsActive,
      baseWeight: "font-semibold",
    },
    {
      label: "Smartphones",
      to: "/shop?category=Smartphones",
      isActive: isSmartphonesActive,
      baseWeight: "",
    },
    {
      label: "Trendy Covers",
      to: "/shop?category=Covers & Cases",
      isActive: isCoversActive,
      baseWeight: "",
    },
    {
      label: "Fast Chargers",
      to: "/shop?category=Chargers & Cables",
      isActive: isChargersActive,
      baseWeight: "",
    },
    {
      label: "Earbuds & Audio",
      to: "/shop?category=Earbuds & Audio",
      isActive: isAudioActive,
      baseWeight: "",
    },
  ];

  return (
    <>
      <header className="sticky top-0 z-40 w-full shadow-md">
        {/* MAIN TOP NAVBAR */}
        <div className="bg-[#131921] text-white px-3 lg:px-6 py-2.5">
          <div className="max-w-[1440px] mx-auto flex items-center justify-between gap-3">
            {/* Left: Brand Logo */}
            <div className="flex items-center shrink-0">
              <Link
                to="/"
                onClick={() => setMobileMenuOpen(false)}
                className="flex items-center gap-2 group"
              >
                <img
                  src="/zd-logo.jpeg"
                  alt="ZD Mobile & Accessories"
                  className="h-9 sm:h-10 w-auto rounded-md object-contain bg-orange-500"
                />
                <div className="leading-tight">
                  <span className="font-extrabold text-sm tracking-wide block text-white group-hover:text-orange-300 transition">
                    ZD MOBILE
                  </span>
                  <span className="text-[10px] text-orange-400 font-semibold block -mt-0.5">
                    &amp; ACCESSORIES
                  </span>
                </div>
              </Link>
            </div>

            {/* Delivery Location (Desktop) */}
            <Link
              to={accountTarget}
              title={deliveryInfo.fullTitle}
              className="hidden xl:flex items-center gap-1.5 px-2 py-1 rounded border border-transparent hover:border-gray-600 cursor-pointer shrink-0 max-w-[220px]"
            >
              <MapPin className="w-4 h-4 text-orange-400 shrink-0 mt-2" />
              <div className="text-xs leading-tight min-w-0">
                <span className="text-gray-300 block truncate">
                  {deliveryInfo.topLabel}
                </span>
                <span className="font-bold text-white block truncate">
                  {deliveryInfo.bottomLabel}
                </span>
              </div>
            </Link>

            {/* Search Bar (Desktop & Tablet) */}
            <form
              onSubmit={handleSearchSubmit}
              className="hidden md:flex flex-1 max-w-3xl h-10 rounded-md overflow-hidden focus-within:ring-2 focus-within:ring-orange-500 bg-white"
            >
              <div className="relative bg-gray-100 border-r border-gray-300 flex items-center">
                <select
                  value={selectedCategory}
                  onChange={(e) => setSelectedCategory(e.target.value)}
                  aria-label="Select category"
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

              <button
                type="submit"
                className="bg-orange-500 hover:bg-orange-600 text-white px-5 flex items-center justify-center transition cursor-pointer"
                aria-label="Search"
              >
                <Search className="w-5 h-5" />
              </button>
            </form>

            {/* Right: Account, Orders, Cart (Tablet & Desktop) */}
            <div className="hidden md:flex items-center gap-2 sm:gap-4 shrink-0">
              <Link
                to={accountTarget}
                className="flex items-center gap-1 px-2 py-1 rounded border border-transparent hover:border-gray-600"
              >
                <div className="text-xs leading-tight">
                  <span className="text-gray-300 block">
                    {firstName ? `Hello, ${firstName}` : "Hello, Sign in"}
                  </span>
                  <span className="font-bold text-white">
                    Account &amp; Lists
                  </span>
                </div>
              </Link>

              <Link
                to="/orders"
                className="hidden lg:block px-2 py-1 rounded border border-transparent hover:border-gray-600 text-xs leading-tight"
              >
                <span className="text-gray-300 block">Returns</span>
                <span className="font-bold text-white">&amp; Orders</span>
              </Link>

              <Link
                to="/cart"
                className="relative flex items-end gap-1 px-2 py-1 rounded border border-transparent hover:border-gray-600"
              >
                <div className="relative">
                  <ShoppingCart
                    className="w-7 h-7 text-white"
                    strokeWidth={1.85}
                  />
                  <span className="absolute -top-1.5 -right-1.5 bg-orange-500 text-white text-xs font-bold w-5 h-5 rounded-full flex items-center justify-center">
                    {cartCount}
                  </span>
                </div>
                <span className="hidden sm:inline font-bold text-sm">Cart</span>
              </Link>
            </div>
          </div>

          {/* Mobile Search Bar */}
          <form
            onSubmit={handleSearchSubmit}
            className="md:hidden mt-2.5 flex h-10 rounded-lg overflow-hidden bg-white focus-within:ring-2 focus-within:ring-orange-500"
          >
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search mobiles, covers, chargers..."
              className="flex-1 px-3 text-sm text-gray-900 outline-none"
            />
            <button
              type="submit"
              className="bg-orange-500 active:bg-orange-600 text-white px-4 flex items-center justify-center"
              aria-label="Search"
            >
              <Search className="w-5 h-5" />
            </button>
          </form>
        </div>

        {/* SUB-NAVBAR */}
        <div className="bg-[#232F3E] text-white text-xs sm:text-sm px-0 md:px-3 lg:px-6 py-2 overflow-hidden">
          <div className="max-w-[1440px] mx-auto flex items-center gap-4">
            {/* Mobile: Seamless Round Loop + Swipe + Hover/Click Pause */}
            <div
              ref={mobileMarqueeRef}
              className="flex-1 overflow-x-auto no-scrollbar md:hidden"
              onMouseEnter={() => pauseMarquee(0)}
              onMouseLeave={resumeMarquee}
              onTouchStart={() => pauseMarquee(0)}
              onTouchMove={() => pauseMarquee(0)}
              onTouchEnd={() => pauseMarquee(2500)}
              onClick={() => pauseMarquee(2500)}
            >
              <div className="flex items-center w-max">
                {[...subNavLinks, ...subNavLinks].map((item, idx) => (
                  <Link
                    key={`${item.label}-${idx}`}
                    to={item.to}
                    className={`px-3 whitespace-nowrap shrink-0 transition ${
                      item.isActive
                        ? "text-orange-400 font-bold"
                        : `${item.baseWeight} text-gray-200 hover:text-orange-300`
                    }`}
                  >
                    {item.label}
                  </Link>
                ))}
              </div>
            </div>

            {/* Desktop & Tablet: Static Clean Strip */}
            <div className="hidden md:flex items-center gap-4 overflow-x-auto no-scrollbar whitespace-nowrap flex-1">
              <button
                type="button"
                onClick={() => setMobileMenuOpen(true)}
                className="hidden lg:flex items-center gap-1 font-bold hover:text-orange-400 cursor-pointer"
              >
                <Menu className="w-4 h-4" /> All Categories
              </button>

              {subNavLinks.map((item) => (
                <Link
                  key={item.label}
                  to={item.to}
                  className={`transition ${
                    item.isActive
                      ? "text-orange-400 font-bold"
                      : `${item.baseWeight} text-gray-200 hover:text-orange-300`
                  }`}
                >
                  {item.label}
                </Link>
              ))}

              <span className="ml-auto flex items-center gap-1 text-orange-300 font-medium">
                <MapPin className="w-3.5 h-3.5" /> All-India Delivery
              </span>
            </div>
          </div>
        </div>

        {/* CATEGORY / MOBILE DRAWER */}
        {mobileMenuOpen && (
          <div className="fixed inset-0 z-50 flex">
            <div
              onClick={() => setMobileMenuOpen(false)}
              className="fixed inset-0 bg-black/60"
            />
            <div className="relative w-72 max-w-[80vw] bg-white h-full z-10 flex flex-col shadow-2xl">
              <div className="bg-[#131921] text-white p-4 flex items-center justify-between">
                <Link
                  to={accountTarget}
                  onClick={() => setMobileMenuOpen(false)}
                  className="flex items-center gap-2.5 min-w-0"
                >
                  <img
                    src="/zd-logo.jpeg"
                    alt="ZD Mobile"
                    className="w-8 h-8 rounded-md object-contain bg-orange-500 shrink-0"
                  />
                  <span className="font-bold text-sm truncate">
                    {firstName ? `Hello, ${firstName}` : "Hello, Sign In"}
                  </span>
                </Link>
                <button
                  type="button"
                  onClick={() => setMobileMenuOpen(false)}
                  className="cursor-pointer"
                  aria-label="Close menu"
                >
                  <X className="w-6 h-6" />
                </button>
              </div>

              <div className="p-4 space-y-4 text-gray-800 text-sm">
                <p className="text-xs font-bold uppercase text-orange-600">
                  Categories
                </p>
                <div className="space-y-3 font-medium">
                  <Link
                    to="/shop?category=Smartphones"
                    onClick={() => setMobileMenuOpen(false)}
                    className="flex items-center gap-2 hover:text-orange-600"
                  >
                    <Smartphone className="w-4 h-4 text-orange-500" />{" "}
                    Smartphones
                  </Link>
                  <Link
                    to="/shop?category=Covers & Cases"
                    onClick={() => setMobileMenuOpen(false)}
                    className="flex items-center gap-2 hover:text-orange-600"
                  >
                    <ShieldCheck className="w-4 h-4 text-orange-500" /> Covers
                    &amp; Tempered Glass
                  </Link>
                  <Link
                    to="/shop?category=Earbuds & Audio"
                    onClick={() => setMobileMenuOpen(false)}
                    className="flex items-center gap-2 hover:text-orange-600"
                  >
                    <Headphones className="w-4 h-4 text-orange-500" /> Earbuds
                    &amp; Audio
                  </Link>
                  <Link
                    to="/shop?category=Smartwatches"
                    onClick={() => setMobileMenuOpen(false)}
                    className="flex items-center gap-2 hover:text-orange-600"
                  >
                    <Watch className="w-4 h-4 text-orange-500" /> Smartwatches
                  </Link>
                </div>
              </div>
            </div>
          </div>
        )}
      </header>

      {/* MOBILE BOTTOM NAVIGATION BAR (Amazon Style: Cart, Orders, Category, Account) */}
      <nav
        aria-label="Mobile Bottom Navigation"
        className="md:hidden fixed bottom-0 inset-x-0 z-50 bg-[#131921] border-t border-gray-800 text-white shadow-[0_-4px_12px_rgba(0,0,0,0.2)]"
      >
        <div className="grid grid-cols-4 h-14">
          <Link
            to="/cart"
            onClick={() => setMobileMenuOpen(false)}
            className={`flex flex-col items-center justify-center gap-0.5 text-[11px] font-semibold transition ${
              !mobileMenuOpen && currentPath === "/cart"
                ? "text-orange-400"
                : "text-gray-200 hover:text-orange-400"
            }`}
          >
            <div className="relative">
              <ShoppingCart className="w-5 h-5" strokeWidth={1.9} />
              <span className="absolute -top-1.5 -right-2.5 bg-orange-500 text-white text-[10px] font-bold min-w-[16px] h-4 px-1 rounded-full flex items-center justify-center">
                {cartCount}
              </span>
            </div>
            <span>Cart</span>
          </Link>

          <Link
            to="/orders"
            onClick={() => setMobileMenuOpen(false)}
            className={`flex flex-col items-center justify-center gap-0.5 text-[11px] font-semibold transition ${
              !mobileMenuOpen && currentPath === "/orders"
                ? "text-orange-400"
                : "text-gray-200 hover:text-orange-400"
            }`}
          >
            <Package className="w-5 h-5" strokeWidth={1.9} />
            <span>Orders</span>
          </Link>

          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            className={`flex flex-col items-center justify-center gap-0.5 text-[11px] font-semibold transition cursor-pointer ${
              mobileMenuOpen
                ? "text-orange-400"
                : "text-gray-200 hover:text-orange-400"
            }`}
          >
            <LayoutGrid className="w-5 h-5" strokeWidth={1.9} />
            <span>Category</span>
          </button>

          <Link
            to={accountTarget}
            onClick={() => setMobileMenuOpen(false)}
            className={`flex flex-col items-center justify-center gap-0.5 text-[11px] font-semibold transition ${
              !mobileMenuOpen &&
              (currentPath === "/login" ||
                currentPath === "/account" ||
                currentPath === "/register")
                ? "text-orange-400"
                : "text-gray-200 hover:text-orange-400"
            }`}
          >
            <User className="w-5 h-5" strokeWidth={1.9} />
            <span>{firstName || "Account"}</span>
          </Link>
        </div>
      </nav>
    </>
  );
};

export default Navbar;