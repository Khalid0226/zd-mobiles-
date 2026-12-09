import React, { useState, useEffect, useMemo } from "react";
import {
  Search,
  Package,
  User,
  MapPin,
  Phone,
  Mail,
  CreditCard,
  ChevronDown,
  ChevronUp,
  CheckCircle2,
  Clock,
  ShoppingBag,
  IndianRupee,
  X,
  Calendar,
  Info,
  FileText,
} from "lucide-react";
import {
  getStoredOrders,
  saveStoredOrders,
} from "../../../utils/storeStorage";

const ORDER_STATUSES = [
  "Pending",
  "Confirmed",
  "Ready for Pickup",
  "Delivered",
  "Cancelled",
];

const getOrderId = (ord, idx) => ord?.id || ord?._id || `ord_${idx + 1}`;

const getCustomerInfo = (ord, idx) => {
  const cust = ord?.customer || ord?.shippingAddress || ord?.user || {};
  const name =
    cust.name || ord?.customerName || ord?.name || `Store Customer #${idx + 1}`;
  const phone = cust.phone || ord?.phone || ord?.mobile || "Not provided";
  const altPhone = cust.altPhone || cust.alternatePhone || ord?.altPhone || "";
  const email = cust.email || ord?.email || "Not provided";
  const address =
    cust.address ||
    cust.street ||
    ord?.address ||
    ord?.deliveryAddress ||
    "Store Pickup / Counter";
  const landmark = cust.landmark || ord?.landmark || "";
  const city = cust.city || ord?.city || "";
  const state = cust.state || ord?.state || "";
  const pincode = cust.pincode || cust.zip || ord?.pincode || "";
  const slot =
    ord?.deliverySlot ||
    ord?.slot ||
    ord?.pickupSlot ||
    cust.deliverySlot ||
    cust.slot ||
    "";

  const fullAddress = [address, landmark, city, state, pincode]
    .filter(Boolean)
    .join(", ");

  const extraFields = [];
  const pushField = (label, value) => {
    if (
      value !== undefined &&
      value !== null &&
      String(value).trim() !== "" &&
      typeof value !== "object"
    ) {
      extraFields.push({ label, value: String(value).trim() });
    }
  };

  pushField("Landmark", landmark);
  pushField("City", city);
  pushField("State", state);
  pushField("Pincode", pincode);
  pushField("Delivery / Pickup Slot", slot);
  pushField("Alternate Phone", altPhone);
  pushField("Payment Status", ord?.paymentStatus || cust.paymentStatus);
  pushField("GST / Invoice", ord?.gstNumber || cust.gstNumber);

  const knownKeys = new Set([
    "id",
    "_id",
    "name",
    "customerName",
    "phone",
    "mobile",
    "altPhone",
    "alternatePhone",
    "email",
    "address",
    "street",
    "deliveryAddress",
    "landmark",
    "city",
    "state",
    "pincode",
    "zip",
    "deliverySlot",
    "slot",
    "pickupSlot",
    "status",
    "totalAmount",
    "total",
    "amount",
    "price",
    "qty",
    "quantity",
    "items",
    "customer",
    "shippingAddress",
    "user",
    "payment",
    "paymentMethod",
    "paymentMode",
    "paymentStatus",
    "gstNumber",
    "createdAt",
    "date",
    "orderDate",
    "notes",
    "note",
    "remark",
    "productTitle",
    "title",
    "image",
  ]);

  Object.entries(cust).forEach(([k, v]) => {
    if (!knownKeys.has(k)) {
      const label = k
        .replace(/([A-Z])/g, " $1")
        .replace(/[_-]+/g, " ")
        .replace(/^\w/, (c) => c.toUpperCase());
      pushField(label, v);
    }
  });

  Object.entries(ord || {}).forEach(([k, v]) => {
    if (!knownKeys.has(k)) {
      const label = k
        .replace(/([A-Z])/g, " $1")
        .replace(/[_-]+/g, " ")
        .replace(/^\w/, (c) => c.toUpperCase());
      pushField(label, v);
    }
  });

  return {
    name,
    phone,
    email,
    fullAddress,
    slot,
    extraFields,
  };
};

