import mongoose from "mongoose";
import User from "../models/User.js";

// GET /api/admin/customers
export const getCustomers = async (req, res) => {
  try {
    const customers = await User.find({ role: "customer" })
      .select("-password")
      .sort({ createdAt: -1 })
      .lean();

    let ordersByUser = new Map();

    if (mongoose.models.Order) {
      const Order = mongoose.model("Order");
      const orders = await Order.find({}).lean();

      for (const ord of orders) {
        const key = String(ord.userId || ord.user || ord.customerId || "");
        if (!key) continue;

        if (!ordersByUser.has(key)) {
          ordersByUser.set(key, {
            ordersCount: 0,
            productsOrdered: 0,
            deliveredOrders: 0,
            cancelledOrders: 0,
            totalSpend: 0,
            orders: [],
          });
        }

        const entry = ordersByUser.get(key);
        const status = String(ord.status || "").toLowerCase();
        const itemsQty = Array.isArray(ord.items)
          ? ord.items.reduce((sum, it) => sum + (Number(it.qty) || 1), 0)
          : 0;
        const amount = Number(ord.totalAmount ?? ord.total ?? 0) || 0;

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
        entry.orders.push(ord);
      }
    }

    const enrichedCustomers = customers.map((cust) => {
      const stats = ordersByUser.get(String(cust._id)) || {
        ordersCount: 0,
        productsOrdered: 0,
        deliveredOrders: 0,
        cancelledOrders: 0,
        totalSpend: 0,
        orders: [],
      };

      return {
        ...cust,
        stats,
      };
    });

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