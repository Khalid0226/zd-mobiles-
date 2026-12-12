import React, { useState, useEffect, useMemo } from "react";
import { Link, useNavigate, useLocation } from "react-router-dom";
import {
  Trash2,
  Plus,
  Minus,
  ShoppingBag,
  Store,
  Truck,
  CheckCircle2,
  ArrowRight,
  ArrowLeft,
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
  MapPin,
  LogIn,
  X,
} from "lucide-react";
import api from "../api/axios";

const DEFAULT_PINCODE = "380021";

const PICKUP_BRANCHES = [
  {
    id: "gomtipur",
    label: "Gomtipur Branch, Ahmedabad",
    shortLabel: "Gomtipur Pickup",
    storeName: "ZD Mobile Store, Gomtipur (Ahmedabad)",
    address: "Gomtipur, Ahmedabad, Gujarat",
  },
  {
    id: "kheda",
    label: "Kheda Branch",
    shortLabel: "Kheda Pickup",
    storeName: "ZD Mobile Store, Kheda",
    address: "Kheda, Gujarat",
  },
];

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

const CHECKOUT_STEPS = [
  { step: 1, label: "Summary" },
  { step: 2, label: "Delivery" },
  { step: 3, label: "Payment" },
];

const FREE_DELIVERY_THRESHOLD = 999;

const REGION_BY_FIRST_DIGIT = {
  "1": {
    place: "North India",
    zone: "North Zone",
    days: "4–6 days",
    fee: 99,
  },
  "2": {
    place: "UP / North India",
    zone: "North Zone",
    days: "4–6 days",
    fee: 99,
  },
  "3": {
    place: "Gujarat / West India",
    zone: "West Zone",
    days: "3–5 days",
    fee: 89,
  },
  "4": {
    place: "Maharashtra / West India",
    zone: "West Zone",
    days: "4–6 days",
    fee: 99,
  },
  "5": {
    place: "South India",
    zone: "South Zone",
    days: "4–6 days",
    fee: 99,
  },
  "6": {
    place: "South India",
    zone: "South Zone",
    days: "4–6 days",
    fee: 99,
  },
  "7": {
    place: "East / North-East India",
    zone: "East Zone",
    days: "5–7 days",
    fee: 99,
  },
  "8": {
    place: "Bihar / Jharkhand",
    zone: "East Zone",
    days: "4–6 days",
    fee: 99,
  },
  "9": {
    place: "Special Postal Zone",
    zone: "Special Zone",
    days: "5–7 days",
    fee: 99,
  },
};

const toNonNegInt = (val, fallback = 0) => {
  const num = Number(val);
  return Number.isFinite(num) && num >= 0 ? Math.floor(num) : fallback;
};

const getItemPrice = (item) =>
  Number(item?.price ?? item?.sellingPrice ?? item?.offerPrice ?? 0) || 0;

const getItemMrp = (item) => {
  const price = getItemPrice(item);
  const mrp = Number(item?.mrp ?? item?.originalPrice ?? price) || price;
  return mrp > price ? mrp : price;
};

const isPcOrLaptopItem = (item) => {
  const metaText = [
    item?.category,
    item?.subCategory,
    item?.type,
    item?.title,
    item?.name,
    item?.processor,
    item?.ssd,
    item?.gpu,
  ]
    .filter((v) => typeof v === "string")
    .join(" ")
    .toLowerCase();

  return /\b(laptop|pc|desktop|macbook|thinkpad|ideapad|pavilion|rog|nitro|predator|vivobook|zenbook|inspiron|latitude|ssd|rtx|gtx|ryzen|core i[3579])\b/.test(
    metaText
  );
};

const getItemColorValue = (item) =>
  String(
    item?.color || item?.colour || item?.selectedColor || ""
  ).trim();

const getItemRawVariantValue = (item) => {
  const explicit = String(
    item?.variant || item?.selectedVariant || item?.storage || item?.ram || ""
  ).trim();
  if (explicit) return explicit;
  const ram = String(item?.ram || "").trim();
  const rom = String(item?.rom || item?.storage || "").trim();
  return [ram, rom].filter(Boolean).join(" + ");
};

const getItemVariantLabel = (item) => {
  const storageOrRam = [item?.ram, item?.ssd || item?.storage || item?.rom]
    .map((v) => (typeof v === "string" ? v.trim() : ""))
    .filter(Boolean)
    .join(" / ");

  const rawList = [
    item?.variant || item?.selectedVariant,
    item?.processor,
    storageOrRam,
    item?.gpu,
    item?.screen || item?.display,
    item?.color || item?.colour || item?.selectedColor,
  ];

  const uniqueParts = [];
  const seen = new Set();

  for (const val of rawList) {
    if (typeof val !== "string") continue;
    const clean = val.trim();
    if (!clean) continue;
    const key = clean.toLowerCase();
    if (!seen.has(key)) {
      seen.add(key);
      uniqueParts.push(clean);
    }
  }

  return uniqueParts.join(" • ");
};

const getCartLineKey = (item, idx = 0) => {
  const baseId = String(
    item?.lineKey || item?.productId || item?._id || `item_${idx}`
  );
  const variant = getItemVariantLabel(item).toLowerCase();
  const price = getItemPrice(item);
  return `${baseId}__${variant}__${price}`;
};

