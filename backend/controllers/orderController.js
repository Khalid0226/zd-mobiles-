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

const toPlainItem = (item = {}) => {
  const obj = item?.toObject ? item.toObject() : item;
  return {
    ...obj,
    color: String(obj?.color || obj?.colour || obj?.selectedColor || "").trim(),
    variant: String(
      obj?.variant || obj?.storage || obj?.ram || obj?.selectedVariant || ""
    ).trim(),
    qty: Math.max(1, toNonNegInt(obj?.qty ?? obj?.quantity, 1)),
  };
};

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

const extractObjectIdString = (rawVal) => {
  if (!rawVal) return "";
  if (typeof rawVal === "object") {
    const nested = rawVal._id || rawVal.id || rawVal.$oid || "";
    return String(nested || "").trim();
  }
  return String(rawVal || "").trim();
};

const findProductDocByItem = async (item = {}) => {
  const plain = toPlainItem(item);
  const candidates = [
    extractObjectIdString(plain.productId),
    extractObjectIdString(plain._id),
    extractObjectIdString(plain.id),
    extractObjectIdString(plain.product?._id),
    extractObjectIdString(plain.product?.id),
  ].filter(Boolean);

  for (const cand of candidates) {
    if (mongoose.Types.ObjectId.isValid(cand)) {
      const doc = await Product.findById(cand);
      if (doc) return doc;
    }
  }

  const cleanTitle = String(plain.title || plain.name || "").trim();
  const cleanBrand = String(plain.brand || "").trim();
  if (cleanTitle) {
    const query = cleanBrand
      ? { title: cleanTitle, brand: cleanBrand }
      : { title: cleanTitle };
    const byTitle = await Product.findOne(query);
    if (byTitle) return byTitle;
  }

  return null;
};

const hasExplicitStock = (obj) =>
  obj &&
  obj.stock !== undefined &&
  obj.stock !== null &&
  String(obj.stock).trim() !== "" &&
  Number.isFinite(Number(obj.stock));

const getRamRomLabel = (opt) => {
  if (!opt) return "";
  const ram = String(opt.ram || "").trim();
  const rom = String(opt.rom || opt.storage || "").trim();
  return (
    String(opt.label || opt.name || "").trim() ||
    [ram, rom].filter(Boolean).join(" + ")
  );
};

const findMatchingColorIndex = (colorOptions = [], rawColor = "") => {
  const target = String(rawColor || "")
    .trim()
    .toLowerCase();
  if (!target || !Array.isArray(colorOptions) || colorOptions.length === 0) {
    return -1;
  }

  const exactIdx = colorOptions.findIndex(
    (c) =>
      String(c?.name || c?.color || c?.label || "")
        .trim()
        .toLowerCase() === target
  );
  if (exactIdx !== -1) return exactIdx;

  return colorOptions.findIndex((c) => {
    const cName = String(c?.name || c?.color || c?.label || "")
      .trim()
      .toLowerCase();
    return cName && (target.includes(cName) || cName.includes(target));
  });
};

const normalizeCompact = (s) =>
  String(s || "")
    .toLowerCase()
    .replace(/\s+/g, "")
    .replace(/[+/|,()-]/g, "");

const extractSpecTokens = (s) => {
  const matches = String(s || "")
    .toLowerCase()
    .match(/\d+\s*(gb|tb|mb)/g);
  return matches ? matches.map((m) => m.replace(/\s+/g, "")) : [];
};

const findMatchingRamRomIndex = (ramRomList = [], rawVariantLabel = "") => {
  const target = String(rawVariantLabel || "")
    .trim()
    .toLowerCase();
  if (!target || !Array.isArray(ramRomList) || ramRomList.length === 0) {
    return -1;
  }

  const targetCompact = normalizeCompact(target);

  const exactIdx = ramRomList.findIndex((opt) => {
    const lbl = getRamRomLabel(opt).toLowerCase();
    return (
      lbl === target ||
      (targetCompact && normalizeCompact(lbl) === targetCompact)
    );
  });
  if (exactIdx !== -1) return exactIdx;

  const partialIdx = ramRomList.findIndex((opt) => {
    const lbl = getRamRomLabel(opt).toLowerCase();
    return lbl && (target.includes(lbl) || lbl.includes(target));
  });
  if (partialIdx !== -1) return partialIdx;

  const targetTokens = extractSpecTokens(target);
  if (targetTokens.length > 0) {
    return ramRomList.findIndex((opt) => {
      const optTokens = extractSpecTokens(getRamRomLabel(opt));
      return (
        optTokens.length > 0 &&
        targetTokens.every((tok) => optTokens.includes(tok))
      );
    });
  }

  return -1;
};

