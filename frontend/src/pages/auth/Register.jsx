import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { User, Phone, Mail, MapPin, Lock, ShieldCheck } from "lucide-react";
import api from "../../api/axios";

const Register = ({ onAuthSuccess }) => {
  const navigate = useNavigate();
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [cityArea, setCityArea] = useState("Gomtipur, Ahmedabad");
  const [password, setPassword] = useState("");
  const [errorMsg, setErrorMsg] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg("");

    if (!name.trim() || !phone.trim() || !password.trim()) {
      setErrorMsg("Full name, mobile number aur password zaroori hai.");
      return;
    }

    if (password.length < 6) {
      setErrorMsg("Password kam se kam 6 characters ka hona chahiye.");
      return;
    }

    try {
      setLoading(true);
      const { data } = await api.post("/auth/register", {
        name: name.trim(),
        phone: phone.trim(),
        email: email.trim(),
        address: cityArea.trim() || "Gomtipur, Ahmedabad, Gujarat",
        password,
      });

      if (onAuthSuccess) onAuthSuccess(data.user);
      navigate("/shop");
    } catch (err) {
      setErrorMsg(
        err.response?.data?.message || "Account create nahi ho paya."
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
            Create Customer Account
          </h1>
          <p className="text-xs text-gray-400">
            Fast checkout, Gomtipur pickup &amp; order tracking ke liye join karo
          </p>
        </div>

        <form onSubmit={handleSubmit} className="p-5 sm:p-6 space-y-3">
          <div>
            <label className="block text-xs font-bold text-gray-700 mb-1">
              Full Name *
            </label>
            <div className="relative">
              <User className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Your full name"
                className="w-full pl-9 pr-3 py-2 text-xs sm:text-sm border border-gray-300 rounded-xl focus:outline-none focus:border-orange-500"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-gray-700 mb-1">
              Mobile Number *
            </label>
            <div className="relative">
              <Phone className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="10-digit mobile number"
                className="w-full pl-9 pr-3 py-2 text-xs sm:text-sm border border-gray-300 rounded-xl focus:outline-none focus:border-orange-500"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-gray-700 mb-1">
              Email (Optional)
            </label>
            <div className="relative">
              <Mail className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="w-full pl-9 pr-3 py-2 text-xs sm:text-sm border border-gray-300 rounded-xl focus:outline-none focus:border-orange-500"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-gray-700 mb-1">
              Area / Address in Ahmedabad
            </label>
            <div className="relative">
              <MapPin className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={cityArea}
                onChange={(e) => setCityArea(e.target.value)}
                placeholder="Gomtipur, Ahmedabad"
                className="w-full pl-9 pr-3 py-2 text-xs sm:text-sm border border-gray-300 rounded-xl focus:outline-none focus:border-orange-500"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-gray-700 mb-1">
              Create Password *
            </label>
            <div className="relative">
              <Lock className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Minimum 6 characters"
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
            {loading ? "Creating Account..." : "Create Account"}
          </button>

          <p className="text-center text-xs text-gray-500 pt-1">
            Already have an account?{" "}
            <Link
              to="/login"
              className="text-orange-600 font-bold hover:underline"
            >
              Sign in here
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

export default Register;