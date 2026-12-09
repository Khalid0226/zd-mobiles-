import React, { useState } from "react";
import { Link } from "react-router-dom";
import {
  MapPin,
  Smartphone,
  Phone,
  Clock,
  Share2,
  Check,
} from "lucide-react";

const WhatsAppLogo = ({ className = "w-4 h-4" }) => (
  <svg viewBox="0 0 32 32" fill="none" className={className} aria-hidden="true">
    <circle cx="16" cy="16" r="15" fill="#25D366" />
    <path
      fill="#FFFFFF"
      d="M22.9 9.1A9.66 9.66 0 0 0 7.77 20.75L6.4 25.6l4.98-1.31a9.66 9.66 0 0 0 4.62 1.18h.01c5.33 0 9.67-4.34 9.67-9.67 0-2.58-1-5.01-2.78-6.7zm-6.89 14.74h-.01a8.02 8.02 0 0 1-4.09-1.12l-.29-.17-2.96.78.79-2.88-.19-.3a8.03 8.03 0 0 1 6.89-12.27c2.14 0 4.16.84 5.68 2.36a7.98 7.98 0 0 1 2.35 5.68c0 4.43-3.61 8.04-8.04 8.04zm4.41-6.02c-.24-.12-1.43-.71-1.65-.79-.22-.08-.38-.12-.54.12-.16.24-.62.79-.76.95-.14.16-.28.18-.52.06-.24-.12-1.02-.38-1.94-1.2-.72-.64-1.2-1.43-1.34-1.67-.14-.24-.01-.37.1-.49.1-.1.24-.26.36-.4.12-.14.16-.24.24-.4.08-.16.04-.3-.02-.42-.06-.12-.54-1.3-.74-1.78-.19-.46-.39-.4-.54-.41h-.46c-.16 0-.42.06-.64.3-.22.24-.84.82-.84 2 0 1.18.86 2.32.98 2.48.12.16 1.69 2.58 4.1 3.62.57.25 1.02.4 1.37.51.58.18 1.1.16 1.52.1.46-.07 1.43-.58 1.63-1.15.2-.56.2-1.04.14-1.15-.06-.1-.22-.16-.46-.28z"
    />
  </svg>
);

const InstagramLogo = ({ className = "w-4 h-4" }) => (
  <svg viewBox="0 0 32 32" fill="none" className={className} aria-hidden="true">
    <defs>
      <radialGradient id="zdIgGrad" cx="30%" cy="107%" r="125%">
        <stop offset="0%" stopColor="#FDF497" />
        <stop offset="5%" stopColor="#FDF497" />
        <stop offset="45%" stopColor="#FD5949" />
        <stop offset="60%" stopColor="#D6249F" />
        <stop offset="90%" stopColor="#285AEB" />
      </radialGradient>
    </defs>
    <rect x="2" y="2" width="28" height="28" rx="8" fill="url(#zdIgGrad)" />
    <rect
      x="8.2"
      y="8.2"
      width="15.6"
      height="15.6"
      rx="4.2"
      stroke="#FFFFFF"
      strokeWidth="2.1"
    />
    <circle cx="16" cy="16" r="3.6" stroke="#FFFFFF" strokeWidth="2.1" />
    <circle cx="21.1" cy="10.9" r="1.25" fill="#FFFFFF" />
  </svg>
);

const YouTubeLogo = ({ className = "w-5 h-4" }) => (
  <svg viewBox="0 0 28 20" fill="none" className={className} aria-hidden="true">
    <rect width="28" height="20" rx="5" fill="#FF0000" />
    <path d="M11.6 14.1V5.9L18.4 10l-6.8 4.1Z" fill="#FFFFFF" />
  </svg>
);

