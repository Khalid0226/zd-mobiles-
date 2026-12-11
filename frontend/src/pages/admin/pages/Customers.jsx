import React, { useMemo, useState, useEffect, useCallback } from "react";
import {
  Users,
  Search,
  Phone,
  Mail,
  MapPin,
  Package,
  CheckCircle2,
  XCircle,
  ShoppingBag,
  X,
  ChevronRight,
  Award,
  RefreshCw,
  Hash,
} from "lucide-react";
import api from "../../../api/axios";

const toSafeNumber = (val, fallback = 0) => {
  const num = Number(val);
  return Number.isFinite(num) ? num : fallback;
};

const getOrderItems = (ord) => {
  if (Array.isArray(ord?.items) && ord.items.length > 0) {
    return ord.items.map((item, idx) => ({
      id: item?._id || item?.id || `it_${idx}`,
      title: item?.title || item?.name || "Store Item",
      qty: Math.max(1, Math.floor(toSafeNumber(item?.qty ?? item?.quantity, 1) || 1)),
      price: Math.max(0, toSafeNumber(item?.price ?? item?.sellingPrice, 0)),
    }));
  }
  return [
    {
      id: "single_item",
      title: ord?.productTitle || ord?.title || "Store Item",
      qty: Math.max(1, Math.floor(toSafeNumber(ord?.qty ?? ord?.quantity, 1) || 1)),
      price: Math.max(0, toSafeNumber(ord?.price, 0)),
    },
  ];
};

const getOrderAmount = (ord, items) => {
  const rawVal = ord?.totalAmount ?? ord?.total ?? ord?.amount;
  const direct =
    rawVal !== undefined && rawVal !== null && rawVal !== ""
      ? toSafeNumber(rawVal, NaN)
      : NaN;

  if (Number.isFinite(direct) && direct > 0) return direct;

  const calculated = items.reduce((sum, item) => sum + item.price * item.qty, 0);
  if (calculated > 0) return calculated;

  return Number.isFinite(direct) ? Math.max(0, direct) : 0;
};

const getInitials = (name = "") => {
  const parts = String(name).trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "CU";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
};

const getStatusBadgeClass = (status) => {
  switch (String(status || "").toLowerCase()) {
    case "delivered":
      return "bg-emerald-50 text-emerald-700 border-emerald-200";
    case "ready for pickup":
      return "bg-indigo-50 text-indigo-700 border-indigo-200";
    case "confirmed":
      return "bg-blue-50 text-blue-700 border-blue-200";
    case "cancelled":
      return "bg-red-50 text-red-700 border-red-200";
    default:
      return "bg-amber-50 text-amber-700 border-amber-200";
  }
};

