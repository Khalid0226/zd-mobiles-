import mongoose from "mongoose";
import Product from "../models/Product.js";

const toNonNegInt = (val, fallback = 0) => {
  if (val === undefined || val === null || String(val).trim() === "") {
    return fallback;
  }
  const num = Number(val);
  return Number.isFinite(num) ? Math.max(0, Math.floor(num)) : fallback;
};

const escapeRegex = (str = "") =>
  String(str).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const isSafeMediaUrl = (rawUrl = "") => {
  const clean = String(rawUrl || "").trim();
  if (!clean) return false;
  if (/^javascript:/i.test(clean) || /^data:text\/html/i.test(clean)) {
    return false;
  }
  return (
    /^https?:\/\//i.test(clean) ||
    /^data:image\/(png|jpe?g|webp|gif);base64,/i.test(clean) ||
    clean.startsWith("/")
  );
};

const normalizeColorImagesObject = (rawMap) => {
  if (!rawMap) return {};
  const entries =
    rawMap instanceof Map
      ? Array.from(rawMap.entries())
      : typeof rawMap === "object"
      ? Object.entries(rawMap)
      : [];

  return Object.fromEntries(
    entries
      .filter(
        ([k, v]) =>
          String(k || "").trim() &&
          String(v || "").trim() &&
          isSafeMediaUrl(v)
      )
      .map(([k, v]) => [String(k).trim(), String(v).trim()])
  );
};

const buildProductPayload = (body = {}) => {
  const cleanTitle = String(body.title ?? "").trim();
  const imagesList = Array.isArray(body.images)
    ? Array.from(
        new Set(
          body.images
            .map((img) => String(img || "").trim())
            .filter((img) => isSafeMediaUrl(img))
        )
      )
    : [];
  const rawPrimary = String(body.image ?? "").trim();
  const primaryImage = isSafeMediaUrl(rawPrimary)
    ? rawPrimary
    : imagesList[0] || "";
  const gallery =
    imagesList.length > 0 ? imagesList : primaryImage ? [primaryImage] : [];

  const priceNum = Math.max(0, Number(body.price) || 0);
  const mrpNum = Math.max(priceNum, Number(body.mrp) || priceNum);
  const rawStockNum = toNonNegInt(body.stock, 0);

  const colorsList = Array.isArray(body.colors)
    ? Array.from(
        new Set(body.colors.map((c) => String(c || "").trim()).filter(Boolean))
      )
    : [];
  const primaryColor =
    String(body.color ?? "").trim() || colorsList[0] || "Standard";

  let hasVariantStock = false;
  let variantStockSum = 0;

  const variantsList = Array.isArray(body.variants)
    ? body.variants
        .map((v) => {
          if (!v) return null;
          if (typeof v === "string") {
            const label = v.trim();
            if (!label) return null;
            return {
              label,
              priceDelta: 0,
              stock: rawStockNum,
              inStock: rawStockNum > 0,
            };
          }
          const label = String(v?.label || v?.name || "").trim();
          if (!label) return null;

          const hasExplicitVStock =
            v?.stock !== undefined &&
            v?.stock !== null &&
            String(v.stock).trim() !== "" &&
            Number.isFinite(Number(v.stock));

          const vStock = hasExplicitVStock
            ? toNonNegInt(v.stock, rawStockNum)
            : v?.inStock === false
            ? 0
            : rawStockNum;

          if (hasExplicitVStock) {
            hasVariantStock = true;
            variantStockSum += vStock;
          }

          return {
            label,
            priceDelta: Number(v?.priceDelta) || 0,
            stock: vStock,
            inStock: vStock > 0,
          };
        })
        .filter(Boolean)
    : [];

  const finalStockNum = hasVariantStock ? variantStockSum : rawStockNum;

  const highlightsList = Array.isArray(body.highlights)
    ? body.highlights.map((h) => String(h || "").trim()).filter(Boolean)
    : [];

  return {
    title: cleanTitle,
    brand: String(body.brand ?? "").trim() || "ZD Store",
    category: String(body.category ?? "").trim() || "Smartphones",
    price: priceNum,
    mrp: mrpNum,
    stock: finalStockNum,
    image: primaryImage || gallery[0] || "",
    images: gallery,
    badge: String(body.badge ?? "").trim() || "HOT DEAL",
    color: primaryColor,
    colors: colorsList,
    colorImages: normalizeColorImagesObject(body.colorImages),
    variants: variantsList,
    storage: String(body.storage ?? "").trim() || "Standard",
    connectivity: String(body.connectivity ?? "").trim() || "Standard",
    warranty:
      String(body.warranty ?? "").trim() ||
      "Brand / Store Warranty Applicable",
    inTheBox:
      String(body.inTheBox ?? "").trim() ||
      "1 Main Unit, Accessories & GST Invoice",
    description: String(body.description ?? "").trim(),
    highlights: highlightsList,
    specs:
      body.specs && typeof body.specs === "object" && !Array.isArray(body.specs)
        ? body.specs
        : {},
  };
};

