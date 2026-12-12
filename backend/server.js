import dotenv from "dotenv";
dotenv.config();

import express from "express";
import cors from "cors";
import cookieParser from "cookie-parser";
import session from "express-session";
import MongoStore from "connect-mongo";
import connectDB from "./config/db.js";
import authRoutes from "./routes/authRoutes.js";
import adminRoutes from "./routes/adminRoutes.js";
import productRoutes from "./routes/productRoutes.js";
import orderRoutes from "./routes/orderRoutes.js";

if (!process.env.SESSION_SECRET) {
  console.warn(
    "Warning: SESSION_SECRET is not set in .env. Set a strong secret in production."
  );
}

if (!process.env.MONGO_URI) {
  console.warn(
    "Warning: MONGO_URI is not set in .env. Session store requires MONGO_URI."
  );
}

connectDB();

const app = express();
const isProd = process.env.NODE_ENV === "production";

app.set("trust proxy", 1);

const envOrigins = String(process.env.CLIENT_URL || "")
  .split(",")
  .map((o) => o.trim().replace(/\/+$/, ""))
  .filter(Boolean);

const allowedOrigins = Array.from(
  new Set([...envOrigins, "http://localhost:5173", "http://127.0.0.1:5173"])
);

app.use(
  cors({
    origin: (origin, callback) => {
      const cleanOrigin = String(origin || "").replace(/\/+$/, "");
      if (!origin || allowedOrigins.includes(cleanOrigin)) {
        return callback(null, true);
      }
      return callback(new Error("Not allowed by CORS"));
    },
    credentials: true,
  })
);

app.use(express.json({ limit: "15mb" }));
app.use(express.urlencoded({ extended: true, limit: "15mb" }));
app.use(cookieParser());

const sessionConfig = {
  name: "zd.sid",
  secret: process.env.SESSION_SECRET || "dev_only_change_in_prod",
  resave: false,
  saveUninitialized: false,
  cookie: {
    httpOnly: true,
    sameSite: isProd ? "none" : "lax",
    secure: isProd,
    maxAge: 7 * 24 * 60 * 60 * 1000,
  },
};

if (process.env.MONGO_URI) {
  sessionConfig.store = MongoStore.create({
    mongoUrl: process.env.MONGO_URI,
    collectionName: "sessions",
    ttl: 7 * 24 * 60 * 60,
  });
}

app.use(session(sessionConfig));

app.get("/", (req, res) => {
  res.json({ ok: true, message: "ZD Mobile & Accessories API is running" });
});

app.use("/api/auth", authRoutes);
app.use("/api/products", productRoutes);
app.use("/api/admin", adminRoutes);
app.use("/api/orders", orderRoutes);

app.use((err, req, res, next) => {
  if (err?.type === "entity.too.large") {
    return res.status(413).json({
      ok: false,
      message: "Request data bahut bada hai. Images ka size thoda kam karein.",
    });
  }
  if (err?.message === "Not allowed by CORS") {
    return res.status(403).json({
      ok: false,
      message: "CORS policy ne is origin ko block kiya hai.",
    });
  }
  return next(err);
});

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});