import bcrypt from "bcryptjs";
import User from "../models/User.js";

const sanitizeUser = (user) => ({
  _id: user._id,
  name: user.name,
  phone: user.phone,
  email: user.email || "",
  address: user.address || "Gomtipur, Ahmedabad, Gujarat",
  role: user.role,
  createdAt: user.createdAt,
});

// POST /api/auth/register
export const registerUser = async (req, res) => {
  try {
    const { name, phone, email, address, cityArea, password } = req.body || {};

    const cleanName = String(name ?? "").trim();
    const cleanPhone = String(phone ?? "").trim();
    const cleanEmail = String(email ?? "").trim().toLowerCase();
    const cleanAddress =
      String(address ?? cityArea ?? "").trim() ||
      "Gomtipur, Ahmedabad, Gujarat";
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

    // Public signup always defaults/forces role: "customer"
    const user = await User.create({
      name: cleanName,
      phone: cleanPhone,
      email: cleanEmail,
      address: cleanAddress,
      password: hashedPassword,
      role: "customer",
    });

    const safeUser = sanitizeUser(user);
    req.session.userId = String(user._id);
    req.session.role = safeUser.role;
    req.session.user = safeUser;

    return res.status(201).json({
      ok: true,
      message: "Account created successfully",
      user: safeUser,
    });
  } catch (error) {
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

    const isMatch = await bcrypt.compare(cleanPassword, user.password);
    if (!isMatch) {
      return res.status(401).json({
        ok: false,
        message: "Invalid mobile/email ya password.",
      });
    }

    const safeUser = sanitizeUser(user);
    req.session.userId = String(user._id);
    req.session.role = safeUser.role;
    req.session.user = safeUser;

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
    if (!user) {
      req.session.userId = null;
      req.session.role = null;
      req.session.user = null;
      return res.status(200).json({
        ok: true,
        user: null,
      });
    }

    const safeUser = sanitizeUser(user);
    req.session.role = safeUser.role;
    req.session.user = safeUser;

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
    const { name, phone, email, address } = req.body || {};

    const cleanName = String(name ?? req.user.name).trim();
    const cleanPhone = String(phone ?? req.user.phone).trim();
    const cleanEmail =
      email !== undefined
        ? String(email).trim().toLowerCase()
        : req.user.email || "";
    const cleanAddress = String(address ?? req.user.address).trim();

    if (!cleanName || !cleanPhone) {
      return res.status(400).json({
        ok: false,
        message: "Full name aur mobile number zaroori hai.",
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

    req.user.name = cleanName;
    req.user.phone = cleanPhone;
    req.user.email = cleanEmail;
    req.user.address =
      cleanAddress || req.user.address || "Gomtipur, Ahmedabad, Gujarat";

    const updatedUser = await req.user.save();
    const safeUser = sanitizeUser(updatedUser);
    req.session.role = safeUser.role;
    req.session.user = safeUser;

    return res.status(200).json({
      ok: true,
      message: "Profile updated successfully",
      user: safeUser,
    });
  } catch (error) {
    return res.status(500).json({
      ok: false,
      message: error.message || "Profile update failed",
    });
  }
};

// POST /api/auth/logout
export const logoutUser = (req, res) => {
  const cookieOptions = {
    path: "/",
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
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