const normalizeCustomer = (raw, index) => {
  const stats = raw?.stats || {};
  const rawOrders = Array.isArray(stats.orders) ? stats.orders : [];

  const ordersHistory = rawOrders.map((ord, ordIdx) => {
    const items = getOrderItems(ord);
    const unitsInOrder = items.reduce((sum, it) => sum + it.qty, 0);
    const amount = getOrderAmount(ord, items);
    return {
      ordId: ord?.orderNumber || ord?.id || ord?._id || `ord_${ordIdx + 1}`,
      status: ord?.status || "Pending",
      amount,
      unitsInOrder,
      items,
      date: ord?.createdAt || ord?.date || ord?.orderDate || "",
    };
  });

  const addrObj =
    typeof raw?.address === "object" && raw?.address !== null
      ? raw.address
      : {};
  const area = (
    raw?.area ||
    addrObj.area ||
    addrObj.city ||
    (typeof raw?.address === "string" ? raw.address : "") ||
    "Not provided"
  ).trim();
  const pincode = String(
    raw?.pincode ?? addrObj.pincode ?? addrObj.zip ?? ""
  ).trim();

  const ordersCount = Math.max(
    0,
    toSafeNumber(stats.ordersCount, ordersHistory.length)
  );
  const productsCount = Math.max(
    0,
    toSafeNumber(
      stats.productsOrdered,
      ordersHistory
        .filter((o) => String(o.status).toLowerCase() !== "cancelled")
        .reduce((sum, o) => sum + o.unitsInOrder, 0)
    )
  );
  const deliveredCount = Math.max(
    0,
    toSafeNumber(
      stats.deliveredOrders,
      ordersHistory.filter(
        (o) => String(o.status).toLowerCase() === "delivered"
      ).length
    )
  );
  const cancelledCount = Math.max(
    0,
    toSafeNumber(
      stats.cancelledOrders,
      ordersHistory.filter(
        (o) => String(o.status).toLowerCase() === "cancelled"
      ).length
    )
  );
  const totalSpent = Math.max(
    0,
    toSafeNumber(
      stats.totalSpend,
      ordersHistory
        .filter((o) => String(o.status).toLowerCase() !== "cancelled")
        .reduce((sum, o) => sum + o.amount, 0)
    )
  );

  return {
    id: String(raw?._id || raw?.id || `cust_${index + 1}`),
    role: String(raw?.role || "customer").toLowerCase(),
    name: String(raw?.name || `Customer #${index + 1}`).trim(),
    phone: String(raw?.phone || raw?.mobile || "").trim() || "Not provided",
    email: String(raw?.email || "").trim() || "Not provided",
    area,
    pincode: pincode || "Not provided",
    ordersCount,
    productsCount,
    deliveredCount,
    cancelledCount,
    totalSpent,
    ordersHistory,
  };
};

