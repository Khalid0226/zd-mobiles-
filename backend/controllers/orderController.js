import mongoose from "mongoose";
import Order from "../models/Order.js";
import Product from "../models/Product.js";

const toNonNegNumber = (val, fallback = 0) => {
  const num = Number(val);
  return Number.isFinite(num) && num >= 0 ? num : fallback;
};

const toSignedNumber = (val, fallback = 0) => {
  const num = Number(val);
  return Number.isFinite(num) ? num : fallback;
};

const toNonNegInt = (val, fallback = 0) => {
  const num = Number(val);
  return Number.isFinite(num) ? Math.max(0, Math.floor(num)) : fallback;
};

const normalizePhone = (phone = "") => String(phone || "").replace(/\D/g, "");

const FREE_DELIVERY_THRESHOLD = 999;

const ALLOWED_ORDER_STATUSES = [
  "Pending",
  "Confirmed",
  "Shipped",
  "Out for Delivery",
  "Ready for Pickup",
  "Delivered",
  "Cancelled",
];

const NON_CANCELLABLE_FOR_CUSTOMER = new Set([
  "shipped",
  "out for delivery",
  "out_for_delivery",
  "delivered",
  "picked up",
  "picked_up",
  "cancelled",
  "canceled",
]);

const formatOrderResponse = (ord) => {
  const obj = ord.toObject ? ord.toObject() : ord;
  const isPickup = obj.fulfillmentMode === "pickup";
  const trackingNumber = isPickup
    ? ""
    : String(obj.trackingNumber || obj.trackingNo || "").trim();
  const courierPartner = isPickup
    ? ""
    : String(obj.courierPartner || obj.courierName || obj.courier || "").trim();

  const formattedItems = Array.isArray(obj.items)
    ? obj.items.map((it) => {
        const qty = Math.max(1, toNonNegInt(it?.qty, 1));
        const price = toNonNegNumber(it?.price, 0);
        const lineTotal =
          it?.lineTotal !== undefined
            ? toNonNegNumber(it.lineTotal, price * qty)
            : price * qty;
        return {
          ...it,
          qty,
          price,
          lineTotal,
        };
      })
    : [];

  return {
    ...obj,
    items: formattedItems,
    id: obj.orderNumber || String(obj._id),
    total: toNonNegNumber(obj.totalAmount, 0),
    trackingNumber,
    courierPartner,
  };
};

const findProductDocById = async (rawId) => {
  const cleanId = String(rawId || "").trim();
  if (!cleanId || !mongoose.Types.ObjectId.isValid(cleanId)) {
    return null;
  }
  return Product.findById(cleanId);
};

const hasExplicitVariantStock = (v) =>
  v &&
  v.stock !== undefined &&
  v.stock !== null &&
  String(v.stock).trim() !== "" &&
  Number.isFinite(Number(v.stock));

const syncVariantInStockFlags = (productDoc) => {
  if (!Array.isArray(productDoc?.variants)) return;
  productDoc.variants.forEach((v) => {
    if (hasExplicitVariantStock(v)) {
      v.stock = toNonNegInt(v.stock, 0);
      v.inStock = v.stock > 0;
    }
  });
};

const recalculateProductTotalStockFromVariants = (productDoc, fallbackStock) => {
  if (!Array.isArray(productDoc?.variants) || productDoc.variants.length === 0) {
    return toNonNegInt(fallbackStock, 0);
  }

  let hasAnyVariantStock = false;
  let sumVariantStock = 0;

  for (const v of productDoc.variants) {
    if (hasExplicitVariantStock(v)) {
      hasAnyVariantStock = true;
      const cleanVStock = toNonNegInt(v.stock, 0);
      v.stock = cleanVStock;
      v.inStock = cleanVStock > 0;
      sumVariantStock += cleanVStock;
    }
  }

  return hasAnyVariantStock ? sumVariantStock : toNonNegInt(fallbackStock, 0);
};

