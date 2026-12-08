import React, { useState, useMemo } from "react";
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
} from "lucide-react";

const stepsByMode = {
  pickup: [
    "Order Confirmed",
    "Packed at Gomtipur",
    "Ready for Pickup",
    "Collected",
  ],
  delivery: [
    "Order Confirmed",
    "Packed at Gomtipur",
    "Out in Ahmedabad",
    "Delivered",
  ],
};

const Orders = ({ orders = [], onReorder, onCancelOrder }) => {
  const navigate = useNavigate();
  const [filterMode, setFilterMode] = useState("all"); // "all" | "pickup" | "delivery"
  const [searchTerm, setSearchTerm] = useState("");
  const [localCancelledIds, setLocalCancelledIds] = useState([]);

  const normalizedOrders = useMemo(() => {
    return orders.map((ord) =>
      localCancelledIds.includes(ord.id) ? { ...ord, status: "Cancelled" } : ord
    );
  }, [orders, localCancelledIds]);

  const totalSpent = useMemo(() => {
    return normalizedOrders
      .filter((o) => o.status !== "Cancelled")
      .reduce((acc, o) => acc + Number(o.total || 0), 0);
  }, [normalizedOrders]);

  const pickupCount = normalizedOrders.filter(
    (o) => o.fulfillmentMode === "pickup"
  ).length;
  const deliveryCount = normalizedOrders.filter(
    (o) => o.fulfillmentMode === "delivery"
  ).length;

  const filteredOrders = useMemo(() => {
    return normalizedOrders.filter((order) => {
      const modeMatch =
        filterMode === "all" || order.fulfillmentMode === filterMode;

      const q = searchTerm.trim().toLowerCase();
      if (!q) return modeMatch;

      const idMatch = String(order.id || "").toLowerCase().includes(q);
      const itemMatch = (order.items || []).some((item) =>
        String(item.title || "")
          .toLowerCase()
          .includes(q)
      );
      return modeMatch && (idMatch || itemMatch);
    });
  }, [normalizedOrders, filterMode, searchTerm]);

  const handleReorderClick = (items) => {
    if (onReorder) {
      onReorder(items);
    }
    navigate("/cart");
  };

  const handleCancel = (orderId) => {
    if (onCancelOrder) {
      onCancelOrder(orderId);
    } else {
      setLocalCancelledIds((prev) => [...prev, orderId]);
    }
  };

  if (!orders.length) {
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
            ZD Mobile &amp; Accessories (Gomtipur) se smartphone, cover ya
            charger order karo—yahan live status aur bill details dikhengi.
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
                Track Gomtipur store pickups, Ahmedabad deliveries &amp; repeat
                orders anytime
              </p>
            </div>

            {/* Search & Filter Controls */}
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
              <div className="relative sm:w-60">
                <Search className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  placeholder="Order ID ya product search..."
                  className="w-full pl-9 pr-3 py-2 text-xs sm:text-sm border border-gray-300 rounded-xl focus:outline-none focus:border-orange-500"
                />
              </div>

              <div className="flex items-center gap-1.5 bg-gray-100 p-1 rounded-xl">
                {[
                  { key: "all", label: `All (${normalizedOrders.length})` },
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
            </div>
          </div>

          {/* Quick Metrics */}
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 pt-1 border-t border-gray-100">
            <div className="bg-orange-50/60 border border-orange-100 rounded-xl p-3">
              <p className="text-[11px] font-bold text-gray-500 uppercase">
                Total Orders
              </p>
              <p className="text-lg sm:text-xl font-black text-gray-900 mt-0.5">
                {normalizedOrders.length}
              </p>
            </div>

            <div className="bg-orange-50/60 border border-orange-100 rounded-xl p-3">
              <p className="text-[11px] font-bold text-gray-500 uppercase">
                Active Spend
              </p>
              <p className="text-lg sm:text-xl font-black text-orange-600 mt-0.5">
                ₹{totalSpent.toLocaleString("en-IN")}
              </p>
            </div>

            <div className="col-span-2 sm:col-span-1 bg-[#131921] text-white rounded-xl p-3 flex items-center justify-between">
              <div>
                <p className="text-[11px] font-bold text-orange-300 uppercase">
                  Gomtipur Store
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
              Is search ya filter ke hisab se koi order nahi mila
            </p>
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
          </div>
        ) : (
          <div className="space-y-5">
            {filteredOrders.map((order) => {
              const isCancelled = order.status === "Cancelled";
              const mode =
                order.fulfillmentMode === "delivery" ? "delivery" : "pickup";
              const steps = stepsByMode[mode];
              const activeStepIndex = isCancelled ? -1 : 1; // Step 2 ("Packed at Gomtipur") active by default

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
                        <span className="font-black text-white">
                          ₹{Number(order.total || 0).toLocaleString("en-IN")}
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
                        const qty = Number(item.qty || 1);
                        const lineTotal = Number(item.price || 0) * qty;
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
                                {Number(item.price || 0).toLocaleString("en-IN")}{" "}
                                • Qty: <strong>{qty}</strong>
                              </p>
                            </div>

                            <div className="text-right shrink-0">
                              <span className="text-[10px] text-gray-400 block">
                                Subtotal
                              </span>
                              <span className="text-xs sm:text-sm font-black text-gray-900">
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
                              <span>Gomtipur Store Pickup</span>
                            </>
                          ) : (
                            <>
                              <Truck className="w-4 h-4 text-orange-600" />
                              <span>Ahmedabad Delivery</span>
                            </>
                          )}
                        </div>
                        <Clock className="w-3.5 h-3.5 text-orange-600" />
                      </div>

                      <div className="flex items-start gap-2">
                        <MapPin className="w-4 h-4 text-orange-600 shrink-0 mt-0.5" />
                        <span>{order.address}</span>
                      </div>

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

                      {order.couponDiscount > 0 && (
                        <div className="text-[11px] font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-lg px-2.5 py-1.5">
                          Coupon Saved: ₹
                          {Number(order.couponDiscount).toLocaleString("en-IN")}
                        </div>
                      )}

                      {order.orderNote && (
                        <p className="text-[11px] text-gray-600 bg-white/80 rounded-lg p-2 border border-orange-100">
                          <strong>Note:</strong> {order.orderNote}
                        </p>
                      )}

                      {!isCancelled && (
                        <div className="pt-1 print:hidden">
                          <button
                            type="button"
                            onClick={() => handleCancel(order.id)}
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
    </div>
  );
};

export default Orders;