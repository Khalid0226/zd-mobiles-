import React, { useState } from "react";
import { Link } from "react-router-dom";
import { MapPin, ShieldCheck, Store, ArrowUpRight } from "lucide-react";

const AdminFooter = () => {
  const year = new Date().getFullYear();
  const [logoError, setLogoError] = useState(false);

  const quickLinks = [
    { label: "Dashboard Overview", to: "/admin" },
    { label: "Manage Products", to: "/admin/products" },
    { label: "Customer Orders", to: "/admin/orders" },
    { label: "Customers Directory", to: "/admin/customers" },
  ];

  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  return (
    <footer className="bg-slate-900 text-slate-300 border-t border-slate-800 mt-auto">

      <button
        onClick={scrollToTop}
        className="w-full bg-[#37475A] hover:bg-orange-500 text-white text-xs sm:text-sm font-semibold py-3.5 transition cursor-pointer"
      >
        Back to top ↑
      </button>
      {/* Main Footer Grid */}
      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-7 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-6 text-xs">
        {/* Brand & Store Overview */}
        <div className="lg:col-span-5 space-y-3">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-xl bg-white border border-slate-700/80 p-1 flex items-center justify-center shrink-0 shadow-sm overflow-hidden">
              {!logoError ? (
                <img
                  src="/zd-logo.jpeg"
                  alt="ZD Mobile & Accessories Logo"
                  onError={() => setLogoError(true)}
                  className="w-full h-full object-contain"
                />
              ) : (
                <Store className="w-5 h-5 text-orange-600" />
              )}
            </div>

            <div className="min-w-0">
              <p className="text-sm sm:text-base font-black text-white tracking-tight truncate">
                ZD Mobile &amp; Accessories
              </p>
              <p className="text-[11px] font-medium text-orange-400">
                Admin Operations &amp; Store Console
              </p>
            </div>
          </div>

          <p className="text-slate-400 leading-relaxed max-w-md">
            Smartphones, accessories, customer orders, inventory aur store
            fulfillment ko ek hi console se fast aur cleanly manage karein.
          </p>
        </div>

        {/* Quick Console Navigation */}
        <div className="lg:col-span-3 space-y-2.5">
          <p className="text-[11px] font-extrabold uppercase tracking-wider text-white">
            Console Navigation
          </p>
          <ul className="space-y-2 text-slate-400">
            {quickLinks.map((item) => (
              <li key={item.to}>
                <Link
                  to={item.to}
                  className="inline-flex items-center gap-1 hover:text-orange-400 transition group"
                >
                  <span>{item.label}</span>
                  <ArrowUpRight className="w-3 h-3 opacity-0 -translate-x-0.5 group-hover:opacity-100 group-hover:translate-x-0 transition text-orange-400" />
                </Link>
              </li>
            ))}
          </ul>
        </div>

        {/* Store Branch & Fulfillment Info */}
        <div className="lg:col-span-4 space-y-2.5">
          <p className="text-[11px] font-extrabold uppercase tracking-wider text-white">
            Store &amp; Fulfillment Status
          </p>
          <div className="rounded-xl bg-slate-800/60 border border-slate-800 p-3.5 space-y-2 text-slate-300">
            <p className="flex items-center gap-2 font-medium">
              <MapPin className="w-3.5 h-3.5 text-orange-400 shrink-0" />
              <span>Gomtipur, Ahmedabad, Gujarat</span>
            </p>

            <p className="flex items-center gap-2 text-emerald-400 font-semibold">
              <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
              <span>Local Store Sync Active</span>
            </p>

            <p className="text-[11px] text-slate-400 pt-1 border-t border-slate-700/70">
              Workflow: Pending &rarr; Confirmed &rarr; Ready for Pickup /
              Delivered
            </p>
          </div>
        </div>
      </div>

      {/* Bottom Copyright Strip */}
      <div className="bg-slate-950 border-t border-slate-800/90 px-4 sm:px-6 lg:px-8 py-3 text-[11px] text-slate-400">
        <div className="max-w-[1440px] mx-auto flex flex-col sm:flex-row items-center justify-between gap-2">
          <p className="font-semibold text-slate-300">
            ZD Mobile &amp; Accessories — Admin Console
          </p>
          <p>
            &copy; {year} ZD Mobile &amp; Accessories &bull; Local Store
            Management
          </p>
        </div>
      </div>
    </footer>
  );
};

export default AdminFooter;