const findMatchingVariantIndex = (variants = [], rawVariantLabel = "") => {
  const target = String(rawVariantLabel || "")
    .trim()
    .toLowerCase();
  if (!target || !Array.isArray(variants)) return -1;

  const exactIdx = variants.findIndex(
    (v) =>
      String(v?.label || v?.name || "")
        .trim()
        .toLowerCase() === target
  );
  if (exactIdx !== -1) return exactIdx;

  return variants.findIndex((v) => {
    const label = String(v?.label || v?.name || "")
      .trim()
      .toLowerCase();
    return label && target.includes(label);
  });
};

const computeServerDeliveryFee = (fulfillmentMode, pincode = "", subtotal = 0) => {
  if (fulfillmentMode !== "delivery") return 0;
  if (subtotal >= FREE_DELIVERY_THRESHOLD) return 0;

  const pin = String(pincode || "").replace(/\D/g, "").slice(0, 6);
  if (!/^[1-9]\d{5}$/.test(pin)) return 49;
  if (pin.startsWith("380")) return 49;
  if (pin.startsWith("387")) return 59;
  if (/^(36|37|38|39)/.test(pin)) return 69;
  if (["110", "400", "560", "500", "600", "700"].some((p) => pin.startsWith(p))) {
    return 79;
  }
  return 99;
};

const computeServerCouponDiscount = (rawCode = "", subtotal = 0) => {
  const code = String(rawCode || "").trim().toUpperCase();
  if (!code) return { couponCode: "", couponDiscount: 0 };
  if (code === "ZD100" && subtotal >= 499) {
    return { couponCode: "ZD100", couponDiscount: 100 };
  }
  if (code === "GOMTIPUR50" && subtotal >= 299) {
    return { couponCode: "GOMTIPUR50", couponDiscount: 50 };
  }
  return { couponCode: "", couponDiscount: 0 };
};

const deductStockForItems = async (normalizedItems) => {
  const groupedByProduct = new Map();

  for (const item of normalizedItems) {
    const pid = String(item?.productId || "").trim();
    if (!mongoose.Types.ObjectId.isValid(pid)) continue;

    if (!groupedByProduct.has(pid)) {
      groupedByProduct.set(pid, { totalQty: 0, entries: [] });
    }
    const bucket = groupedByProduct.get(pid);
    bucket.totalQty += toNonNegInt(item.qty, 1);
    bucket.entries.push({
      ...item,
      qty: toNonNegInt(item.qty, 1),
    });
  }

  const loadedProducts = new Map();

  for (const [pid, bucket] of groupedByProduct.entries()) {
    const prod = await findProductDocById(pid);
    if (!prod) continue;

    const hasVariantsWithStock =
      Array.isArray(prod.variants) &&
      prod.variants.some((v) => hasExplicitVariantStock(v));

    const currentTotalStock = hasVariantsWithStock
      ? recalculateProductTotalStockFromVariants(prod, prod.stock)
      : toNonNegInt(prod.stock, 0);

    if (bucket.totalQty > currentTotalStock) {
      return {
        ok: false,
        message: `"${prod.title}" ke liye sirf ${currentTotalStock} piece stock mein available hai (requested: ${bucket.totalQty}).`,
      };
    }

    const perVariantRequested = new Map();
    let nonVariantRequested = 0;

    for (const entry of bucket.entries) {
      const vIdx = findMatchingVariantIndex(prod.variants, entry.variant);
      if (vIdx !== -1 && hasExplicitVariantStock(prod.variants[vIdx])) {
        const prevReq = perVariantRequested.get(vIdx) || 0;
        const nextReq = prevReq + entry.qty;
        const vAvail = toNonNegInt(prod.variants[vIdx].stock, 0);
        if (nextReq > vAvail) {
          return {
            ok: false,
            message: `"${prod.title}" (${prod.variants[vIdx].label}) ke liye sirf ${vAvail} piece available hai.`,
          };
        }
        perVariantRequested.set(vIdx, nextReq);
      } else {
        nonVariantRequested += entry.qty;
      }
    }

    if (nonVariantRequested > currentTotalStock) {
      return {
        ok: false,
        message: `"${prod.title}" ke liye sirf ${currentTotalStock} piece stock mein available hai (requested: ${nonVariantRequested}).`,
      };
    }

    loadedProducts.set(pid, {
      prod,
      hasVariantsWithStock,
      currentTotalStock,
      perVariantRequested,
      nonVariantRequested,
      prevStock: toNonNegInt(prod.stock, 0),
      prevVariants: Array.isArray(prod.variants)
        ? prod.variants.map((v) => ({
            label: v.label,
            priceDelta: v.priceDelta,
            stock: v.stock,
            inStock: v.inStock,
          }))
        : [],
    });
  }

  const savedSnapshots = [];
  try {
    for (const [, state] of loadedProducts.entries()) {
      const {
        prod,
        hasVariantsWithStock,
        currentTotalStock,
        perVariantRequested,
        nonVariantRequested,
      } = state;

      if (perVariantRequested.size > 0) {
        for (const [vIdx, reqQty] of perVariantRequested.entries()) {
          const curVStock = toNonNegInt(prod.variants[vIdx].stock, 0);
          const nextVStock = Math.max(0, curVStock - reqQty);
          prod.variants[vIdx].stock = nextVStock;
          prod.variants[vIdx].inStock = nextVStock > 0;
        }
        prod.stock = recalculateProductTotalStockFromVariants(prod, prod.stock);
      } else {
        prod.stock = Math.max(0, currentTotalStock - nonVariantRequested);
        if (hasVariantsWithStock) {
          syncVariantInStockFlags(prod);
        }
      }

      await prod.save();
      savedSnapshots.push(state);
    }

    return { ok: true };
  } catch (err) {
    for (const snap of savedSnapshots) {
      try {
        snap.prod.stock = snap.prevStock;
        snap.prod.variants = snap.prevVariants;
        await snap.prod.save();
      } catch {
        // Best-effort rollback
      }
    }
    throw err;
  }
};

