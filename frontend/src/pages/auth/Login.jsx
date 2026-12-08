import React, { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import {
  Mail,
  Lock,
  LogOut,
  MapPin,
  Package,
  ShoppingBag,
  ShieldCheck,
  Pencil,
  Check,
  X,
} from "lucide-react";

const Login = ({ user, onAuthSuccess, onLogout }) => {
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [errorMsg, setErrorMsg] = useState("");

  const [isEditing, setIsEditing] = useState(false);
  const [profileForm, setProfileForm] = useState({
    name: "",
    phone: "",
    email: "",
    address: "",
  });

  useEffect(() => {
    if (user) {
      setProfileForm({
        name: user.name || "",
        phone: user.phone || "",
        email: user.email || "",
        address: user.address || "Gomtipur, Ahmedabad, Gujarat",
      });
    }
  }, [user]);

  const handleSubmit = (e) => {
    e.preventDefault();
    setErrorMsg("");

    if (!identifier.trim() || !password.trim()) {
      setErrorMsg("Mobile / Email aur password daalo.");
      return;
    }

    const isEmail = identifier.includes("@");
    const derivedName = identifier
      .split("@")[0]
      .replace(/[._-]/g, " ")
      .replace(/\b\w/g, (ch) => ch.toUpperCase());

    const sessionUser = {
      name: user?.name || derivedName || "ZD Customer",
      phone: isEmail ? user?.phone || "" : identifier.trim(),
      email: isEmail ? identifier.trim() : user?.email || "",
      address: user?.address || "Gomtipur, Ahmedabad, Gujarat",
    };

    if (onAuthSuccess) onAuthSuccess(sessionUser);
    setIdentifier("");
    setPassword("");
  };

  const handleSaveProfile = (e) => {
    e.preventDefault();
    const updatedUser = {
      ...user,
      name: profileForm.name.trim() || user?.name || "ZD Customer",
      phone: profileForm.phone.trim(),
      email: profileForm.email.trim(),
      address:
        profileForm.address.trim() || "Gomtipur, Ahmedabad, Gujarat",
    };
    if (onAuthSuccess) onAuthSuccess(updatedUser);
    setIsEditing(false);
  };

  if (user) {
    return (
      <div className="bg-gray-100 min-h-[75vh] py-8 px-4">
        <div className="max-w-2xl mx-auto bg-white rounded-2xl border border-gray-200 shadow-xs overflow-hidden">
          <div className="bg-gray-900 text-white px-6 py-5 flex items-center justify-between gap-4">
            <div className="flex items-center gap-3.5">
              <img
                src="/zd-logo.jpeg"
                alt="ZD Mobile & Accessories"
                className="h-11 w-auto rounded-lg object-contain bg-orange-500 shrink-0"
              />
              <div>
                <span className="text-[10px] font-extrabold uppercase tracking-wider text-orange-400 block">
                  ZD Mobile Customer Account
                </span>
                <h1 className="text-lg sm:text-xl font-black">{user.name}</h1>
              </div>
            </div>

            <div className="flex items-center gap-2">
              {!isEditing && (
                <button
                  type="button"
                  onClick={() => setIsEditing(true)}
                  className="inline-flex items-center gap-1.5 bg-white/10 hover:bg-orange-500/30 text-white border border-white/15 text-xs font-bold px-3 py-2 rounded-lg transition cursor-pointer"
                >
                  <Pencil className="w-3.5 h-3.5" />
                  Edit Profile
                </button>
              )}

              <button
                type="button"
                onClick={onLogout}
                className="inline-flex items-center gap-1.5 bg-white/10 hover:bg-red-500/20 text-white hover:text-red-200 border border-white/15 text-xs font-bold px-3.5 py-2 rounded-lg transition cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5" />
                Sign Out
              </button>
            </div>
          </div>

          <div className="p-6 space-y-5">
            {isEditing ? (
              <form onSubmit={handleSaveProfile} className="space-y-3.5">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs sm:text-sm">
                  <div>
                    <label className="block text-[11px] font-bold text-gray-500 uppercase mb-1">
                      Full Name
                    </label>
                    <input
                      type="text"
                      value={profileForm.name}
                      onChange={(e) =>
                        setProfileForm({ ...profileForm, name: e.target.value })
                      }
                      className="w-full px-3 py-2 border border-gray-300 rounded-xl focus:outline-none focus:border-orange-500"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-gray-500 uppercase mb-1">
                      Mobile Number
                    </label>
                    <input
                      type="text"
                      value={profileForm.phone}
                      onChange={(e) =>
                        setProfileForm({ ...profileForm, phone: e.target.value })
                      }
                      placeholder="Enter mobile number"
                      className="w-full px-3 py-2 border border-gray-300 rounded-xl focus:outline-none focus:border-orange-500"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-gray-500 uppercase mb-1">
                      Email Address
                    </label>
                    <input
                      type="email"
                      value={profileForm.email}
                      onChange={(e) =>
                        setProfileForm({ ...profileForm, email: e.target.value })
                      }
                      placeholder="Enter email address"
                      className="w-full px-3 py-2 border border-gray-300 rounded-xl focus:outline-none focus:border-orange-500"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-gray-500 uppercase mb-1">
                      Delivery / Pickup Area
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
                      className="w-full px-3 py-2 border border-gray-300 rounded-xl focus:outline-none focus:border-orange-500"
                    />
                  </div>
                </div>

                <div className="flex items-center gap-2.5 pt-1">
                  <button
                    type="submit"
                    className="inline-flex items-center gap-1.5 bg-orange-600 hover:bg-orange-700 text-white text-xs sm:text-sm font-bold px-4 py-2 rounded-xl transition cursor-pointer"
                  >
                    <Check className="w-4 h-4" />
                    Save Changes
                  </button>
                  <button
                    type="button"
                    onClick={() => setIsEditing(false)}
                    className="inline-flex items-center gap-1.5 bg-gray-100 hover:bg-gray-200 text-gray-700 text-xs sm:text-sm font-bold px-4 py-2 rounded-xl transition cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                    Cancel
                  </button>
                </div>
              </form>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs sm:text-sm">
                <div className="bg-gray-50 border border-gray-200 rounded-xl p-3.5 space-y-1">
                  <span className="text-[11px] font-bold text-gray-400 uppercase block">
                    Mobile Number
                  </span>
                  <p className="font-bold text-gray-900">
                    {user.phone || "Not provided"}
                  </p>
                </div>

                <div className="bg-gray-50 border border-gray-200 rounded-xl p-3.5 space-y-1">
                  <span className="text-[11px] font-bold text-gray-400 uppercase block">
                    Email Address
                  </span>
                  <p className="font-bold text-gray-900 truncate">
                    {user.email || "Not provided"}
                  </p>
                </div>

                <div className="sm:col-span-2 bg-orange-50/60 border border-orange-200/70 rounded-xl p-3.5 flex items-start gap-2.5">
                  <MapPin className="w-4 h-4 text-orange-600 shrink-0 mt-0.5" />
                  <div>
                    <span className="text-[11px] font-bold text-gray-500 uppercase block">
                      Preferred Store / Delivery Area
                    </span>
                    <p className="font-bold text-gray-900">{user.address}</p>
                  </div>
                </div>
              </div>
            )}

            <div className="flex flex-wrap gap-3 pt-1">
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
        </div>
      </div>
    );
  }

  return (
    <div className="bg-gray-100 min-h-[78vh] py-8 sm:py-10 px-4">
      <div className="max-w-md mx-auto bg-white rounded-2xl border border-gray-200 shadow-xs overflow-hidden">
        <div className="bg-gray-900 text-white px-6 py-5 text-center space-y-2">
          <img
            src="/zd-logo.jpeg"
            alt="ZD Mobile & Accessories"
            className="h-12 w-auto mx-auto rounded-lg object-contain bg-orange-500"
          />
          <h1 className="text-xl font-black tracking-tight">
            Sign In to Your Account
          </h1>
          <p className="text-xs text-gray-400">
            Gomtipur pickup &amp; Ahmedabad delivery orders manage karo
          </p>
        </div>

        <form onSubmit={handleSubmit} className="p-5 sm:p-6 space-y-3.5">
          <div>
            <label className="block text-xs font-bold text-gray-700 mb-1">
              Mobile Number or Email *
            </label>
            <div className="relative">
              <Mail className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={identifier}
                onChange={(e) => setIdentifier(e.target.value)}
                placeholder="Enter mobile or email"
                className="w-full pl-9 pr-3 py-2 text-xs sm:text-sm border border-gray-300 rounded-xl focus:outline-none focus:border-orange-500"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-gray-700 mb-1">
              Password *
            </label>
            <div className="relative">
              <Lock className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter password"
                className="w-full pl-9 pr-3 py-2 text-xs sm:text-sm border border-gray-300 rounded-xl focus:outline-none focus:border-orange-500"
              />
            </div>
          </div>

          {errorMsg && (
            <p className="text-xs font-bold text-red-600 bg-red-50 border border-red-200 rounded-xl px-3 py-2">
              {errorMsg}
            </p>
          )}

          <button
            type="submit"
            className="w-full bg-orange-600 hover:bg-orange-700 text-white text-xs sm:text-sm font-extrabold py-2.5 rounded-xl shadow-xs transition cursor-pointer"
          >
            Sign In
          </button>

          <p className="text-center text-xs text-gray-500 pt-1">
            New to ZD Mobile?{" "}
            <Link
              to="/register"
              className="text-orange-600 font-bold hover:underline"
            >
              Create an account
            </Link>
          </p>

          <div className="mt-4 pt-3.5 border-t border-gray-100 flex items-center justify-center gap-1.5 text-[11px] text-gray-500">
            <ShieldCheck className="w-4 h-4 text-orange-600 shrink-0" />
            <span>ZD Mobile &amp; Accessories • Gomtipur, Ahmedabad</span>
          </div>
        </form>
      </div>
    </div>
  );
};

export default Login;