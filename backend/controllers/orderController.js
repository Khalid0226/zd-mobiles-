import mongoose from "mongoose";
import Order from "../models/Order.js";

const toNonNegNumber = (val, fallback = 0) => {
  const num = Number(val);
  return Number.isFinite(num) && num >= 0 ? num : fallback;
};

const normalizePhone = (phone = "") => String(phone || "").replace(/\D/g, "");

const ALLOWED_ORDER_STATUSES = [
  "Pending",
  "Confirmed",
  "Shipped",
  "Out for Delivery",
  "Ready for Pickup",
  "Delivered",
  "Cancelled",
];

const formatOrderResponse = (ord) => {
  const obj = ord.toObject ? ord.toObject() : ord;
  const trackingNumber = String(
    obj.trackingNumber || obj.trackingNo || ""
  ).trim();
  const courierPartner = String(
    obj.courierPartner || obj.courierName || obj.courier || ""
  ).trim();

  const formattedItems = Array.isArray(obj.items)
    ? obj.items.map((it) => {
        const qty = Math.max(1, Math.floor(toNonNegNumber(it?.qty, 1)));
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

    const normalizedItems = rawItems.map((item, idx) => {
      const qty = Math.max(
        1,
        Math.floor(toNonNegNumber(item.qty ?? item.quantity, 1))
      );
      const price = toNonNegNumber(item.price ?? item.sellingPrice, 0);
      const mrp = Math.max(
        price,
        toNonNegNumber(item.mrp ?? item.originalPrice, price)
      );
      const lineTotal = price * qty;
      const variant = String(
        item.variant || item.storage || item.ram || item.selectedVariant || ""
      ).trim();
      const color = String(
        item.color || item.colour || item.selectedColor || ""
      ).trim();

      return {
        productId: String(
          item.productId || item._id || item.id || `item_${idx + 1}`
        ),
        title: String(item.title || item.name || "Store Item").trim(),
        brand: String(item.brand || "ZD Mobile").trim(),
        variant,
        color,
        image: String(item.image || ""),
        qty,
        price,
        mrp,
        lineTotal,
      };
    });

    const computedItemsCount = normalizedItems.reduce(
      (sum, it) => sum + it.qty,
      0
    );
    const computedSubtotal = normalizedItems.reduce(
      (sum, it) => sum + it.lineTotal,
      0
    );
    const computedMrpTotal = normalizedItems.reduce(
      (sum, it) => sum + it.mrp * it.qty,
      0
    );

    const subtotal = computedSubtotal;
    const mrpTotal = computedMrpTotal;
    const itemDiscount = Math.max(0, mrpTotal - subtotal);
    const couponDiscount = toNonNegNumber(body.couponDiscount, 0);
    const deliveryFee = toNonNegNumber(body.deliveryFee, 0);
    const totalAmount = Math.max(0, subtotal - couponDiscount + deliveryFee);
    const totalSavings = itemDiscount + couponDiscount;

    const cleanPincode =
      String(body.pincode ?? req.user?.pincode ?? "380021")
        .replace(/\D/g, "")
        .slice(0, 6) || "380021";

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
      fulfillmentMode:
        body.fulfillmentMode === "delivery" ? "delivery" : "pickup",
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
      couponCode: String(body.couponCode || "").trim(),
      couponDiscount,
      totalSavings,
      deliveryFee,
      totalAmount,
      status: "Confirmed",
      trackingNumber: String(body.trackingNumber || body.trackingNo || "").trim(),
      courierPartner: String(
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

    const role = String(
      req.user?.role || req.session?.role || ""
    ).toLowerCase();
    const isAdmin = role === "admin" || Boolean(req.user?.isAdmin);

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

    if (
      String(order.status || "").toLowerCase() === "cancelled" &&
      String(status).toLowerCase() !== "cancelled"
    ) {
      return res.status(400).json({
        ok: false,
        message: "Cancelled order ka status dubara change nahi ho sakta",
      });
    }

    if (!isAdmin && status !== "Cancelled") {
      return res.status(403).json({
        ok: false,
        message: "Customer sirf order cancel kar sakta hai",
      });
    }

    const cleanTracking = String(
      trackingNumber ?? trackingNo ?? ""
    ).trim();
    const cleanCourier = String(
      courierPartner ?? courierName ?? courier ?? ""
    ).trim();

    if (isAdmin && status === "Out for Delivery" && !cleanTracking) {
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

    order.status = status;

    if (status === "Out for Delivery") {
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