const restoreStockForOrder = async (orderDoc) => {
  const items = Array.isArray(orderDoc?.items) ? orderDoc.items : [];
  if (items.length === 0) return;

  const groupedByProduct = new Map();

  for (const item of items) {
    const pid = String(item?.productId || "").trim();
    const qty = Math.max(1, toNonNegInt(item?.qty, 1));
    if (!mongoose.Types.ObjectId.isValid(pid)) continue;

    if (!groupedByProduct.has(pid)) {
      groupedByProduct.set(pid, { entries: [] });
    }
    groupedByProduct.get(pid).entries.push({ ...item, qty });
  }

  for (const [pid, bucket] of groupedByProduct.entries()) {
    const prod = await findProductDocById(pid);
    if (!prod) continue;

    const perVariantRestore = new Map();
    let nonVariantRestore = 0;

    for (const entry of bucket.entries) {
      const vIdx = findMatchingVariantIndex(prod.variants, entry.variant);
      if (vIdx !== -1 && hasExplicitVariantStock(prod.variants[vIdx])) {
        perVariantRestore.set(vIdx, (perVariantRestore.get(vIdx) || 0) + entry.qty);
      } else {
        nonVariantRestore += entry.qty;
      }
    }

    if (perVariantRestore.size > 0) {
      for (const [vIdx, restQty] of perVariantRestore.entries()) {
        const curVStock = toNonNegInt(prod.variants[vIdx].stock, 0);
        const nextVStock = curVStock + restQty;
        prod.variants[vIdx].stock = nextVStock;
        prod.variants[vIdx].inStock = nextVStock > 0;
      }
      prod.stock = recalculateProductTotalStockFromVariants(prod, prod.stock);
    } else if (nonVariantRestore > 0) {
      prod.stock = toNonNegInt(prod.stock, 0) + nonVariantRestore;
      syncVariantInStockFlags(prod);
    }

    await prod.save();
  }
};

