import express from "express";
import {
  createOrder,
  getMyOrders,
  getAllOrders,
  updateOrderStatus,
} from "../controllers/orderController.js";
import { protect, adminOnly } from "../middleware/authMiddleware.js";

const router = express.Router();

// Optional session attach if user is logged in via session, while still allowing checkout
const attachSessionUserIfPresent = async (req, res, next) => {
  if (req.user) return next();
  if (!req.session?.userId) return next();
  try {
    const { default: User } = await import("../models/User.js");
    const user = await User.findById(req.session.userId).select("-password");
    if (user) req.user = user;
  } catch {
    // Ignore session lookup error on guest order
  }
  next();
};

router.post("/", attachSessionUserIfPresent, createOrder);
router.get("/my", protect, getMyOrders);
router.get("/", protect, adminOnly, getAllOrders);
router.patch("/:id/status", protect, updateOrderStatus);

export default router;