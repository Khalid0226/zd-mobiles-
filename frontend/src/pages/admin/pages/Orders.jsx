import React, { useState, useEffect, useMemo, useCallback } from "react";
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
  RefreshCw,
  AlertTriangle,
  Truck,
  Store,
} from "lucide-react";
import api from "../../../api/axios";
import {
  getStoredOrders,
  saveStoredOrders,
} from "../../../utils/storeStorage";

const ORDER_STATUSES = [
  "Confirmed",
  "Shipped",
  "Out for Delivery",
  "Delivered",
  "Cancelled",
];

const OUT_FOR_DELIVERY_STATUS = "Out for Delivery";

const isLockedOrderStatus = (status) => {
  const normalized = String(status || "").trim().toLowerCase();
  return normalized === "delivered" || normalized === "cancelled";
};

const toSafeNumber = (val, fallback = 0) => {
  const num = Number(val);
  return Number.isFinite(num) ? num : fallback;
};

const getOrderId = (ord, idx) =>
  String(ord?.orderNumber || ord?.id || ord?._id || `ord_${idx + 1}`);

const getOrderDbId = (ord) => (ord?._id ? String(ord._id) : "");

const isPickupOrder = (ord) => {
  const mode = String(ord?.fulfillmentMode || "").trim().toLowerCase();
  if (mode === "pickup" || mode === "store_pickup" || mode === "store pickup") {
    return true;
  }
  if (mode === "delivery" || mode === "home_delivery") {
    return false;
  }
  return Boolean(
    String(ord?.pickupBranch || ord?.pickupBranchLabel || ord?.pickupSlot || "").trim()
  );
};

const getTrackingNumber = (ord) => {
  if (isPickupOrder(ord)) return "";
  return String(
    ord?.trackingNumber ||
      ord?.trackingNo ||
      ord?.awbNumber ||
      ord?.tracking?.number ||
      ""
  ).trim();
};

const getCourierPartner = (ord) => {
  if (isPickupOrder(ord)) return "";
  return String(
    ord?.courierPartner ||
      ord?.courierName ||
      ord?.courier ||
      ord?.tracking?.courier ||
      ""
  ).trim();
};

