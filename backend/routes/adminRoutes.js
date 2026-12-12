import express from "express";
import mongoose from "mongoose";
import { getCustomers } from "../controllers/adminController.js";
import { getAllOrders } from "../controllers/orderController.js";
import {
  getAdminProducts,
  createProduct,
  updateProduct,
  deleteProduct,
} from "../controllers/productController.js";
import { protect, adminOnly } from "../middleware/authMiddleware.js";

const router = express.Router();

const validateObjectIdParam = (req, res, next) => {
  const { id } = req.params || {};
  if (!id || !mongoose.Types.ObjectId.isValid(String(id).trim())) {
    return res.status(400).json({
      ok: false,
      message: "Invalid product ID format",
    });
  }
  return next();
};

// Har admin route ke liye active session cookie + role === "admin" zaroori
router.use(protect, adminOnly);

router.get("/customers", getCustomers);
router.get("/orders", getAllOrders);

router.get("/products", getAdminProducts);
router.post("/products", createProduct);
router.put("/products/:id", validateObjectIdParam, updateProduct);
router.delete("/products/:id", validateObjectIdParam, deleteProduct);

router.use((req, res) => {
  return res.status(404).json({
    ok: false,
    message: "Admin route not found",
  });
});

export default router;