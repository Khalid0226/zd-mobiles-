import User from "../models/User.js";

export const protect = async (req, res, next) => {
  try {
    if (!req.session?.userId) {
      return res
        .status(401)
        .json({ ok: false, message: "Not authorized, please login first" });
    }

    const user = await User.findById(req.session.userId).select("-password");
    if (!user) {
      return res.status(401).json({ ok: false, message: "User not found" });
    }

    req.user = user;
    next();
  } catch (error) {
    return res
      .status(401)
      .json({ ok: false, message: "Invalid or expired session" });
  }
};

export const adminOnly = (req, res, next) => {
  const role = String(req.user?.role || req.session?.role || "").toLowerCase();
  if (role !== "admin") {
    return res
      .status(403)
      .json({ ok: false, message: "Admin access required" });
  }
  next();
};