const getOrderItems = (ord) => {
  if (Array.isArray(ord?.items) && ord.items.length > 0) {
    return ord.items.map((item, i) => ({
      id: item?._id || item?.id || `item_${i}`,
      title: item?.title || item?.name || "Store Item",
      qty: Math.max(1, Number(item?.qty ?? item?.quantity ?? 1) || 1),
      price: Number(item?.price ?? item?.sellingPrice ?? 0) || 0,
      image: item?.image || item?.images?.[0] || "",
      variant: item?.color || item?.variant || item?.storage || "",
    }));
  }
  return [
    {
      id: "default_item",
      title: ord?.productTitle || ord?.title || "Store Order Item",
      qty: Math.max(1, Number(ord?.qty ?? ord?.quantity ?? 1) || 1),
      price: Number(ord?.price ?? 0) || 0,
      image: ord?.image || "",
      variant: "",
    },
  ];
};

const getOrderTotal = (ord, items) => {
  const direct = Number(ord?.totalAmount ?? ord?.total ?? ord?.amount ?? NaN);
  if (!Number.isNaN(direct) && direct > 0) return direct;

  const calculated = items.reduce((sum, item) => sum + item.price * item.qty, 0);
  if (calculated > 0) return calculated;

  return !Number.isNaN(direct) ? direct : 0;
};

const formatOrderDate = (ord) => {
  const raw = ord?.createdAt || ord?.date || ord?.orderDate;
  if (!raw) return "Date not recorded";
  const parsed = new Date(raw);
  if (Number.isNaN(parsed.getTime())) return String(raw);
  return parsed.toLocaleString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
};

const getStatusBadgeClass = (status) => {
  switch (status) {
    case "Delivered":
      return "bg-emerald-50 text-emerald-700 border-emerald-200";
    case "Ready for Pickup":
      return "bg-indigo-50 text-indigo-700 border-indigo-200";
    case "Confirmed":
      return "bg-blue-50 text-blue-700 border-blue-200";
    case "Cancelled":
      return "bg-red-50 text-red-700 border-red-200";
    default:
      return "bg-amber-50 text-amber-700 border-amber-200";
  }
};

