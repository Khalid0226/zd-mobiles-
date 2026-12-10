import React, { useState, useMemo } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  Menu,
  LogOut,
  Bell,
  AlertTriangle,
  ShoppingBag,
} from "lucide-react";
import api from "../../../api/axios";
import {
  getStoredProducts,
  getStoredOrders,
} from "../../../utils/storeStorage";

const AdminNavbar = ({ onToggleSidebar, onLogout }) => {
  const navigate = useNavigate();
  const [logoError, setLogoError] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);

  const lowStockCount = useMemo(() => {
    try {
      const products = getStoredProducts() || [];
      return products.filter((p) => Number(p.stock ?? 10) <= 3).length;
    } catch {
      return 0;
    }
  }, []);

  const pendingOrdersCount = useMemo(() => {
    try {
      const orders = getStoredOrders() || [];
      return orders.filter((o) => (o.status || "Pending") === "Pending").length;
    } catch {
      return 0;
    }
  }, []);

  const totalAlerts = lowStockCount + pendingOrdersCount;

  const handleAdminLogout = async () => {
    if (loggingOut) return;
    setLoggingOut(true);
    try {
      await api.post("/auth/logout");
    } catch {
      // ignore network error and still clear client session state
    } finally {
      if (typeof onLogout === "function") {
        await onLogout();
      }
      setLoggingOut(false);
      navigate("/login", { replace: true });
    }
  };

  return (
    <header className="sticky top-0 z-30 bg-[#131921] text-white border-b border-gray-800 pl-0 pr-3 sm:px-6 h-16 flex items-center justify-between">
      <div className="flex items-center gap-2 sm:gap-3">
        <button
          type="button"
          onClick={onToggleSidebar}
          className="hidden sm:inline-flex lg:hidden p-2 rounded-lg bg-white/10 hover:bg-white/20 cursor-pointer"
          aria-label="Toggle sidebar"
        >
          <Menu className="w-5 h-5" />
        </button>

        <Link to="/admin" className="flex items-center gap-2 sm:gap-2.5">
          {!logoError ? (
            <img
              src="/zd-logo.jpeg"
              alt="ZD Mobile & Accessories Logo"
              onError={() => setLogoError(true)}
              className="h-9 sm:h-10 w-auto rounded-md object-contain bg-orange-500"
            />
          ) : (
            <div className="w-9 h-9 rounded-lg bg-orange-500 flex items-center justify-center font-black text-white text-xs shrink-0">
              ZD
            </div>
          )}
          <div>
            <p className="text-sm sm:text-base font-black leading-tight">
              ZD Admin
            </p>
            <p className="text-[11px] text-gray-400 hidden sm:block">
              Gomtipur, Ahmedabad
            </p>
          </div>
        </Link>
      </div>

      <div className="flex items-center gap-2 sm:gap-2.5">
        <div className="relative">
          <button
            type="button"
            onClick={() => setNotifOpen((prev) => !prev)}
            className="relative p-2 rounded-lg bg-white/10 hover:bg-white/20 text-gray-200 hover:text-white transition cursor-pointer"
            aria-label="Notifications"
          >
            <Bell className="w-5 h-5" />
            {totalAlerts > 0 && (
              <span className="-top-1 -right-1 absolute min-w-[18px] h-[18px] px-1 rounded-full bg-orange-500 text-white text-[10px] font-black flex items-center justify-center">
                {totalAlerts}
              </span>
            )}
          </button>

          {notifOpen && (
            <>
              <div
                onClick={() => setNotifOpen(false)}
                className="fixed inset-0 z-30"
              />
              <div className="absolute right-0 mt-2 w-72 bg-white text-gray-900 rounded-xl border border-gray-200 shadow-xl p-3 z-40 space-y-2">
                <div className="flex items-center justify-between pb-2 border-b border-gray-100">
                  <span className="text-xs font-extrabold uppercase tracking-wider text-gray-500">
                    Store Alerts
                  </span>
                  <span className="text-[11px] font-bold text-orange-600">
                    {totalAlerts} active
                  </span>
                </div>

                <Link
                  to="/admin/orders"
                  onClick={() => setNotifOpen(false)}
                  className="flex items-center justify-between p-2.5 rounded-lg hover:bg-gray-50 transition"
                >
                  <div className="flex items-center gap-2.5">
                    <span className="w-8 h-8 rounded-lg bg-amber-50 text-amber-600 flex items-center justify-center">
                      <ShoppingBag className="w-4 h-4" />
                    </span>
                    <div>
                      <p className="text-xs font-bold text-gray-900">
                        Pending Orders
                      </p>
                      <p className="text-[11px] text-gray-500">
                        Needs confirmation/action
                      </p>
                    </div>
                  </div>
                  <span className="text-xs font-black text-amber-600">
                    {pendingOrdersCount}
                  </span>
                </Link>

                <Link
                  to="/admin/products"
                  onClick={() => setNotifOpen(false)}
                  className="flex items-center justify-between p-2.5 rounded-lg hover:bg-gray-50 transition"
                >
                  <div className="flex items-center gap-2.5">
                    <span className="w-8 h-8 rounded-lg bg-red-50 text-red-600 flex items-center justify-center">
                      <AlertTriangle className="w-4 h-4" />
                    </span>
                    <div>
                      <p className="text-xs font-bold text-gray-900">
                        Low Stock (&le;3)
                      </p>
                      <p className="text-[11px] text-gray-500">
                        Items running low
                      </p>
                    </div>
                  </div>
                  <span className="text-xs font-black text-red-600">
                    {lowStockCount}
                  </span>
                </Link>
              </div>
            </>
          )}
        </div>

        {/* Phone view: 3-line menu icon */}
        <button
          type="button"
          onClick={onToggleSidebar}
          className="sm:hidden p-2 rounded-lg bg-white/10 hover:bg-white/20 text-white transition cursor-pointer"
          aria-label="Open menu"
        >
          <Menu className="w-5 h-5" />
        </button>

        {/* Tablet/Desktop view: Logout button */}
        <button
          type="button"
          onClick={handleAdminLogout}
          disabled={loggingOut}
          className="hidden sm:inline-flex items-center gap-2 bg-orange-500 hover:bg-orange-600 disabled:opacity-60 text-white text-xs sm:text-sm font-bold px-3.5 py-2 rounded-lg transition cursor-pointer"
        >
          <LogOut className="w-4 h-4" />
          <span>{loggingOut ? "Logging out..." : "Logout"}</span>
        </button>
      </div>
    </header>
  );
};

export default AdminNavbar;