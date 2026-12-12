import User from "../models/User.js";
import Order from "../models/Order.js";

const normalizePhone = (val = "") => String(val || "").replace(/\D/g, "").trim();
const normalizeEmail = (val = "") => String(val || "").trim().toLowerCase();

const emptyStats = () => ({
  ordersCount: 0,
  productsOrdered: 0,
  deliveredOrders: 0,
  cancelledOrders: 0,
  totalSpend: 0,
});

// GET /api/admin/customers
export const getCustomers = async (req, res) => {
  try {
    res.set(
      "Cache-Control",
      "no-store, no-cache, must-revalidate, proxy-revalidate"
    );

    const [customers, orders] = await Promise.all([
      User.find({ role: "customer" })
        .select("-password")
        .sort({ createdAt: -1 })
        .lean(),
      Order.find({})
        .select(
          "user userId customerId customerEmail email customerPhone phone status items totalAmount total createdAt"
        )
        .sort({ createdAt: -1 })
        .lean(),
    ]);

    const idToCustomerId = new Map();
    const emailToCustomerId = new Map();
    const phoneToCustomerId = new Map();
    const statsByCustomerId = new Map();

    for (const cust of customers) {
      const custId = String(cust._id);
      statsByCustomerId.set(custId, emptyStats());
      idToCustomerId.set(custId, custId);

      const emailKey = normalizeEmail(cust.email);
      if (emailKey && !emailToCustomerId.has(emailKey)) {
        emailToCustomerId.set(emailKey, custId);
      }

      const phoneKey = normalizePhone(cust.phone || cust.mobile);
      if (phoneKey && !phoneToCustomerId.has(phoneKey)) {
        phoneToCustomerId.set(phoneKey, custId);
      }
    }

    for (const ord of orders) {
      const rawUserId = String(
        ord.user?._id || ord.user || ord.userId || ord.customerId || ""
      ).trim();

      let matchedCustId = rawUserId ? idToCustomerId.get(rawUserId) || "" : "";

      if (!matchedCustId) {
        const emailKey = normalizeEmail(ord.customerEmail || ord.email);
        const phoneKey = normalizePhone(ord.customerPhone || ord.phone);
        matchedCustId =
          (emailKey && emailToCustomerId.get(emailKey)) ||
          (phoneKey && phoneToCustomerId.get(phoneKey)) ||
          "";
      }

      if (!matchedCustId) continue;

      const entry = statsByCustomerId.get(matchedCustId);
      if (!entry) continue;

      const status = String(ord.status || "").toLowerCase();
      const itemsQty = Array.isArray(ord.items)
        ? ord.items.reduce(
            (sum, it) => sum + Math.max(1, Number(it?.qty ?? it?.quantity) || 1),
            0
          )
        : 0;
      const amount = Math.max(
        0,
        Number(ord.totalAmount ?? ord.total ?? 0) || 0
      );

      entry.ordersCount += 1;
      if (status !== "cancelled") {
        entry.productsOrdered += itemsQty;
        entry.totalSpend += amount;
      }
      if (status === "delivered") {
        entry.deliveredOrders += 1;
      }
      if (status === "cancelled") {
        entry.cancelledOrders += 1;
      }
    }

    const enrichedCustomers = customers.map((cust) => ({
      ...cust,
      pincode: String(
        cust.pincode ?? cust.address?.pincode ?? cust.address?.zip ?? ""
      ).trim(),
      stats: statsByCustomerId.get(String(cust._id)) || emptyStats(),
    }));

    const summary = enrichedCustomers.reduce(
      (acc, c) => {
        acc.totalCustomers += 1;
        acc.productsOrdered += c.stats.productsOrdered;
        acc.deliveredOrders += c.stats.deliveredOrders;
        acc.cancelledOrders += c.stats.cancelledOrders;
        return acc;
      },
      {
        totalCustomers: 0,
        productsOrdered: 0,
        deliveredOrders: 0,
        cancelledOrders: 0,
      }
    );

    return res.status(200).json({
      ok: true,
      summary,
      customers: enrichedCustomers,
    });
  } catch (error) {
    return res.status(500).json({
      ok: false,
      message: error.message || "Failed to fetch customers",
    });
  }
};