const Orders = () => {
  const [orders, setOrders] = useState(() => getStoredOrders());
  const [statusFilter, setStatusFilter] = useState("All");
  const [searchQuery, setSearchQuery] = useState("");
  const [expandedId, setExpandedId] = useState(null);
  const [selectedOrderId, setSelectedOrderId] = useState(null);
  const [toast, setToast] = useState("");

  useEffect(() => {
    saveStoredOrders(orders);
  }, [orders]);

  useEffect(() => {
    if (!selectedOrderId) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, [selectedOrderId]);

  const notify = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(""), 2500);
  };

  const handleStatusChange = (orderId, newStatus) => {
    setOrders((prev) =>
      prev.map((ord, index) => {
        const currentId = getOrderId(ord, index);
        return currentId === orderId ? { ...ord, status: newStatus } : ord;
      })
    );
    notify(`Order #${orderId} status "${newStatus}" update ho gaya.`);
  };

  const toggleExpand = (orderId, e) => {
    e?.stopPropagation();
    setExpandedId((prev) => (prev === orderId ? null : orderId));
  };

  const enrichedOrders = useMemo(() => {
    return orders.map((ord, idx) => {
      const ordId = getOrderId(ord, idx);
      const customer = getCustomerInfo(ord, idx);
      const items = getOrderItems(ord);
      const total = getOrderTotal(ord, items);
      const status = ord.status || "Pending";
      const totalUnits = items.reduce((acc, it) => acc + it.qty, 0);
      const paymentMethod =
        ord.paymentMethod ||
        ord.paymentMode ||
        ord.payment?.method ||
        "Pay at Store / UPI";
      const notes = ord.notes || ord.note || ord.remark || "";

      return {
        ord,
        idx,
        ordId,
        customer,
        items,
        total,
        status,
        totalUnits,
        paymentMethod,
        notes,
      };
    });
  }, [orders]);

  const stats = useMemo(() => {
    let activeCount = 0;
    let completedCount = 0;
    let revenue = 0;

    enrichedOrders.forEach(({ status, total }) => {
      if (status !== "Cancelled") {
        revenue += total;
      }
      if (status === "Delivered" || status === "Ready for Pickup") {
        completedCount += 1;
      } else if (status !== "Cancelled") {
        activeCount += 1;
      }
    });

    return {
      totalOrders: enrichedOrders.length,
      activeCount,
      completedCount,
      revenue,
    };
  }, [enrichedOrders]);

  const filteredOrders = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();

    return enrichedOrders.filter(({ ordId, customer, items, status }) => {
      const matchesStatus = statusFilter === "All" || status === statusFilter;
      if (!matchesStatus) return false;

      if (!q) return true;
      const itemMatch = items.some((it) => it.title.toLowerCase().includes(q));
      return (
        String(ordId).toLowerCase().includes(q) ||
        customer.name.toLowerCase().includes(q) ||
        customer.phone.toLowerCase().includes(q) ||
        itemMatch
      );
    });
  }, [enrichedOrders, statusFilter, searchQuery]);

  const activeOrder = useMemo(
    () =>
      enrichedOrders.find((entry) => entry.ordId === selectedOrderId) || null,
    [enrichedOrders, selectedOrderId]
  );

  return (
    <div className="space-y-5">
      {/* Page Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-black text-gray-900 tracking-tight">
            Orders Management
          </h1>
          <p className="text-xs sm:text-sm text-gray-500 mt-0.5">
            ZD Mobile &amp; Accessories — Order card par click karke poori detail
            dekhein aur status manage karein
          </p>
        </div>

        {toast && (
          <div className="inline-flex items-center gap-2 bg-emerald-600 text-white text-xs sm:text-sm font-bold px-4 py-2 rounded-xl shadow">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{toast}</span>
          </div>
        )}
      </div>

      {/* KPI Summary Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        <div className="bg-white rounded-2xl border border-gray-200 p-4 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-gray-500">
              Total Orders
            </span>
            <span className="w-8 h-8 rounded-lg bg-orange-50 text-orange-600 flex items-center justify-center">
              <ShoppingBag className="w-4 h-4" />
            </span>
          </div>
          <p className="text-xl sm:text-2xl font-black text-gray-900 tabular-nums mt-2">
            {stats.totalOrders}
          </p>
        </div>

        <div className="bg-white rounded-2xl border border-gray-200 p-4 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-gray-500">
              In Progress
            </span>
            <span className="w-8 h-8 rounded-lg bg-amber-50 text-amber-600 flex items-center justify-center">
              <Clock className="w-4 h-4" />
            </span>
          </div>
          <p className="text-xl sm:text-2xl font-black text-amber-600 tabular-nums mt-2">
            {stats.activeCount}
          </p>
        </div>

        <div className="bg-white rounded-2xl border border-gray-200 p-4 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-gray-500">
              Pickup / Delivered
            </span>
            <span className="w-8 h-8 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center">
              <CheckCircle2 className="w-4 h-4" />
            </span>
          </div>
          <p className="text-xl sm:text-2xl font-black text-emerald-600 tabular-nums mt-2">
            {stats.completedCount}
          </p>
        </div>

        <div className="bg-white rounded-2xl border border-gray-200 p-4 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-gray-500">
              Net Order Value
            </span>
            <span className="w-8 h-8 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center">
              <IndianRupee className="w-4 h-4" />
            </span>
          </div>
          <p className="text-xl sm:text-2xl font-black text-gray-900 tabular-nums mt-2">
            ₹{stats.revenue.toLocaleString("en-IN")}
          </p>
        </div>
      </div>

      {/* Main Orders Container */}
      <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-4 sm:p-6 space-y-5">
        {/* Filter & Search Bar */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 pb-4 border-b border-gray-100">
          <div>
            <h2 className="text-base sm:text-lg font-extrabold text-gray-900">
              Customer Orders ({filteredOrders.length})
            </h2>
            <p className="text-xs text-gray-500">
              Order ID, customer name, phone ya product se search karein
            </p>
          </div>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
            <div className="relative">
              <Search className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search order, customer, item..."
                className="w-full sm:w-64 h-9 pl-9 pr-3 border border-gray-300 rounded-xl text-xs sm:text-sm text-gray-900 placeholder:text-gray-400 outline-none focus:border-orange-500 focus:ring-2 focus:ring-orange-500/20 transition"
              />
            </div>

            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="h-9 border border-gray-300 rounded-xl px-3 text-xs sm:text-sm font-bold text-gray-800 bg-white outline-none focus:border-orange-500 focus:ring-2 focus:ring-orange-500/20 transition"
            >
              <option value="All">All Statuses</option>
              {ORDER_STATUSES.map((st) => (
                <option key={st} value={st}>
                  {st}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Orders List */}
        {filteredOrders.length === 0 ? (
          <div className="py-12 text-center space-y-1.5">
            <Package className="w-8 h-8 text-gray-300 mx-auto" />
            <p className="text-sm font-bold text-gray-700">
              Koi matching order nahi mila
            </p>
            <p className="text-xs text-gray-400">
              Search keyword ya status filter reset karke check karein.
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {filteredOrders.map(
              ({
                ord,
                ordId,
                customer,
                items,
                total,
                status,
                totalUnits,
                paymentMethod,
              }) => {
                const isExpanded = expandedId === ordId;

                return (
                  <div
                    key={ordId}
                    onClick={() => setSelectedOrderId(ordId)}
                    role="button"
                    tabIndex={0}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" || e.key === " ") {
                        e.preventDefault();
                        setSelectedOrderId(ordId);
                      }
                    }}
                    className="border border-gray-200 rounded-2xl bg-white hover:border-orange-300 hover:shadow-sm transition overflow-hidden cursor-pointer group"
                  >
                    {/* Top Order Header Row */}
                    <div className="p-4 sm:p-5 bg-gray-50/80 group-hover:bg-orange-50/30 border-b border-gray-100 flex flex-col lg:flex-row lg:items-center justify-between gap-4 transition">
                      <div className="space-y-1.5">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-sm sm:text-base font-black text-gray-900 group-hover:text-orange-600 transition">
                            Order #{ordId}
                          </span>
                          <span
                            className={`text-[11px] font-bold px-2.5 py-0.5 rounded-full border ${getStatusBadgeClass(
                              status
                            )}`}
                          >
                            {status}
                          </span>
                          <span className="text-xs text-gray-400 font-medium">
                            &bull; {formatOrderDate(ord)}
                          </span>
                        </div>

                        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-gray-600">
                          <span className="inline-flex items-center gap-1.5 font-bold text-gray-800">
                            <User className="w-3.5 h-3.5 text-gray-400" />
                            {customer.name}
                          </span>
                          <span className="inline-flex items-center gap-1.5">
                            <Phone className="w-3.5 h-3.5 text-gray-400" />
                            {customer.phone}
                          </span>
                          <span className="inline-flex items-center gap-1.5">
                            <MapPin className="w-3.5 h-3.5 text-gray-400" />
                            {customer.fullAddress}
                          </span>
                        </div>
                      </div>

                      {/* Right Controls: Total + Status Selector + Quick Expand */}
                      <div className="flex flex-wrap items-center justify-between lg:justify-end gap-3">
                        <div className="text-left lg:text-right">
                          <p className="text-[11px] font-bold uppercase tracking-wider text-gray-400">
                            Order Total ({totalUnits}{" "}
                            {totalUnits === 1 ? "unit" : "units"})
                          </p>
                          <p className="text-lg font-black text-gray-900 tabular-nums">
                            ₹{total.toLocaleString("en-IN")}
                          </p>
                        </div>

                        <div
                          onClick={(e) => e.stopPropagation()}
                          className="flex items-center gap-2"
                        >
                          <select
                            aria-label={`Change status for order ${ordId}`}
                            value={status}
                            onChange={(e) =>
                              handleStatusChange(ordId, e.target.value)
                            }
                            className="h-9 border border-gray-300 rounded-xl px-3 text-xs sm:text-sm font-bold text-gray-800 bg-white outline-none focus:border-orange-500 focus:ring-2 focus:ring-orange-500/20 transition cursor-pointer"
                          >
                            {ORDER_STATUSES.map((st) => (
                              <option key={st} value={st}>
                                {st}
                              </option>
                            ))}
                          </select>

                          <button
                            type="button"
                            onClick={(e) => toggleExpand(ordId, e)}
                            className="inline-flex items-center gap-1 h-9 px-3 rounded-xl border border-gray-300 bg-white hover:bg-gray-100 text-xs font-bold text-gray-700 transition cursor-pointer"
                          >
                            <span>{isExpanded ? "Less" : "Quick"}</span>
                            {isExpanded ? (
                              <ChevronUp className="w-3.5 h-3.5" />
                            ) : (
                              <ChevronDown className="w-3.5 h-3.5" />
                            )}
                          </button>
                        </div>
                      </div>
                    </div>

                    {/* Items Preview Strip */}
                    <div className="p-4 sm:px-5 space-y-2.5">
                      {items.map((item) => (
                        <div
                          key={item.id}
                          className="flex items-center justify-between gap-3 py-1.5 border-b border-gray-100 last:border-b-0"
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            <div className="w-11 h-11 rounded-lg bg-gray-50 border border-gray-200 overflow-hidden flex items-center justify-center shrink-0 p-1">
                              {item.image ? (
                                <img
                                  src={item.image}
                                  alt={item.title}
                                  className="w-full h-full object-contain"
                                />
                              ) : (
                                <Package className="w-4 h-4 text-gray-400" />
                              )}
                            </div>

                            <div className="min-w-0">
                              <p className="text-xs sm:text-sm font-bold text-gray-900 truncate">
                                {item.title}
                              </p>
                              <p className="text-[11px] text-gray-500">
                                Qty:{" "}
                                <span className="font-bold text-gray-700">
                                  {item.qty}
                                </span>
                                {item.variant ? ` • ${item.variant}` : ""}
                              </p>
                            </div>
                          </div>

                          <div className="text-right shrink-0">
                            <p className="text-xs sm:text-sm font-extrabold text-gray-900 tabular-nums">
                              ₹{(item.price * item.qty).toLocaleString("en-IN")}
                            </p>
                            {item.price > 0 && item.qty > 1 && (
                              <p className="text-[11px] text-gray-400 tabular-nums">
                                ₹{item.price.toLocaleString("en-IN")} each
                              </p>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>

                    {/* Inline Quick Metadata Strip */}
                    {isExpanded && (
                      <div
                        onClick={(e) => e.stopPropagation()}
                        className="px-4 sm:px-5 pb-4 pt-2 bg-gray-50/70 border-t border-gray-100 grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs cursor-default"
                      >
                        <div className="bg-white rounded-xl border border-gray-200 p-3">
                          <p className="font-bold text-gray-400 uppercase text-[10px] tracking-wider">
                            Payment &amp; Billing
                          </p>
                          <p className="font-bold text-gray-800 mt-1 inline-flex items-center gap-1.5">
                            <CreditCard className="w-3.5 h-3.5 text-orange-600" />
                            {paymentMethod}
                          </p>
                        </div>

                        <div className="bg-white rounded-xl border border-gray-200 p-3">
                          <p className="font-bold text-gray-400 uppercase text-[10px] tracking-wider">
                            Customer Contact
                          </p>
                          <p className="font-bold text-gray-800 mt-1">
                            {customer.name}
                          </p>
                          <p className="text-gray-500 mt-0.5">
                            {customer.phone}
                            {customer.email !== "Not provided"
                              ? ` • ${customer.email}`
                              : ""}
                          </p>
                        </div>

                        <div className="bg-white rounded-xl border border-gray-200 p-3">
                          <p className="font-bold text-gray-400 uppercase text-[10px] tracking-wider">
                            Pickup / Delivery Location
                          </p>
                          <p className="font-semibold text-gray-800 mt-1">
                            {customer.fullAddress}
                          </p>
                        </div>
                      </div>
                    )}
                  </div>
                );
              }
            )}
          </div>
        )}
      </div>

      {/* Fixed Centered Detail Modal (Scroll-Locked) */}
      {activeOrder && (
        <div
          onClick={() => setSelectedOrderId(null)}
          className="fixed inset-0 z-50 bg-black/60 backdrop-blur-[1px] flex items-center justify-center p-3 sm:p-6"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white w-full max-w-4xl max-h-[88vh] rounded-2xl border border-gray-200 shadow-2xl flex flex-col overflow-hidden"
          >
            {/* Modal Header */}
            <div className="px-5 sm:px-6 py-4 bg-slate-900 text-white flex items-center justify-between gap-3 shrink-0">
              <div className="flex flex-wrap items-center gap-2.5 min-w-0">
                <h3 className="text-base sm:text-lg font-black">
                  Order #{activeOrder.ordId}
                </h3>
                <span
                  className={`text-[11px] font-bold px-2.5 py-0.5 rounded-full border ${getStatusBadgeClass(
                    activeOrder.status
                  )}`}
                >
                  {activeOrder.status}
                </span>
                <span className="text-xs text-slate-300 inline-flex items-center gap-1">
                  <Calendar className="w-3.5 h-3.5 text-orange-400" />
                  {formatOrderDate(activeOrder.ord)}
                </span>
              </div>

              <button
                type="button"
                onClick={() => setSelectedOrderId(null)}
                className="p-1.5 rounded-lg text-slate-300 hover:text-white hover:bg-white/10 transition cursor-pointer"
                aria-label="Close order details"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Scrollable Detail Body */}
            <div className="p-5 sm:p-6 overflow-y-auto space-y-6 flex-1">
              {/* Customer, Delivery & Payment Cards */}
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 text-xs">
                <div className="p-4 rounded-xl border border-gray-200 bg-gray-50/60 space-y-2">
                  <p className="text-[10px] font-extrabold uppercase tracking-wider text-gray-400 border-b border-gray-200/80 pb-1.5">
                    Customer Details
                  </p>
                  <p className="text-sm font-black text-gray-900 flex items-center gap-1.5">
                    <User className="w-4 h-4 text-orange-600 shrink-0" />
                    <span>{activeOrder.customer.name}</span>
                  </p>
                  <p className="text-gray-700 font-medium flex items-center gap-1.5">
                    <Phone className="w-3.5 h-3.5 text-gray-400 shrink-0" />
                    <span>{activeOrder.customer.phone}</span>
                  </p>
                  <p className="text-gray-600 flex items-center gap-1.5 break-all">
                    <Mail className="w-3.5 h-3.5 text-gray-400 shrink-0" />
                    <span>{activeOrder.customer.email}</span>
                  </p>
                </div>

                <div className="p-4 rounded-xl border border-gray-200 bg-gray-50/60 space-y-2">
                  <p className="text-[10px] font-extrabold uppercase tracking-wider text-gray-400 border-b border-gray-200/80 pb-1.5">
                    Pickup / Delivery Address
                  </p>
                  <p className="font-semibold text-gray-800 leading-relaxed flex items-start gap-1.5">
                    <MapPin className="w-4 h-4 text-orange-600 shrink-0 mt-0.5" />
                    <span>{activeOrder.customer.fullAddress}</span>
                  </p>
                  {activeOrder.customer.slot && (
                    <p className="text-[11px] font-bold text-orange-700 bg-orange-50 border border-orange-200 rounded-lg px-2.5 py-1 inline-block">
                      Slot: {activeOrder.customer.slot}
                    </p>
                  )}
                </div>

                <div className="p-4 rounded-xl border border-gray-200 bg-gray-50/60 space-y-2">
                  <p className="text-[10px] font-extrabold uppercase tracking-wider text-gray-400 border-b border-gray-200/80 pb-1.5">
                    Payment &amp; Summary
                  </p>
                  <p className="font-bold text-gray-900 flex items-center gap-1.5">
                    <CreditCard className="w-4 h-4 text-emerald-600 shrink-0" />
                    <span>{activeOrder.paymentMethod}</span>
                  </p>
                  <p className="text-gray-600">
                    Line Items:{" "}
                    <strong className="text-gray-900">
                      {activeOrder.items.length}
                    </strong>
                  </p>
                  <p className="text-gray-600">
                    Total Units:{" "}
                    <strong className="text-gray-900">
                      {activeOrder.totalUnits}
                    </strong>
                  </p>
                </div>
              </div>

              {/* Additional Customer & Order Data */}
              {activeOrder.customer.extraFields.length > 0 && (
                <div className="rounded-xl border border-gray-200 bg-white p-4 space-y-3">
                  <div className="flex items-center gap-1.5">
                    <Info className="w-4 h-4 text-orange-600" />
                    <h4 className="text-xs font-black uppercase tracking-wider text-gray-800">
                      Complete Customer &amp; Order Information
                    </h4>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5 text-xs">
                    {activeOrder.customer.extraFields.map((field) => (
                      <div
                        key={field.label}
                        className="rounded-xl bg-gray-50 border border-gray-200/90 px-3 py-2"
                      >
                        <p className="text-[10px] font-extrabold uppercase tracking-wider text-gray-400">
                          {field.label}
                        </p>
                        <p className="font-bold text-gray-800 mt-0.5 break-words">
                          {field.value}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Ordered Items List */}
              <div className="space-y-2.5">
                <h4 className="text-xs font-black uppercase tracking-wider text-gray-800">
                  Ordered Items ({activeOrder.items.length})
                </h4>
                <div className="rounded-xl border border-gray-200 divide-y divide-gray-100 overflow-hidden">
                  {activeOrder.items.map((item) => (
                    <div
                      key={item.id}
                      className="p-3.5 sm:p-4 bg-white flex items-center justify-between gap-3"
                    >
                      <div className="flex items-center gap-3.5 min-w-0">
                        <div className="w-12 h-12 rounded-lg bg-gray-50 border border-gray-200 flex items-center justify-center p-1 shrink-0">
                          {item.image ? (
                            <img
                              src={item.image}
                              alt={item.title}
                              className="w-full h-full object-contain"
                            />
                          ) : (
                            <Package className="w-4 h-4 text-gray-400" />
                          )}
                        </div>
                        <div className="min-w-0">
                          <p className="text-xs sm:text-sm font-bold text-gray-900">
                            {item.title}
                          </p>
                          <p className="text-[11px] text-gray-500 mt-0.5">
                            Unit Price: ₹{item.price.toLocaleString("en-IN")}{" "}
                            &bull; Qty: <strong>{item.qty}</strong>
                            {item.variant ? ` • ${item.variant}` : ""}
                          </p>
                        </div>
                      </div>

                      <div className="text-right shrink-0">
                        <p className="text-sm font-black text-gray-900 tabular-nums">
                          ₹{(item.price * item.qty).toLocaleString("en-IN")}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {activeOrder.notes && (
                <div className="p-3.5 rounded-xl bg-amber-50/70 border border-amber-200 text-xs text-amber-900 flex items-start gap-2">
                  <FileText className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
                  <div>
                    <span className="font-bold">Order Note: </span>
                    <span>{activeOrder.notes}</span>
                  </div>
                </div>
              )}

              {/* Grand Total Bar */}
              <div className="rounded-xl bg-gray-50 border border-gray-200 p-4 flex items-center justify-between">
                <div>
                  <p className="text-xs font-bold text-gray-500">
                    Grand Total Amount
                  </p>
                  <p className="text-[11px] text-gray-400">
                    ZD Mobile &amp; Accessories, Gomtipur, Ahmedabad
                  </p>
                </div>
                <p className="text-xl sm:text-2xl font-black text-gray-900 tabular-nums">
                  ₹{activeOrder.total.toLocaleString("en-IN")}
                </p>
              </div>
            </div>

            {/* Modal Footer */}
            <div className="px-5 sm:px-6 py-3.5 border-t border-gray-200 bg-gray-50 flex flex-wrap items-center justify-between gap-3 shrink-0">
              <div className="flex items-center gap-2">
                <label
                  htmlFor="modal-order-status"
                  className="text-xs font-bold text-gray-700"
                >
                  Update Status:
                </label>
                <select
                  id="modal-order-status"
                  value={activeOrder.status}
                  onChange={(e) =>
                    handleStatusChange(activeOrder.ordId, e.target.value)
                  }
                  className="h-9 border border-gray-300 rounded-xl px-3 text-xs sm:text-sm font-bold text-gray-900 bg-white outline-none focus:border-orange-500 focus:ring-2 focus:ring-orange-500/20 transition cursor-pointer"
                >
                  {ORDER_STATUSES.map((st) => (
                    <option key={st} value={st}>
                      {st}
                    </option>
                  ))}
                </select>
              </div>

              <button
                type="button"
                onClick={() => setSelectedOrderId(null)}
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

export default Orders;