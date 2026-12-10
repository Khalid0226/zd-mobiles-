import express from "express";
import { getCustomers } from "../controllers/adminController.js";
import { protect, adminOnly } from "../middleware/authMiddleware.js";

const router = express.Router();

// Har admin route ke liye active session cookie + role === "admin" zaroori
router.use(protect, adminOnly);

router.get("/customers", getCustomers);

export default router;