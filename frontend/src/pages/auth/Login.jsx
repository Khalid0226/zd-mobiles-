import React, { useState, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Mail, Lock, ShieldCheck } from "lucide-react";
import api from "../../api/axios";

const getRedirectPath = (userData) => {
  const role = String(userData?.role || "").trim().toLowerCase();
  return role === "admin" ? "/admin" : "/account";
};

const Login = ({ user, onAuthSuccess }) => {
  const navigate = useNavigate();
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [errorMsg, setErrorMsg] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (user) {
      navigate(getRedirectPath(user), { replace: true });
    }
  }, [user, navigate]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg("");

    if (!identifier.trim() || !password.trim()) {
      setErrorMsg("Mobile / Email aur password daalo.");
      return;
    }

    try {
      setLoading(true);
      const { data } = await api.post("/auth/login", {
        identifier: identifier.trim(),
        password,
      });

      const loggedInUser = data?.user || null;
      if (onAuthSuccess) onAuthSuccess(loggedInUser);
      navigate(getRedirectPath(loggedInUser), { replace: true });
    } catch (err) {
      setErrorMsg(
        err.response?.data?.message || "Invalid mobile/email ya password."
      );
    } finally {
      setLoading(false);
    }
  };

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
            disabled={loading}
            className="w-full bg-orange-600 hover:bg-orange-700 disabled:opacity-60 text-white text-xs sm:text-sm font-extrabold py-2.5 rounded-xl shadow-xs transition cursor-pointer"
          >
            {loading ? "Signing In..." : "Sign In"}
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