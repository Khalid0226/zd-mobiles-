import User from "../models/User.js";

export const protect = async (req, res, next) => {
  try {
    const sessionUserId = req.session?.userId;
    if (!sessionUserId) {
      return res
        .status(401)
        .json({ ok: false, message: "Not authorized, please login first" });
    }

    const user = await User.findById(sessionUserId).select("-password");
    if (!user) {
      if (req.session) {
        req.session.userId = null;
        req.session.role = null;
      }
      return res.status(401).json({ ok: false, message: "User not found" });
    }

    if (user.isActive === false || user.isBlocked === true) {
      return res
        .status(403)
        .json({ ok: false, message: "Account is disabled or blocked" });
    }

    req.user = user;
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

  const role = String(req.user.role || "").toLowerCase();
  if (role !== "admin") {
    return res
      .status(403)
      .json({ ok: false, message: "Admin access required" });
  }

  return next();
};