// POST /api/orders
export const createOrder = async (req, res) => {
  try {
    const body = req.body || {};
    const rawItems = Array.isArray(body.items) ? body.items : [];

    if (rawItems.length === 0) {
      return res.status(400).json({
        ok: false,
        message:
          "Order place karne ke liye cart mein kam se kam 1 item hona chahiye.",
      });
    }

    const cleanName = String(body.customerName ?? req.user?.name ?? "").trim();
    const cleanPhone = String(
      body.customerPhone ?? req.user?.phone ?? ""
    ).trim();
    const cleanEmail = String(body.customerEmail ?? req.user?.email ?? "")
      .trim()
      .toLowerCase();
    const cleanAddress = String(body.address ?? "").trim();

    if (!cleanName || !cleanPhone || !cleanAddress) {
      return res.status(400).json({
        ok: false,
        message: "Customer name, phone aur address/store zaroori hai.",
      });
    }

    const normalizedItems = [];

    for (let idx = 0; idx < rawItems.length; idx += 1) {
      const item = rawItems[idx] || {};
      const qty = Math.max(1, toNonNegInt(item.qty ?? item.quantity, 1));
      const rawPid = String(item.productId || item._id || item.id || "").trim();
      const variant = String(
        item.variant || item.storage || item.ram || item.selectedVariant || ""
      ).trim();
      const color = String(
        item.color || item.colour || item.selectedColor || ""
      ).trim();

      const dbProd = await findProductDocById(rawPid);
      if (rawPid && mongoose.Types.ObjectId.isValid(rawPid) && !dbProd) {
        return res.status(404).json({
          ok: false,
          message: "Cart mein ek ya zyada products catalog mein nahi mile.",
        });
      }

      let price = toNonNegNumber(item.price ?? item.sellingPrice, 0);
      let mrp = Math.max(price, toNonNegNumber(item.mrp ?? item.originalPrice, price));
      let title = String(item.title || item.name || "Store Item").trim();
      let brand = String(item.brand || "ZD Mobile").trim();
      let image = String(item.image || "");

      if (dbProd) {
        const basePrice = toNonNegNumber(
          dbProd.price ?? dbProd.sellingPrice,
          price
        );
        const baseMrp = Math.max(
          basePrice,
          toNonNegNumber(dbProd.mrp ?? dbProd.originalPrice, basePrice)
        );
        const vIdx = findMatchingVariantIndex(dbProd.variants, variant);
        const matchedVariant = vIdx !== -1 ? dbProd.variants[vIdx] : null;
        const delta = matchedVariant
          ? toSignedNumber(matchedVariant.priceDelta, 0)
          : 0;

        price = Math.max(0, basePrice + delta);
        mrp =
          matchedVariant &&
          toNonNegNumber(matchedVariant.mrp, 0) > price
            ? toNonNegNumber(matchedVariant.mrp, price)
            : Math.max(price, baseMrp + Math.max(0, delta));

        title = String(dbProd.title || dbProd.name || title).trim();
        brand = String(dbProd.brand || brand).trim();
        image =
          image ||
          String(
            dbProd.image ||
              (Array.isArray(dbProd.images) ? dbProd.images[0] : "") ||
              ""
          ).trim();
      }

      const lineTotal = price * qty;

      normalizedItems.push({
        productId: rawPid || `item_${idx + 1}`,
        title,
        brand,
        variant,
        color,
        image,
        qty,
        price,
        mrp,
        lineTotal,
      });
    }

    const stockCheck = await deductStockForItems(normalizedItems);
    if (!stockCheck.ok) {
      return res.status(400).json({
        ok: false,
        message: stockCheck.message,
      });
    }

    const computedItemsCount = normalizedItems.reduce(
      (sum, it) => sum + it.qty,
      0
    );
    const subtotal = normalizedItems.reduce((sum, it) => sum + it.lineTotal, 0);
    const mrpTotal = normalizedItems.reduce(
      (sum, it) => sum + it.mrp * it.qty,
      0
    );

    const fulfillmentMode =
      body.fulfillmentMode === "delivery" ? "delivery" : "pickup";
    const cleanPincode =
      String(body.pincode ?? req.user?.pincode ?? "380021")
        .replace(/\D/g, "")
        .slice(0, 6) || "380021";

    const itemDiscount = Math.max(0, mrpTotal - subtotal);
    const { couponCode, couponDiscount } = computeServerCouponDiscount(
      body.couponCode,
      subtotal
    );
    const deliveryFee = computeServerDeliveryFee(
      fulfillmentMode,
      cleanPincode,
      subtotal
    );
    const totalAmount = Math.max(0, subtotal - couponDiscount + deliveryFee);
    const totalSavings = itemDiscount + couponDiscount;

    const providedOrderNum = String(body.id || body.orderNumber || "").trim();
    let orderNumber =
      providedOrderNum ||
      `ZD-${Math.floor(100000 + Math.random() * 900000)}`;

    const existingOrder = await Order.findOne({ orderNumber }).lean();
    if (existingOrder) {
      orderNumber = `ZD-${Math.floor(100000 + Math.random() * 900000)}-${Date.now()
        .toString()
        .slice(-3)}`;
    }

    const sessionUserId = req.user?._id || req.session?.userId || null;

    const created = await Order.create({
      orderNumber,
      user: sessionUserId,
      customerName: cleanName,
      customerPhone: cleanPhone,
      customerEmail: cleanEmail,
      fulfillmentMode,
      pickupBranch: String(body.pickupBranch || "").trim(),
      pickupBranchLabel: String(body.pickupBranchLabel || "").trim(),
      pickupSlot: String(body.pickupSlot || "").trim(),
      pincode: cleanPincode,
      deliveryPlace: String(body.deliveryPlace || "").trim(),
      deliveryZone: String(body.deliveryZone || "").trim(),
      estimatedDelivery: String(body.estimatedDelivery || "").trim(),
      address: cleanAddress,
      orderNote: String(body.orderNote || "").trim(),
      paymentMethod: String(
        body.paymentMethod || "UPI (GPay / PhonePe / Paytm)"
      ).trim(),
      upiId: String(body.upiId || "").trim(),
      items: normalizedItems,
      totalItems: computedItemsCount,
      mrpTotal,
      itemDiscount,
      subtotal,
      couponCode,
      couponDiscount,
      totalSavings,
      deliveryFee,
      totalAmount,
      status: "Confirmed",
      trackingNumber:
        fulfillmentMode === "pickup"
          ? ""
          : String(body.trackingNumber || body.trackingNo || "").trim(),
      courierPartner:
        fulfillmentMode === "pickup"
          ? ""
          : String(
              body.courierPartner || body.courierName || body.courier || ""
            ).trim(),
    });

    return res.status(201).json({
      ok: true,
      message: "Order placed successfully",
      order: formatOrderResponse(created),
    });
  } catch (error) {
    return res.status(500).json({
      ok: false,
      message: error.message || "Order create karne mein problem aayi",
    });
  }
};

