import React, { useState } from "react";
import { Link } from "react-router-dom";
import {
  Trash2,
  Plus,
  Minus,
  ShoppingBag,
  Store,
  Truck,
  ShieldCheck,
  CheckCircle2,
  ArrowRight,
  Tag,
  Bookmark,
  Clock,
  BadgePercent,
  ShoppingCart,
  CreditCard,
  Smartphone,
  Banknote,
  Building2,
  Receipt,
} from "lucide-react";
import { mockProducts } from "../data/mockProducts";

const PAYMENT_OPTIONS = [
  {
    id: "UPI (GPay / PhonePe / Paytm)",
    title: "UPI Apps (GPay, PhonePe, Paytm, BHIM)",
    subtitle: "Instant UPI payment ya QR scan at store/delivery",
    icon: Smartphone,
    needsUpiInput: true,
  },
  {
    id: "Cash on Delivery / Pickup",
    title: "Pay on Delivery / Store Pickup",
    subtitle: "Cash ya UPI scan jab order haath mein mile",
    icon: Banknote,
    needsUpiInput: false,
  },
  {
    id: "Credit / Debit Card",
    title: "Credit or Debit Card",
    subtitle: "Visa, Mastercard, RuPay • Card swipe / online payment",
    icon: CreditCard,
    needsUpiInput: false,
  },
  {
    id: "Net Banking",
    title: "Net Banking",
    subtitle: "Major Indian banks supported for direct transfer",
    icon: Building2,
    needsUpiInput: false,
  },
];