// GET /api/products (Public storefront list)
export const getProducts = async (req, res) => {
  try {
    const { category, search } = req.query || {};
    const filter = {};

    if (category && String(category).trim() && category !== "All") {
      filter.category = String(category).trim();
    }

    if (search && String(search).trim()) {
      const safeTerm = escapeRegex(String(search).trim().slice(0, 100));
      const safeRegex = new RegExp(safeTerm, "i");
      filter.$or = [{ title: safeRegex }, { brand: safeRegex }];
    }

    const products = await Product.find(filter).sort({ createdAt: -1 }).lean();
    return res.status(200).json({
      ok: true,
      products,
    });
  } catch (error) {
    return res.status(500).json({
      ok: false,
      message: error.message || "Failed to fetch products",
    });
  }
};

// GET /api/products/:id (Public / Edit prefill detail)
export const getProductById = async (req, res) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(404).json({
        ok: false,
        message: "Product not found",
      });
    }

    const product = await Product.findById(id).lean();
    if (!product) {
      return res.status(404).json({
        ok: false,
        message: "Product not found",
      });
    }

    return res.status(200).json({
      ok: true,
      product,
    });
  } catch (error) {
    return res.status(500).json({
      ok: false,
      message: error.message || "Failed to fetch product",
    });
  }
};

// GET /api/admin/products (Admin catalog)
export const getAdminProducts = async (req, res) => {
  try {
    const products = await Product.find().sort({ createdAt: -1 }).lean();
    return res.status(200).json({
      ok: true,
      products,
    });
  } catch (error) {
    return res.status(500).json({
      ok: false,
      message: error.message || "Failed to load admin products",
    });
  }
};

// POST /api/admin/products (Admin create)
export const createProduct = async (req, res) => {
  try {
    const payload = buildProductPayload(req.body);

    if (
      !payload.title ||
      req.body?.price === undefined ||
      req.body?.price === ""
    ) {
      return res.status(400).json({
        ok: false,
        message: "Product Title aur Price zaroori hai.",
      });
    }

    if (!payload.image || payload.images.length < 3) {
      return res.status(400).json({
        ok: false,
        message: "Kam se kam 3 product images zaroori hain.",
      });
    }

    const created = await Product.create(payload);
    return res.status(201).json({
      ok: true,
      message: "Product created successfully",
      product: created,
    });
  } catch (error) {
    return res.status(500).json({
      ok: false,
      message: error.message || "Failed to create product",
    });
  }
};

// PUT /api/admin/products/:id (Admin update)
export const updateProduct = async (req, res) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(404).json({
        ok: false,
        message: "Product not found",
      });
    }

    const payload = buildProductPayload(req.body);

    if (
      !payload.title ||
      req.body?.price === undefined ||
      req.body?.price === ""
    ) {
      return res.status(400).json({
        ok: false,
        message: "Product Title aur Price zaroori hai.",
      });
    }

    if (!payload.image || payload.images.length < 3) {
      return res.status(400).json({
        ok: false,
        message: "Kam se kam 3 product images zaroori hain.",
      });
    }

    const updated = await Product.findByIdAndUpdate(id, payload, {
      new: true,
      runValidators: true,
    });

    if (!updated) {
      return res.status(404).json({
        ok: false,
        message: "Product not found",
      });
    }

    return res.status(200).json({
      ok: true,
      message: "Product updated successfully",
      product: updated,
    });
  } catch (error) {
    return res.status(500).json({
      ok: false,
      message: error.message || "Failed to update product",
    });
  }
};

// DELETE /api/admin/products/:id (Admin delete)
export const deleteProduct = async (req, res) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(404).json({
        ok: false,
        message: "Product not found",
      });
    }

    const deleted = await Product.findByIdAndDelete(id);
    if (!deleted) {
      return res.status(404).json({
        ok: false,
        message: "Product not found",
      });
    }

    return res.status(200).json({
      ok: true,
      message: "Product deleted successfully",
    });
  } catch (error) {
    return res.status(500).json({
      ok: false,
      message: error.message || "Failed to delete product",
    });
  }
};