// GET /api/orders/my
export const getMyOrders = async (req, res) => {
  try {
    const cleanUserPhone = normalizePhone(req.user?.phone);
    const orConditions = [];

    if (req.user?._id) {
      orConditions.push({ user: req.user._id });
    }
    if (req.user?.phone) {
      orConditions.push({ customerPhone: req.user.phone });
    }
    if (cleanUserPhone.length >= 10) {
      const last10 = cleanUserPhone.slice(-10);
      orConditions.push({
        customerPhone: { $regex: `${last10}$` },
      });
    }

    const orders =
      orConditions.length > 0
        ? await Order.find({ $or: orConditions }).sort({ createdAt: -1 })
        : [];

    return res.status(200).json({
      ok: true,
      orders: orders.map(formatOrderResponse),
    });
  } catch (error) {
    return res.status(500).json({
      ok: false,
      message: error.message || "Orders fetch karne mein problem aayi",
    });
  }
};

// GET /api/orders (Admin)
export const getAllOrders = async (req, res) => {
  try {
    const orders = await Order.find().sort({ createdAt: -1 });
    return res.status(200).json({
      ok: true,
      orders: orders.map(formatOrderResponse),
    });
  } catch (error) {
    return res.status(500).json({
      ok: false,
      message: error.message || "All orders fetch karne mein problem aayi",
    });
  }
};