const syncVariantInStockFlags = (productDoc) => {
  if (Array.isArray(productDoc?.variants)) {
    productDoc.variants.forEach((v) => {
      if (hasExplicitStock(v)) {
        v.stock = toNonNegInt(v.stock, 0);
        v.inStock = v.stock > 0;
      }
    });
  }
  if (Array.isArray(productDoc?.colorOptions)) {
    productDoc.colorOptions.forEach((c) => {
      if (Array.isArray(c?.ramRomOptions)) {
        c.ramRomOptions.forEach((r) => {
          if (hasExplicitStock(r)) {
            r.stock = toNonNegInt(r.stock, 0);
            r.inStock = r.stock > 0;
          }
        });
      }
    });
  }
};

const computeProductAvailableStock = (productDoc) => {
  if (
    Array.isArray(productDoc?.colorOptions) &&
    productDoc.colorOptions.length > 0
  ) {
    let totalFromColors = 0;
    let hasAnyColorStock = false;

    for (const col of productDoc.colorOptions) {
      if (Array.isArray(col?.ramRomOptions) && col.ramRomOptions.length > 0) {
        const hasRamStock = col.ramRomOptions.some((r) => hasExplicitStock(r));
        if (hasRamStock) {
          hasAnyColorStock = true;
          const colRamSum = col.ramRomOptions.reduce(
            (sum, r) =>
              sum + (hasExplicitStock(r) ? toNonNegInt(r.stock, 0) : 0),
            0
          );
          col.stock = colRamSum;
          totalFromColors += colRamSum;
        } else if (hasExplicitStock(col)) {
          hasAnyColorStock = true;
          totalFromColors += toNonNegInt(col.stock, 0);
        }
      } else if (hasExplicitStock(col)) {
        hasAnyColorStock = true;
        totalFromColors += toNonNegInt(col.stock, 0);
      }
    }

    if (hasAnyColorStock) {
      return totalFromColors;
    }
  }

  if (Array.isArray(productDoc?.variants) && productDoc.variants.length > 0) {
    const hasVariantStock = productDoc.variants.some((v) =>
      hasExplicitStock(v)
    );
    if (hasVariantStock) {
      return productDoc.variants.reduce(
        (sum, v) => sum + (hasExplicitStock(v) ? toNonNegInt(v.stock, 0) : 0),
        0
      );
    }
  }

  return toNonNegInt(productDoc?.stock, 0);
};

const computeServerDeliveryFee = (
  fulfillmentMode,
  pincode = "",
  subtotal = 0
) => {
  if (fulfillmentMode !== "delivery") return 0;
  if (subtotal >= FREE_DELIVERY_THRESHOLD) return 0;

  const pin = String(pincode || "")
    .replace(/\D/g, "")
    .slice(0, 6);
  if (!/^[1-9]\d{5}$/.test(pin)) return 49;
  if (pin.startsWith("380")) return 49;
  if (pin.startsWith("387")) return 59;
  if (/^(36|37|38|39)/.test(pin)) return 69;
  if (
    ["110", "400", "560", "500", "600", "700"].some((p) => pin.startsWith(p))
  ) {
    return 79;
  }
  return 99;
};

const computeServerCouponDiscount = (rawCode = "", subtotal = 0) => {
  const code = String(rawCode || "")
    .trim()
    .toUpperCase();
  if (!code) return { couponCode: "", couponDiscount: 0 };
  if (code === "ZD100" && subtotal >= 499) {
    return { couponCode: "ZD100", couponDiscount: 100 };
  }
  if (code === "GOMTIPUR50" && subtotal >= 299) {
    return { couponCode: "GOMTIPUR50", couponDiscount: 50 };
  }
  return { couponCode: "", couponDiscount: 0 };
};