const resolveItemMaxStock = (item, catalogList = []) => {
  const pid = String(item?.productId || item?._id || item?.id || "").trim();
  const matchedCatalog = Array.isArray(catalogList)
    ? catalogList.find((p) => String(p?._id || p?.id || "") === pid)
    : null;

  const source = matchedCatalog || item;
  const hasStockField =
    source?.stock !== undefined &&
    source?.stock !== null &&
    String(source?.stock).trim() !== "";

  if (!hasStockField) return null;

  let stockLimit = Math.max(0, toNonNegInt(source.stock, 0));

  const colorName = getItemColorValue(item).toLowerCase();
  const variantLabel = getItemRawVariantValue(item).toLowerCase();

  if (colorName && Array.isArray(source?.colorOptions)) {
    const matchedCol = source.colorOptions.find(
      (c) =>
        String(c?.name || c?.color || "")
          .trim()
          .toLowerCase() === colorName
    );
    if (matchedCol) {
      if (
        matchedCol.stock !== undefined &&
        matchedCol.stock !== null &&
        String(matchedCol.stock).trim() !== ""
      ) {
        stockLimit = Math.min(
          stockLimit,
          Math.max(0, toNonNegInt(matchedCol.stock, 0))
        );
      }
      if (variantLabel && Array.isArray(matchedCol.ramRomOptions)) {
        const matchedRam = matchedCol.ramRomOptions.find((r) => {
          const rLbl = String(
            r?.label || [r?.ram, r?.rom].filter(Boolean).join(" + ") || ""
          )
            .trim()
            .toLowerCase();
          return rLbl === variantLabel;
        });
        if (
          matchedRam &&
          matchedRam.stock !== undefined &&
          matchedRam.stock !== null &&
          String(matchedRam.stock).trim() !== ""
        ) {
          stockLimit = Math.min(
            stockLimit,
            Math.max(0, toNonNegInt(matchedRam.stock, 0))
          );
        }
      }
      return stockLimit;
    }
  }

  if (variantLabel && Array.isArray(source?.variants)) {
    const matchedVariant = source.variants.find(
      (v) =>
        v &&
        typeof v === "object" &&
        String(v.label || v.name || "")
          .trim()
          .toLowerCase() === variantLabel
    );
    if (
      matchedVariant &&
      matchedVariant.stock !== undefined &&
      matchedVariant.stock !== null &&
      String(matchedVariant.stock).trim() !== ""
    ) {
      stockLimit = Math.min(
        stockLimit,
        Math.max(0, toNonNegInt(matchedVariant.stock, 0))
      );
    }
  }

  return stockLimit;
};

const extractProductsList = (data) => {
  if (Array.isArray(data)) return data;
  if (Array.isArray(data?.products)) return data.products;
  if (Array.isArray(data?.items)) return data.items;
  if (Array.isArray(data?.data)) return data.data;
  if (Array.isArray(data?.data?.products)) return data.data.products;
  return [];
};

const getAllIndiaDeliveryEstimate = (rawPincode = "", subtotal = 0) => {
  const pin = String(rawPincode).replace(/\D/g, "").slice(0, 6);
  const isComplete = pin.length === 6 && !pin.startsWith("0");

  if (!isComplete) {
    const baseFee = subtotal >= FREE_DELIVERY_THRESHOLD ? 0 : 49;
    return {
      pin,
      isComplete: false,
      place: "",
      zone: "All India",
      daysLabel: "6-digit pincode daalo",
      fee: baseFee,
      baseFee,
    };
  }

  let matched = {
    place: `All India (${pin})`,
    zone: "All India",
    days: "4–6 days",
    fee: 99,
  };

  if (pin.startsWith("380")) {
    matched = {
      place: "Ahmedabad",
      zone: "Ahmedabad Zone",
      days: "Same-day / 1–2 days",
      fee: 49,
    };
  } else if (pin.startsWith("387")) {
    matched = {
      place: "Kheda",
      zone: "Kheda / Gujarat",
      days: "1–2 days",
      fee: 59,
    };
  } else if (/^(36|37|38|39)/.test(pin)) {
    matched = {
      place: "Gujarat",
      zone: "Gujarat Zone",
      days: "2–3 days",
      fee: 69,
    };
  } else if (pin.startsWith("110")) {
    matched = {
      place: "New Delhi",
      zone: "Delhi NCR",
      days: "3–5 days",
      fee: 79,
    };
  } else if (pin.startsWith("400")) {
    matched = {
      place: "Mumbai",
      zone: "Maharashtra",
      days: "3–5 days",
      fee: 79,
    };
  } else if (pin.startsWith("560")) {
    matched = {
      place: "Bengaluru",
      zone: "Karnataka",
      days: "3–5 days",
      fee: 79,
    };
  } else if (pin.startsWith("500")) {
    matched = {
      place: "Hyderabad",
      zone: "Telangana",
      days: "3–5 days",
      fee: 79,
    };
  } else if (pin.startsWith("600")) {
    matched = {
      place: "Chennai",
      zone: "Tamil Nadu",
      days: "3–5 days",
      fee: 79,
    };
  } else if (pin.startsWith("700")) {
    matched = {
      place: "Kolkata",
      zone: "West Bengal",
      days: "4–5 days",
      fee: 79,
    };
  } else if (REGION_BY_FIRST_DIGIT[pin[0]]) {
    matched = REGION_BY_FIRST_DIGIT[pin[0]];
  }

  const fee = subtotal >= FREE_DELIVERY_THRESHOLD ? 0 : matched.fee;

  return {
    pin,
    isComplete: true,
    place: matched.place,
    zone: matched.zone,
    daysLabel: matched.days,
    fee,
    baseFee: matched.fee,
  };
};

const isUserLoggedIn = (u) => {
  if (!u || typeof u !== "object") return false;
  return Boolean(u._id || u.id || u.email || u.phone || u.name);
};

const readStoredUser = () => {
  try {
    const keys = ["user", "zd_user", "authUser", "currentUser"];
    for (const key of keys) {
      const raw = localStorage.getItem(key);
      if (!raw) continue;
      const parsed = JSON.parse(raw);
      const candidate = parsed?.user || parsed;
      if (isUserLoggedIn(candidate)) {
        return candidate;
      }
    }
  } catch {
    // Ignore storage read errors
  }
  return null;
};

const resolveSessionUser = async () => {
  const endpoints = ["/auth/me", "/me", "/users/me"];
  for (const url of endpoints) {
    try {
      const { data } = await api.get(url);
      const candidate = data?.user || data?.data || data;
      if (isUserLoggedIn(candidate)) {
        return candidate;
      }
    } catch {
      // Try next endpoint
    }
  }
  return null;
};

