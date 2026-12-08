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
  ChevronRight,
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
    setTimeout(() => setSavedNotice(false), 2200);
  };

  const handleSignOut = () => {
    if (onLogout) onLogout();
    navigate("/login", { replace: true });
  };

  return (
    <div className="bg-[#f4f5f7] min-h-[78vh] py-8 sm:py-12 px-4">
      <div className="max-w-3xl mx-auto space-y-5">
        {savedNotice && (
          <div className="bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs sm:text-sm font-semibold px-4 py-2.5 rounded-xl flex items-center gap-2">
            <Check className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>Profile updated</span>
          </div>
        )}

        {/* MAIN PROFILE CARD */}
        <div className="bg-white rounded-2xl border border-gray-200/90 shadow-xs overflow-hidden">
          {/* HEADER */}
          <div className="px-5 sm:px-7 py-6 border-b border-gray-100 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div className="flex items-center gap-4">
              <div className="w-14 h-14 rounded-full bg-gray-900 text-orange-400 font-black text-lg flex items-center justify-center shrink-0">
                {initials || "ZD"}
              </div>
              <div>
                <p className="text-[11px] font-bold uppercase tracking-wider text-orange-600">
                  ZD Mobile &amp; Accessories
                </p>
                <h1 className="text-xl sm:text-2xl font-black text-gray-900 tracking-tight">
                  {user.name}
                </h1>
                <p className="text-xs text-gray-500 mt-0.5">
                  {user.email || user.phone || "Customer Account"}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 self-start sm:self-center">
              {!isEditing && (
                <button
                  type="button"
                  onClick={() => setIsEditing(true)}
                  className="inline-flex items-center gap-1.5 bg-gray-900 hover:bg-gray-800 text-white text-xs font-bold px-3.5 py-2 rounded-lg transition cursor-pointer"
                >
                  <Pencil className="w-3.5 h-3.5" />
                  Edit Profile
                </button>
              )}

              <button
                type="button"
                onClick={handleSignOut}
                className="inline-flex items-center gap-1.5 bg-white hover:bg-red-50 text-gray-700 hover:text-red-600 border border-gray-300 hover:border-red-200 text-xs font-bold px-3.5 py-2 rounded-lg transition cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5" />
                Sign Out
              </button>
            </div>
          </div>

          {/* BODY: DETAILS OR EDIT FORM */}
          <div className="p-5 sm:p-7">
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
                      className="w-full px-3.5 py-2.5 bg-gray-50 border border-gray-300 rounded-xl focus:bg-white focus:outline-none focus:border-orange-500"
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
                      placeholder="Enter mobile number"
                      className="w-full px-3.5 py-2.5 bg-gray-50 border border-gray-300 rounded-xl focus:bg-white focus:outline-none focus:border-orange-500"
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
                      className="w-full px-3.5 py-2.5 bg-gray-50 border border-gray-300 rounded-xl focus:bg-white focus:outline-none focus:border-orange-500"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-gray-500 uppercase mb-1.5">
                      Delivery / Pickup Address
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
                      className="w-full px-3.5 py-2.5 bg-gray-50 border border-gray-300 rounded-xl focus:bg-white focus:outline-none focus:border-orange-500"
                    />
                  </div>
                </div>

                <div className="flex items-center gap-2.5 pt-1">
                  <button
                    type="submit"
                    className="inline-flex items-center gap-1.5 bg-orange-600 hover:bg-orange-700 text-white text-xs sm:text-sm font-bold px-4 py-2 rounded-lg transition cursor-pointer"
                  >
                    <Check className="w-4 h-4" />
                    Save Changes
                  </button>
                  <button
                    type="button"
                    onClick={() => setIsEditing(false)}
                    className="inline-flex items-center gap-1.5 bg-gray-100 hover:bg-gray-200 text-gray-700 text-xs sm:text-sm font-bold px-4 py-2 rounded-lg transition cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                    Cancel
                  </button>
                </div>
              </form>
            ) : (
              <div className="divide-y divide-gray-100 text-xs sm:text-sm">
                <div className="py-3.5 flex items-center justify-between gap-4">
                  <span className="inline-flex items-center gap-2 text-gray-500 font-medium">
                    <Phone className="w-4 h-4 text-gray-400" />
                    Mobile Number
                  </span>
                  <span className="font-bold text-gray-900">
                    {user.phone || "Not provided"}
                  </span>
                </div>

                <div className="py-3.5 flex items-center justify-between gap-4">
                  <span className="inline-flex items-center gap-2 text-gray-500 font-medium">
                    <Mail className="w-4 h-4 text-gray-400" />
                    Email Address
                  </span>
                  <span className="font-bold text-gray-900 truncate max-w-[60%]">
                    {user.email || "Not provided"}
                  </span>
                </div>

                <div className="py-3.5 flex items-center justify-between gap-4">
                  <span className="inline-flex items-center gap-2 text-gray-500 font-medium">
                    <MapPin className="w-4 h-4 text-gray-400" />
                    Delivery / Pickup Area
                  </span>
                  <span className="font-bold text-gray-900 text-right">
                    {user.address || "Gomtipur, Ahmedabad, Gujarat"}
                  </span>
                </div>

                <div className="py-3.5 flex items-center justify-between gap-4">
                  <span className="inline-flex items-center gap-2 text-gray-500 font-medium">
                    <Store className="w-4 h-4 text-gray-400" />
                    Store Location
                  </span>
                  <span className="font-semibold text-gray-700 text-right">
                    Gomtipur Store, Ahmedabad
                  </span>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* CLEAN NAVIGATION ROWS */}
        <div className="bg-white rounded-2xl border border-gray-200/90 shadow-xs divide-y divide-gray-100 overflow-hidden">
          <Link
            to="/orders"
            className="px-5 sm:px-7 py-4 flex items-center justify-between hover:bg-gray-50 transition group"
          >
            <div className="flex items-center gap-3">
              <Package className="w-4 h-4 text-orange-600" />
              <div>
                <p className="text-xs sm:text-sm font-bold text-gray-900">
                  Your Orders
                </p>
                <p className="text-[11px] text-gray-500">
                  {orders.length} {orders.length === 1 ? "order" : "orders"} placed
                </p>
              </div>
            </div>
            <ChevronRight className="w-4 h-4 text-gray-400 group-hover:text-gray-700 transition" />
          </Link>

          <Link
            to="/cart"
            className="px-5 sm:px-7 py-4 flex items-center justify-between hover:bg-gray-50 transition group"
          >
            <div className="flex items-center gap-3">
              <ShoppingBag className="w-4 h-4 text-gray-800" />
              <div>
                <p className="text-xs sm:text-sm font-bold text-gray-900">
                  Shopping Cart
                </p>
                <p className="text-[11px] text-gray-500">
                  {cartCount} {cartCount === 1 ? "item" : "items"} in cart
                </p>
              </div>
            </div>
            <ChevronRight className="w-4 h-4 text-gray-400 group-hover:text-gray-700 transition" />
          </Link>

          <Link
            to="/shop"
            className="px-5 sm:px-7 py-4 flex items-center justify-between hover:bg-gray-50 transition group"
          >
            <div>
              <p className="text-xs sm:text-sm font-bold text-gray-900">
                Continue Shopping
              </p>
              <p className="text-[11px] text-gray-500">
                Explore smartphones, chargers, covers &amp; audio
              </p>
            </div>
            <ChevronRight className="w-4 h-4 text-gray-400 group-hover:text-gray-700 transition" />
          </Link>
        </div>
      </div>
    </div>
  );
};

export default Account;