const applyStockDeltaToProduct = (prod, entry, direction) => {
  const plain = toPlainItem(entry);
  const qty = Math.max(1, toNonNegInt(plain?.qty, 1));
  const delta = direction * qty;

  const cIdx = findMatchingColorIndex(prod.colorOptions, plain?.color);
  const colObj = cIdx !== -1 ? prod.colorOptions[cIdx] : null;
  const ramList = Array.isArray(colObj?.ramRomOptions)
    ? colObj.ramRomOptions
    : [];
  const rIdx = findMatchingRamRomIndex(ramList, plain?.variant);

  if (cIdx !== -1 && rIdx !== -1) {
    const nextRStock = Math.max(0, toNonNegInt(ramList[rIdx].stock, 0) + delta);
    ramList[rIdx].stock = nextRStock;
    ramList[rIdx].inStock = nextRStock > 0;
    return { mode: "ramRom", qty };
  }

  if (cIdx !== -1) {
    colObj.stock = Math.max(0, toNonNegInt(colObj.stock, 0) + delta);
    return { mode: "color", qty };
  }

  const vIdx = findMatchingRamRomIndex(prod.variants, plain?.variant);
  if (vIdx !== -1) {
    const nextVStock = Math.max(
      0,
      toNonNegInt(prod.variants[vIdx].stock, 0) + delta
    );
    prod.variants[vIdx].stock = nextVStock;
    prod.variants[vIdx].inStock = nextVStock > 0;
    return { mode: "variant", qty };
  }

  return { mode: "direct", qty };
};

