import mongoose from "mongoose";
import User from "../models/User.js";

const isTruthyFlag = (val) => val === true || String(val).toLowerCase() === "true";

export const protect = async (req, res, next) => {
  const startedAt = Date.now();
  try {
    const sessionUserId = String(req.session?.userId || "").trim();
    if (!sessionUserId) {
      return res
        .status(401)
        .json({ ok: false, message: "Not authorized, please login first" });
    }

    if (!mongoose.Types.ObjectId.isValid(sessionUserId)) {
      if (req.session) {
        req.session.userId = null;
        req.session.role = null;
      }
      return res.status(401).json({ ok: false, message: "Invalid session user" });
    }

    const user = await User.findById(sessionUserId).select("-password").lean();
    if (!user) {
      if (req.session) {
        req.session.userId = null;
        req.session.role = null;
      }
      return res.status(401).json({ ok: false, message: "User not found" });
    }

    if (user.isActive === false || isTruthyFlag(user.isBlocked)) {
      return res
        .status(403)
        .json({ ok: false, message: "Account is disabled or blocked" });
    }

    req.user = user;
    const elapsedMs = Date.now() - startedAt;
    if (elapsedMs > 500) {
      console.warn(
        `[authMiddleware] slow lookup (${elapsedMs}ms) on ${req.method} ${req.originalUrl}`
      );
    }
    return next();
  } catch (error) {
    return res
      .status(401)
      .json({ ok: false, message: "Invalid or expired session" });
  }
};

export const adminOnly = (req, res, next) => {
  if (!req.user) {
    return res
      .status(401)
      .json({ ok: false, message: "Not authorized, please login first" });
  }

  const role = String(req.user.role || "").trim().toLowerCase();
  if (role !== "admin") {
    return res
      .status(403)
      .json({ ok: false, message: "Admin access required" });
  }

  return next();
};