const Cart = ({
  cart = [],
  user = null,
  onUpdateQty,
  onRemoveItem,
  onClearCart,
  onAddToCart,
  onPlaceOrder,
}) => {
  const navigate = useNavigate();
  const location = useLocation();
  const [activeStep, setActiveStep] = useState(1);
  const [fulfillmentMode, setFulfillmentMode] = useState("pickup");
  const [pickupBranch, setPickupBranch] = useState(PICKUP_BRANCHES[0].id);
  const [pickupSlot, setPickupSlot] = useState("Within 1 Hour (Express)");
  const [customerName, setCustomerName] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  const [customerEmail, setCustomerEmail] = useState("");
  const [pincode, setPincode] = useState(DEFAULT_PINCODE);
  const [address, setAddress] = useState("");
  const [orderNote, setOrderNote] = useState("");
  const [paymentMethod, setPaymentMethod] = useState(PAYMENT_OPTIONS[0].id);
  const [upiId, setUpiId] = useState("");
  const [couponInput, setCouponInput] = useState("");
  const [couponDiscount, setCouponDiscount] = useState(0);
  const [couponMessage, setCouponMessage] = useState("");
  const [savedItems, setSavedItems] = useState([]);
  const [catalogProducts, setCatalogProducts] = useState([]);
  const [sessionUser, setSessionUser] = useState(() => readStoredUser());
  const [addedId, setAddedId] = useState(null);
  const [orderSuccess, setOrderSuccess] = useState(null);
  const [submittingOrder, setSubmittingOrder] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [showLoginModal, setShowLoginModal] = useState(false);

  const effectiveUser = isUserLoggedIn(user) ? user : sessionUser;
  const loggedIn = isUserLoggedIn(effectiveUser);

  useEffect(() => {
    if (!loggedIn || !effectiveUser) return;
    setCustomerName((prev) => prev || effectiveUser.name || "");
    setCustomerPhone((prev) => prev || effectiveUser.phone || "");
    setCustomerEmail((prev) => prev || effectiveUser.email || "");
    setPincode((prev) => {
      if (prev && prev !== DEFAULT_PINCODE) return prev;
      return String(effectiveUser.pincode || DEFAULT_PINCODE)
        .replace(/\D/g, "")
        .slice(0, 6);
    });
    setAddress((prev) => {
      if (prev) return prev;
      return typeof effectiveUser.address === "string"
        ? effectiveUser.address
        : "";
    });
  }, [loggedIn, effectiveUser]);

  useEffect(() => {
    let active = true;
    const syncSession = async () => {
      if (isUserLoggedIn(user)) return;
      const stored = readStoredUser();
      if (active && stored) {
        setSessionUser(stored);
      }
      const fetched = await resolveSessionUser();
      if (active && fetched) {
        setSessionUser(fetched);
      }
    };
    syncSession();
    return () => {
      active = false;
    };
  }, [user]);

  useEffect(() => {
    let active = true;
    const fetchAddons = async () => {
      try {
        const { data } = await api.get("/products", {
          params: { _t: Date.now() },
        });
        const list = extractProductsList(data);
        if (active) {
          setCatalogProducts(list);
        }
      } catch {
        if (active) setCatalogProducts([]);
      }
    };
    fetchAddons();
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!showLoginModal) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, [showLoginModal]);

  const selectedBranchObj =
    PICKUP_BRANCHES.find((b) => b.id === pickupBranch) || PICKUP_BRANCHES[0];

  const cartLines = useMemo(
    () =>
      (Array.isArray(cart) ? cart : []).map((item, idx) => {
        const rawQty = Math.max(1, Number(item?.qty || 1));
        const maxStock = resolveItemMaxStock(item, catalogProducts);
        const isOutOfStock = maxStock !== null && maxStock <= 0;
        const effectiveMaxQty =
          maxStock === null ? null : maxStock <= 0 ? 1 : maxStock;
        const qty =
          effectiveMaxQty !== null ? Math.min(rawQty, effectiveMaxQty) : rawQty;
        const unitPrice = getItemPrice(item);
        const unitMrp = getItemMrp(item);
        const variantLabel = getItemVariantLabel(item);
        const rawVariantValue = getItemRawVariantValue(item);
        const colorValue = getItemColorValue(item);
        const isPcLaptop = isPcOrLaptopItem(item);
        const lineKey = getCartLineKey(item, idx);
        const itemId = String(
          item?.productId || item?._id || item?.id || lineKey
        ).trim();
        const actionId = item?.lineKey || item?._id || item?.productId || lineKey;
        return {
          ...item,
          _lineKey: lineKey,
          _itemId: itemId,
          _actionId: actionId,
          _variantLabel: variantLabel,
          _rawVariantValue: rawVariantValue,
          _colorValue: colorValue,
          _isPcLaptop: isPcLaptop,
          _maxStock: maxStock,
          _isOutOfStock: isOutOfStock,
          _qty: qty,
          _unitPrice: unitPrice,
          _unitMrp: unitMrp,
          _lineTotal: unitPrice * qty,
          _lineMrpTotal: unitMrp * qty,
        };
      }),
    [cart, catalogProducts]
  );

  const handleIncreaseQty = (line) => {
    if (!onUpdateQty) return;
    if (line._maxStock !== null && line._qty >= line._maxStock) {
      setErrorMsg(
        `"${line.title}" ke liye max ${line._maxStock} piece stock mein available hai.`
      );
      return;
    }
    setErrorMsg("");
    onUpdateQty(line._actionId, line._qty + 1);
  };

  const totalItems = cartLines.reduce((sum, line) => sum + line._qty, 0);
  const subtotal = cartLines.reduce((sum, line) => sum + line._lineTotal, 0);
  const mrpTotal = cartLines.reduce((sum, line) => sum + line._lineMrpTotal, 0);

  const deliveryEstimate = getAllIndiaDeliveryEstimate(pincode, subtotal);
  const itemDiscount = Math.max(0, mrpTotal - subtotal);
  const totalSavings = itemDiscount + couponDiscount;
  const remainingFreeDelivery = Math.max(0, FREE_DELIVERY_THRESHOLD - subtotal);
  const deliveryProgress = Math.min(
    100,
    Math.round((subtotal / FREE_DELIVERY_THRESHOLD) * 100)
  );
  const deliveryFee = fulfillmentMode === "pickup" ? 0 : deliveryEstimate.fee;
  const grandTotal = Math.max(0, subtotal - couponDiscount + deliveryFee);

  const selectedPaymentMeta =
    PAYMENT_OPTIONS.find((opt) => opt.id === paymentMethod) ||
    PAYMENT_OPTIONS[0];

  const quickAddons = useMemo(
    () =>
      catalogProducts
        .filter((p) => !cartLines.some((c) => c._itemId === p._id))
        .slice(0, 4),
    [catalogProducts, cartLines]
  );

  const goToLogin = () => {
    setShowLoginModal(false);
    navigate("/login", { state: { from: location.pathname || "/cart" } });
  };

  const validateDeliveryStep = () => {
    if (!customerName.trim() || !customerPhone.trim()) {
      setErrorMsg("Naam aur mobile number zaroori hai.");
      return false;
    }
    if (fulfillmentMode === "delivery") {
      if (!deliveryEstimate.isComplete) {
        setErrorMsg("Valid 6-digit delivery pincode daalo.");
        return false;
      }
      if (!address.trim()) {
        setErrorMsg("Delivery ke liye address daalo.");
        return false;
      }
    }
    setErrorMsg("");
    return true;
  };

  const goToStep = (targetStep) => {
    if (targetStep <= activeStep) {
      setErrorMsg("");
      setActiveStep(targetStep);
      window.scrollTo({ top: 0, behavior: "smooth" });
      return;
    }
    if (activeStep === 2 && targetStep === 3 && !validateDeliveryStep()) {
      return;
    }
    setErrorMsg("");
    setActiveStep(targetStep);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleNextFromDeliveryStep = () => {
    if (validateDeliveryStep()) {
      setActiveStep(3);
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  };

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
    const stockCap = resolveItemMaxStock(product, catalogProducts);
    if (stockCap !== null && stockCap <= 0) {
      setErrorMsg(`"${product.title}" abhi Out of Stock hai.`);
      return;
    }
    onAddToCart(
      {
        ...product,
        price: getItemPrice(product),
        mrp: getItemMrp(product),
      },
      1
    );
    setAddedId(product._id);
    setTimeout(() => setAddedId(null), 1500);
  };

  const handleSaveLater = (line) => {
    const key = line._lineKey;
    setSavedItems((prev) =>
      prev.some((s, i) => getCartLineKey(s, i) === key) ? prev : [line, ...prev]
    );
    onRemoveItem && onRemoveItem(line._actionId);
  };

  const handleMoveToCart = (savedItem, idx) => {
    const key = getCartLineKey(savedItem, idx);
    setSavedItems((prev) => prev.filter((s, i) => getCartLineKey(s, i) !== key));
    const stockCap = resolveItemMaxStock(savedItem, catalogProducts);
    const desiredQty = Math.max(1, Number(savedItem?.qty || 1));
    const safeQty =
      stockCap !== null && stockCap > 0 ? Math.min(desiredQty, stockCap) : desiredQty;
    onAddToCart && onAddToCart(savedItem, safeQty);
  };

  const handleCheckout = async (e) => {
    e.preventDefault();
    setErrorMsg("");

    if (activeStep !== 3) {
      if (activeStep === 1) {
        goToStep(2);
      } else if (activeStep === 2) {
        handleNextFromDeliveryStep();
      }
      return;
    }

    const overStockLine = cartLines.find(
      (line) => line._maxStock !== null && line._qty > line._maxStock
    );
    if (overStockLine) {
      setErrorMsg(
        `"${overStockLine.title}" ke liye sirf ${overStockLine._maxStock} piece available hai. Kripya quantity kam karein.`
      );
      setActiveStep(1);
      return;
    }

    let activeUser = effectiveUser;
    if (!activeUser) {
      activeUser = await resolveSessionUser();
      if (activeUser) {
        setSessionUser(activeUser);
      }
    }

    if (!activeUser) {
      setErrorMsg(
        "Order place karne se pehle kripya apne account mein login karein."
      );
      setShowLoginModal(true);
      return;
    }

    if (!validateDeliveryStep()) {
      setActiveStep(2);
      return;
    }

    const baseOrderPayload = {
      id: "ZD-" + Math.floor(100000 + Math.random() * 900000),
      createdAt: new Date().toLocaleString("en-IN"),
      items: cartLines.map((line) => ({
        productId: line._itemId,
        _id: line._itemId,
        title: line.title || line.name || "Store Item",
        brand: line.brand || "ZD Mobile",
        color: line._colorValue || "",
        variant: line._rawVariantValue || line._variantLabel || "",
        image: line.image || "",
        qty: line._qty,
        price: line._unitPrice,
        mrp: line._unitMrp,
        lineTotal: line._lineTotal,
      })),
      totalItems,
      fulfillmentMode,
      pickupBranch: fulfillmentMode === "pickup" ? selectedBranchObj.id : "",
      pickupBranchLabel:
        fulfillmentMode === "pickup" ? selectedBranchObj.label : "",
      pickupSlot: fulfillmentMode === "pickup" ? pickupSlot : "",
      pincode:
        fulfillmentMode === "delivery"
          ? deliveryEstimate.pin
          : String(pincode || DEFAULT_PINCODE)
              .replace(/\D/g, "")
              .slice(0, 6),
      deliveryPlace:
        fulfillmentMode === "delivery" ? deliveryEstimate.place : "",
      deliveryZone: fulfillmentMode === "delivery" ? deliveryEstimate.zone : "",
      estimatedDelivery:
        fulfillmentMode === "delivery"
          ? deliveryEstimate.daysLabel
          : pickupSlot,
      customerName: customerName.trim(),
      customerPhone: customerPhone.trim(),
      customerEmail: customerEmail.trim(),
      address:
        fulfillmentMode === "pickup"
          ? `${selectedBranchObj.storeName} (${pickupSlot})`
          : `${address.trim()} (${deliveryEstimate.place}) - ${deliveryEstimate.pin}`,
      orderNote: orderNote.trim(),
      paymentMethod,
      upiId: selectedPaymentMeta.needsUpiInput ? upiId.trim() : "",
      mrpTotal,
      itemDiscount,
      subtotal,
      couponCode: couponDiscount > 0 ? couponInput : "",
      couponDiscount,
      totalSavings,
      deliveryFee,
      total: grandTotal,
      totalAmount: grandTotal,
      status: "Confirmed",
    };

    setSubmittingOrder(true);

    try {
      const { data } = await api.post("/orders", baseOrderPayload);
      const savedBackendOrder = data?.order || data?.data || null;
      const finalOrder =
        savedBackendOrder && typeof savedBackendOrder === "object"
          ? {
              ...baseOrderPayload,
              ...savedBackendOrder,
              id:
                savedBackendOrder.orderNumber ||
                savedBackendOrder.id ||
                savedBackendOrder._id ||
                baseOrderPayload.id,
            }
          : baseOrderPayload;

      onPlaceOrder && onPlaceOrder(finalOrder);
      onClearCart && onClearCart();
      setOrderSuccess(finalOrder);
    } catch (err) {
      if (err?.response?.status === 401) {
        setSessionUser(null);
        setErrorMsg(
          "Session expire ya login nahi hai. Order place karne se pehle login karein."
        );
        setShowLoginModal(true);
      } else {
        setErrorMsg(
          err?.response?.data?.message ||
            "Order place karne mein problem aayi. Dobara try karein."
        );
      }
    } finally {
      setSubmittingOrder(false);
    }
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
          {orderSuccess.fulfillmentMode === "delivery" &&
            orderSuccess.estimatedDelivery && (
              <p className="text-xs font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-lg py-1.5 px-3 inline-block">
                {orderSuccess.deliveryPlace} &bull; Estimated Delivery:{" "}
                {orderSuccess.estimatedDelivery}
              </p>
            )}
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

  if (!cartLines.length) {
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
    <div className="bg-gray-100 min-h-screen py-5 sm:py-7">
      <div className="max-w-[1280px] mx-auto px-3 sm:px-6 lg:px-8 space-y-4">
        <div className="bg-white rounded-xl border border-gray-200 p-4 space-y-3 shadow-xs">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <h1 className="text-lg sm:text-2xl font-black text-gray-900">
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
              <span className="font-extrabold uppercase tracking-wider text-orange-600">
                Step {activeStep} of 3 • {CHECKOUT_STEPS[activeStep - 1]?.label}
              </span>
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

          <div className="grid grid-cols-3 gap-2">
            {CHECKOUT_STEPS.map((item) => {
              const isCurrent = activeStep === item.step;
              const isDone = activeStep > item.step;
              return (
                <button
                  key={item.step}
                  type="button"
                  onClick={() => goToStep(item.step)}
                  className={`py-2 px-3 rounded-lg text-xs font-extrabold border text-center transition cursor-pointer ${
                    isCurrent
                      ? "bg-orange-500 text-white border-orange-500 shadow-2xs"
                      : isDone
                      ? "bg-emerald-50 text-emerald-800 border-emerald-200"
                      : "bg-gray-50 text-gray-600 border-gray-200 hover:bg-gray-100"
                  }`}
                >
                  {item.step}. {item.label}
                </button>
              );
            })}
          </div>

          {!loggedIn && (
            <div className="flex flex-wrap items-center justify-between gap-2 bg-amber-50 border border-amber-200 text-amber-900 rounded-xl px-3.5 py-2 text-xs">
              <span>
                Order place karne ke liye <strong>Login</strong> zaroori hai.
              </span>
              <button
                type="button"
                onClick={goToLogin}
                className="inline-flex items-center gap-1.5 bg-orange-500 hover:bg-orange-600 text-white font-bold px-3 py-1.5 rounded-lg transition cursor-pointer"
              >
                <LogIn className="w-3.5 h-3.5" />
                <span>Login Now</span>
              </button>
            </div>
          )}

          {fulfillmentMode === "delivery" && (
            <div className="space-y-1">
              <p className="text-xs font-semibold text-gray-700">
                {remainingFreeDelivery > 0 ? (
                  <>
                    <span className="text-orange-600 font-bold">
                      ₹{remainingFreeDelivery}
                    </span>{" "}
                    more for FREE All-India delivery
                  </>
                ) : (
                  <span className="text-emerald-700 font-bold">
                    FREE All-India Delivery unlocked!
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

        {activeStep === 1 && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
            <div className="lg:col-span-7 space-y-3">
              {cartLines.map((line) => {
                const isIncDisabled =
                  line._maxStock !== null && line._qty >= line._maxStock;

                return (
                  <div
                    key={line._lineKey}
                    className="bg-white rounded-xl border border-gray-200 p-4 flex flex-col sm:flex-row gap-4 sm:items-center shadow-xs"
                  >
                    <Link
                      to={`/product/${line._itemId}`}
                      className="w-20 h-20 rounded-lg bg-gray-50 border border-gray-100 p-2 shrink-0 flex items-center justify-center self-center sm:self-auto"
                    >
                      <img
                        src={line.image}
                        alt={line.title}
                        className="w-full h-full object-contain"
                      />
                    </Link>

                    <div className="flex-1 min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-[11px] font-bold text-orange-600 uppercase">
                          {line.brand || "ZD Mobile"}
                        </span>
                        {line._isPcLaptop && (
                          <span className="text-[10px] font-extrabold text-slate-800 bg-orange-50 border border-orange-200 px-2 py-0.5 rounded-md uppercase">
                            PC / Laptop
                          </span>
                        )}
                        {line._variantLabel && (
                          <span className="text-[11px] font-bold text-gray-700 bg-gray-100 border border-gray-200 px-2 py-0.5 rounded-md">
                            {line._variantLabel}
                          </span>
                        )}
                        {line._maxStock !== null && (
                          <span
                            className={`text-[11px] font-bold px-2 py-0.5 rounded-md ${
                              line._maxStock <= 0
                                ? "text-red-700 bg-red-50 border border-red-200"
                                : line._maxStock <= 3
                                ? "text-amber-700 bg-amber-50 border border-amber-200"
                                : "text-emerald-700 bg-emerald-50 border border-emerald-200"
                            }`}
                          >
                            {line._maxStock <= 0
                              ? "Out of Stock"
                              : `Max ${line._maxStock} available`}
                          </span>
                        )}
                      </div>

                      <Link
                        to={`/product/${line._itemId}`}
                        className="block text-sm sm:text-base font-extrabold text-gray-900 hover:text-orange-600 truncate mt-0.5"
                      >
                        {line.title}
                      </Link>

                      <div className="flex flex-wrap items-baseline gap-2 mt-1">
                        <span className="text-base font-black text-gray-900 tabular-nums">
                          ₹{line._unitPrice.toLocaleString("en-IN")}
                        </span>
                        {line._unitMrp > line._unitPrice && (
                          <span className="text-xs text-gray-400 line-through tabular-nums">
                            ₹{line._unitMrp.toLocaleString("en-IN")}
                          </span>
                        )}
                        <span className="text-[11px] text-gray-500">
                          per unit
                        </span>
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-3 mt-3 pt-2.5 border-t border-gray-100">
                        <div className="inline-flex items-center border border-gray-300 rounded-lg">
                          <button
                            type="button"
                            onClick={() =>
                              onUpdateQty &&
                              onUpdateQty(line._actionId, line._qty - 1)
                            }
                            className="p-1.5 hover:bg-gray-100 cursor-pointer"
                            aria-label="Decrease cart quantity"
                          >
                            <Minus className="w-3.5 h-3.5" />
                          </button>
                          <span className="px-3 text-xs font-bold tabular-nums">
                            {line._qty}
                          </span>
                          <button
                            type="button"
                            disabled={isIncDisabled}
                            onClick={() => handleIncreaseQty(line)}
                            className="p-1.5 hover:bg-gray-100 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
                            aria-label="Increase cart quantity"
                          >
                            <Plus className="w-3.5 h-3.5" />
                          </button>
                        </div>

                        <div className="flex items-center gap-4 text-xs font-semibold">
                          <button
                            type="button"
                            onClick={() => handleSaveLater(line)}
                            className="inline-flex items-center gap-1 text-gray-600 hover:text-orange-600 cursor-pointer"
                          >
                            <Bookmark className="w-3.5 h-3.5" /> Save
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              onRemoveItem && onRemoveItem(line._actionId)
                            }
                            className="inline-flex items-center gap-1 text-red-600 hover:underline cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" /> Remove
                          </button>
                        </div>
                      </div>
                    </div>

                    <div className="sm:text-right shrink-0">
                      <span className="text-[10px] uppercase tracking-wider text-gray-400 block">
                        Item Total
                      </span>
                      <span className="font-black text-gray-900 text-sm sm:text-base tabular-nums">
                        ₹{line._lineTotal.toLocaleString("en-IN")}
                      </span>
                    </div>
                  </div>
                );
              })}

              {quickAddons.length > 0 && (
                <div className="bg-white rounded-xl border border-gray-200 p-4 space-y-2.5 shadow-xs">
                  <h2 className="text-sm font-extrabold text-gray-900">
                    Frequently Bought Together
                  </h2>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                    {quickAddons.map((addon) => {
                      const addonPrice = getItemPrice(addon);
                      return (
                        <div
                          key={addon._id}
                          className="border border-gray-200 rounded-lg p-2 flex flex-col justify-between"
                        >
                          <div>
                            <img
                              src={addon.image}
                              alt={addon.title}
                              className="w-full h-16 object-contain bg-gray-50 rounded p-1 mb-1.5"
                            />
                            <p className="text-[11px] font-bold text-gray-900 line-clamp-1">
                              {addon.title}
                            </p>
                            <p className="text-xs font-black text-gray-900 mt-0.5 tabular-nums">
                              ₹{addonPrice.toLocaleString("en-IN")}
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={() => handleQuickAdd(addon)}
                            className={`mt-1.5 w-full text-[11px] font-bold py-1 rounded-md inline-flex items-center justify-center gap-1 cursor-pointer ${
                              addedId === addon._id
                                ? "bg-emerald-600 text-white"
                                : "bg-orange-500 hover:bg-orange-600 text-white"
                            }`}
                          >
                            <ShoppingCart className="w-3 h-3" />
                            {addedId === addon._id ? "Added" : "Add"}
                          </button>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {savedItems.length > 0 && (
                <div className="bg-white rounded-xl border border-gray-200 p-3.5 space-y-2 shadow-xs">
                  <h2 className="text-xs font-extrabold text-gray-900">
                    Saved for Later ({savedItems.length})
                  </h2>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {savedItems.map((s, idx) => {
                      const variantText = getItemVariantLabel(s);
                      return (
                        <div
                          key={getCartLineKey(s, idx)}
                          className="flex items-center justify-between border border-gray-200 rounded-lg p-2 text-xs"
                        >
                          <span className="font-bold text-gray-800 truncate pr-2">
                            {s.title}
                            {variantText ? ` (${variantText})` : ""} — ₹
                            {getItemPrice(s).toLocaleString("en-IN")}
                          </span>
                          <button
                            type="button"
                            onClick={() => handleMoveToCart(s, idx)}
                            className="text-orange-600 font-bold hover:underline shrink-0 cursor-pointer"
                          >
                            Move
                          </button>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>

            <div className="lg:col-span-5 bg-white rounded-xl border border-gray-200 p-4 sm:p-5 space-y-4 shadow-xs">
              <div className="flex items-center justify-between border-b border-gray-100 pb-2.5">
                <h2 className="text-base sm:text-lg font-black text-gray-900 flex items-center gap-1.5">
                  <Receipt className="w-4 h-4 text-orange-600" />
                  <span>Order Summary</span>
                </h2>
                <span className="text-[11px] font-bold text-gray-500">
                  {totalItems} {totalItems === 1 ? "Item" : "Items"}
                </span>
              </div>

              <div className="bg-orange-50/40 border border-orange-200/70 rounded-xl p-3 space-y-2">
                <p className="text-[11px] font-extrabold uppercase tracking-wider text-gray-700">
                  Item &amp; Spec Summary
                </p>
                <div className="space-y-2 divide-y divide-orange-200/50">
                  {cartLines.map((line) => (
                    <div
                      key={line._lineKey}
                      className="pt-2 first:pt-0 flex items-start justify-between gap-2 text-xs"
                    >
                      <div className="min-w-0">
                        <p className="font-bold text-gray-900 truncate">
                          {line.title}
                        </p>
                        <p className="text-[11px] text-gray-600 tabular-nums">
                          {line._isPcLaptop ? "PC / Laptop • " : ""}
                          {line._variantLabel ? `${line._variantLabel} • ` : ""}₹
                          {line._unitPrice.toLocaleString("en-IN")} × {line._qty}
                        </p>
                      </div>
                      <span className="font-extrabold text-gray-900 tabular-nums shrink-0">
                        ₹{line._lineTotal.toLocaleString("en-IN")}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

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

              <div className="space-y-1.5 text-xs sm:text-sm">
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
                      : "All-India Delivery Charges"}
                  </span>
                  <span
                    className={`font-bold tabular-nums ${
                      deliveryFee === 0 ? "text-emerald-700" : "text-gray-900"
                    }`}
                  >
                    {deliveryFee === 0 ? "FREE" : `₹${deliveryFee}`}
                  </span>
                </div>

                <div className="border-t border-gray-200 pt-2 flex items-baseline justify-between">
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

              {errorMsg && (
                <p className="text-xs text-red-600 font-bold bg-red-50 border border-red-200 rounded-lg px-3 py-2">
                  {errorMsg}
                </p>
              )}

              <button
                type="button"
                onClick={() => goToStep(2)}
                className="w-full bg-orange-500 hover:bg-orange-600 text-white font-extrabold text-xs sm:text-sm py-3 rounded-xl inline-flex items-center justify-center gap-1.5 transition cursor-pointer shadow-xs"
              >
                <span>Continue to Delivery</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}

        {activeStep === 2 && (
          <div className="max-w-xl mx-auto bg-white rounded-xl border border-gray-200 p-4 sm:p-6 space-y-4 shadow-xs">
            <div className="flex items-center justify-between border-b border-gray-100 pb-2.5">
              <h2 className="text-base sm:text-lg font-black text-gray-900">
                Step 2: Delivery / Pickup &amp; Customer Info
              </h2>
              <span className="text-xs font-black text-orange-600 tabular-nums">
                ₹{grandTotal.toLocaleString("en-IN")}
              </span>
            </div>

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
                <Store className="w-3.5 h-3.5" /> Store Pickup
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
              <div className="space-y-2.5 bg-orange-50/50 border border-orange-200/70 rounded-xl p-3">
                <div className="space-y-1">
                  <label
                    htmlFor="pickup-branch-dropdown"
                    className="flex items-center gap-1.5 text-[11px] font-extrabold text-gray-800"
                  >
                    <MapPin className="w-3.5 h-3.5 text-orange-600 shrink-0" />
                    <span>Select Pickup Branch</span>
                  </label>
                  <select
                    id="pickup-branch-dropdown"
                    value={pickupBranch}
                    onChange={(e) => setPickupBranch(e.target.value)}
                    className="w-full px-3 py-2 text-xs font-bold text-gray-900 border border-gray-300 rounded-lg bg-white focus:outline-none focus:border-orange-500 cursor-pointer"
                  >
                    {PICKUP_BRANCHES.map((branch) => (
                      <option key={branch.id} value={branch.id}>
                        {branch.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1">
                  <label
                    htmlFor="pickup-slot-dropdown"
                    className="flex items-center gap-1.5 text-[11px] font-bold text-gray-700"
                  >
                    <Clock className="w-3.5 h-3.5 text-orange-600 shrink-0" />
                    <span>Pickup Time Slot</span>
                  </label>
                  <select
                    id="pickup-slot-dropdown"
                    value={pickupSlot}
                    onChange={(e) => setPickupSlot(e.target.value)}
                    className="w-full px-3 py-2 text-xs font-semibold text-gray-900 border border-gray-300 rounded-lg bg-white focus:outline-none focus:border-orange-500 cursor-pointer"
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
              </div>
            )}

            <div className="space-y-2.5">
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
                <div className="space-y-2 bg-orange-50/40 border border-orange-200/70 rounded-xl p-3">
                  <div className="space-y-1">
                    <label
                      htmlFor="delivery-pincode-input"
                      className="flex items-center gap-1.5 text-[11px] font-extrabold text-gray-800"
                    >
                      <MapPin className="w-3.5 h-3.5 text-orange-600 shrink-0" />
                      <span>All-India Delivery Pincode *</span>
                    </label>
                    <input
                      id="delivery-pincode-input"
                      type="text"
                      inputMode="numeric"
                      maxLength={6}
                      value={pincode}
                      onChange={(e) =>
                        setPincode(
                          e.target.value.replace(/\D/g, "").slice(0, 6)
                        )
                      }
                      placeholder="Enter 6-digit Pincode (e.g. 380021, 110001)"
                      className="w-full px-3 py-2 text-xs sm:text-sm font-bold text-gray-900 bg-white border border-gray-300 rounded-lg focus:outline-none focus:border-orange-500 tabular-nums"
                    />
                    <p className="text-[11px] text-gray-600">
                      {deliveryEstimate.isComplete ? (
                        <>
                          Location:{" "}
                          <strong className="text-gray-900">
                            {deliveryEstimate.place}
                          </strong>{" "}
                          &bull; Est. Delivery:{" "}
                          <strong className="text-emerald-700">
                            {deliveryEstimate.daysLabel}
                          </strong>{" "}
                          &bull; Charge:{" "}
                          <strong className="text-gray-900">
                            {deliveryEstimate.fee === 0
                              ? "FREE"
                              : `₹${deliveryEstimate.fee}`}
                          </strong>
                        </>
                      ) : (
                        <span>
                          6-digit pincode daalte hi jagah, delivery days aur
                          charge dikhenge.
                        </span>
                      )}
                    </p>
                  </div>

                  <textarea
                    rows="2"
                    value={address}
                    onChange={(e) => setAddress(e.target.value)}
                    placeholder="Full Delivery Address with House/Flat No., Landmark & City *"
                    className="w-full px-3 py-2 text-xs sm:text-sm bg-white border border-gray-300 rounded-lg focus:outline-none focus:border-orange-500"
                  />
                </div>
              )}

              <input
                type="text"
                value={orderNote}
                onChange={(e) => setOrderNote(e.target.value)}
                placeholder="Delivery / Pickup Note (Optional)"
                className="w-full px-3 py-2 text-xs border border-gray-300 rounded-lg focus:outline-none focus:border-orange-500"
              />
            </div>

            {errorMsg && (
              <p className="text-xs text-red-600 font-bold bg-red-50 border border-red-200 rounded-lg px-3 py-2">
                {errorMsg}
              </p>
            )}

            <div className="grid grid-cols-2 gap-2.5 pt-1">
              <button
                type="button"
                onClick={() => goToStep(1)}
                className="px-3 py-3 rounded-xl border border-gray-300 text-xs sm:text-sm font-bold text-gray-700 hover:bg-gray-50 inline-flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <ArrowLeft className="w-4 h-4" />
                <span>Back</span>
              </button>
              <button
                type="button"
                onClick={handleNextFromDeliveryStep}
                className="px-3 py-3 rounded-xl bg-orange-500 hover:bg-orange-600 text-xs sm:text-sm font-extrabold text-white inline-flex items-center justify-center gap-1.5 cursor-pointer shadow-xs"
              >
                <span>Continue to Payment</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}

        {activeStep === 3 && (
          <form
            onSubmit={handleCheckout}
            className="max-w-xl mx-auto bg-white rounded-xl border border-gray-200 p-4 sm:p-6 space-y-4 shadow-xs"
          >
            <div className="bg-gray-50 border border-gray-200 rounded-xl p-3 flex items-center justify-between gap-2 text-xs">
              <div className="min-w-0">
                <p className="text-[10px] font-bold uppercase text-gray-400">
                  {fulfillmentMode === "pickup"
                    ? "Store Pickup"
                    : "Home Delivery"}{" "}
                  • {customerName || "Customer"}
                </p>
                <p className="font-bold text-gray-900 truncate">
                  {fulfillmentMode === "pickup"
                    ? `${selectedBranchObj.shortLabel} • ${pickupSlot}`
                    : `${address || "Address pending"} (${pincode})`}
                </p>
              </div>
              <span className="font-black text-orange-600 tabular-nums shrink-0 text-sm">
                ₹{grandTotal.toLocaleString("en-IN")}
              </span>
            </div>

            <div className="flex items-center justify-between">
              <h2 className="text-sm sm:text-base font-black uppercase tracking-wider text-gray-800">
                Step 3: Select a Payment Method
              </h2>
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
                    className={`flex items-start gap-2.5 p-2.5 rounded-xl border cursor-pointer transition ${
                      active
                        ? "border-orange-500 bg-orange-50/70 shadow-2xs"
                        : "border-gray-200 hover:bg-gray-50"
                    }`}
                  >
                    <input
                      type="radio"
                      name="paymentMethod"
                      checked={active}
                      onChange={() => setPaymentMethod(option.id)}
                      className="mt-1 accent-orange-600 cursor-pointer"
                    />
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs sm:text-sm font-extrabold text-gray-900">
                          {option.title}
                        </span>
                        <Icon
                          className={`w-4 h-4 shrink-0 ${
                            active ? "text-orange-600" : "text-gray-500"
                          }`}
                        />
                      </div>
                      <p className="text-[11px] text-gray-500 leading-snug mt-0.5">
                        {option.subtitle}
                      </p>

                      {active && option.needsUpiInput && (
                        <div
                          onClick={(e) => e.stopPropagation()}
                          className="mt-2 pt-2 border-t border-orange-200/70"
                        >
                          <input
                            type="text"
                            value={upiId}
                            onChange={(e) => setUpiId(e.target.value)}
                            placeholder="Enter UPI ID (e.g. name@okaxis) — Optional"
                            className="w-full px-2.5 py-1.5 text-xs bg-white border border-gray-300 rounded-lg focus:outline-none focus:border-orange-500"
                          />
                        </div>
                      )}
                    </div>
                  </label>
                );
              })}
            </div>

            {errorMsg && (
              <p className="text-xs text-red-600 font-bold bg-red-50 border border-red-200 rounded-lg px-3 py-2">
                {errorMsg}
              </p>
            )}

            <div className="flex items-center gap-2.5 pt-1">
              <button
                type="button"
                onClick={() => goToStep(2)}
                className="px-3.5 py-3 rounded-xl border border-gray-300 text-xs sm:text-sm font-bold text-gray-700 hover:bg-gray-50 inline-flex items-center justify-center gap-1.5 cursor-pointer shrink-0"
              >
                <ArrowLeft className="w-4 h-4" />
                <span>Back</span>
              </button>

              <button
                type="submit"
                disabled={submittingOrder}
                className="flex-1 bg-orange-500 hover:bg-orange-600 disabled:opacity-60 text-white font-extrabold text-xs sm:text-sm py-3 rounded-xl transition cursor-pointer shadow-sm"
              >
                {submittingOrder
                  ? "Order Place Ho Raha Hai..."
                  : `Place Order • ₹${grandTotal.toLocaleString("en-IN")}`}
              </button>
            </div>
          </form>
        )}
      </div>

      {showLoginModal && (
        <div
          onClick={() => setShowLoginModal(false)}
          className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white w-full max-w-sm rounded-2xl border border-gray-200 shadow-2xl p-5 space-y-4"
          >
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="w-9 h-9 rounded-full bg-orange-100 text-orange-600 flex items-center justify-center shrink-0">
                  <LogIn className="w-4 h-4" />
                </span>
                <div>
                  <h3 className="text-sm sm:text-base font-black text-gray-900">
                    Login Required
                  </h3>
                  <p className="text-[11px] text-gray-500">
                    Order place karne ke liye account mein login karein
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowLoginModal(false)}
                className="p-1 rounded-lg text-gray-400 hover:text-gray-700 hover:bg-gray-100 cursor-pointer"
                aria-label="Close login modal"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <p className="text-xs text-gray-600 leading-relaxed">
              Aapka cart safe hai. Login karne ke baad aap turant apna order
              confirm kar sakte hain.
            </p>

            <div className="flex items-center justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={() => setShowLoginModal(false)}
                className="px-3.5 py-2 rounded-lg border border-gray-300 text-xs font-bold text-gray-700 hover:bg-gray-50 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={goToLogin}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-orange-500 hover:bg-orange-600 text-xs font-extrabold text-white cursor-pointer shadow-xs"
              >
                <LogIn className="w-3.5 h-3.5" />
                <span>Login to Continue</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Cart;