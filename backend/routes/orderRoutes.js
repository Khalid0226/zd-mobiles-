import express from "express";
import {
  createOrder,
  getMyOrders,
  getAllOrders,
  updateOrderStatus,
} from "../controllers/orderController.js";
import { protect, adminOnly } from "../middleware/authMiddleware.js";
import User from "../models/User.js";

const router = express.Router();

const attachSessionUserIfPresent = async (req, res, next) => {
  if (req.user) return next();
  if (!req.session?.userId) return next();
  try {
    const user = await User.findById(req.session.userId).select("-password");
    if (user) {
      req.user = user;
    }
  } catch {
    // Ignore session lookup error and let auth check handle it
  }
  next();
};

const requireAuthenticatedUser = async (req, res, next) => {
  if (req.user) return next();

  // If Bearer token / cookie auth is handled by `protect`, run it cleanly
  if (req.headers?.authorization || req.cookies?.token) {
    return protect(req, res, next);
  }

  return res.status(401).json({
    ok: false,
    message: "Order place karne ke liye kripya login karein.",
  });
};

router.post(
  "/",
  attachSessionUserIfPresent,
  requireAuthenticatedUser,
  createOrder
);
router.get("/my", protect, getMyOrders);
router.get("/", protect, adminOnly, getAllOrders);
router.patch("/:id/status", protect, updateOrderStatus);

export default router;