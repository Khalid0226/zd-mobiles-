import React, { useState, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  LogOut,
  MapPin,
  Package,
  ShoppingBag,
  Pencil,
  Check,
  X,
  Phone,
  Mail,
  Store,
  ShieldCheck,
  ArrowRight,
  Clock,
} from "lucide-react";

const Account = ({
  user,
  orders = [],
  cartCount = 0,
  onAuthSuccess,
  onLogout,
}) => {
  const navigate = useNavigate();
  const [isEditing, setIsEditing] = useState(false);
  const [savedNotice, setSavedNotice] = useState(false);
  const [profileForm, setProfileForm] = useState({
    name: "",
    phone: "",
    email: "",
    address: "",
  });

  useEffect(() => {
    if (!user) {
      navigate("/login", { replace: true });
      return;
    }

    setProfileForm({
      name: user.name || "",
      phone: user.phone || "",
      email: user.email || "",
      address: user.address || "Gomtipur, Ahmedabad, Gujarat",
    });
  }, [user, navigate]);

  if (!user) return null;

  const initials = (user.name || "ZD")
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join("");

  const handleSaveProfile = (e) => {
    e.preventDefault();
    const updatedUser = {
      ...user,
      name: profileForm.name.trim() || user.name || "ZD Customer",
      phone: profileForm.phone.trim(),
      email: profileForm.email.trim(),
      address:
        profileForm.address.trim() || "Gomtipur, Ahmedabad, Gujarat",
    };

    if (onAuthSuccess) onAuthSuccess(updatedUser);
    setIsEditing(false);
    setSavedNotice(true);
    setTimeout(() => setSavedNotice(false), 2500);
  };

  const handleSignOut = () => {
    if (onLogout) onLogout();
    navigate("/login", { replace: true });
  };

  const recentOrders = Array.isArray(orders) ? orders.slice(0, 2) : [];

  return (
    <div className="bg-gray-100 min-h-[80vh] py-7 sm:py-10 px-3 sm:px-6">
      <div className="max-w-5xl mx-auto space-y-5">
        {/* TOP PROFILE BANNER */}
        <div className="bg-white rounded-2xl border border-gray-200 shadow-xs overflow-hidden">
          <div className="bg-gradient-to-r from-[#131921] via-[#1f2937] to-[#232F3E] text-white px-5 sm:px-7 py-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div className="flex items-center gap-4">
              <div className="w-14 h-14 rounded-2xl bg-orange-500 text-white font-black text-lg sm:text-xl flex items-center justify-center shadow-md shrink-0">
                {initials || "ZD"}
              </div>
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-[10px] font-extrabold uppercase tracking-wider text-orange-400">
                    ZD Mobile Customer Account
                  </span>
                  <span className="inline-flex items-center gap-1 text-[10px] font-bold bg-emerald-500/15 text-emerald-300 border border-emerald-400/30 px-2 py-0.5 rounded-full">
                    <ShieldCheck className="w-3 h-3" />
                    Verified Member
                  </span>
                </div>
                <h1 className="text-xl sm:text-2xl font-black tracking-tight">
                  {user.name}
                </h1>
                <p className="text-xs text-gray-300 flex items-center gap-1.5">
                  <MapPin className="w-3.5 h-3.5 text-orange-400 shrink-0" />
                  <span>{user.address || "Gomtipur, Ahmedabad, Gujarat"}</span>
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2.5 self-start sm:self-center">
              {!isEditing && (
                <button
                  type="button"
                  onClick={() => setIsEditing(true)}
                  className="inline-flex items-center gap-1.5 bg-orange-500 hover:bg-orange-600 text-white text-xs font-bold px-3.5 py-2 rounded-xl shadow-xs transition cursor-pointer"
                >
                  <Pencil className="w-3.5 h-3.5" />
                  Edit Profile
                </button>
              )}

              <button
                type="button"
                onClick={handleSignOut}
                className="inline-flex items-center gap-1.5 bg-white/10 hover:bg-red-500/25 text-white hover:text-red-200 border border-white/15 text-xs font-bold px-3.5 py-2 rounded-xl transition cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5" />
                Sign Out
              </button>
            </div>
          </div>

          {/* QUICK SUMMARY STRIP */}
          <div className="grid grid-cols-1 sm:grid-cols-3 divide-y sm:divide-y-0 sm:divide-x divide-gray-200 bg-gray-50/70">
            <Link
              to="/orders"
              className="px-5 py-3.5 flex items-center justify-between hover:bg-orange-50/50 transition group"
            >
              <div className="flex items-center gap-3">
                <div className="p-2 rounded-xl bg-orange-100 text-orange-600">
                  <Package className="w-4 h-4" />
                </div>
                <div>
                  <p className="text-[11px] font-bold text-gray-400 uppercase">
                    Your Orders
                  </p>
                  <p className="text-sm font-black text-gray-900">
                    {orders.length} {orders.length === 1 ? "Order" : "Orders"}
                  </p>
                </div>
              </div>
              <ArrowRight className="w-4 h-4 text-gray-400 group-hover:text-orange-600 group-hover:translate-x-0.5 transition" />
            </Link>

            <Link
              to="/cart"
              className="px-5 py-3.5 flex items-center justify-between hover:bg-orange-50/50 transition group"
            >
              <div className="flex items-center gap-3">
                <div className="p-2 rounded-xl bg-gray-900 text-white">
                  <ShoppingBag className="w-4 h-4" />
                </div>
                <div>
                  <p className="text-[11px] font-bold text-gray-400 uppercase">
                    Shopping Cart
                  </p>
                  <p className="text-sm font-black text-gray-900">
                    {cartCount} {cartCount === 1 ? "Item" : "Items"}
                  </p>
                </div>
              </div>
              <ArrowRight className="w-4 h-4 text-gray-400 group-hover:text-orange-600 group-hover:translate-x-0.5 transition" />
            </Link>

            <div className="px-5 py-3.5 flex items-center gap-3">
              <div className="p-2 rounded-xl bg-emerald-100 text-emerald-700">
                <Store className="w-4 h-4" />
              </div>
              <div>
                <p className="text-[11px] font-bold text-gray-400 uppercase">
                  Store Service
                </p>
                <p className="text-sm font-black text-gray-900">
                  60-Min Gomtipur Pickup
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* SAVED NOTIFICATION */}
        {savedNotice && (
          <div className="bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs sm:text-sm font-bold px-4 py-3 rounded-xl flex items-center gap-2">
            <Check className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>Profile details successfully update ho gayi hain.</span>
          </div>
        )}

        {/* MAIN 2-COLUMN DASHBOARD GRID */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          {/* LEFT 2 COLS: PERSONAL INFORMATION / EDIT FORM */}
          <div className="lg:col-span-2 bg-white rounded-2xl border border-gray-200 shadow-xs p-5 sm:p-6 space-y-5">
            <div className="flex items-center justify-between border-b border-gray-100 pb-3.5">
              <div>
                <h2 className="text-base sm:text-lg font-black text-gray-900">
                  Personal &amp; Delivery Details
                </h2>
                <p className="text-xs text-gray-500">
                  Order delivery aur store pickup ke liye apni details update rakhein
                </p>
              </div>
            </div>

            {isEditing ? (
              <form onSubmit={handleSaveProfile} className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs sm:text-sm">
                  <div>
                    <label className="block text-[11px] font-bold text-gray-500 uppercase mb-1.5">
                      Full Name
                    </label>
                    <input
                      type="text"
                      value={profileForm.name}
                      onChange={(e) =>
                        setProfileForm({ ...profileForm, name: e.target.value })
                      }
                      placeholder="Enter full name"
                      className="w-full px-3.5 py-2.5 border border-gray-300 rounded-xl focus:outline-none focus:border-orange-500"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-gray-500 uppercase mb-1.5">
                      Mobile Number
                    </label>
                    <input
                      type="text"
                      value={profileForm.phone}
                      onChange={(e) =>
                        setProfileForm({ ...profileForm, phone: e.target.value })
                      }
                      placeholder="10-digit mobile number"
                      className="w-full px-3.5 py-2.5 border border-gray-300 rounded-xl focus:outline-none focus:border-orange-500"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-gray-500 uppercase mb-1.5">
                      Email Address
                    </label>
                    <input
                      type="email"
                      value={profileForm.email}
                      onChange={(e) =>
                        setProfileForm({ ...profileForm, email: e.target.value })
                      }
                      placeholder="Enter email address"
                      className="w-full px-3.5 py-2.5 border border-gray-300 rounded-xl focus:outline-none focus:border-orange-500"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-gray-500 uppercase mb-1.5">
                      Preferred Store / Delivery Area
                    </label>
                    <input
                      type="text"
                      value={profileForm.address}
                      onChange={(e) =>
                        setProfileForm({
                          ...profileForm,
                          address: e.target.value,
                        })
                      }
                      placeholder="Gomtipur, Ahmedabad, Gujarat"
                      className="w-full px-3.5 py-2.5 border border-gray-300 rounded-xl focus:outline-none focus:border-orange-500"
                    />
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2.5 pt-1">
                  <button
                    type="submit"
                    className="inline-flex items-center gap-1.5 bg-orange-600 hover:bg-orange-700 text-white text-xs sm:text-sm font-bold px-4 py-2.5 rounded-xl transition cursor-pointer"
                  >
                    <Check className="w-4 h-4" />
                    Save Changes
                  </button>
                  <button
                    type="button"
                    onClick={() => setIsEditing(false)}
                    className="inline-flex items-center gap-1.5 bg-gray-100 hover:bg-gray-200 text-gray-700 text-xs sm:text-sm font-bold px-4 py-2.5 rounded-xl transition cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                    Cancel
                  </button>
                </div>
              </form>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 text-xs sm:text-sm">
                <div className="bg-gray-50 border border-gray-200/80 rounded-xl p-4 space-y-1">
                  <div className="flex items-center gap-1.5 text-[11px] font-bold text-gray-400 uppercase">
                    <Phone className="w-3.5 h-3.5 text-orange-500" />
                    <span>Mobile Number</span>
                  </div>
                  <p className="font-bold text-gray-900">
                    {user.phone || "Not provided"}
                  </p>
                </div>

                <div className="bg-gray-50 border border-gray-200/80 rounded-xl p-4 space-y-1">
                  <div className="flex items-center gap-1.5 text-[11px] font-bold text-gray-400 uppercase">
                    <Mail className="w-3.5 h-3.5 text-orange-500" />
                    <span>Email Address</span>
                  </div>
                  <p className="font-bold text-gray-900 truncate">
                    {user.email || "Not provided"}
                  </p>
                </div>

                <div className="sm:col-span-2 bg-orange-50/60 border border-orange-200/80 rounded-xl p-4 flex items-start gap-3">
                  <MapPin className="w-4 h-4 text-orange-600 shrink-0 mt-0.5" />
                  <div>
                    <span className="text-[11px] font-bold text-gray-500 uppercase block">
                      Preferred Store / Delivery Area
                    </span>
                    <p className="font-bold text-gray-900">
                      {user.address || "Gomtipur, Ahmedabad, Gujarat"}
                    </p>
                  </div>
                </div>
              </div>
            )}

            <div className="flex flex-wrap gap-2.5 pt-2 border-t border-gray-100">
              <Link
                to="/orders"
                className="inline-flex items-center gap-2 bg-orange-600 hover:bg-orange-700 text-white text-xs sm:text-sm font-bold px-4 py-2.5 rounded-xl transition"
              >
                <Package className="w-4 h-4" />
                Your Orders
              </Link>
              <Link
                to="/cart"
                className="inline-flex items-center gap-2 bg-gray-900 hover:bg-gray-800 text-white text-xs sm:text-sm font-bold px-4 py-2.5 rounded-xl transition"
              >
                <ShoppingBag className="w-4 h-4" />
                Go to Cart
              </Link>
              <Link
                to="/shop"
                className="inline-flex items-center gap-2 bg-white hover:bg-gray-50 text-gray-800 border border-gray-300 text-xs sm:text-sm font-bold px-4 py-2.5 rounded-xl transition"
              >
                Continue Shopping
              </Link>
            </div>
          </div>

          {/* RIGHT COL: RECENT ORDERS & STORE BENEFITS */}
          <div className="space-y-5">
            <div className="bg-white rounded-2xl border border-gray-200 shadow-xs p-5 space-y-3.5">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-black text-gray-900 flex items-center gap-1.5">
                  <Clock className="w-4 h-4 text-orange-600" />
                  Recent Orders
                </h3>
                <Link
                  to="/orders"
                  className="text-xs font-bold text-orange-600 hover:underline"
                >
                  All Orders →
                </Link>
              </div>

              {recentOrders.length > 0 ? (
                <div className="space-y-2.5">
                  {recentOrders.map((ord, idx) => (
                    <div
                      key={ord.id || ord._id || idx}
                      className="p-3 rounded-xl bg-gray-50 border border-gray-200/80 text-xs space-y-1"
                    >
                      <div className="flex items-center justify-between font-bold text-gray-900">
                        <span>Order #{ord.id || ord._id || idx + 1}</span>
                        <span className="text-orange-600">
                          ₹{Number(ord.total || ord.totalAmount || 0).toLocaleString("en-IN")}
                        </span>
                      </div>
                      <p className="text-[11px] text-gray-500">
                        {ord.status || "Confirmed"} •{" "}
                        {Array.isArray(ord.items) ? ord.items.length : 1} item(s)
                      </p>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="p-4 rounded-xl bg-gray-50 border border-dashed border-gray-300 text-center space-y-2">
                  <p className="text-xs font-semibold text-gray-600">
                    Abhi tak koi order place nahi hua hai.
                  </p>
                  <Link
                    to="/shop"
                    className="inline-block text-xs font-bold text-orange-600 hover:underline"
                  >
                    Explore Mobiles &amp; Accessories →
                  </Link>
                </div>
              )}
            </div>

            <div className="bg-white rounded-2xl border border-gray-200 shadow-xs p-5 space-y-2.5">
              <h3 className="text-sm font-black text-gray-900">
                ZD Mobile Store Perks
              </h3>
              <ul className="text-xs text-gray-600 space-y-2">
                <li className="flex items-start gap-2">
                  <span className="text-orange-600 font-black">•</span>
                  <span>100% genuine smartphones &amp; accessories with GST bill</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-orange-600 font-black">•</span>
                  <span>Fast local pickup &amp; delivery in Gomtipur, Ahmedabad</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-orange-600 font-black">•</span>
                  <span>Easy re-ordering from your order history</span>
                </li>
              </ul>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Account;