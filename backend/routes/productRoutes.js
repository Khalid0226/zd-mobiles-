import express from "express";
import mongoose from "mongoose";
import { getProducts, getProductById } from "../controllers/productController.js";

const router = express.Router();

const validateProductId = (req, res, next) => {
  const { id } = req.params || {};
  if (!id || !mongoose.Types.ObjectId.isValid(String(id).trim())) {
    return res.status(400).json({
      ok: false,
      message: "Invalid product ID",
    });
  }
  return next();
};

router.get("/", getProducts);
router.get("/:id", validateProductId, getProductById);

export default router;