const getCustomerInfo = (ord, idx) => {
  const pickupOrder = isPickupOrder(ord);
  const cust =
    typeof ord?.customer === "object" && ord?.customer !== null
      ? ord.customer
      : typeof ord?.shippingAddress === "object" &&
        ord?.shippingAddress !== null
      ? ord.shippingAddress
      : typeof ord?.user === "object" && ord?.user !== null
      ? ord.user
      : {};

  const name =
    String(
      ord?.customerName || cust.name || ord?.name || `Store Customer #${idx + 1}`
    ).trim() || `Store Customer #${idx + 1}`;
  const phone =
    String(
      ord?.customerPhone || cust.phone || ord?.phone || ord?.mobile || ""
    ).trim() || "Not provided";
  const altPhone = String(
    ord?.altPhone || cust.altPhone || cust.alternatePhone || ""
  ).trim();
  const email =
    String(ord?.customerEmail || cust.email || ord?.email || "").trim() ||
    "Not provided";
  const address = String(
    (typeof ord?.address === "string" ? ord.address : "") ||
      (typeof cust.address === "string" ? cust.address : "") ||
      cust.street ||
      ord?.deliveryAddress ||
      "Store Pickup / Counter"
  ).trim();
  const landmark = String(cust.landmark || ord?.landmark || "").trim();
  const city = String(
    cust.city || ord?.city || ord?.deliveryPlace || ""
  ).trim();
  const state = String(cust.state || ord?.state || "").trim();
  const pincode = String(
    ord?.pincode || cust.pincode || cust.zip || ""
  ).trim();
  const slot = String(
    ord?.pickupSlot ||
      ord?.deliverySlot ||
      ord?.slot ||
      cust.deliverySlot ||
      cust.slot ||
      ""
  ).trim();

  const fullAddress =
    [address, landmark, city, state, pincode]
      .filter((part, i, arr) => part && arr.indexOf(part) === i)
      .join(", ") || "Store Pickup / Counter";

  const extraFields = [];
  const seenLabels = new Set();

  const pushField = (label, value) => {
    if (seenLabels.has(label)) return;
    if (
      value !== undefined &&
      value !== null &&
      String(value).trim() !== "" &&
      typeof value !== "object"
    ) {
      seenLabels.add(label);
      extraFields.push({ label, value: String(value).trim() });
    }
  };

  pushField("Fulfillment Mode", pickupOrder ? "Store Pickup" : ord?.fulfillmentMode);
  pushField("Pickup Branch", ord?.pickupBranchLabel || ord?.pickupBranch);
  if (!pickupOrder) {
    pushField("Tracking Number", getTrackingNumber(ord));
    pushField("Courier Partner", getCourierPartner(ord));
  }
  pushField("Landmark", landmark);
  pushField("City / Zone", city || ord?.deliveryZone);
  pushField("State", state);
  pushField("Pincode", pincode);
  pushField("Estimated Delivery / Slot", ord?.estimatedDelivery || slot);
  pushField("Alternate Phone", altPhone);
  pushField("Payment Status", ord?.paymentStatus || cust.paymentStatus);
  pushField("Coupon Code", ord?.couponCode);
  pushField("GST / Invoice", ord?.gstNumber || cust.gstNumber);

  const knownKeys = new Set([
    "id",
    "_id",
    "__v",
    "orderNumber",
    "userId",
    "customerId",
    "name",
    "customerName",
    "customerPhone",
    "customerEmail",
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
    "fulfillmentMode",
    "pickupBranch",
    "pickupBranchLabel",
    "deliveryPlace",
    "deliveryZone",
    "estimatedDelivery",
    "deliverySlot",
    "slot",
    "pickupSlot",
    "status",
    "cancelReason",
    "cancellationReason",
    "cancelledAt",
    "trackingNumber",
    "trackingNo",
    "awbNumber",
    "courierPartner",
    "courierName",
    "courier",
    "tracking",
    "totalAmount",
    "total",
    "amount",
    "subtotal",
    "mrpTotal",
    "itemDiscount",
    "couponCode",
    "couponDiscount",
    "totalSavings",
    "deliveryFee",
    "totalItems",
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
    "upiId",
    "gstNumber",
    "createdAt",
    "updatedAt",
    "date",
    "orderDate",
    "notes",
    "note",
    "orderNote",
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

const normalizeOrderItem = (item, i = 0) => {
  const productId = String(
    item?.productId || item?._id || item?.id || `item_${i}`
  );
  const title = String(item?.title || item?.name || "Store Item").trim();
  const brand = String(item?.brand || "ZD Mobile").trim();
  const variant = String(
    item?.variant || item?.storage || item?.ram || ""
  ).trim();
  const color = String(item?.color || item?.colour || "").trim();
  const qty = Math.max(
    1,
    Math.floor(toSafeNumber(item?.qty ?? item?.quantity, 1) || 1)
  );
  const price = Math.max(0, toSafeNumber(item?.price ?? item?.sellingPrice, 0));
  const mrp = Math.max(
    price,
    toSafeNumber(item?.mrp ?? item?.originalPrice, price)
  );
  const lineTotal =
    item?.lineTotal !== undefined && item?.lineTotal !== null
      ? Math.max(0, toSafeNumber(item.lineTotal, price * qty))
      : price * qty;
  const image = item?.image || item?.images?.[0] || "";
  const _lineKey = `${productId}__${variant.toLowerCase()}__${color.toLowerCase()}__${price}__${i}`;

  return {
    _lineKey,
    id: productId,
    productId,
    title,
    brand,
    variant,
    color,
    qty,
    price,
    mrp,
    lineTotal,
    image,
  };
};

const getOrderItems = (ord) => {
  if (Array.isArray(ord?.items) && ord.items.length > 0) {
    return ord.items.map((item, i) => normalizeOrderItem(item, i));
  }
  return [
    normalizeOrderItem(
      {
        productId: "default_item",
        title: ord?.productTitle || ord?.title || "Store Order Item",
        brand: ord?.brand || "ZD Mobile",
        qty: ord?.qty ?? ord?.quantity ?? 1,
        price: ord?.price ?? 0,
        mrp: ord?.mrp ?? ord?.price ?? 0,
        image: ord?.image || "",
      },
      0
    ),
  ];
};

const getOrderTotal = (ord, items) => {
  const rawVal = ord?.totalAmount ?? ord?.total ?? ord?.amount;
  const direct =
    rawVal !== undefined && rawVal !== null && rawVal !== ""
      ? toSafeNumber(rawVal, NaN)
      : NaN;

  if (Number.isFinite(direct) && direct > 0) return direct;

  const calculated = items.reduce((sum, item) => sum + item.lineTotal, 0);
  if (calculated > 0) return calculated;

  return Number.isFinite(direct) ? Math.max(0, direct) : 0;
};

const formatDateValue = (raw, fallback = "Date not recorded") => {
  if (!raw) return fallback;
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

const formatOrderDate = (ord) =>
  formatDateValue(ord?.createdAt || ord?.date || ord?.orderDate);

const getStatusBadgeClass = (status) => {
  switch (status) {
    case "Delivered":
      return "bg-emerald-50 text-emerald-700 border-emerald-200";
    case "Out for Delivery":
      return "bg-orange-50 text-orange-700 border-orange-200";
    case "Shipped":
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
  const [loading, setLoading] = useState(true);
  const [updatingOrderId, setUpdatingOrderId] = useState(null);
  const [statusFilter, setStatusFilter] = useState("All");
  const [searchQuery, setSearchQuery] = useState("");
  const [expandedId, setExpandedId] = useState(null);
  const [selectedOrderId, setSelectedOrderId] = useState(null);
  const [pendingStatusChange, setPendingStatusChange] = useState(null);
  const [trackingInput, setTrackingInput] = useState("");
  const [courierInput, setCourierInput] = useState("");
  const [trackingError, setTrackingError] = useState("");
  const [toast, setToast] = useState("");

  const notify = useCallback((msg) => {
    setToast(msg);
    setTimeout(() => setToast(""), 2800);
  }, []);

  const fetchOrders = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await api.get("/orders");
      const list = Array.isArray(data?.orders)
        ? data.orders
        : Array.isArray(data)
        ? data
        : [];
      setOrders(list);
      saveStoredOrders(list);
    } catch {
      // Keep stored orders fallback if endpoint is unavailable
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchOrders();
  }, [fetchOrders]);

  useEffect(() => {
    saveStoredOrders(orders);
  }, [orders]);

  useEffect(() => {
    if (!selectedOrderId && !pendingStatusChange) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, [selectedOrderId, pendingStatusChange]);

  const requestStatusChange = (orderId, newStatus, currentStatus) => {
    if (!newStatus || newStatus === currentStatus) return;
    if (isLockedOrderStatus(currentStatus)) return;
    if (updatingOrderId === orderId) return;

    const matchedOrder = orders.find(
      (ord, idx) => getOrderId(ord, idx) === orderId
    );
    const pickupOrder = isPickupOrder(matchedOrder);

    setTrackingError("");
    setTrackingInput(
      !pickupOrder && newStatus === OUT_FOR_DELIVERY_STATUS
        ? getTrackingNumber(matchedOrder)
        : ""
    );
    setCourierInput(
      !pickupOrder && newStatus === OUT_FOR_DELIVERY_STATUS
        ? getCourierPartner(matchedOrder)
        : ""
    );

    setPendingStatusChange({
      orderId,
      oldStatus: currentStatus || "Confirmed",
      newStatus,
      isPickup: pickupOrder,
    });
  };

  const handleConfirmStatusChange = async () => {
    if (!pendingStatusChange) return;

    const { orderId, newStatus, isPickup } = pendingStatusChange;
    const requiresTracking = !isPickup && newStatus === OUT_FOR_DELIVERY_STATUS;
    const cleanTracking = requiresTracking ? trackingInput.trim() : "";
    const cleanCourier = requiresTracking ? courierInput.trim() : "";

    if (requiresTracking && !cleanTracking) {
      setTrackingError("Out for Delivery ke liye Tracking Number zaroori hai.");
      return;
    }

    const previousOrders = orders;

    let targetId = "";
    const optimisticOrders = orders.map((ord, index) => {
      const currentId = getOrderId(ord, index);
      if (currentId === orderId) {
        targetId = getOrderDbId(ord) || currentId;
        const isCancel = String(newStatus).toLowerCase() === "cancelled";
        const nextTracking = isPickup
          ? ""
          : requiresTracking
          ? cleanTracking
          : getTrackingNumber(ord);
        const nextCourier = isPickup
          ? ""
          : requiresTracking
          ? cleanCourier
          : getCourierPartner(ord);

        return {
          ...ord,
          status: newStatus,
          trackingNumber: nextTracking,
          trackingNo: nextTracking,
          courierPartner: nextCourier,
          cancelReason: isCancel ? ord?.cancelReason || "" : "",
          cancelledAt: isCancel
            ? ord?.cancelledAt || new Date().toISOString()
            : null,
        };
      }
      return ord;
    });

    if (!targetId) {
      setPendingStatusChange(null);
      setTrackingError("");
      notify("Order ID nahi mila.");
      return;
    }

    const patchPayload = requiresTracking
      ? {
          status: newStatus,
          trackingNumber: cleanTracking,
          trackingNo: cleanTracking,
          ...(cleanCourier ? { courierPartner: cleanCourier } : {}),
        }
      : { status: newStatus };

    setPendingStatusChange(null);
    setTrackingError("");
    setOrders(optimisticOrders);
    setUpdatingOrderId(orderId);

    try {
      const { data } = await api.patch(
        `/orders/${targetId}/status`,
        patchPayload
      );

      const updatedOrders = optimisticOrders.map((ord, index) => {
        if (getOrderId(ord, index) !== orderId) return ord;
        const mergedTracking = isPickup
          ? ""
          : data?.order?.trackingNumber ||
            data?.order?.trackingNo ||
            (requiresTracking ? cleanTracking : getTrackingNumber(ord));
        const mergedCourier = isPickup
          ? ""
          : data?.order?.courierPartner ||
            (requiresTracking ? cleanCourier : getCourierPartner(ord));

        if (data?.order) {
          return {
            ...ord,
            ...data.order,
            status: data.order.status || newStatus,
            trackingNumber: mergedTracking,
            trackingNo: mergedTracking,
            courierPartner: mergedCourier,
          };
        }
        return {
          ...ord,
          status: newStatus,
          trackingNumber: mergedTracking,
          trackingNo: mergedTracking,
          courierPartner: mergedCourier,
        };
      });

      setOrders(updatedOrders);
      saveStoredOrders(updatedOrders);
      notify(
        requiresTracking
          ? `Order #${orderId} "Out for Delivery" (Tracking: ${cleanTracking}) update ho gaya.`
          : `Order #${orderId} status "${newStatus}" DB mein update ho gaya.`
      );
    } catch (err) {
      setOrders(previousOrders);
      saveStoredOrders(previousOrders);
      notify(
        err?.response?.data?.message ||
          `DB mein status update nahi ho paaya (${
            err?.response?.status || "error"
          }).`
      );
    } finally {
      setUpdatingOrderId(null);
    }
  };

  const toggleExpand = (orderId, e) => {
    e?.stopPropagation();
    setExpandedId((prev) => (prev === orderId ? null : orderId));
  };

  const enrichedOrders = useMemo(() => {
    return (Array.isArray(orders) ? orders : []).map((ord, idx) => {
      const ordId = getOrderId(ord, idx);
      const dbId = getOrderDbId(ord);
      const pickupOrder = isPickupOrder(ord);
      const customer = getCustomerInfo(ord, idx);
      const items = getOrderItems(ord);
      const total = getOrderTotal(ord, items);
      const status = ord?.status || "Confirmed";
      const trackingNumber = getTrackingNumber(ord);
      const courierPartner = getCourierPartner(ord);
      const cancelReason = String(
        ord?.cancelReason || ord?.cancellationReason || ""
      ).trim();
      const cancelledAt = ord?.cancelledAt
        ? formatDateValue(ord.cancelledAt, "")
        : "";
      const totalUnits = items.reduce((acc, it) => acc + it.qty, 0);
      const paymentMethod =
        ord?.paymentMethod ||
        ord?.paymentMode ||
        ord?.payment?.method ||
        "Pay at Store / UPI";
      const notes =
        ord?.orderNote || ord?.notes || ord?.note || ord?.remark || "";

      return {
        ord,
        idx,
        ordId,
        dbId,
        isPickup: pickupOrder,
        customer,
        items,
        total,
        status,
        trackingNumber,
        courierPartner,
        cancelReason,
        cancelledAt,
        totalUnits,
        paymentMethod,
        notes,
      };
    });
  }, [orders]);

  const statusOptionsForOrder = useCallback((currentStatus) => {
    if (currentStatus && !ORDER_STATUSES.includes(currentStatus)) {
      return [currentStatus, ...ORDER_STATUSES];
    }
    return ORDER_STATUSES;
  }, []);

  const stats = useMemo(() => {
    let activeCount = 0;
    let completedCount = 0;
    let revenue = 0;

    enrichedOrders.forEach(({ status, total }) => {
      if (status !== "Cancelled") {
        revenue += toSafeNumber(total, 0);
      }
      if (status === "Delivered") {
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

    return enrichedOrders.filter(
      ({
        ordId,
        customer,
        items,
        status,
        trackingNumber,
        courierPartner,
        cancelReason,
      }) => {
        const matchesStatus = statusFilter === "All" || status === statusFilter;
        if (!matchesStatus) return false;

        if (!q) return true;
        const itemMatch = items.some(
          (it) =>
            it.title.toLowerCase().includes(q) ||
            it.brand.toLowerCase().includes(q) ||
            it.variant.toLowerCase().includes(q) ||
            it.color.toLowerCase().includes(q)
        );
        return (
          String(ordId).toLowerCase().includes(q) ||
          customer.name.toLowerCase().includes(q) ||
          customer.phone.toLowerCase().includes(q) ||
          customer.fullAddress.toLowerCase().includes(q) ||
          trackingNumber.toLowerCase().includes(q) ||
          courierPartner.toLowerCase().includes(q) ||
          cancelReason.toLowerCase().includes(q) ||
          itemMatch
        );
      }
    );
  }, [enrichedOrders, statusFilter, searchQuery]);

  const activeOrder = useMemo(
    () =>
      enrichedOrders.find((entry) => entry.ordId === selectedOrderId) || null,
    [enrichedOrders, selectedOrderId]
  );

  const isActiveOrderCancelled =
    String(activeOrder?.status || "").toLowerCase() === "cancelled";

  const isActiveOrderLocked = isLockedOrderStatus(activeOrder?.status);

  const isConfirmingOutForDelivery =
    pendingStatusChange?.newStatus === OUT_FOR_DELIVERY_STATUS &&
    !pendingStatusChange?.isPickup;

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

        <div className="flex items-center gap-2.5">
          {toast && (
            <div className="inline-flex items-center gap-2 bg-emerald-600 text-white text-xs sm:text-sm font-bold px-4 py-2 rounded-xl shadow">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>{toast}</span>
            </div>
          )}

          <button
            type="button"
            onClick={fetchOrders}
            disabled={loading}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-white border border-gray-300 hover:bg-gray-50 disabled:opacity-60 text-xs sm:text-sm font-bold text-gray-700 transition cursor-pointer"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? "animate-spin" : ""}`} />
            <span>{loading ? "Refreshing..." : "Refresh"}</span>
          </button>
        </div>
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
              Delivered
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
              Order ID, customer name, phone, tracking no., pincode ya product se
              search karein
            </p>
          </div>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
            <div className="relative">
              <Search className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search order, customer, tracking..."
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
        {loading && filteredOrders.length === 0 ? (
          <p className="py-10 text-center text-sm font-semibold text-gray-500">
            Orders load ho rahe hain...
          </p>
        ) : filteredOrders.length === 0 ? (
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
                isPickup: pickupOrder,
                customer,
                items,
                total,
                status,
                trackingNumber,
                courierPartner,
                cancelReason,
                cancelledAt,
                totalUnits,
                paymentMethod,
              }) => {
                const isExpanded = expandedId === ordId;
                const isCancelled =
                  String(status || "").toLowerCase() === "cancelled";
                const isStatusLocked = isLockedOrderStatus(status);
                const isUpdating = updatingOrderId === ordId;
                const rowStatusOptions = statusOptionsForOrder(status);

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
                          {pickupOrder ? (
                            <span className="inline-flex items-center gap-1 text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-amber-50 text-amber-800 border border-amber-200">
                              <Store className="w-3 h-3 text-amber-700" />
                              <span>Store Pickup</span>
                            </span>
                          ) : (
                            trackingNumber && (
                              <span className="inline-flex items-center gap-1 text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-slate-900 text-white">
                                <Truck className="w-3 h-3 text-orange-400" />
                                <span>
                                  {courierPartner
                                    ? `${courierPartner}: ${trackingNumber}`
                                    : `AWB / Tracking: ${trackingNumber}`}
                                </span>
                              </span>
                            )
                          )}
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
                            disabled={isStatusLocked || isUpdating}
                            onChange={(e) =>
                              requestStatusChange(ordId, e.target.value, status)
                            }
                            title={
                              isStatusLocked
                                ? `${status} order ka status change nahi ho sakta`
                                : "Order status change karein"
                            }
                            className="h-9 border border-gray-300 rounded-xl px-3 text-xs sm:text-sm font-bold text-gray-800 bg-white disabled:bg-gray-100 disabled:text-gray-400 disabled:opacity-70 disabled:cursor-not-allowed outline-none focus:border-orange-500 focus:ring-2 focus:ring-orange-500/20 transition cursor-pointer"
                          >
                            {rowStatusOptions.map((st) => (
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

                    {/* Cancellation Reason Banner on Card */}
                    {isCancelled && (
                      <div className="mx-4 sm:mx-5 mt-3.5 px-3.5 py-2.5 rounded-xl bg-red-50/90 border border-red-200 text-xs text-red-900 flex items-start gap-2">
                        <AlertTriangle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
                        <div className="min-w-0">
                          <span className="font-extrabold text-red-700">
                            Cancellation Reason:{" "}
                          </span>
                          <span className="font-semibold">
                            {cancelReason || "Reason not provided"}
                          </span>
                          {cancelledAt && (
                            <span className="text-[11px] text-red-600/80 ml-2">
                              ({cancelledAt})
                            </span>
                          )}
                        </div>
                      </div>
                    )}

                    {/* Items Preview Strip */}
                    <div className="p-4 sm:px-5 space-y-2.5">
                      {items.map((item) => {
                        const specParts = [item.variant, item.color].filter(
                          Boolean
                        );
                        return (
                          <div
                            key={item._lineKey}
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
                                <div className="flex flex-wrap items-center gap-1.5">
                                  <span className="text-[10px] font-extrabold uppercase tracking-wider text-orange-600">
                                    {item.brand}
                                  </span>
                                  {specParts.length > 0 && (
                                    <span className="text-[10px] font-bold text-gray-700 bg-gray-100 border border-gray-200 px-1.5 py-0.5 rounded">
                                      {specParts.join(" • ")}
                                    </span>
                                  )}
                                </div>
                                <p className="text-xs sm:text-sm font-bold text-gray-900 truncate">
                                  {item.title}
                                </p>
                                <p className="text-[11px] text-gray-500 tabular-nums">
                                  Qty:{" "}
                                  <span className="font-bold text-gray-700">
                                    {item.qty}
                                  </span>{" "}
                                  &bull; Unit:{" "}
                                  <span className="font-semibold text-gray-700">
                                    ₹{item.price.toLocaleString("en-IN")}
                                  </span>
                                  {item.mrp > item.price && (
                                    <span className="line-through text-gray-400 ml-1">
                                      ₹{item.mrp.toLocaleString("en-IN")}
                                    </span>
                                  )}
                                </p>
                              </div>
                            </div>

                            <div className="text-right shrink-0">
                              <p className="text-xs sm:text-sm font-extrabold text-gray-900 tabular-nums">
                                ₹{item.lineTotal.toLocaleString("en-IN")}
                              </p>
                              {item.price > 0 && item.qty > 1 && (
                                <p className="text-[11px] text-gray-400 tabular-nums">
                                  ₹{item.price.toLocaleString("en-IN")} ×{" "}
                                  {item.qty}
                                </p>
                              )}
                            </div>
                          </div>
                        );
                      })}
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
                          {!pickupOrder && trackingNumber && (
                            <p className="text-[11px] font-bold text-orange-700 mt-1.5">
                              Tracking: {trackingNumber}
                              {courierPartner ? ` (${courierPartner})` : ""}
                            </p>
                          )}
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
                            {isCancelled
                              ? "Cancellation Details"
                              : "Pickup / Delivery Location"}
                          </p>
                          {isCancelled ? (
                            <p className="font-semibold text-red-700 mt-1">
                              {cancelReason || "Reason not provided"}
                            </p>
                          ) : (
                            <p className="font-semibold text-gray-800 mt-1">
                              {customer.fullAddress}
                            </p>
                          )}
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
              {/* Tracking Banner in Modal (Only for non-pickup orders) */}
              {!activeOrder.isPickup && activeOrder.trackingNumber && (
                <div className="p-4 rounded-xl bg-orange-50 border border-orange-200 text-xs text-orange-950 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5">
                    <Truck className="w-4 h-4 text-orange-600 shrink-0" />
                    <div>
                      <p className="text-[10px] font-extrabold uppercase tracking-wider text-orange-700">
                        Shipment Tracking Details
                      </p>
                      <p className="text-sm font-black text-gray-900 mt-0.5">
                        {activeOrder.trackingNumber}
                        {activeOrder.courierPartner
                          ? ` • ${activeOrder.courierPartner}`
                          : ""}
                      </p>
                    </div>
                  </div>
                </div>
              )}

              {/* Cancellation Reason Banner in Modal */}
              {isActiveOrderCancelled && (
                <div className="p-4 rounded-xl bg-red-50 border border-red-200 text-xs text-red-900 flex items-start gap-2.5">
                  <AlertTriangle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
                  <div className="space-y-0.5">
                    <p className="text-[10px] font-extrabold uppercase tracking-wider text-red-600">
                      Order Cancellation Reason
                    </p>
                    <p className="text-sm font-bold text-red-900">
                      {activeOrder.cancelReason || "Reason not provided"}
                    </p>
                    {activeOrder.cancelledAt && (
                      <p className="text-[11px] text-red-700">
                        Cancelled on: {activeOrder.cancelledAt}
                      </p>
                    )}
                  </div>
                </div>
              )}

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
                  {activeOrder.items.map((item) => {
                    const specParts = [item.variant, item.color].filter(
                      Boolean
                    );
                    return (
                      <div
                        key={item._lineKey}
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
                            <div className="flex flex-wrap items-center gap-1.5">
                              <span className="text-[10px] font-extrabold uppercase tracking-wider text-orange-600">
                                {item.brand}
                              </span>
                              {specParts.length > 0 && (
                                <span className="text-[10px] font-bold text-gray-700 bg-gray-100 border border-gray-200 px-1.5 py-0.5 rounded">
                                  {specParts.join(" • ")}
                                </span>
                              )}
                            </div>
                            <p className="text-xs sm:text-sm font-bold text-gray-900 mt-0.5">
                              {item.title}
                            </p>
                            <p className="text-[11px] text-gray-500 mt-0.5 tabular-nums">
                              Unit Price:{" "}
                              <strong>
                                ₹{item.price.toLocaleString("en-IN")}
                              </strong>
                              {item.mrp > item.price && (
                                <span className="line-through text-gray-400 ml-1">
                                  ₹{item.mrp.toLocaleString("en-IN")}
                                </span>
                              )}{" "}
                              &bull; Qty: <strong>{item.qty}</strong> &bull;
                              Product ID: <span>{item.productId}</span>
                            </p>
                          </div>
                        </div>

                        <div className="text-right shrink-0">
                          <p className="text-[10px] uppercase tracking-wider text-gray-400">
                            Item Total
                          </p>
                          <p className="text-sm font-black text-gray-900 tabular-nums">
                            ₹{item.lineTotal.toLocaleString("en-IN")}
                          </p>
                        </div>
                      </div>
                    );
                  })}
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
                  disabled={
                    isActiveOrderLocked ||
                    updatingOrderId === activeOrder.ordId
                  }
                  onChange={(e) =>
                    requestStatusChange(
                      activeOrder.ordId,
                      e.target.value,
                      activeOrder.status
                    )
                  }
                  title={
                    isActiveOrderLocked
                      ? `${activeOrder.status} order ka status change nahi ho sakta`
                      : "Order status change karein"
                  }
                  className="h-9 border border-gray-300 rounded-xl px-3 text-xs sm:text-sm font-bold text-gray-900 bg-white disabled:bg-gray-100 disabled:text-gray-400 disabled:opacity-70 disabled:cursor-not-allowed outline-none focus:border-orange-500 focus:ring-2 focus:ring-orange-500/20 transition cursor-pointer"
                >
                  {statusOptionsForOrder(activeOrder.status).map((st) => (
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

      {/* Confirm Status Change Popup + Tracking Number Input ONLY for Delivery Out for Delivery */}
      {pendingStatusChange && (
        <div
          onClick={() => {
            setPendingStatusChange(null);
            setTrackingError("");
          }}
          className="fixed inset-0 z-[60] bg-black/70 backdrop-blur-[1px] flex items-center justify-center p-3 sm:p-5"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white w-full max-w-md rounded-2xl border border-gray-200 shadow-2xl overflow-hidden"
          >
            <div className="px-5 py-4 bg-slate-900 text-white flex items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                {isConfirmingOutForDelivery ? (
                  <Truck className="w-5 h-5 text-orange-400 shrink-0" />
                ) : (
                  <AlertTriangle className="w-5 h-5 text-orange-400 shrink-0" />
                )}
                <h3 className="text-sm sm:text-base font-black">
                  {isConfirmingOutForDelivery
                    ? "Out for Delivery & Tracking No."
                    : "Confirm Status Change"}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => {
                  setPendingStatusChange(null);
                  setTrackingError("");
                }}
                className="p-1 rounded-lg text-slate-300 hover:text-white hover:bg-white/10 transition cursor-pointer"
                aria-label="Close confirmation popup"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 space-y-3.5 text-xs sm:text-sm text-gray-700">
              <p>
                Kya aap{" "}
                <strong className="text-gray-900">
                  Order #{pendingStatusChange.orderId}
                </strong>{" "}
                ka status{" "}
                <span className="font-bold text-gray-900">
                  {pendingStatusChange.oldStatus}
                </span>{" "}
                se{" "}
                <span className="font-extrabold text-orange-600">
                  {pendingStatusChange.newStatus}
                </span>{" "}
                karna chahte hain?
              </p>

              {isConfirmingOutForDelivery && (
                <div className="space-y-2.5 pt-1">
                  <div className="space-y-1">
                    <label
                      htmlFor="out-for-delivery-tracking-input"
                      className="block text-xs font-extrabold text-gray-800"
                    >
                      Tracking Number / AWB *
                    </label>
                    <input
                      id="out-for-delivery-tracking-input"
                      type="text"
                      value={trackingInput}
                      onChange={(e) => {
                        setTrackingInput(e.target.value);
                        if (trackingError) setTrackingError("");
                      }}
                      placeholder="Enter tracking number (e.g. DEL123456789)"
                      className="w-full h-9 px-3 rounded-xl border border-gray-300 text-xs sm:text-sm font-semibold text-gray-900 outline-none focus:border-orange-500 focus:ring-2 focus:ring-orange-500/20"
                    />
                  </div>

                  <div className="space-y-1">
                    <label
                      htmlFor="out-for-delivery-courier-input"
                      className="block text-xs font-bold text-gray-700"
                    >
                      Courier Partner (Optional)
                    </label>
                    <input
                      id="out-for-delivery-courier-input"
                      type="text"
                      value={courierInput}
                      onChange={(e) => setCourierInput(e.target.value)}
                      placeholder="e.g. Delhivery, BlueDart, DTDC"
                      className="w-full h-9 px-3 rounded-xl border border-gray-300 text-xs sm:text-sm text-gray-900 outline-none focus:border-orange-500 focus:ring-2 focus:ring-orange-500/20"
                    />
                  </div>

                  {trackingError && (
                    <p className="text-xs font-bold text-red-600">
                      {trackingError}
                    </p>
                  )}
                </div>
              )}
            </div>

            <div className="px-5 py-3.5 bg-gray-50 border-t border-gray-200 flex items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={() => {
                  setPendingStatusChange(null);
                  setTrackingError("");
                }}
                className="px-4 py-2 rounded-xl border border-gray-300 bg-white hover:bg-gray-100 text-xs sm:text-sm font-bold text-gray-700 transition cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmStatusChange}
                className="px-4 py-2 rounded-xl bg-orange-500 hover:bg-orange-600 text-white text-xs sm:text-sm font-bold transition cursor-pointer"
              >
                Confirm
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Orders;