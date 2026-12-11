import React, { useState, useMemo, useEffect, useCallback } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  Package,
  Store,
  Truck,
  RotateCcw,
  ShoppingBag,
  CheckCircle2,
  MapPin,
  CreditCard,
  Search,
  Printer,
  XCircle,
  Clock,
  ShieldCheck,
  RefreshCw,
  X,
  AlertTriangle,
} from "lucide-react";
import api from "../api/axios";

const CANCEL_REASONS = [
  "Ordered by mistake / duplicate order",
  "Found a better price elsewhere",
  "Delivery time is taking too long",
  "Changed my mind about the product",
  "Want to change delivery address or pincode",
  "Want to change payment method (UPI / COD / Card)",
  "Product specs / color / model not needed anymore",
  "Expected faster store pickup or delivery",
  "Other (Write your own reason)",
];

const OTHER_REASON_OPTION = "Other (Write your own reason)";

const toSafeNumber = (val, fallback = 0) => {
  const num = Number(val);
  return Number.isFinite(num) ? num : fallback;
};

const normalizeOrder = (raw, idx = 0) => {
  const id = String(raw?.id || raw?.orderNumber || raw?._id || `ord_${idx + 1}`);
  const dbId = raw?._id ? String(raw._id) : "";
  const mode = raw?.fulfillmentMode === "delivery" ? "delivery" : "pickup";
  const items = Array.isArray(raw?.items)
    ? raw.items.map((item, itemIdx) => ({
        ...item,
        _id: item?._id || item?.productId || `it_${itemIdx}`,
        title: item?.title || item?.name || "Store Item",
        brand: item?.brand || "ZD Mobile",
        image: item?.image || "",
        qty: Math.max(
          1,
          Math.floor(toSafeNumber(item?.qty ?? item?.quantity, 1) || 1)
        ),
        price: Math.max(0, toSafeNumber(item?.price ?? item?.sellingPrice, 0)),
      }))
    : [];

  const computedTotal = items.reduce((sum, it) => sum + it.price * it.qty, 0);
  const rawTotal = raw?.total ?? raw?.totalAmount ?? raw?.amount;
  const total = Math.max(
    0,
    toSafeNumber(
      rawTotal !== undefined && rawTotal !== null && rawTotal !== ""
        ? rawTotal
        : computedTotal,
      0
    )
  );

  return {
    ...raw,
    id,
    dbId,
    fulfillmentMode: mode,
    items,
    total,
    status: raw?.status || "Confirmed",
    cancelReason: raw?.cancelReason || raw?.cancellationReason || "",
    createdAt:
      raw?.createdAt ||
      (raw?.updatedAt ? new Date(raw.updatedAt).toLocaleString("en-IN") : "") ||
      new Date().toLocaleString("en-IN"),
  };
};

const getStepsByMode = (mode, order) => {
  if (mode === "pickup") {
    const branchLabel =
      order?.pickupBranchLabel || order?.pickupBranch || "ZD Store";
    return [
      "Order Confirmed",
      `Packed at ${branchLabel}`,
      "Ready for Pickup",
      "Collected",
    ];
  }

  const pinLabel = order?.pincode ? ` (${order.pincode})` : "";
  return [
    "Order Confirmed",
    "Packed & Dispatched",
    `All-India Transit${pinLabel}`,
    "Delivered",
  ];
};