const Cart = ({
  cart = [],
  onUpdateQty,
  onRemoveItem,
  onClearCart,
  onAddToCart,
  onPlaceOrder,
}) => {
  const [fulfillmentMode, setFulfillmentMode] = useState("pickup");
  const [pickupSlot, setPickupSlot] = useState("Within 1 Hour (Express)");
  const [customerName, setCustomerName] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  const [customerEmail, setCustomerEmail] = useState("");
  const [address, setAddress] = useState("");
  const [orderNote, setOrderNote] = useState("");
  const [paymentMethod, setPaymentMethod] = useState(PAYMENT_OPTIONS[0].id);
  const [upiId, setUpiId] = useState("");
  const [couponInput, setCouponInput] = useState("");
  const [couponDiscount, setCouponDiscount] = useState(0);
  const [couponMessage, setCouponMessage] = useState("");
  const [savedItems, setSavedItems] = useState([]);
  const [addedId, setAddedId] = useState(null);
  const [orderSuccess, setOrderSuccess] = useState(null);
  const [errorMsg, setErrorMsg] = useState("");

  const totalItems = cart.reduce((sum, item) => sum + Number(item.qty || 1), 0);
  const subtotal = cart.reduce(
    (sum, item) => sum + Number(item.price || 0) * Number(item.qty || 1),
    0
  );
  const mrpTotal = cart.reduce(
    (sum, item) =>
      sum +
      Number(item.mrp && item.mrp > item.price ? item.mrp : item.price || 0) *
        Number(item.qty || 1),
    0
  );

  const itemDiscount = Math.max(0, mrpTotal - subtotal);
  const totalSavings = itemDiscount + couponDiscount;
  const remainingFreeDelivery = Math.max(0, 999 - subtotal);
  const deliveryProgress = Math.min(100, Math.round((subtotal / 999) * 100));
  const deliveryFee =
    fulfillmentMode === "pickup" ? 0 : subtotal >= 999 ? 0 : 49;
  const grandTotal = Math.max(0, subtotal - couponDiscount + deliveryFee);

  const selectedPaymentMeta =
    PAYMENT_OPTIONS.find((opt) => opt.id === paymentMethod) ||
    PAYMENT_OPTIONS[0];

  const quickAddons = mockProducts
    .filter((p) => !cart.some((c) => c._id === p._id))
    .slice(0, 4);

  const applyCoupon = (codeOverride) => {
    const code = (codeOverride || couponInput).trim().toUpperCase();
    setCouponInput(code);

    if (code === "ZD100" && subtotal >= 499) {
      setCouponDiscount(100);
      setCouponMessage("ZD100 applied • ₹100 off");
    } else if (code === "GOMTIPUR50" && subtotal >= 299) {
      setCouponDiscount(50);
      setCouponMessage("GOMTIPUR50 applied • ₹50 off");
    } else {
      setCouponDiscount(0);
      setCouponMessage("Use ZD100 (₹499+) or GOMTIPUR50 (₹299+)");
    }
  };

  const handleQuickAdd = (product) => {
    if (!onAddToCart) return;
    onAddToCart(product, 1);
    setAddedId(product._id);
    setTimeout(() => setAddedId(null), 1500);
  };

  const handleSaveLater = (item) => {
    setSavedItems((prev) =>
      prev.some((s) => s._id === item._id) ? prev : [item, ...prev]
    );
    onRemoveItem && onRemoveItem(item._id);
  };

  const handleMoveToCart = (item) => {
    setSavedItems((prev) => prev.filter((s) => s._id !== item._id));
    onAddToCart && onAddToCart(item, 1);
  };

  const handleCheckout = (e) => {
    e.preventDefault();
    setErrorMsg("");

    if (!customerName.trim() || !customerPhone.trim()) {
      setErrorMsg("Naam aur mobile number zaroori hai.");
      return;
    }
    if (fulfillmentMode === "delivery" && !address.trim()) {
      setErrorMsg("Ahmedabad delivery ke liye address daalo.");
      return;
    }

    const order = {
      id: "ZD-" + Math.floor(100000 + Math.random() * 900000),
      createdAt: new Date().toLocaleString("en-IN"),
      items: cart,
      totalItems,
      fulfillmentMode,
      pickupSlot: fulfillmentMode === "pickup" ? pickupSlot : "",
      customerName: customerName.trim(),
      customerPhone: customerPhone.trim(),
      customerEmail: customerEmail.trim(),
      address:
        fulfillmentMode === "pickup"
          ? `ZD Mobile Store, Gomtipur (${pickupSlot})`
          : address.trim(),
      orderNote: orderNote.trim(),
      paymentMethod,
      upiId: selectedPaymentMeta.needsUpiInput ? upiId.trim() : "",
      mrpTotal,
      itemDiscount,
      subtotal,
      couponDiscount,
      totalSavings,
      deliveryFee,
      total: grandTotal,
      status: "Confirmed",
    };

    onPlaceOrder && onPlaceOrder(order);
    onClearCart && onClearCart();
    setOrderSuccess(order);
  };

  if (orderSuccess) {
    return (
      <div className="bg-gray-100 min-h-screen py-10 px-4">
        <div className="max-w-lg mx-auto bg-white rounded-xl border border-gray-200 p-6 sm:p-8 text-center space-y-4 shadow-sm">
          <CheckCircle2 className="w-12 h-12 text-emerald-600 mx-auto" />
          <h1 className="text-xl font-black text-gray-900">
            Order Confirmed ({orderSuccess.id})
          </h1>
          <p className="text-xs sm:text-sm text-gray-600">
            {orderSuccess.address} &bull; Payment:{" "}
            <strong className="text-gray-900">
              {orderSuccess.paymentMethod}
            </strong>{" "}
            &bull; Total:{" "}
            <strong className="text-orange-600">
              ₹{Number(orderSuccess.total).toLocaleString("en-IN")}
            </strong>
          </p>
          <div className="flex justify-center gap-3 pt-2">
            <Link
              to="/orders"
              className="bg-[#131921] text-white text-xs sm:text-sm font-bold px-5 py-2.5 rounded-lg"
            >
              My Orders
            </Link>
            <Link
              to="/shop"
              className="bg-orange-500 hover:bg-orange-600 text-white text-xs sm:text-sm font-bold px-5 py-2.5 rounded-lg"
            >
              Shop More
            </Link>
          </div>
        </div>
      </div>
    );
  }

  if (!cart.length) {
    return (
      <div className="bg-gray-100 min-h-screen py-14 px-4">
        <div className="max-w-md mx-auto bg-white rounded-xl border border-gray-200 p-8 text-center space-y-4 shadow-sm">
          <ShoppingBag className="w-10 h-10 text-orange-500 mx-auto" />
          <h1 className="text-xl font-black text-gray-900">Cart Khali Hai</h1>
          <Link
            to="/shop"
            className="inline-flex items-center gap-2 bg-orange-500 hover:bg-orange-600 text-white text-xs sm:text-sm font-bold px-6 py-3 rounded-lg"
          >
            Explore Store <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-gray-100 min-h-screen py-6 sm:py-8">
      <div className="max-w-[1440px] mx-auto px-3 sm:px-6 lg:px-8 space-y-6">
        {/* Header + Delivery Bar */}
        <div className="bg-white rounded-xl border border-gray-200 p-4 sm:p-5 space-y-3 shadow-xs">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <h1 className="text-xl sm:text-2xl font-black text-gray-900">
                Shopping <span className="text-orange-600">Cart</span>
              </h1>
              {totalSavings > 0 && (
                <span className="inline-flex items-center gap-1 bg-emerald-50 text-emerald-700 border border-emerald-200 text-xs font-bold px-2.5 py-0.5 rounded-full">
                  <BadgePercent className="w-3.5 h-3.5" />
                  Saved ₹{totalSavings.toLocaleString("en-IN")}
                </span>
              )}
            </div>

            <div className="flex items-center gap-3 text-xs">
              <span className="text-gray-500">{totalItems} items</span>
              <button
                type="button"
                onClick={onClearCart}
                className="font-semibold text-red-600 hover:underline cursor-pointer"
              >
                Clear Cart
              </button>
            </div>
          </div>

          {fulfillmentMode === "delivery" && (
            <div className="space-y-1">
              <p className="text-xs font-semibold text-gray-700">
                {remainingFreeDelivery > 0 ? (
                  <>
                    <span className="text-orange-600 font-bold">
                      ₹{remainingFreeDelivery}
                    </span>{" "}
                    more for FREE Ahmedabad delivery
                  </>
                ) : (
                  <span className="text-emerald-700 font-bold">
                    FREE Ahmedabad Delivery unlocked!
                  </span>
                )}
              </p>
              <div className="w-full h-1.5 bg-orange-100 rounded-full overflow-hidden">
                <div
                  className="h-full bg-orange-500 transition-all"
                  style={{ width: `${deliveryProgress}%` }}
                />
              </div>
            </div>
          )}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left Column: Items + Quick Add-ons + Saved */}
          <div className="lg:col-span-7 xl:col-span-8 space-y-4">
            {cart.map((item) => {
              const qty = Number(item.qty || 1);
              return (
                <div
                  key={item._id}
                  className="bg-white rounded-xl border border-gray-200 p-4 flex flex-col sm:flex-row gap-4 sm:items-center shadow-xs"
                >
                  <Link
                    to={`/product/${item._id}`}
                    className="w-20 h-20 rounded-lg bg-gray-50 border border-gray-100 p-2 shrink-0 flex items-center justify-center self-center sm:self-auto"
                  >
                    <img
                      src={item.image}
                      alt={item.title}
                      className="w-full h-full object-contain"
                    />
                  </Link>

                  <div className="flex-1 min-w-0">
                    <span className="text-[11px] font-bold text-orange-600 uppercase">
                      {item.brand || "ZD Mobile"}
                    </span>
                    <Link
                      to={`/product/${item._id}`}
                      className="block text-sm sm:text-base font-extrabold text-gray-900 hover:text-orange-600 truncate"
                    >
                      {item.title}
                    </Link>

                    <div className="flex items-baseline gap-2 mt-1">
                      <span className="text-base font-black text-gray-900">
                        ₹{Number(item.price).toLocaleString("en-IN")}
                      </span>
                      {item.mrp > item.price && (
                        <span className="text-xs text-gray-400 line-through">
                          ₹{Number(item.mrp).toLocaleString("en-IN")}
                        </span>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-3 mt-3 pt-2.5 border-t border-gray-100">
                      <div className="inline-flex items-center border border-gray-300 rounded-lg">
                        <button
                          type="button"
                          onClick={() =>
                            onUpdateQty && onUpdateQty(item._id, qty - 1)
                          }
                          className="p-1.5 hover:bg-gray-100 cursor-pointer"
                        >
                          <Minus className="w-3.5 h-3.5" />
                        </button>
                        <span className="px-3 text-xs font-bold">{qty}</span>
                        <button
                          type="button"
                          onClick={() =>
                            onUpdateQty && onUpdateQty(item._id, qty + 1)
                          }
                          className="p-1.5 hover:bg-gray-100 cursor-pointer"
                        >
                          <Plus className="w-3.5 h-3.5" />
                        </button>
                      </div>

                      <div className="flex items-center gap-4 text-xs font-semibold">
                        <button
                          type="button"
                          onClick={() => handleSaveLater(item)}
                          className="inline-flex items-center gap-1 text-gray-600 hover:text-orange-600 cursor-pointer"
                        >
                          <Bookmark className="w-3.5 h-3.5" /> Save
                        </button>
                        <button
                          type="button"
                          onClick={() => onRemoveItem && onRemoveItem(item._id)}
                          className="inline-flex items-center gap-1 text-red-600 hover:underline cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" /> Remove
                        </button>
                      </div>
                    </div>
                  </div>

                  <div className="sm:text-right font-black text-gray-900 text-sm sm:text-base">
                    ₹{(Number(item.price) * qty).toLocaleString("en-IN")}
                  </div>
                </div>
              );
            })}

            {/* Frequently Bought Together */}
            {quickAddons.length > 0 && (
              <div className="bg-white rounded-xl border border-gray-200 p-4 sm:p-5 space-y-3 shadow-xs">
                <h2 className="text-sm sm:text-base font-extrabold text-gray-900">
                  Frequently Bought Together
                </h2>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  {quickAddons.map((addon) => (
                    <div
                      key={addon._id}
                      className="border border-gray-200 rounded-lg p-2.5 flex flex-col justify-between"
                    >
                      <div>
                        <img
                          src={addon.image}
                          alt={addon.title}
                          className="w-full h-24 object-contain bg-gray-50 rounded p-1.5 mb-2"
                        />
                        <p className="text-xs font-bold text-gray-900 line-clamp-2">
                          {addon.title}
                        </p>
                        <p className="text-xs font-black text-gray-900 mt-1">
                          ₹{Number(addon.price).toLocaleString("en-IN")}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleQuickAdd(addon)}
                        className={`mt-2 w-full text-[11px] font-bold py-1.5 rounded-md inline-flex items-center justify-center gap-1 cursor-pointer ${
                          addedId === addon._id
                            ? "bg-emerald-600 text-white"
                            : "bg-orange-500 hover:bg-orange-600 text-white"
                        }`}
                      >
                        <ShoppingCart className="w-3 h-3" />
                        {addedId === addon._id ? "Added" : "Add"}
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Saved for Later */}
            {savedItems.length > 0 && (
              <div className="bg-white rounded-xl border border-gray-200 p-4 space-y-2.5 shadow-xs">
                <h2 className="text-sm font-extrabold text-gray-900">
                  Saved for Later ({savedItems.length})
                </h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {savedItems.map((s) => (
                    <div
                      key={s._id}
                      className="flex items-center justify-between border border-gray-200 rounded-lg p-2.5 text-xs"
                    >
                      <span className="font-bold text-gray-800 truncate pr-2">
                        {s.title} — ₹{Number(s.price).toLocaleString("en-IN")}
                      </span>
                      <button
                        type="button"
                        onClick={() => handleMoveToCart(s)}
                        className="text-orange-600 font-bold hover:underline shrink-0 cursor-pointer"
                      >
                        Move to Cart
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Right Column: Detailed Order Summary + Amazon-Style Payment + Checkout */}
          <form
            onSubmit={handleCheckout}
            className="lg:col-span-5 xl:col-span-4 bg-white rounded-xl border border-gray-200 p-5 space-y-5 sticky top-20 shadow-xs"
          >
            {/* Detailed Order Summary */}
            <div className="space-y-3">
              <div className="flex items-center justify-between border-b border-gray-100 pb-2.5">
                <h2 className="text-base sm:text-lg font-black text-gray-900 flex items-center gap-1.5">
                  <Receipt className="w-4 h-4 text-orange-600" />
                  <span>Order Summary</span>
                </h2>
                <span className="text-[11px] font-bold text-gray-500">
                  {totalItems} {totalItems === 1 ? "Item" : "Items"}
                </span>
              </div>

              {/* Coupon Box */}
              <div className="space-y-1.5 bg-gray-50/90 border border-gray-200/80 rounded-xl p-3">
                <div className="flex items-center justify-between text-xs font-bold">
                  <span className="inline-flex items-center gap-1 text-gray-700">
                    <Tag className="w-3.5 h-3.5 text-orange-600" /> Coupon Code
                  </span>
                  <div className="flex gap-1.5">
                    <button
                      type="button"
                      onClick={() => applyCoupon("ZD100")}
                      className="text-[10px] px-2 py-0.5 rounded bg-orange-100 text-orange-800 font-extrabold cursor-pointer hover:bg-orange-200 transition"
                    >
                      ZD100
                    </button>
                    <button
                      type="button"
                      onClick={() => applyCoupon("GOMTIPUR50")}
                      className="text-[10px] px-2 py-0.5 rounded bg-orange-100 text-orange-800 font-extrabold cursor-pointer hover:bg-orange-200 transition"
                    >
                      GOMTIPUR50
                    </button>
                  </div>
                </div>

                <div className="flex gap-2">
                  <input
                    type="text"
                    value={couponInput}
                    onChange={(e) => setCouponInput(e.target.value)}
                    placeholder="Enter coupon code"
                    className="flex-1 px-3 py-1.5 text-xs bg-white border border-gray-300 rounded-lg uppercase focus:outline-none focus:border-orange-500"
                  />
                  <button
                    type="button"
                    onClick={() => applyCoupon()}
                    className="px-3 py-1.5 rounded-lg bg-[#131921] hover:bg-slate-800 text-white text-xs font-bold cursor-pointer transition"
                  >
                    Apply
                  </button>
                </div>
                {couponMessage && (
                  <p className="text-[11px] font-semibold text-orange-700">
                    {couponMessage}
                  </p>
                )}
              </div>

              {/* Price Breakdown Rows */}
              <div className="space-y-2 text-xs sm:text-sm">
                <div className="flex justify-between text-gray-600">
                  <span>Items Total (MRP)</span>
                  <span className="font-medium text-gray-700 tabular-nums">
                    ₹{mrpTotal.toLocaleString("en-IN")}
                  </span>
                </div>

                {itemDiscount > 0 && (
                  <div className="flex justify-between text-emerald-700 font-semibold">
                    <span>Product Discount</span>
                    <span className="tabular-nums">
                      -₹{itemDiscount.toLocaleString("en-IN")}
                    </span>
                  </div>
                )}

                <div className="flex justify-between text-gray-700 font-semibold">
                  <span>Items Subtotal</span>
                  <span className="text-gray-900 tabular-nums">
                    ₹{subtotal.toLocaleString("en-IN")}
                  </span>
                </div>

                {couponDiscount > 0 && (
                  <div className="flex justify-between text-emerald-700 font-semibold">
                    <span>Coupon Discount ({couponInput})</span>
                    <span className="tabular-nums">
                      -₹{couponDiscount.toLocaleString("en-IN")}
                    </span>
                  </div>
                )}

                <div className="flex justify-between text-gray-600">
                  <span>
                    {fulfillmentMode === "pickup"
                      ? "Store Pickup Fee"
                      : "Delivery Charges"}
                  </span>
                  <span
                    className={`font-bold tabular-nums ${
                      deliveryFee === 0 ? "text-emerald-700" : "text-gray-900"
                    }`}
                  >
                    {deliveryFee === 0 ? "FREE" : `₹${deliveryFee}`}
                  </span>
                </div>

                <div className="flex justify-between text-[11px] text-gray-500">
                  <span>GST &amp; Store Bill</span>
                  <span className="font-semibold text-gray-700">
                    Inclusive (GST Invoice)
                  </span>
                </div>

                <div className="border-t border-gray-200 pt-2.5 flex items-baseline justify-between">
                  <span className="text-sm sm:text-base font-black text-gray-900">
                    Order Total
                  </span>
                  <span className="text-lg sm:text-xl font-black text-orange-600 tabular-nums">
                    ₹{grandTotal.toLocaleString("en-IN")}
                  </span>
                </div>

                {totalSavings > 0 && (
                  <div className="bg-emerald-50 border border-emerald-200/80 text-emerald-800 rounded-lg px-3 py-1.5 text-xs font-bold flex items-center justify-between">
                    <span>Total Savings on this Order</span>
                    <span className="tabular-nums">
                      ₹{totalSavings.toLocaleString("en-IN")}
                    </span>
                  </div>
                )}
              </div>
            </div>

            {/* Fulfillment & Customer Details */}
            <div className="space-y-3 pt-2 border-t border-gray-100">
              <p className="text-xs font-extrabold uppercase tracking-wider text-gray-700">
                Delivery / Pickup &amp; Customer Info
              </p>

              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setFulfillmentMode("pickup")}
                  className={`p-2.5 rounded-xl border text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer transition ${
                    fulfillmentMode === "pickup"
                      ? "border-orange-500 bg-orange-50 text-orange-800 shadow-2xs"
                      : "border-gray-200 text-gray-700 hover:bg-gray-50"
                  }`}
                >
                  <Store className="w-3.5 h-3.5" /> Gomtipur Pickup
                </button>
                <button
                  type="button"
                  onClick={() => setFulfillmentMode("delivery")}
                  className={`p-2.5 rounded-xl border text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer transition ${
                    fulfillmentMode === "delivery"
                      ? "border-orange-500 bg-orange-50 text-orange-800 shadow-2xs"
                      : "border-gray-200 text-gray-700 hover:bg-gray-50"
                  }`}
                >
                  <Truck className="w-3.5 h-3.5" /> Delivery
                </button>
              </div>

              {fulfillmentMode === "pickup" && (
                <div className="flex items-center gap-2">
                  <Clock className="w-4 h-4 text-orange-600 shrink-0" />
                  <select
                    value={pickupSlot}
                    onChange={(e) => setPickupSlot(e.target.value)}
                    className="w-full px-3 py-2 text-xs font-semibold border border-gray-300 rounded-lg bg-white focus:outline-none focus:border-orange-500"
                  >
                    <option value="Within 1 Hour (Express)">
                      Within 1 Hour (Express)
                    </option>
                    <option value="Evening (5 PM - 8 PM)">
                      Evening (5 PM - 8 PM)
                    </option>
                    <option value="Before Closing">Before Closing</option>
                  </select>
                </div>
              )}

              <div className="space-y-2">
                <input
                  type="text"
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  placeholder="Customer Full Name *"
                  className="w-full px-3 py-2 text-xs sm:text-sm border border-gray-300 rounded-lg focus:outline-none focus:border-orange-500"
                />
                <input
                  type="tel"
                  value={customerPhone}
                  onChange={(e) => setCustomerPhone(e.target.value)}
                  placeholder="Mobile Number *"
                  className="w-full px-3 py-2 text-xs sm:text-sm border border-gray-300 rounded-lg focus:outline-none focus:border-orange-500"
                />
                <input
                  type="email"
                  value={customerEmail}
                  onChange={(e) => setCustomerEmail(e.target.value)}
                  placeholder="Email for Order Receipt (Optional)"
                  className="w-full px-3 py-2 text-xs border border-gray-300 rounded-lg focus:outline-none focus:border-orange-500"
                />
                {fulfillmentMode === "delivery" && (
                  <textarea
                    rows="2"
                    value={address}
                    onChange={(e) => setAddress(e.target.value)}
                    placeholder="Ahmedabad Delivery Address with Landmark & Pincode *"
                    className="w-full px-3 py-2 text-xs sm:text-sm border border-gray-300 rounded-lg focus:outline-none focus:border-orange-500"
                  />
                )}
                <input
                  type="text"
                  value={orderNote}
                  onChange={(e) => setOrderNote(e.target.value)}
                  placeholder="Delivery / Pickup Note (Optional)"
                  className="w-full px-3 py-2 text-xs border border-gray-300 rounded-lg focus:outline-none focus:border-orange-500"
                />
              </div>
            </div>

            {/* Amazon-Style Payment Method Selector */}
            <div className="space-y-2.5 pt-2 border-t border-gray-100">
              <div className="flex items-center justify-between">
                <p className="text-xs font-extrabold uppercase tracking-wider text-gray-800">
                  Select a Payment Method
                </p>
                <span className="text-[10px] font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded-full">
                  100% Genuine
                </span>
              </div>

              <div className="space-y-2">
                {PAYMENT_OPTIONS.map((option) => {
                  const Icon = option.icon;
                  const active = paymentMethod === option.id;

                  return (
                    <label
                      key={option.id}
                      onClick={() => setPaymentMethod(option.id)}
                      className={`flex items-start gap-3 p-3 rounded-xl border cursor-pointer transition ${
                        active
                          ? "border-orange-500 bg-orange-50/60 ring-1 ring-orange-500/30"
                          : "border-gray-200 bg-white hover:bg-gray-50"
                      }`}
                    >
                      <input
                        type="radio"
                        name="paymentMethod"
                        checked={active}
                        onChange={() => setPaymentMethod(option.id)}
                        className="mt-1 accent-orange-600 cursor-pointer"
                      />
                      <div className="w-8 h-8 rounded-lg bg-white border border-gray-200 flex items-center justify-center shrink-0 text-gray-800">
                        <Icon className="w-4 h-4 text-orange-600" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="text-xs font-extrabold text-gray-900">
                          {option.title}
                        </p>
                        <p className="text-[11px] text-gray-500 leading-snug mt-0.5">
                          {option.subtitle}
                        </p>
                      </div>
                    </label>
                  );
                })}
              </div>

              {selectedPaymentMeta.needsUpiInput && (
                <div className="pt-1">
                  <input
                    type="text"
                    value={upiId}
                    onChange={(e) => setUpiId(e.target.value)}
                    placeholder="Enter UPI ID (e.g. name@okicici) — Optional"
                    className="w-full px-3 py-2 text-xs bg-white border border-gray-300 rounded-lg focus:outline-none focus:border-orange-500"
                  />
                </div>
              )}
            </div>

            {errorMsg && (
              <p className="text-xs font-bold text-red-600 bg-red-50 border border-red-200 rounded-lg px-3 py-2">
                {errorMsg}
              </p>
            )}

            <button
              type="submit"
              className="w-full bg-orange-500 hover:bg-orange-600 text-white font-extrabold text-xs sm:text-sm py-3 rounded-xl shadow-sm transition cursor-pointer"
            >
              Place Order &bull; ₹{grandTotal.toLocaleString("en-IN")}
            </button>

            <div className="flex items-center gap-1.5 text-[11px] text-gray-500">
              <ShieldCheck className="w-4 h-4 text-orange-600 shrink-0" />
              <span>
                Genuine stock &amp; GST invoice from ZD Mobile &amp;
                Accessories
              </span>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};

export default Cart;