const Footer = () => {
  const [copied, setCopied] = useState(false);

  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleCopyLink = async () => {
    try {
      await navigator.clipboard?.writeText(window.location.href);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  };

  return (
    <footer className="mt-auto text-white">
      {/* 1. Back to Top Strip */}
      <button
        onClick={scrollToTop}
        className="w-full bg-[#37475A] hover:bg-orange-500 text-white text-xs sm:text-sm font-semibold py-3.5 transition cursor-pointer"
      >
        Back to top ↑
      </button>

      {/* 2. 4-Column Links Grid */}
      <div className="bg-[#232F3E] text-gray-300 border-b border-gray-700">
        <div className="max-w-[1200px] mx-auto px-4 sm:px-8 py-10 grid grid-cols-2 md:grid-cols-4 gap-8 text-xs sm:text-sm">
          <div>
            <h4 className="text-white font-bold mb-3">Get to Know ZD Mobile</h4>
            <ul className="space-y-2 text-gray-300 text-xs">
              <li>
                <Link to="/" className="hover:text-orange-400 hover:underline">
                  About Our Store
                </Link>
              </li>
              <li>
                <Link to="/shop" className="hover:text-orange-400 hover:underline">
                  Hot Deals &amp; Offers
                </Link>
              </li>
              {/* <li>
                <Link to="/admin" className="hover:text-orange-400 hover:underline">
                  Admin Console
                </Link>
              </li> */}
              <li className="flex items-center gap-1.5 text-gray-400 pt-1">
                <Clock className="w-3.5 h-3.5 text-orange-400 shrink-0" />
                <span>10:30 AM – 10:00 PM</span>
              </li>
            </ul>
          </div>

          <div>
            <h4 className="text-white font-bold mb-3">Top Categories</h4>
            <ul className="space-y-2 text-gray-300 text-xs">
              <li>
                <Link
                  to="/shop?category=Smartphones"
                  className="hover:text-orange-400 hover:underline"
                >
                  Smartphones
                </Link>
              </li>
              <li>
                <Link
                  to="/shop?category=Covers & Cases"
                  className="hover:text-orange-400 hover:underline"
                >
                  Covers &amp; Cases
                </Link>
              </li>
              <li>
                <Link
                  to="/shop?category=Chargers & Cables"
                  className="hover:text-orange-400 hover:underline"
                >
                  Chargers &amp; Cables
                </Link>
              </li>
              <li>
                <Link
                  to="/shop?category=Earbuds & Audio"
                  className="hover:text-orange-400 hover:underline"
                >
                  Earbuds &amp; Audio
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h4 className="text-white font-bold mb-3">Customer Service</h4>
            <ul className="space-y-2 text-gray-300 text-xs">
              <li>
                <Link to="/orders" className="hover:text-orange-400 hover:underline">
                  Your Orders
                </Link>
              </li>
              <li>
                <Link to="/cart" className="hover:text-orange-400 hover:underline">
                  Shopping Cart
                </Link>
              </li>
              <li>
                <Link to="/login" className="hover:text-orange-400 hover:underline">
                  Sign In / Register
                </Link>
              </li>
              <li>
                <Link to="/shop" className="hover:text-orange-400 hover:underline">
                  Store Pickup Info
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h4 className="text-white font-bold mb-3">Connect With Us</h4>
            <ul className="space-y-2.5 text-xs text-gray-300">
              <li>
                <a
                  href="https://wa.me/919876543210?text=Hi%20ZD%20Mobile%2C%20I%20want%20to%20enquire%20about%20a%20product"
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-2 hover:text-orange-400 transition"
                >
                  <WhatsAppLogo className="w-4 h-4 shrink-0" />
                  <span>WhatsApp Chat</span>
                </a>
              </li>
              <li>
                <a
                  href="https://instagram.com"
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-2 hover:text-orange-400 transition"
                >
                  <InstagramLogo className="w-4 h-4 shrink-0" />
                  <span>Instagram Reels &amp; Deals</span>
                </a>
              </li>
              <li>
                <a
                  href="https://youtube.com"
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-2 hover:text-orange-400 transition"
                >
                  <YouTubeLogo className="w-5 h-3.5 shrink-0" />
                  <span>YouTube Unboxings</span>
                </a>
              </li>
              <li>
                <a
                  href="tel:+919876543210"
                  className="inline-flex items-center gap-2 hover:text-orange-400 transition"
                >
                  <Phone className="w-4 h-4 text-orange-400 shrink-0" />
                  <span>+91 98765 43210</span>
                </a>
              </li>
            </ul>
          </div>
        </div>

        {/* 3. Brand, Social Buttons & Store Pill Bar */}
        <div className="max-w-[1200px] mx-auto px-4 sm:px-8 py-6 flex flex-wrap items-center justify-center gap-3 sm:gap-4 border-t border-gray-700/70">
          <Link to="/" className="flex items-center gap-2 mr-1 group">
            <img
              src="/zd-logo.jpeg"
              alt="ZD Mobile & Accessories"
              className="h-9 w-auto rounded-md object-contain bg-orange-500"
            />
            <span className="font-bold text-sm tracking-wide text-white group-hover:text-orange-300 transition flex items-center gap-1">
              MOBILE <Smartphone className="w-3.5 h-3.5 text-orange-400" />
            </span>
          </Link>

          <span className="inline-flex items-center gap-1 text-xs text-gray-200 border border-gray-600 rounded px-3 py-1.5">
            <MapPin className="w-3.5 h-3.5 text-orange-400" />
            Gomtipur, Ahmedabad
          </span>

          <span className="text-xs text-gray-300 border border-gray-600 rounded px-3 py-1.5">
            UPI • Cards • COD • Store Pickup
          </span>

          {/* Quick Original Social Logo Buttons */}
          <div className="flex items-center gap-2">
            <a
              href="https://wa.me/919876543210"
              target="_blank"
              rel="noreferrer"
              aria-label="WhatsApp"
              title="WhatsApp"
              className="p-1.5 rounded-full bg-[#131921] hover:scale-105 transition"
            >
              <WhatsAppLogo className="w-5 h-5" />
            </a>
            <a
              href="https://instagram.com"
              target="_blank"
              rel="noreferrer"
              aria-label="Instagram"
              title="Instagram"
              className="p-1.5 rounded-full bg-[#131921] hover:scale-105 transition"
            >
              <InstagramLogo className="w-5 h-5" />
            </a>
            <a
              href="https://youtube.com"
              target="_blank"
              rel="noreferrer"
              aria-label="YouTube"
              title="YouTube"
              className="p-1.5 rounded-full bg-[#131921] hover:scale-105 transition flex items-center justify-center"
            >
              <YouTubeLogo className="w-5 h-4" />
            </a>
            <button
              type="button"
              onClick={handleCopyLink}
              aria-label="Share Store Link"
              title={copied ? "Link Copied!" : "Copy Store Link"}
              className="p-2 rounded-full bg-[#131921] hover:bg-orange-500 text-white transition cursor-pointer"
            >
              {copied ? (
                <Check className="w-4 h-4 text-emerald-400" />
              ) : (
                <Share2 className="w-4 h-4" />
              )}
            </button>
          </div>
        </div>
      </div>

      {/* 4. Bottom Dark Copyright Bar */}
      <div className="bg-[#131921] text-gray-300 text-xs py-5 px-4 text-center space-y-1">
        <div className="flex flex-wrap justify-center gap-5 font-medium">
          <Link to="/" className="hover:underline">
            Conditions of Use
          </Link>
          <Link to="/" className="hover:underline">
            Privacy Notice
          </Link>
          <Link to="/" className="hover:underline">
            Warranty Policy
          </Link>
        </div>
        <p className="text-gray-400">
          © {new Date().getFullYear()}, ZD Mobile &amp; Accessories, Gomtipur, Ahmedabad
        </p>
      </div>
    </footer>
  );
};

export default Footer;