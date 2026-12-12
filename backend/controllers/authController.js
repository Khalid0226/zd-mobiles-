import bcrypt from "bcryptjs";
import User from "../models/User.js";

const DEFAULT_ADDRESS = "Gomtipur, Ahmedabad, Gujarat";
const DEFAULT_PINCODE = "380021";

const normalizePincode = (rawPin, fallback = DEFAULT_PINCODE) => {
  if (rawPin === undefined || rawPin === null) return fallback;
  return String(rawPin).replace(/\D/g, "").slice(0, 6);
};

const sanitizeUser = (user) => ({
  _id: user._id,
  name: user.name,
  phone: user.phone,
  email: user.email || "",
  address: user.address || DEFAULT_ADDRESS,
  pincode: user.pincode || DEFAULT_PINCODE,
  role: user.role,
  createdAt: user.createdAt,
});

const regenerateSession = (req) =>
  new Promise((resolve, reject) => {
    if (!req.session || typeof req.session.regenerate !== "function") {
      return resolve();
    }
    req.session.regenerate((err) => {
      if (err) return reject(err);
      return resolve();
    });
  });

const saveSession = (req) =>
  new Promise((resolve, reject) => {
    if (!req.session || typeof req.session.save !== "function") {
      return resolve();
    }
    req.session.save((err) => {
      if (err) return reject(err);
      return resolve();
    });
  });

// POST /api/auth/register
export const registerUser = async (req, res) => {
  try {
    const { name, phone, email, address, cityArea, pincode, password } =
      req.body || {};

    const cleanName = String(name ?? "").trim();
    const cleanPhone = String(phone ?? "").trim();
    const cleanEmail = String(email ?? "")
      .trim()
      .toLowerCase();
    const cleanAddress =
      String(address ?? cityArea ?? "").trim() || DEFAULT_ADDRESS;
    const cleanPincode =
      pincode !== undefined ? normalizePincode(pincode, "") : DEFAULT_PINCODE;
    const cleanPassword = String(password ?? "");

    if (!cleanName || !cleanPhone || !cleanPassword) {
      return res.status(400).json({
        ok: false,
        message: "Full name, mobile number aur password zaroori hai.",
      });
    }

    if (cleanPassword.length < 6) {
      return res.status(400).json({
        ok: false,
        message: "Password kam se kam 6 characters ka hona chahiye.",
      });
    }

    if (cleanPincode && !/^\d{6}$/.test(cleanPincode)) {
      return res.status(400).json({
        ok: false,
        message: "Pincode 6 digits ka hona chahiye (e.g. 380021).",
      });
    }

    const duplicateQuery = cleanEmail
      ? { $or: [{ phone: cleanPhone }, { email: cleanEmail }] }
      : { phone: cleanPhone };

    const existingUser = await User.findOne(duplicateQuery);
    if (existingUser) {
      return res.status(409).json({
        ok: false,
        message: "Is mobile number ya email se account pehle se मौजूद hai.",
      });
    }

    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(cleanPassword, salt);

    // Public signup always forces role: "customer"
    const user = await User.create({
      name: cleanName,
      phone: cleanPhone,
      email: cleanEmail,
      address: cleanAddress,
      pincode: cleanPincode || DEFAULT_PINCODE,
      password: hashedPassword,
      role: "customer",
    });

    await regenerateSession(req);
    const safeUser = sanitizeUser(user);
    req.session.userId = String(user._id);
    req.session.role = safeUser.role;
    req.session.user = safeUser;
    await saveSession(req);

    return res.status(201).json({
      ok: true,
      message: "Account created successfully",
      user: safeUser,
    });
  } catch (error) {
    if (error?.code === 11000) {
      return res.status(409).json({
        ok: false,
        message: "Is mobile number ya email se account pehle se मौजूद hai.",
      });
    }
    return res.status(500).json({
      ok: false,
      message: error.message || "Registration failed",
    });
  }
};

// POST /api/auth/login
export const loginUser = async (req, res) => {
  try {
    const { identifier, email, phone, password } = req.body || {};
    const loginId = String(identifier ?? email ?? phone ?? "").trim();
    const cleanPassword = String(password ?? "");

    if (!loginId || !cleanPassword) {
      return res.status(400).json({
        ok: false,
        message: "Mobile / Email aur password daalo.",
      });
    }

    const query = loginId.includes("@")
      ? { email: loginId.toLowerCase() }
      : { phone: loginId };

    const user = await User.findOne(query);
    if (!user) {
      return res.status(401).json({
        ok: false,
        message: "Invalid mobile/email ya password.",
      });
    }

    if (user.isActive === false || user.isBlocked === true) {
      return res.status(403).json({
        ok: false,
        message: "Account disabled ya blocked hai.",
      });
    }

    const isMatch = await bcrypt.compare(cleanPassword, user.password);
    if (!isMatch) {
      return res.status(401).json({
        ok: false,
        message: "Invalid mobile/email ya password.",
      });
    }

    await regenerateSession(req);
    const safeUser = sanitizeUser(user);
    req.session.userId = String(user._id);
    req.session.role = safeUser.role;
    req.session.user = safeUser;
    await saveSession(req);

    return res.status(200).json({
      ok: true,
      message: "Login successful",
      user: safeUser,
    });
  } catch (error) {
    return res.status(500).json({
      ok: false,
      message: error.message || "Login failed",
    });
  }
};