const Customers = () => {
  const [customers, setCustomers] = useState([]);
  const [apiSummary, setApiSummary] = useState(null);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCustomerId, setSelectedCustomerId] = useState(null);

  const fetchCustomers = useCallback(async () => {
    setLoading(true);
    setErrorMsg("");
    try {
      const { data } = await api.get("/admin/customers");
      const list = Array.isArray(data?.customers)
        ? data.customers
        : Array.isArray(data)
        ? data
        : [];

      const customerOnly = list
        .filter(
          (item) => String(item?.role || "customer").toLowerCase() === "customer"
        )
        .map((item, idx) => normalizeCustomer(item, idx))
        .sort((a, b) => b.totalSpent - a.totalSpent);

      setCustomers(customerOnly);
      setApiSummary(data?.summary || null);
    } catch (err) {
      const status = err?.response?.status;
      if (status === 401 || status === 403) {
        setErrorMsg(
          err?.response?.data?.message ||
            "Admin session invalid ya expire ho gaya hai. Kripya admin login karein."
        );
      } else {
        setErrorMsg(
          err?.response?.data?.message ||
            "Customers data load nahi ho paya. Kripya admin session check karein."
        );
      }
      setCustomers([]);
      setApiSummary(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchCustomers();
  }, [fetchCustomers]);

  useEffect(() => {
    if (!selectedCustomerId) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, [selectedCustomerId]);

  const filteredCustomers = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return customers;
    return customers.filter(
      (c) =>
        c.name.toLowerCase().includes(q) ||
        c.phone.toLowerCase().includes(q) ||
        c.email.toLowerCase().includes(q) ||
        c.area.toLowerCase().includes(q) ||
        c.pincode.toLowerCase().includes(q)
    );
  }, [customers, searchQuery]);

  const activeCustomer = useMemo(
    () => customers.find((c) => c.id === selectedCustomerId) || null,
    [customers, selectedCustomerId]
  );

  const summaryStats = useMemo(() => {
    if (apiSummary) {
      return {
        totalCustomers: Math.max(
          0,
          toSafeNumber(apiSummary.totalCustomers, customers.length)
        ),
        totalProducts: Math.max(0, toSafeNumber(apiSummary.productsOrdered, 0)),
        totalDelivered: Math.max(0, toSafeNumber(apiSummary.deliveredOrders, 0)),
        totalCancelled: Math.max(0, toSafeNumber(apiSummary.cancelledOrders, 0)),
      };
    }

    return customers.reduce(
      (acc, c) => {
        acc.totalCustomers += 1;
        acc.totalDelivered += c.deliveredCount;
        acc.totalCancelled += c.cancelledCount;
        acc.totalProducts += c.productsCount;
        return acc;
      },
      {
        totalCustomers: 0,
        totalDelivered: 0,
        totalCancelled: 0,
        totalProducts: 0,
      }
    );
  }, [apiSummary, customers]);

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-black text-gray-900 tracking-tight">
            Customers Directory
          </h1>
          <p className="text-xs sm:text-sm text-gray-500 mt-0.5">
            Har customer (<code className="text-xs">role: customer</code>) ke
            address, pincode, ordered products, delivered orders, cancelled orders
            aur total spend ki poori detail
          </p>
        </div>

        <button
          type="button"
          onClick={fetchCustomers}
          disabled={loading}
          className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-white border border-gray-300 hover:bg-gray-50 disabled:opacity-60 text-xs sm:text-sm font-bold text-gray-700 transition cursor-pointer"
        >
          <RefreshCw className={`w-4 h-4 ${loading ? "animate-spin" : ""}`} />
          <span>{loading ? "Refreshing..." : "Refresh"}</span>
        </button>
      </div>

      {/* Top KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        <div className="bg-white rounded-2xl border border-gray-200/90 p-4 sm:p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-gray-500">
              Total Customers
            </span>
            <span className="w-8 h-8 rounded-lg bg-orange-50 text-orange-600 flex items-center justify-center">
              <Users className="w-4 h-4" />
            </span>
          </div>
          <p className="text-xl sm:text-2xl font-black text-gray-900 tabular-nums mt-2">
            {summaryStats.totalCustomers}
          </p>
        </div>

        <div className="bg-white rounded-2xl border border-gray-200/90 p-4 sm:p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-gray-500">
              Products Ordered
            </span>
            <span className="w-8 h-8 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center">
              <Package className="w-4 h-4" />
            </span>
          </div>
          <p className="text-xl sm:text-2xl font-black text-gray-900 tabular-nums mt-2">
            {summaryStats.totalProducts}
          </p>
        </div>

        <div className="bg-white rounded-2xl border border-gray-200/90 p-4 sm:p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-gray-500">
              Delivered Orders
            </span>
            <span className="w-8 h-8 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center">
              <CheckCircle2 className="w-4 h-4" />
            </span>
          </div>
          <p className="text-xl sm:text-2xl font-black text-emerald-600 tabular-nums mt-2">
            {summaryStats.totalDelivered}
          </p>
        </div>

        <div className="bg-white rounded-2xl border border-gray-200/90 p-4 sm:p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-gray-500">
              Cancelled Orders
            </span>
            <span className="w-8 h-8 rounded-lg bg-red-50 text-red-600 flex items-center justify-center">
              <XCircle className="w-4 h-4" />
            </span>
          </div>
          <p className="text-xl sm:text-2xl font-black text-red-600 tabular-nums mt-2">
            {summaryStats.totalCancelled}
          </p>
        </div>
      </div>

      {/* Directory Box */}
      <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-4 sm:p-6 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-gray-100">
          <div>
            <h2 className="text-base sm:text-lg font-extrabold text-gray-900">
              Customers ({filteredCustomers.length})
            </h2>
            <p className="text-xs text-gray-500">
              Card par click karke customer ki full profile, pincode &amp; order
              history dekhein
            </p>
          </div>

          <div className="relative">
            <Search className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search name, phone, area, pincode..."
              className="w-full sm:w-72 h-9 pl-9 pr-3 border border-gray-300 rounded-xl text-xs sm:text-sm text-gray-900 placeholder:text-gray-400 outline-none focus:border-orange-500 focus:ring-2 focus:ring-orange-500/20 transition"
            />
          </div>
        </div>

        {errorMsg && (
          <p className="text-xs sm:text-sm font-bold text-red-600 bg-red-50 border border-red-200 rounded-xl px-4 py-3">
            {errorMsg}
          </p>
        )}

        {loading ? (
          <p className="py-10 text-center text-sm font-semibold text-gray-500">
            Customers data load ho raha hai...
          </p>
        ) : filteredCustomers.length === 0 ? (
          <p className="py-10 text-center text-sm text-gray-500">
            Abhi tak koi matching customer record nahi hai.
          </p>
        ) : (
          <div className="space-y-3.5">
            {filteredCustomers.map((c) => {
              const isRepeat = c.ordersCount > 1;

              return (
                <div
                  key={c.id}
                  onClick={() => setSelectedCustomerId(c.id)}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      setSelectedCustomerId(c.id);
                    }
                  }}
                  className="border border-gray-200 hover:border-orange-300 hover:shadow-md rounded-2xl p-4 sm:p-5 bg-gradient-to-r from-white via-white to-orange-50/20 transition cursor-pointer group flex flex-col xl:flex-row xl:items-center justify-between gap-4"
                >
                  {/* Left: Avatar + Name + Contact + Address + Pincode */}
                  <div className="flex items-start sm:items-center gap-3.5 min-w-0">
                    <div className="w-11 h-11 rounded-xl bg-slate-900 group-hover:bg-orange-500 text-white font-black text-xs sm:text-sm flex items-center justify-center shrink-0 shadow-xs transition">
                      {getInitials(c.name)}
                    </div>

                    <div className="space-y-1 min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="text-sm sm:text-base font-black text-gray-900 group-hover:text-orange-600 transition truncate">
                          {c.name}
                        </p>
                        {isRepeat && (
                          <span className="inline-flex items-center gap-1 text-[10px] font-extrabold uppercase tracking-wider px-2 py-0.5 rounded-full bg-orange-50 text-orange-700 border border-orange-200">
                            <Award className="w-3 h-3" />
                            Repeat
                          </span>
                        )}
                      </div>

                      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-gray-500">
                        <span className="inline-flex items-center gap-1.5">
                          <Phone className="w-3.5 h-3.5 text-gray-400" />
                          {c.phone}
                        </span>
                        <span className="inline-flex items-center gap-1.5">
                          <MapPin className="w-3.5 h-3.5 text-gray-400" />
                          {c.area}
                        </span>
                        <span className="inline-flex items-center gap-1 font-semibold text-gray-700">
                          <Hash className="w-3.5 h-3.5 text-orange-500" />
                          PIN: {c.pincode}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Right: 1-by-1 Clean Breakdown Chips + Total Spend */}
                  <div className="flex flex-wrap items-center justify-between xl:justify-end gap-2.5 border-t xl:border-t-0 pt-3 xl:pt-0 border-gray-100">
                    <div className="flex flex-wrap items-center gap-2 text-xs">
                      <div className="px-3 py-1.5 rounded-xl bg-gray-50 border border-gray-200/80">
                        <span className="text-gray-500">Orders: </span>
                        <strong className="text-gray-900 tabular-nums">
                          {c.ordersCount}
                        </strong>
                      </div>

                      <div className="px-3 py-1.5 rounded-xl bg-blue-50/70 border border-blue-200/80">
                        <span className="text-blue-700">Products: </span>
                        <strong className="text-blue-900 tabular-nums">
                          {c.productsCount}
                        </strong>
                      </div>

                      <div className="px-3 py-1.5 rounded-xl bg-emerald-50/70 border border-emerald-200/80">
                        <span className="text-emerald-700">Delivered: </span>
                        <strong className="text-emerald-800 tabular-nums">
                          {c.deliveredCount}
                        </strong>
                      </div>

                      <div className="px-3 py-1.5 rounded-xl bg-red-50/70 border border-red-200/80">
                        <span className="text-red-600">Cancelled: </span>
                        <strong className="text-red-700 tabular-nums">
                          {c.cancelledCount}
                        </strong>
                      </div>
                    </div>

                    <div className="flex items-center gap-2.5 sm:pl-2 sm:border-l sm:border-gray-200">
                      <div className="text-left sm:text-right">
                        <span className="text-[10px] font-bold uppercase tracking-wider text-gray-400 block">
                          Total Spent
                        </span>
                        <strong className="text-sm sm:text-base font-black text-orange-600 tabular-nums">
                          ₹{c.totalSpent.toLocaleString("en-IN")}
                        </strong>
                      </div>
                      <ChevronRight className="w-4 h-4 text-gray-400 group-hover:text-orange-600 group-hover:translate-x-0.5 transition shrink-0" />
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Customer Detail Modal */}
      {activeCustomer && (
        <div
          onClick={() => setSelectedCustomerId(null)}
          className="fixed inset-0 z-50 bg-black/60 backdrop-blur-[1px] flex items-center justify-center p-3 sm:p-6"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white w-full max-w-3xl max-h-[88vh] rounded-2xl border border-gray-200 shadow-2xl flex flex-col overflow-hidden"
          >
            {/* Modal Header */}
            <div className="px-5 sm:px-6 py-4 bg-slate-900 text-white flex items-center justify-between gap-3 shrink-0">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-10 h-10 rounded-xl bg-orange-500 text-white font-black text-xs sm:text-sm flex items-center justify-center shrink-0">
                  {getInitials(activeCustomer.name)}
                </div>
                <div className="min-w-0">
                  <h3 className="text-base sm:text-lg font-black truncate">
                    {activeCustomer.name}
                  </h3>
                  <p className="text-xs text-slate-300">
                    Customer Profile, Pincode &amp; Fulfillment Summary
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setSelectedCustomerId(null)}
                className="p-1.5 rounded-lg text-slate-300 hover:text-white hover:bg-white/10 transition cursor-pointer"
                aria-label="Close customer details"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Modal Body */}
            <div className="p-5 sm:p-6 overflow-y-auto space-y-5 flex-1">
              {/* Contact, Pincode & Location */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
                <div className="p-3.5 rounded-xl bg-gray-50 border border-gray-200">
                  <p className="text-[10px] font-extrabold uppercase text-gray-400">
                    Phone
                  </p>
                  <p className="font-bold text-gray-900 mt-1 flex items-center gap-1.5">
                    <Phone className="w-3.5 h-3.5 text-orange-600" />
                    {activeCustomer.phone}
                  </p>
                </div>

                <div className="p-3.5 rounded-xl bg-gray-50 border border-gray-200">
                  <p className="text-[10px] font-extrabold uppercase text-gray-400">
                    Email
                  </p>
                  <p className="font-bold text-gray-900 mt-1 flex items-center gap-1.5 break-all">
                    <Mail className="w-3.5 h-3.5 text-orange-600 shrink-0" />
                    {activeCustomer.email}
                  </p>
                </div>

                <div className="p-3.5 rounded-xl bg-gray-50 border border-gray-200">
                  <p className="text-[10px] font-extrabold uppercase text-gray-400">
                    Pincode
                  </p>
                  <p className="font-bold text-gray-900 mt-1 flex items-center gap-1.5">
                    <Hash className="w-3.5 h-3.5 text-orange-600 shrink-0" />
                    {activeCustomer.pincode}
                  </p>
                </div>

                <div className="p-3.5 rounded-xl bg-gray-50 border border-gray-200">
                  <p className="text-[10px] font-extrabold uppercase text-gray-400">
                    Area / Address
                  </p>
                  <p className="font-bold text-gray-900 mt-1 flex items-center gap-1.5">
                    <MapPin className="w-3.5 h-3.5 text-orange-600 shrink-0" />
                    {activeCustomer.area}
                  </p>
                </div>
              </div>

              {/* Counts Grid */}
              <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5 text-xs">
                <div className="p-3 rounded-xl border border-gray-200 bg-white">
                  <p className="text-[10px] font-bold uppercase text-gray-400">
                    Total Orders
                  </p>
                  <p className="text-base font-black text-gray-900 tabular-nums mt-0.5">
                    {activeCustomer.ordersCount}
                  </p>
                </div>

                <div className="p-3 rounded-xl border border-blue-200 bg-blue-50/50">
                  <p className="text-[10px] font-bold uppercase text-blue-600">
                    Products Ordered
                  </p>
                  <p className="text-base font-black text-blue-800 tabular-nums mt-0.5">
                    {activeCustomer.productsCount}
                  </p>
                </div>

                <div className="p-3 rounded-xl border border-emerald-200 bg-emerald-50/50">
                  <p className="text-[10px] font-bold uppercase text-emerald-700">
                    Delivered
                  </p>
                  <p className="text-base font-black text-emerald-700 tabular-nums mt-0.5">
                    {activeCustomer.deliveredCount}
                  </p>
                </div>

                <div className="p-3 rounded-xl border border-red-200 bg-red-50/50">
                  <p className="text-[10px] font-bold uppercase text-red-600">
                    Cancelled
                  </p>
                  <p className="text-base font-black text-red-700 tabular-nums mt-0.5">
                    {activeCustomer.cancelledCount}
                  </p>
                </div>

                <div className="p-3 rounded-xl border border-orange-200 bg-orange-50/60 col-span-2 sm:col-span-1">
                  <p className="text-[10px] font-bold uppercase text-orange-600">
                    Total Spent
                  </p>
                  <p className="text-base font-black text-orange-700 tabular-nums mt-0.5">
                    ₹{activeCustomer.totalSpent.toLocaleString("en-IN")}
                  </p>
                </div>
              </div>

              {/* Order & Product History */}
              <div className="space-y-2.5">
                <h4 className="text-xs font-black uppercase tracking-wider text-gray-800 flex items-center gap-1.5">
                  <ShoppingBag className="w-4 h-4 text-orange-600" />
                  <span>
                    Order &amp; Product History (
                    {activeCustomer.ordersHistory.length})
                  </span>
                </h4>

                {activeCustomer.ordersHistory.length === 0 ? (
                  <p className="text-xs text-gray-500 py-4 text-center border border-dashed border-gray-200 rounded-xl">
                    Is customer ne abhi tak koi order place nahi kiya hai.
                  </p>
                ) : (
                  <div className="space-y-2.5">
                    {activeCustomer.ordersHistory.map((entry) => (
                      <div
                        key={entry.ordId}
                        className="rounded-xl border border-gray-200 p-3.5 bg-gray-50/50 space-y-2"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex items-center gap-2">
                            <span className="text-xs sm:text-sm font-black text-gray-900">
                              Order #{entry.ordId}
                            </span>
                            <span
                              className={`text-[10px] font-bold px-2.5 py-0.5 rounded-full border ${getStatusBadgeClass(
                                entry.status
                              )}`}
                            >
                              {entry.status}
                            </span>
                          </div>

                          <div className="text-right">
                            <span className="text-xs sm:text-sm font-black text-gray-900 tabular-nums">
                              ₹{entry.amount.toLocaleString("en-IN")}
                            </span>
                            <span className="text-[11px] text-gray-500 ml-2">
                              ({entry.unitsInOrder}{" "}
                              {entry.unitsInOrder === 1 ? "product" : "products"})
                            </span>
                          </div>
                        </div>

                        <div className="space-y-1 pl-1">
                          {entry.items.map((item) => (
                            <p
                              key={item.id}
                              className="text-xs text-gray-700 flex items-center justify-between gap-2"
                            >
                              <span className="truncate">
                                &bull; {item.title}{" "}
                                <strong className="text-gray-900">
                                  &times;{item.qty}
                                </strong>
                              </span>
                              <span className="font-semibold text-gray-800 tabular-nums shrink-0">
                                ₹
                                {(item.price * item.qty).toLocaleString("en-IN")}
                              </span>
                            </p>
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* Modal Footer */}
            <div className="px-5 sm:px-6 py-3.5 border-t border-gray-200 bg-gray-50 flex justify-end shrink-0">
              <button
                type="button"
                onClick={() => setSelectedCustomerId(null)}
                className="px-4 py-2 rounded-xl text-xs sm:text-sm font-bold text-gray-700 bg-white border border-gray-300 hover:bg-gray-100 transition cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Customers;