const Orders = ({ orders = [], onReorder, onCancelOrder }) => {
  const navigate = useNavigate();
  const [backendOrders, setBackendOrders] = useState([]);
  const [hasFetchedBackend, setHasFetchedBackend] = useState(false);
  const [loading, setLoading] = useState(false);
  const [filterMode, setFilterMode] = useState("all"); // "all" | "pickup" | "delivery"
  const [searchTerm, setSearchTerm] = useState("");
  const [localCancellations, setLocalCancellations] = useState({}); // { [orderId]: reason }

  const [cancelTargetOrder, setCancelTargetOrder] = useState(null);
  const [selectedReason, setSelectedReason] = useState(CANCEL_REASONS[0]);
  const [customReason, setCustomReason] = useState("");
  const [reasonError, setReasonError] = useState("");
  const [submittingCancel, setSubmittingCancel] = useState(false);

  const fetchMyOrders = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await api.get("/orders/my");
      const list = Array.isArray(data?.orders)
        ? data.orders
        : Array.isArray(data)
        ? data
        : [];
      setBackendOrders(list.map((ord, idx) => normalizeOrder(ord, idx)));
      setHasFetchedBackend(true);
    } catch {
      setHasFetchedBackend(false);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchMyOrders();
  }, [fetchMyOrders]);

  useEffect(() => {
    if (!cancelTargetOrder) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, [cancelTargetOrder]);

  const mergedOrders = useMemo(() => {
    const propNormalized = (Array.isArray(orders) ? orders : []).map(
      (ord, idx) => normalizeOrder(ord, idx)
    );
    const sourceList = hasFetchedBackend ? backendOrders : propNormalized;
    const map = new Map();

    sourceList.forEach((ord) => {
      map.set(ord.id, ord);
    });

    return Array.from(map.values()).map((ord) => {
      const localReason =
        localCancellations[ord.id] ??
        (ord.dbId ? localCancellations[ord.dbId] : undefined);

      if (localReason !== undefined) {
        return {
          ...ord,
          status: "Cancelled",
          cancelReason: localReason || ord.cancelReason || "",
        };
      }
      return ord;
    });
  }, [orders, backendOrders, hasFetchedBackend, localCancellations]);

  const totalSpent = useMemo(() => {
    return mergedOrders
      .filter((o) => String(o.status || "").toLowerCase() !== "cancelled")
      .reduce((acc, o) => acc + Math.max(0, toSafeNumber(o.total, 0)), 0);
  }, [mergedOrders]);

  const pickupCount = mergedOrders.filter(
    (o) => o.fulfillmentMode === "pickup"
  ).length;
  const deliveryCount = mergedOrders.filter(
    (o) => o.fulfillmentMode === "delivery"
  ).length;

  const filteredOrders = useMemo(() => {
    return mergedOrders.filter((order) => {
      const modeMatch =
        filterMode === "all" || order.fulfillmentMode === filterMode;

      const q = searchTerm.trim().toLowerCase();
      if (!q) return modeMatch;

      const idMatch = String(order.id || "").toLowerCase().includes(q);
      const pinMatch = String(order.pincode || "").toLowerCase().includes(q);
      const itemMatch = (order.items || []).some((item) =>
        String(item.title || "")
          .toLowerCase()
          .includes(q)
      );
      return modeMatch && (idMatch || pinMatch || itemMatch);
    });
  }, [mergedOrders, filterMode, searchTerm]);

  const handleReorderClick = (items) => {
    if (onReorder) {
      onReorder(items);
    }
    navigate("/cart");
  };

  const openCancelModal = (order) => {
    setCancelTargetOrder(order);
    setSelectedReason(CANCEL_REASONS[0]);
    setCustomReason("");
    setReasonError("");
  };

  const closeCancelModal = () => {
    if (submittingCancel) return;
    setCancelTargetOrder(null);
    setReasonError("");
    setCustomReason("");
  };

  const handleConfirmCancel = async (e) => {
    e.preventDefault();
    if (!cancelTargetOrder) return;

    const finalReason =
      selectedReason === OTHER_REASON_OPTION
        ? customReason.trim()
        : selectedReason.trim();

    if (!finalReason) {
      setReasonError("Kripya cancellation reason select ya type karein.");
      return;
    }

    setSubmittingCancel(true);
    setReasonError("");

    const order = cancelTargetOrder;
    const orderId = order.id;
    const targetId = order.dbId || order.id;

    try {
      const { data } = await api.patch(`/orders/${targetId}/status`, {
        status: "Cancelled",
        cancelReason: finalReason,
      });

      const savedReason =
        data?.order?.cancelReason || data?.cancelReason || finalReason;

      setLocalCancellations((prev) => ({
        ...prev,
        [orderId]: savedReason,
        ...(order.dbId ? { [order.dbId]: savedReason } : {}),
      }));

      setBackendOrders((prev) =>
        prev.map((item) =>
          item.id === orderId || (order.dbId && item.dbId === order.dbId)
            ? { ...item, status: "Cancelled", cancelReason: savedReason }
            : item
        )
      );

      if (onCancelOrder) {
        onCancelOrder(orderId, savedReason);
      }

      setCancelTargetOrder(null);
      setCustomReason("");
    } catch (err) {
      setReasonError(
        err?.response?.data?.message ||
          "Order cancel update nahi ho paaya. Dobara try karein."
      );
    } finally {
      setSubmittingCancel(false);
    }
  };

  if (!mergedOrders.length && !loading) {
    return (
      <div className="bg-gray-100 min-h-screen py-14 px-4">
        <div className="max-w-md mx-auto bg-white rounded-2xl border border-gray-200 p-8 text-center space-y-4 shadow-xs">
          <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-orange-500 to-orange-600 text-white flex items-center justify-center mx-auto shadow-md">
            <ShoppingBag className="w-8 h-8" />
          </div>
          <h1 className="text-xl font-black text-gray-900">
            Abhi Tak Koi Order Nahi Hai
          </h1>
          <p className="text-xs sm:text-sm text-gray-500 leading-relaxed">
            ZD Mobile &amp; Accessories se smartphone, cover ya charger order
            karo—yahan live status, All-India delivery tracking aur bill
            details dikhengi.
          </p>
          <Link
            to="/shop"
            className="inline-flex items-center gap-2 bg-orange-500 hover:bg-orange-600 text-white text-xs sm:text-sm font-bold px-6 py-3 rounded-xl shadow-sm transition"
          >
            Start Shopping →
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-gray-100 min-h-screen py-6 sm:py-8">
      <div className="max-w-[1320px] mx-auto px-3 sm:px-6 lg:px-8 space-y-6">
        {/* Top Hero Header + Summary Strip */}
        <div className="bg-white rounded-2xl border border-gray-200 p-4 sm:p-6 shadow-xs space-y-5">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div>
              <span className="inline-block text-[11px] font-extrabold uppercase tracking-wider text-orange-600 bg-orange-50 border border-orange-200 px-2.5 py-0.5 rounded-full">
                ZD Mobile Customer Hub
              </span>
              <h1 className="text-xl sm:text-3xl font-black text-gray-900 mt-1.5">
                Your <span className="text-orange-600">Orders</span>
              </h1>
              <p className="text-xs sm:text-sm text-gray-500">
                Track store pickups, All-India deliveries &amp; repeat orders
                anytime
              </p>
            </div>

            {/* Search & Filter Controls */}
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
              <div className="relative sm:w-64">
                <Search className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  placeholder="Order ID, pincode ya product..."
                  className="w-full pl-9 pr-3 py-2 text-xs sm:text-sm border border-gray-300 rounded-xl focus:outline-none focus:border-orange-500"
                />
              </div>

              <div className="flex items-center gap-1.5 bg-gray-100 p-1 rounded-xl">
                {[
                  { key: "all", label: `All (${mergedOrders.length})` },
                  { key: "pickup", label: `Pickup (${pickupCount})` },
                  { key: "delivery", label: `Delivery (${deliveryCount})` },
                ].map((tab) => (
                  <button
                    key={tab.key}
                    type="button"
                    onClick={() => setFilterMode(tab.key)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer ${
                      filterMode === tab.key
                        ? "bg-orange-500 text-white shadow-xs"
                        : "text-gray-700 hover:bg-white"
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>

              <button
                type="button"
                onClick={fetchMyOrders}
                disabled={loading}
                className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl border border-gray-300 bg-white hover:bg-gray-50 text-xs font-bold text-gray-700 transition cursor-pointer"
                title="Refresh Orders"
              >
                <RefreshCw
                  className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`}
                />
                <span>Refresh</span>
              </button>
            </div>
          </div>

          {/* Quick Metrics */}
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 pt-1 border-t border-gray-100">
            <div className="bg-orange-50/60 border border-orange-100 rounded-xl p-3">
              <p className="text-[11px] font-bold text-gray-500 uppercase">
                Total Orders
              </p>
              <p className="text-lg sm:text-xl font-black text-gray-900 tabular-nums mt-0.5">
                {mergedOrders.length}
              </p>
            </div>

            <div className="bg-orange-50/60 border border-orange-100 rounded-xl p-3">
              <p className="text-[11px] font-bold text-gray-500 uppercase">
                Active Spend
              </p>
              <p className="text-lg sm:text-xl font-black text-orange-600 tabular-nums mt-0.5">
                ₹{totalSpent.toLocaleString("en-IN")}
              </p>
            </div>

            <div className="col-span-2 sm:col-span-1 bg-[#131921] text-white rounded-xl p-3 flex items-center justify-between">
              <div>
                <p className="text-[11px] font-bold text-orange-300 uppercase">
                  All-India Fulfillment
                </p>
                <p className="text-xs sm:text-sm font-bold mt-0.5">
                  GST Bill &amp; Warranty Assured
                </p>
              </div>
              <ShieldCheck className="w-6 h-6 text-orange-400 shrink-0" />
            </div>
          </div>
        </div>

        {/* Orders List */}
        {filteredOrders.length === 0 ? (
          <div className="bg-white rounded-2xl border border-gray-200 p-10 text-center space-y-2">
            <p className="text-sm font-bold text-gray-800">
              {loading
                ? "Orders load ho rahe hain..."
                : "Is search ya filter ke hisab se koi order nahi mila"}
            </p>
            {!loading && (
              <button
                type="button"
                onClick={() => {
                  setFilterMode("all");
                  setSearchTerm("");
                }}
                className="text-xs font-bold text-orange-600 hover:underline cursor-pointer"
              >
                Reset Filters
              </button>
            )}
          </div>
        ) : (
          <div className="space-y-5">
            {filteredOrders.map((order) => {
              const isCancelled =
                String(order.status || "").toLowerCase() === "cancelled";
              const mode =
                order.fulfillmentMode === "delivery" ? "delivery" : "pickup";
              const steps = getStepsByMode(mode, order);
              const activeStepIndex = isCancelled ? -1 : 1;

              return (
                <div
                  key={order.id}
                  className="bg-white rounded-2xl border border-gray-200 shadow-xs overflow-hidden hover:border-orange-300 transition"
                >
                  {/* Top Bar */}
                  <div className="bg-gradient-to-r from-[#131921] via-[#232F3E] to-[#131921] text-white px-4 sm:px-6 py-3.5 flex flex-wrap items-center justify-between gap-3">
                    <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-xs sm:text-sm">
                      <div>
                        <span className="text-[10px] uppercase tracking-wider text-gray-400 block">
                          Order ID
                        </span>
                        <span className="font-black text-orange-400">
                          {order.id}
                        </span>
                      </div>

                      <div>
                        <span className="text-[10px] uppercase tracking-wider text-gray-400 block">
                          Order Date
                        </span>
                        <span className="font-semibold text-gray-200">
                          {order.createdAt}
                        </span>
                      </div>

                      <div>
                        <span className="text-[10px] uppercase tracking-wider text-gray-400 block">
                          Total Paid
                        </span>
                        <span className="font-black text-white tabular-nums">
                          ₹
                          {Math.max(
                            0,
                            toSafeNumber(order.total, 0)
                          ).toLocaleString("en-IN")}
                        </span>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      {isCancelled ? (
                        <span className="inline-flex items-center gap-1 bg-red-500/20 text-red-300 border border-red-400/40 text-xs font-extrabold px-3 py-1 rounded-full">
                          <XCircle className="w-3.5 h-3.5" />
                          Cancelled
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 bg-emerald-500/20 text-emerald-300 border border-emerald-400/40 text-xs font-extrabold px-3 py-1 rounded-full">
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          {order.status || "Confirmed"}
                        </span>
                      )}

                      <button
                        type="button"
                        onClick={() => window.print()}
                        className="inline-flex items-center gap-1 bg-white/10 hover:bg-white/20 text-white text-xs font-semibold px-3 py-1.5 rounded-lg transition cursor-pointer print:hidden"
                        title="Print Order Receipt"
                      >
                        <Printer className="w-3.5 h-3.5" />
                        Bill
                      </button>

                      <button
                        type="button"
                        onClick={() => handleReorderClick(order.items)}
                        className="inline-flex items-center gap-1.5 bg-orange-500 hover:bg-orange-600 text-white text-xs font-bold px-3.5 py-1.5 rounded-lg transition cursor-pointer print:hidden"
                      >
                        <RotateCcw className="w-3.5 h-3.5" />
                        Reorder
                      </button>
                    </div>
                  </div>

                  {/* Step Progress Bar */}
                  {!isCancelled && (
                    <div className="px-4 sm:px-6 pt-4 pb-2 bg-orange-50/40 border-b border-gray-100">
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                        {steps.map((label, idx) => {
                          const done = idx <= activeStepIndex;
                          return (
                            <div
                              key={label}
                              className={`rounded-xl border px-3 py-2 text-xs transition ${
                                done
                                  ? "bg-white border-orange-300 text-gray-900 shadow-2xs"
                                  : "bg-gray-50 border-gray-200 text-gray-400"
                              }`}
                            >
                              <div className="flex items-center justify-between">
                                <span
                                  className={`text-[10px] font-extrabold uppercase ${
                                    done ? "text-orange-600" : "text-gray-400"
                                  }`}
                                >
                                  Step {idx + 1}
                                </span>
                                {done && (
                                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                                )}
                              </div>
                              <p className="font-bold text-xs mt-0.5 truncate">
                                {label}
                              </p>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {/* Body: Items + Address/Payment Card */}
                  <div className="p-4 sm:p-6 grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
                    <div className="lg:col-span-8 space-y-3">
                      {(order.items || []).map((item, idx) => {
                        const qty = Math.max(
                          1,
                          Math.floor(toSafeNumber(item.qty, 1) || 1)
                        );
                        const unitPrice = Math.max(
                          0,
                          toSafeNumber(item.price, 0)
                        );
                        const lineTotal = unitPrice * qty;
                        return (
                          <div
                            key={`${order.id}-${item._id || idx}`}
                            className="flex items-center gap-3.5 border border-gray-200/80 rounded-xl p-3 bg-gray-50/60 hover:bg-white transition"
                          >
                            <Link
                              to={`/product/${item._id}`}
                              className="w-16 h-16 sm:w-20 sm:h-20 bg-white rounded-xl p-1.5 border border-gray-200 flex items-center justify-center shrink-0"
                            >
                              <img
                                src={item.image}
                                alt={item.title}
                                className="w-full h-full object-contain"
                              />
                            </Link>

                            <div className="min-w-0 flex-1">
                              <span className="text-[10px] font-extrabold uppercase text-orange-600">
                                {item.brand || "ZD Mobile"}
                              </span>
                              <Link
                                to={`/product/${item._id}`}
                                className="block text-xs sm:text-sm font-extrabold text-gray-900 hover:text-orange-600 truncate"
                              >
                                {item.title}
                              </Link>
                              <p className="text-[11px] text-gray-500 mt-0.5">
                                Unit Price: ₹
                                {unitPrice.toLocaleString("en-IN")} &bull; Qty:{" "}
                                <strong>{qty}</strong>
                              </p>
                            </div>

                            <div className="text-right shrink-0">
                              <span className="text-[10px] text-gray-400 block">
                                Subtotal
                              </span>
                              <span className="text-xs sm:text-sm font-black text-gray-900 tabular-nums">
                                ₹{lineTotal.toLocaleString("en-IN")}
                              </span>
                            </div>
                          </div>
                        );
                      })}
                    </div>

                    {/* Right Info Box */}
                    <div className="lg:col-span-4 bg-orange-50/50 border border-orange-200/70 rounded-xl p-4 space-y-3 text-xs text-gray-700">
                      <div className="flex items-center justify-between border-b border-orange-200/60 pb-2">
                        <div className="flex items-center gap-2 font-extrabold text-gray-900">
                          {mode === "pickup" ? (
                            <>
                              <Store className="w-4 h-4 text-orange-600" />
                              <span>
                                {order.pickupBranchLabel || "Store Pickup"}
                              </span>
                            </>
                          ) : (
                            <>
                              <Truck className="w-4 h-4 text-orange-600" />
                              <span>All-India Delivery</span>
                            </>
                          )}
                        </div>
                        <Clock className="w-3.5 h-3.5 text-orange-600" />
                      </div>

                      <div className="flex items-start gap-2">
                        <MapPin className="w-4 h-4 text-orange-600 shrink-0 mt-0.5" />
                        <span>
                          {order.address}
                          {order.pincode &&
                          !String(order.address || "").includes(order.pincode)
                            ? ` (PIN: ${order.pincode})`
                            : ""}
                        </span>
                      </div>

                      {order.estimatedDelivery && !isCancelled && (
                        <div className="text-[11px] font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-lg px-2.5 py-1.5">
                          Estimated: {order.estimatedDelivery}
                        </div>
                      )}

                      <div className="flex items-center gap-2">
                        <Package className="w-4 h-4 text-orange-600 shrink-0" />
                        <span>
                          <strong>{order.customerName}</strong> (
                          {order.customerPhone})
                        </span>
                      </div>

                      <div className="flex items-center gap-2">
                        <CreditCard className="w-4 h-4 text-orange-600 shrink-0" />
                        <span>{order.paymentMethod}</span>
                      </div>

                      {toSafeNumber(order.couponDiscount, 0) > 0 && (
                        <div className="text-[11px] font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-lg px-2.5 py-1.5">
                          Coupon Saved: ₹
                          {toSafeNumber(order.couponDiscount, 0).toLocaleString(
                            "en-IN"
                          )}
                        </div>
                      )}

                      {order.orderNote && (
                        <p className="text-[11px] text-gray-600 bg-white/80 rounded-lg p-2 border border-orange-100">
                          <strong>Note:</strong> {order.orderNote}
                        </p>
                      )}

                      {isCancelled && order.cancelReason && (
                        <div className="text-[11px] text-red-800 bg-red-50 border border-red-200 rounded-lg p-2.5">
                          <strong className="block text-[10px] uppercase tracking-wider text-red-600">
                            Cancellation Reason
                          </strong>
                          <span>{order.cancelReason}</span>
                        </div>
                      )}

                      {!isCancelled && (
                        <div className="pt-1 print:hidden">
                          <button
                            type="button"
                            onClick={() => openCancelModal(order)}
                            className="w-full py-2 rounded-lg border border-red-200 text-red-600 hover:bg-red-50 text-xs font-bold transition cursor-pointer"
                          >
                            Cancel Order
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Flipkart-Style Cancel Order Reason Modal */}
      {cancelTargetOrder && (
        <div
          onClick={closeCancelModal}
          className="fixed inset-0 z-50 bg-black/60 backdrop-blur-[1px] flex items-center justify-center p-3 sm:p-5"
        >
          <form
            onSubmit={handleConfirmCancel}
            onClick={(e) => e.stopPropagation()}
            className="bg-white w-full max-w-lg max-h-[90vh] rounded-2xl border border-gray-200 shadow-2xl flex flex-col overflow-hidden"
          >
            {/* Modal Header */}
            <div className="px-5 py-4 bg-slate-900 text-white flex items-center justify-between gap-3 shrink-0">
              <div>
                <h2 className="text-sm sm:text-base font-black">
                  Cancel Order #{cancelTargetOrder.id}
                </h2>
                <p className="text-[11px] text-slate-300 mt-0.5">
                  Kripya order cancel karne ka ek reason chunein
                </p>
              </div>
              <button
                type="button"
                onClick={closeCancelModal}
                disabled={submittingCancel}
                className="p-1.5 rounded-lg text-slate-300 hover:text-white hover:bg-white/10 transition cursor-pointer"
                aria-label="Close cancel modal"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Scrollable Reasons Body */}
            <div className="p-4 sm:p-5 overflow-y-auto space-y-2.5 flex-1">
              <div className="space-y-2">
                {CANCEL_REASONS.map((reason) => {
                  const active = selectedReason === reason;
                  return (
                    <label
                      key={reason}
                      className={`flex items-start gap-3 p-3 rounded-xl border text-xs sm:text-sm cursor-pointer transition ${
                        active
                          ? "border-orange-500 bg-orange-50/70 text-gray-900 font-bold"
                          : "border-gray-200 hover:border-gray-300 bg-white text-gray-700 font-medium"
                      }`}
                    >
                      <input
                        type="radio"
                        name="cancelReason"
                        value={reason}
                        checked={active}
                        onChange={() => {
                          setSelectedReason(reason);
                          setReasonError("");
                        }}
                        className="mt-0.5 accent-orange-600 cursor-pointer"
                      />
                      <span className="leading-snug">{reason}</span>
                    </label>
                  );
                })}
              </div>

              {selectedReason === OTHER_REASON_OPTION && (
                <div className="pt-1 space-y-1.5">
                  <label
                    htmlFor="custom-cancel-reason"
                    className="block text-xs font-bold text-gray-800"
                  >
                    Apna reason likhein
                  </label>
                  <textarea
                    id="custom-cancel-reason"
                    rows={3}
                    maxLength={300}
                    value={customReason}
                    onChange={(e) => {
                      setCustomReason(e.target.value);
                      setReasonError("");
                    }}
                    placeholder="Jaise: Ghar par koi receive karne ke liye nahi hoga / model change karna hai..."
                    className="w-full rounded-xl border border-gray-300 px-3 py-2 text-xs sm:text-sm text-gray-900 placeholder:text-gray-400 outline-none focus:border-orange-500 focus:ring-2 focus:ring-orange-500/20"
                  />
                </div>
              )}

              {reasonError && (
                <div className="flex items-center gap-2 text-xs font-bold text-red-700 bg-red-50 border border-red-200 rounded-xl px-3 py-2">
                  <AlertTriangle className="w-4 h-4 shrink-0" />
                  <span>{reasonError}</span>
                </div>
              )}
            </div>

            {/* Modal Footer */}
            <div className="px-5 py-3.5 bg-gray-50 border-t border-gray-200 flex items-center justify-end gap-2.5 shrink-0">
              <button
                type="button"
                onClick={closeCancelModal}
                disabled={submittingCancel}
                className="px-4 py-2 rounded-xl border border-gray-300 bg-white hover:bg-gray-100 text-xs sm:text-sm font-bold text-gray-700 transition cursor-pointer"
              >
                Keep Order
              </button>

              <button
                type="submit"
                disabled={submittingCancel}
                className="px-4 py-2 rounded-xl bg-red-600 hover:bg-red-700 disabled:opacity-60 text-white text-xs sm:text-sm font-bold transition cursor-pointer"
              >
                {submittingCancel ? "Cancelling..." : "Confirm Cancellation"}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};

export default Orders;