// PATCH /api/orders/:id/status (Admin & Customer Cancel)
export const updateOrderStatus = async (req, res) => {
  try {
    const {
      status,
      cancelReason,
      trackingNumber,
      trackingNo,
      courierPartner,
      courierName,
      courier,
    } = req.body || {};

    if (!ALLOWED_ORDER_STATUSES.includes(status)) {
      return res.status(400).json({
        ok: false,
        message: "Invalid order status",
      });
    }

    const orderIdParam = String(req.params.id || "").trim();
    const order =
      (mongoose.Types.ObjectId.isValid(orderIdParam) &&
        (await Order.findById(orderIdParam))) ||
      (await Order.findOne({ orderNumber: orderIdParam }));

    if (!order) {
      return res.status(404).json({
        ok: false,
        message: `Order nahi mila (${orderIdParam})`,
      });
    }

    const role = String(req.user?.role || "").toLowerCase();
    const isAdmin = role === "admin";

    const orderPhoneDigits = normalizePhone(order.customerPhone);
    const userPhoneDigits = normalizePhone(req.user?.phone);
    const isOwner =
      (order.user &&
        req.user?._id &&
        String(order.user) === String(req.user._id)) ||
      (orderPhoneDigits.length >= 10 &&
        userPhoneDigits.length >= 10 &&
        orderPhoneDigits.slice(-10) === userPhoneDigits.slice(-10));

    if (!isAdmin && !isOwner) {
      return res.status(403).json({
        ok: false,
        message: "Aapko is order ka status change karne ki permission nahi hai",
      });
    }

    const prevStatus = String(order.status || "");
    const prevStatusLower = prevStatus.toLowerCase().trim();
    const wasAlreadyCancelled = prevStatusLower === "cancelled";
    const wasAlreadyDelivered = prevStatusLower === "delivered";

    if (wasAlreadyCancelled && String(status).toLowerCase() !== "cancelled") {
      return res.status(400).json({
        ok: false,
        message: "Cancelled order ka status dubara change nahi ho sakta",
      });
    }

    if (wasAlreadyDelivered && String(status).toLowerCase() !== "delivered") {
      return res.status(400).json({
        ok: false,
        message: "Delivered order ka status change nahi ho sakta",
      });
    }

    if (!isAdmin && status !== "Cancelled") {
      return res.status(403).json({
        ok: false,
        message: "Customer sirf order cancel kar sakta hai",
      });
    }

    if (!isAdmin && status === "Cancelled") {
      if (NON_CANCELLABLE_FOR_CUSTOMER.has(prevStatusLower)) {
        return res.status(400).json({
          ok: false,
          message: `Order "${order.status}" ho chuka hai, ab cancel nahi kiya ja sakta.`,
        });
      }
    }

    const isPickupOrder = order.fulfillmentMode === "pickup";
    const cleanTracking = isPickupOrder
      ? ""
      : String(trackingNumber ?? trackingNo ?? "").trim();
    const cleanCourier = isPickupOrder
      ? ""
      : String(courierPartner ?? courierName ?? courier ?? "").trim();

    if (
      isAdmin &&
      !isPickupOrder &&
      status === "Out for Delivery" &&
      !cleanTracking
    ) {
      return res.status(400).json({
        ok: false,
        message: "Out for Delivery ke liye tracking number zaroori hai",
      });
    }

    const cleanReason =
      typeof cancelReason === "string" ? cancelReason.trim().slice(0, 300) : "";

    if (!isAdmin && status === "Cancelled" && !cleanReason) {
      return res.status(400).json({
        ok: false,
        message: "Order cancel karne ke liye reason zaroori hai",
      });
    }

    if (!wasAlreadyCancelled && status === "Cancelled") {
      await restoreStockForOrder(order);
    }

    order.status = status;

    if (isPickupOrder) {
      order.trackingNumber = "";
      order.courierPartner = "";
    } else if (status === "Out for Delivery") {
      order.trackingNumber = cleanTracking;
      if (cleanCourier) {
        order.courierPartner = cleanCourier;
      }
    } else if (cleanTracking) {
      order.trackingNumber = cleanTracking;
      if (cleanCourier) {
        order.courierPartner = cleanCourier;
      }
    }

    if (status === "Cancelled") {
      if (cleanReason) {
        order.cancelReason = cleanReason;
      }
      order.cancelledAt = order.cancelledAt || new Date();
    } else {
      order.cancelReason = "";
      order.cancelledAt = null;
    }

    const updatedOrder = await order.save();

    return res.status(200).json({
      ok: true,
      message: "Order status updated",
      order: formatOrderResponse(updatedOrder),
    });
  } catch (error) {
    console.error("updateOrderStatus error:", error);
    return res.status(500).json({
      ok: false,
      message: error.message || "Order status update nahi ho paya",
    });
  }
};