// GET /api/auth/me
export const getMe = async (req, res) => {
  try {
    if (!req.session?.userId) {
      return res.status(200).json({
        ok: true,
        user: null,
      });
    }

    const user = await User.findById(req.session.userId).select("-password");
    if (!user || user.isActive === false || user.isBlocked === true) {
      req.session.userId = null;
      req.session.role = null;
      req.session.user = null;
      await saveSession(req);
      return res.status(200).json({
        ok: true,
        user: null,
      });
    }

    const safeUser = sanitizeUser(user);
    req.session.role = safeUser.role;
    req.session.user = safeUser;
    await saveSession(req);

    return res.status(200).json({
      ok: true,
      user: safeUser,
    });
  } catch (error) {
    return res.status(500).json({
      ok: false,
      message: error.message || "Failed to fetch session user",
    });
  }
};

// PUT /api/auth/profile
export const updateProfile = async (req, res) => {
  try {
    const { name, phone, email, address, pincode } = req.body || {};

    const cleanName = String(name ?? req.user.name).trim();
    const cleanPhone = String(phone ?? req.user.phone).trim();
    const cleanEmail =
      email !== undefined
        ? String(email).trim().toLowerCase()
        : req.user.email || "";
    const cleanAddress =
      String(address ?? req.user.address).trim() ||
      req.user.address ||
      DEFAULT_ADDRESS;
    const cleanPincode =
      pincode !== undefined
        ? normalizePincode(pincode, "")
        : req.user.pincode || DEFAULT_PINCODE;

    if (!cleanName || !cleanPhone) {
      return res.status(400).json({
        ok: false,
        message: "Full name aur mobile number zaroori hai.",
      });
    }

    if (cleanPincode && !/^\d{6}$/.test(cleanPincode)) {
      return res.status(400).json({
        ok: false,
        message: "Pincode 6 digits ka hona chahiye (e.g. 380021).",
      });
    }

    const conflictUser = await User.findOne({
      _id: { $ne: req.user._id },
      ...(cleanEmail
        ? { $or: [{ phone: cleanPhone }, { email: cleanEmail }] }
        : { phone: cleanPhone }),
    });

    if (conflictUser) {
      return res.status(409).json({
        ok: false,
        message: "Yeh mobile number ya email kisi aur account mein registered hai.",
      });
    }

    const updateFields = {
      name: cleanName,
      phone: cleanPhone,
      email: cleanEmail,
      address: cleanAddress,
    };
    if (pincode !== undefined) {
      updateFields.pincode = cleanPincode;
    }

    const updatedUser = await User.findByIdAndUpdate(
      req.user._id,
      { $set: updateFields },
      { new: true, runValidators: true }
    ).select("-password");

    if (!updatedUser) {
      return res.status(404).json({
        ok: false,
        message: "User not found",
      });
    }

    const safeUser = sanitizeUser(updatedUser);
    req.session.role = safeUser.role;
    req.session.user = safeUser;
    await saveSession(req);

    return res.status(200).json({
      ok: true,
      message: "Profile updated successfully",
      user: safeUser,
    });
  } catch (error) {
    if (error?.code === 11000) {
      return res.status(409).json({
        ok: false,
        message: "Yeh mobile number ya email kisi aur account mein registered hai.",
      });
    }
    return res.status(500).json({
      ok: false,
      message: error.message || "Profile update failed",
    });
  }
};

// POST /api/auth/logout
export const logoutUser = (req, res) => {
  const isProd = process.env.NODE_ENV === "production";
  const cookieOptions = {
    path: "/",
    httpOnly: true,
    sameSite: isProd ? "none" : "lax",
    secure: isProd,
  };

  if (!req.session) {
    res.clearCookie("zd.sid", cookieOptions);
    return res.status(200).json({
      ok: true,
      message: "Logged out successfully",
    });
  }

  req.session.destroy((err) => {
    if (err) {
      return res.status(500).json({
        ok: false,
        message: "Logout failed",
      });
    }
    res.clearCookie("zd.sid", cookieOptions);
    return res.status(200).json({
      ok: true,
      message: "Logged out successfully",
    });
  });
};