const deductStockForItems = async (normalizedItems) => {
  const groupedByProduct = new Map();

  for (const item of normalizedItems) {
    const plain = toPlainItem(item);
    const docKey = String(plain?._resolvedDocId || "").trim();
    if (!docKey || !mongoose.Types.ObjectId.isValid(docKey)) continue;

    if (!groupedByProduct.has(docKey)) {
      groupedByProduct.set(docKey, { totalQty: 0, entries: [] });
    }
    const bucket = groupedByProduct.get(docKey);
    const qty = Math.max(1, toNonNegInt(plain.qty, 1));
    bucket.totalQty += qty;
    bucket.entries.push({ ...plain, qty });
  }

  const loadedProducts = new Map();

  for (const [docKey, bucket] of groupedByProduct.entries()) {
    const prod = await Product.findById(docKey);
    if (!prod) continue;

    const currentTotalStock = computeProductAvailableStock(prod);
    if (bucket.totalQty > currentTotalStock) {
      return {
        ok: false,
        message: `"${prod.title}" ke liye sirf ${currentTotalStock} piece stock mein available hai (requested: ${bucket.totalQty}).`,
      };
    }

    const perRamRomRequested = new Map();
    const perColorRequested = new Map();
    const perTopVariantRequested = new Map();
    let directProductRequested = 0;

    for (const entry of bucket.entries) {
      const cIdx = findMatchingColorIndex(prod.colorOptions, entry.color);
      const colObj = cIdx !== -1 ? prod.colorOptions[cIdx] : null;
      const ramList = Array.isArray(colObj?.ramRomOptions)
        ? colObj.ramRomOptions
        : [];
      const rIdx = findMatchingRamRomIndex(ramList, entry.variant);

      if (cIdx !== -1 && rIdx !== -1 && hasExplicitStock(ramList[rIdx])) {
        const key = `${cIdx}:${rIdx}`;
        const nextReq = (perRamRomRequested.get(key) || 0) + entry.qty;
        const avail = toNonNegInt(ramList[rIdx].stock, 0);
        if (nextReq > avail) {
          return {
            ok: false,
            message: `"${prod.title}" (${colObj.name} - ${getRamRomLabel(
              ramList[rIdx]
            )}) ke liye sirf ${avail} piece available hai.`,
          };
        }
        perRamRomRequested.set(key, nextReq);
      } else if (cIdx !== -1 && hasExplicitStock(colObj)) {
        const key = `${cIdx}`;
        const nextReq = (perColorRequested.get(key) || 0) + entry.qty;
        const avail = toNonNegInt(colObj.stock, 0);
        if (nextReq > avail) {
          return {
            ok: false,
            message: `"${prod.title}" (${colObj.name}) ke liye sirf ${avail} piece available hai.`,
          };
        }
        perColorRequested.set(key, nextReq);
      } else {
        const vIdx = findMatchingRamRomIndex(prod.variants, entry.variant);
        if (vIdx !== -1 && hasExplicitStock(prod.variants[vIdx])) {
          const key = `${vIdx}`;
          const nextReq = (perTopVariantRequested.get(key) || 0) + entry.qty;
          const avail = toNonNegInt(prod.variants[vIdx].stock, 0);
          if (nextReq > avail) {
            return {
              ok: false,
              message: `"${prod.title}" (${getRamRomLabel(
                prod.variants[vIdx]
              )}) ke liye sirf ${avail} piece available hai.`,
            };
          }
          perTopVariantRequested.set(key, nextReq);
        } else {
          directProductRequested += entry.qty;
        }
      }
    }

    if (directProductRequested > currentTotalStock) {
      return {
        ok: false,
        message: `"${prod.title}" ke liye sirf ${currentTotalStock} piece stock mein available hai (requested: ${directProductRequested}).`,
      };
    }

    loadedProducts.set(docKey, {
      prod,
      currentTotalStock,
      entries: bucket.entries,
      prevStock: toNonNegInt(prod.stock, 0),
      prevVariants: prod.variants
        ? JSON.parse(JSON.stringify(prod.variants))
        : [],
      prevColorOptions: prod.colorOptions
        ? JSON.parse(JSON.stringify(prod.colorOptions))
        : [],
    });
  }

  const savedSnapshots = [];
  try {
    for (const [, state] of loadedProducts.entries()) {
      const { prod, currentTotalStock, entries } = state;
      let touchedStructuredStock = false;
      let directDeductQty = 0;

      for (const entry of entries) {
        const res = applyStockDeltaToProduct(prod, entry, -1);
        if (res.mode === "direct") {
          directDeductQty += res.qty;
        } else {
          touchedStructuredStock = true;
        }
      }

      if (touchedStructuredStock) {
        prod.stock = computeProductAvailableStock(prod);
        syncVariantInStockFlags(prod);
      } else if (directDeductQty > 0) {
        prod.stock = Math.max(0, currentTotalStock - directDeductQty);
        syncVariantInStockFlags(prod);
      }

      if (typeof prod.markModified === "function") {
        prod.markModified("colorOptions");
        prod.markModified("variants");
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
        snap.prod.colorOptions = snap.prevColorOptions;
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

  for (const rawItem of items) {
    const plain = toPlainItem(rawItem);
    const prod = await findProductDocByItem(plain);
    if (!prod) {
      console.warn(
        `[restoreStockForOrder] Product not found for item: ${String(
          plain?.title || plain?.productId || "unknown"
        )}`
      );
      continue;
    }

    const docKey = String(prod._id);
    const qty = Math.max(1, toNonNegInt(plain?.qty, 1));
    if (!groupedByProduct.has(docKey)) {
      groupedByProduct.set(docKey, { prod, entries: [] });
    }
    groupedByProduct.get(docKey).entries.push({ ...plain, qty });
  }

  for (const [, bucket] of groupedByProduct.entries()) {
    const { prod, entries } = bucket;
    let touchedStructuredStock = false;
    let directRestoreQty = 0;

    for (const entry of entries) {
      const res = applyStockDeltaToProduct(prod, entry, +1);
      if (res.mode === "direct") {
        directRestoreQty += res.qty;
      } else {
        touchedStructuredStock = true;
      }
    }

    if (touchedStructuredStock) {
      prod.stock = computeProductAvailableStock(prod);
      syncVariantInStockFlags(prod);
    } else if (directRestoreQty > 0) {
      prod.stock = toNonNegInt(prod.stock, 0) + directRestoreQty;
      syncVariantInStockFlags(prod);
    }

    if (typeof prod.markModified === "function") {
      prod.markModified("colorOptions");
      prod.markModified("variants");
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
      const rawPid =
        extractObjectIdString(item.productId) ||
        extractObjectIdString(item._id) ||
        extractObjectIdString(item.id) ||
        "";
      const variant = String(
        item.variant || item.storage || item.ram || item.selectedVariant || ""
      ).trim();
      const color = String(
        item.color || item.colour || item.selectedColor || ""
      ).trim();

      const dbProd = await findProductDocByItem(item);

      let price = toNonNegNumber(item.price ?? item.sellingPrice, 0);
      let mrp = Math.max(
        price,
        toNonNegNumber(item.mrp ?? item.originalPrice, price)
      );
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

        const cIdx = findMatchingColorIndex(dbProd.colorOptions, color);
        const colObj = cIdx !== -1 ? dbProd.colorOptions[cIdx] : null;
        const ramList = Array.isArray(colObj?.ramRomOptions)
          ? colObj.ramRomOptions
          : [];
        const rIdx = findMatchingRamRomIndex(ramList, variant);
        const matchedRam = rIdx !== -1 ? ramList[rIdx] : null;

        if (matchedRam) {
          const hasExplicitRPrice =
            matchedRam.price !== undefined &&
            matchedRam.price !== null &&
            String(matchedRam.price).trim() !== "";
          price = hasExplicitRPrice
            ? Math.max(0, toNonNegNumber(matchedRam.price, basePrice))
            : Math.max(
                0,
                basePrice + toSignedNumber(matchedRam.priceDelta, 0)
              );
          mrp =
            toNonNegNumber(matchedRam.mrp, 0) > price
              ? toNonNegNumber(matchedRam.mrp, price)
              : Math.max(price, baseMrp);
        } else {
          const vIdx = findMatchingRamRomIndex(dbProd.variants, variant);
          const matchedVariant = vIdx !== -1 ? dbProd.variants[vIdx] : null;
          const delta = matchedVariant
            ? toSignedNumber(matchedVariant.priceDelta, 0)
            : 0;

          price = Math.max(0, basePrice + delta);
          mrp =
            matchedVariant && toNonNegNumber(matchedVariant.mrp, 0) > price
              ? toNonNegNumber(matchedVariant.mrp, price)
              : Math.max(price, baseMrp + Math.max(0, delta));
        }

        title = String(dbProd.title || dbProd.name || title).trim();
        brand = String(dbProd.brand || brand).trim();
        image =
          image ||
          String(
            colObj?.image ||
              dbProd.image ||
              (Array.isArray(dbProd.images) ? dbProd.images[0] : "") ||
              ""
          ).trim();
      }

      const lineTotal = price * qty;

      normalizedItems.push({
        productId: dbProd ? String(dbProd._id) : rawPid || `item_${idx + 1}`,
        _resolvedDocId: dbProd ? String(dbProd._id) : "",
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

    const orderItemsPayload = normalizedItems.map(
      ({ _resolvedDocId, ...rest }) => rest
    );

    const computedItemsCount = orderItemsPayload.reduce(
      (sum, it) => sum + it.qty,
      0
    );
    const subtotal = orderItemsPayload.reduce(
      (sum, it) => sum + it.lineTotal,
      0
    );
    const mrpTotal = orderItemsPayload.reduce(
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
      items: orderItemsPayload,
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
    const nextStatusLower = String(status || "").toLowerCase().trim();
    const wasAlreadyCancelled = prevStatusLower === "cancelled";
    const wasAlreadyDelivered = prevStatusLower === "delivered";

    if (wasAlreadyCancelled && nextStatusLower !== "cancelled") {
      return res.status(400).json({
        ok: false,
        message: "Cancelled order ka status dubara change nahi ho sakta",
      });
    }

    if (wasAlreadyDelivered && nextStatusLower !== "delivered") {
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