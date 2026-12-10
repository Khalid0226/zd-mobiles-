import express from "express";
import { getCustomers } from "../controllers/adminController.js";
import {
  getAdminProducts,
  createProduct,
  updateProduct,
  deleteProduct,
} from "../controllers/productController.js";
import { protect, adminOnly } from "../middleware/authMiddleware.js";

const router = express.Router();

// Har admin route ke liye active session cookie + role === "admin" zaroori
router.use(protect, adminOnly);

router.get("/customers", getCustomers);

router.get("/products", getAdminProducts);
router.post("/products", createProduct);
router.put("/products/:id", updateProduct);
router.delete("/products/:id", deleteProduct);

export default router;