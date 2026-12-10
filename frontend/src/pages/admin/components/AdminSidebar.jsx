import React, { useState } from "react";
import { NavLink, useLocation, useNavigate } from "react-router-dom";
import {
  LayoutDashboard,
  Package,
  PlusCircle,
  Pencil,
  ShoppingBag,
  Users,
  X,
  LogOut,
} from "lucide-react";
import api from "../../../api/axios";

const AdminSidebar = ({ isOpen, onClose, onLogout }) => {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const [loggingOut, setLoggingOut] = useState(false);

  const isEditProductRoute = pathname.startsWith("/admin/products/edit");

  const navItems = [
    {
      to: "/admin",
      label: "Dashboard",
      icon: LayoutDashboard,
      end: true,
      isActiveCustom: false,
    },
    {
      to: "/admin/products",
      label: "Products",
      icon: Package,
      end: true,
      isActiveCustom: false,
    },
    {
      to: isEditProductRoute ? pathname : "/admin/products/add",
      label: isEditProductRoute ? "Edit Product" : "Add Product",
      icon: isEditProductRoute ? Pencil : PlusCircle,
      end: false,
      isActiveCustom:
        pathname.startsWith("/admin/products/add") || isEditProductRoute,
    },
    {
      to: "/admin/orders",
      label: "Orders",
      icon: ShoppingBag,
      end: false,
      isActiveCustom: false,
    },
    {
      to: "/admin/customers",
      label: "Customers",
      icon: Users,
      end: false,
      isActiveCustom: false,
    },
  ];

  const handleLogoutClick = async () => {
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
      if (typeof onClose === "function") {
        onClose();
      }
      setLoggingOut(false);
      navigate("/login", { replace: true });
    }
  };

  return (
    <>
      {isOpen && (
        <div
          onClick={onClose}
          className="fixed inset-0 z-30 bg-black/50 lg:hidden"
        />
      )}

      <aside
        className={`fixed top-16 lg:top-16 left-0 bottom-0 z-30 w-64 bg-[#1f2937] text-gray-200 border-r border-gray-800 flex flex-col justify-between transition-transform duration-200 ${
          isOpen ? "translate-x-0" : "-translate-x-full lg:translate-x-0"
        }`}
      >
        <div className="p-4 overflow-y-auto">
          <div className="flex items-center justify-between lg:hidden mb-4 pb-3 border-b border-gray-700">
            <span className="text-xs font-bold uppercase tracking-wider text-orange-400">
              Admin Menu
            </span>
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-lg hover:bg-gray-700 cursor-pointer"
              aria-label="Close sidebar"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <nav className="space-y-1.5">
            {navItems.map(({ to, label, icon: Icon, end, isActiveCustom }) => (
              <NavLink
                key={label}
                to={to}
                end={end}
                onClick={onClose}
                className={({ isActive }) => {
                  const active = isActiveCustom ? true : isActive;
                  return `flex items-center gap-3 px-3.5 py-2.5 rounded-lg text-sm font-bold transition ${
                    active
                      ? "bg-orange-500 text-white shadow"
                      : "text-gray-300 hover:bg-gray-800 hover:text-white"
                  }`;
                }}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span>{label}</span>
              </NavLink>
            ))}
          </nav>
        </div>

        <div className="p-4 border-t border-gray-800 space-y-3">
          <button
            type="button"
            onClick={handleLogoutClick}
            disabled={loggingOut}
            className="sm:hidden w-full flex items-center justify-center gap-2 px-3.5 py-2.5 rounded-lg bg-orange-500 hover:bg-orange-600 disabled:opacity-60 text-white text-xs font-extrabold transition cursor-pointer"
          >
            <LogOut className="w-4 h-4 shrink-0" />
            <span>{loggingOut ? "Logging out..." : "Logout"}</span>
          </button>

          <div className="text-xs text-gray-400">
            <p className="font-bold text-gray-200">
              ZD Mobile &amp; Accessories
            </p>
            <p className="mt-0.5">Gomtipur, Ahmedabad</p>
          </div>
        </div>
      </aside>
    </>
  );
};

export default AdminSidebar;