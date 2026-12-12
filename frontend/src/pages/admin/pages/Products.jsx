import React, { useState, useEffect, useMemo, useRef, useCallback } from "react";
import { Link } from "react-router-dom";
import {
  Plus,
  Pencil,
  Trash2,
  RotateCcw,
  Search,
  X,
  Star,
  Tag,
  Layers,
  IndianRupee,
  Eye,
  ShieldCheck,
  Truck,
  CheckCircle2,
  AlertCircle,
  ChevronLeft,
  ChevronRight,
  Minus,
} from "lucide-react";
import api from "../../../api/axios";

const ADMIN_PRODUCTS_CACHE_KEY = "zd_admin_products_cache_v1";
const PRODUCTS_PER_PAGE = 10;

const readCachedProducts = () => {
  try {
    const raw = sessionStorage.getItem(ADMIN_PRODUCTS_CACHE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
};

const writeCachedProducts = (list) => {
  try {
    sessionStorage.setItem(
      ADMIN_PRODUCTS_CACHE_KEY,
      JSON.stringify(Array.isArray(list) ? list : [])
    );
  } catch {
    // Ignore storage quota errors
  }
};

const COLOR_DOT_MAP = {
  burgundy: "#581c24",
  black: "#27272a",
  "onyx black": "#18181b",
  "midnight black": "#0f172a",
  white: "#f8fafc",
  silver: "#cbd5e1",
  titanium: "#71717a",
  blue: "#2563eb",
  ultramarine: "#3b82f6",
  green: "#16a34a",
  teal: "#0d9488",
  purple: "#9333ea",
  violet: "#8b5cf6",
  red: "#dc2626",
  orange: "#f97316",
  gold: "#eab308",
  pink: "#ec4899",
  grey: "#6b7280",
  gray: "#6b7280",
};

const getColorSwatch = (label = "", customHex = "") => {
  const cleanHex = String(customHex || "").trim();
  if (/^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/.test(cleanHex)) {
    return cleanHex;
  }
  const lower = String(label).toLowerCase();
  for (const [key, hex] of Object.entries(COLOR_DOT_MAP)) {
    if (lower.includes(key)) return hex;
  }
  return "#ea580c";
};

const parseStrictNumber = (val, fallback = 0) => {
  if (typeof val === "number") {
    return Number.isFinite(val) ? val : fallback;
  }
  if (val === undefined || val === null || String(val).trim() === "") {
    return fallback;
  }
  const num = Number(String(val).trim());
  return Number.isFinite(num) ? num : fallback;
};

const getProductPrice = (item) =>
  Math.max(
    0,
    parseStrictNumber(item?.price ?? item?.sellingPrice ?? item?.offerPrice, 0)
  );

const getProductMrp = (item, priceVal) =>
  Math.max(
    0,
    parseStrictNumber(item?.mrp ?? item?.originalPrice, priceVal)
  );

const getProductId = (item, idx) => String(item?._id || item?.id || idx);

const getColorOptionByName = (item, colorName) => {
  if (!item || !colorName || !Array.isArray(item.colorOptions)) return null;
  const target = String(colorName).trim().toLowerCase();
  return (
    item.colorOptions.find(
      (c) => String(c?.name || c?.color || "").trim().toLowerCase() === target
    ) || null
  );
};

const getColorImageLookup = (item, colorName) => {
  if (!item || !colorName) return "";
  const colObj = getColorOptionByName(item, colorName);
  if (colObj?.image && String(colObj.image).trim()) {
    return String(colObj.image).trim();
  }
  const colorImages = item.colorImages;
  if (!colorImages) return "";
  if (colorImages instanceof Map) {
    return String(colorImages.get(colorName) || "").trim();
  }
  if (typeof colorImages === "object") {
    return String(colorImages[colorName] || "").trim();
  }
  return "";
};

const getProductColors = (item) => {
  if (!item) return [];
  const fromColorOptions = Array.isArray(item.colorOptions)
    ? item.colorOptions
        .map((c) => String(c?.name || c?.color || "").trim())
        .filter(Boolean)
    : [];
  const list = Array.isArray(item.colors)
    ? item.colors.map((c) => String(c).trim()).filter(Boolean)
    : typeof item.colors === "string"
    ? item.colors
        .split(",")
        .map((c) => c.trim())
        .filter(Boolean)
    : [];
  const primary = item.color ? String(item.color).trim() : "";
  return Array.from(
    new Set([primary, ...fromColorOptions, ...list].filter(Boolean))
  );
};

const getProductVariants = (
  item,
  basePrice = 0,
  baseMrp = 0,
  stockVal = 0,
  selectedColorName = ""
) => {
  if (!item) return [];

  const colObj = getColorOptionByName(item, selectedColorName);
  const rawRamRom = Array.isArray(colObj?.ramRomOptions)
    ? colObj.ramRomOptions
    : [];

  if (rawRamRom.length > 0) {
    const colStock = Math.max(
      0,
      Math.floor(parseStrictNumber(colObj?.stock, stockVal))
    );
    return rawRamRom
      .map((opt) => {
        if (!opt || typeof opt !== "object") return null;
        const ram = String(opt.ram || "").trim();
        const rom = String(opt.rom || "").trim();
        const label =
          String(opt.label || "").trim() || [ram, rom].filter(Boolean).join(" + ");
        if (!label) return null;

        const vPrice = Math.max(0, parseStrictNumber(opt.price, basePrice));
        const vMrp =
          opt.mrp !== undefined &&
          opt.mrp !== null &&
          String(opt.mrp).trim() !== ""
            ? Math.max(0, parseStrictNumber(opt.mrp, 0))
            : baseMrp > vPrice
            ? baseMrp
            : 0;

        const vStock = Math.max(
          0,
          Math.floor(parseStrictNumber(opt.stock, colStock))
        );

        return {
          label,
          price: vPrice,
          priceDelta: vPrice - basePrice,
          mrp: vMrp,
          stock: vStock,
          inStock: vStock > 0,
          image: String(opt.image || "").trim(),
        };
      })
      .filter(Boolean);
  }

  if (!Array.isArray(item.variants)) return [];
  return item.variants
    .map((v) => {
      if (!v) return null;
      if (typeof v === "string") {
        const cleanLabel = v.trim();
        if (!cleanLabel) return null;
        return {
          label: cleanLabel,
          price: basePrice,
          priceDelta: 0,
          mrp: baseMrp,
          stock: stockVal,
          inStock: stockVal > 0,
          image: "",
        };
      }
      const label = String(v.label || v.name || "").trim();
      if (!label) return null;

      const delta =
        v.priceDelta !== undefined && v.priceDelta !== ""
          ? parseStrictNumber(v.priceDelta, 0)
          : v.price !== undefined && v.price !== ""
          ? parseStrictNumber(v.price, basePrice) - basePrice
          : 0;

      const vMrp =
        v.mrp !== undefined && v.mrp !== ""
          ? Math.max(0, parseStrictNumber(v.mrp, 0))
          : baseMrp > basePrice
          ? Math.max(0, baseMrp + delta)
          : 0;

      const hasExplicitStock =
        v.stock !== undefined &&
        v.stock !== null &&
        String(v.stock).trim() !== "";
      const rawVStock = hasExplicitStock
        ? Math.max(0, Math.floor(parseStrictNumber(v.stock, 0)))
        : v.inStock !== undefined
        ? Boolean(v.inStock)
          ? stockVal
          : 0
        : stockVal;

      const cappedStock = Math.min(stockVal, rawVStock);

      return {
        label,
        price: Math.max(0, basePrice + delta),
        priceDelta: delta,
        mrp: vMrp,
        stock: cappedStock,
        inStock: cappedStock > 0,
        image: String(v.image || "").trim(),
      };
    })
    .filter(Boolean);
};

const getGalleryImages = (item, preferredColor = "") => {
  if (!item) return [];

  const baseImages = [
    ...(Array.isArray(item.images) ? item.images : []),
    item.image,
  ]
    .map((img) => (typeof img === "string" ? img.trim() : img?.url || ""))
    .filter(Boolean);

  const uniqueGallery = Array.from(new Set(baseImages));
  const mappedImg = getColorImageLookup(item, preferredColor);

  if (mappedImg) {
    return [mappedImg, ...uniqueGallery.filter((img) => img !== mappedImg)];
  }

  return uniqueGallery;
};

const getProductDescription = (item) => {
  const customDesc = item?.description || item?.desc;
  if (typeof customDesc === "string" && customDesc.trim()) {
    return customDesc.trim();
  }
  return "";
};

const getHighlightsList = (item) => {
  if (Array.isArray(item?.highlights) && item.highlights.length > 0) {
    return item.highlights.map((h) => String(h).trim()).filter(Boolean);
  }
  if (Array.isArray(item?.features) && item.features.length > 0) {
    return item.features.map((f) => String(f).trim()).filter(Boolean);
  }
  return [];
};

const getTechnicalSpecsRows = (item, resolvedId, priceVal, mrpVal, stockVal) => {
  const rows = [];
  const pushRow = (label, value) => {
    if (value === undefined || value === null || String(value).trim() === "") {
      return;
    }
    if (!rows.some((r) => r.label.toLowerCase() === label.toLowerCase())) {
      rows.push({ label, value: String(value).trim() });
    }
  };

  if (
    item?.specs &&
    typeof item.specs === "object" &&
    !Array.isArray(item.specs)
  ) {
    Object.entries(item.specs).forEach(([k, v]) => {
      if (v !== null && v !== undefined && typeof v !== "object") {
        pushRow(
          k
            .replace(/([A-Z])/g, " $1")
            .replace(/[_-]+/g, " ")
            .replace(/^\w/, (c) => c.toUpperCase()),
          v
        );
      }
    });
  }

  const colors = getProductColors(item);
  const variants = getProductVariants(item, priceVal, mrpVal, stockVal);

  pushRow("Product ID / SKU", resolvedId);
  pushRow("Brand", item?.brand);
  pushRow("Category", item?.category);
  pushRow("Model / Title", item?.title || item?.name);
  pushRow("Color / Variant", colors.join(", ") || item?.color || item?.variant);
  if (variants.length > 0) {
    pushRow(
      "Variants",
      variants
        .map((v) => {
          const vPrice =
            v.price !== undefined
              ? Math.max(0, parseStrictNumber(v.price, priceVal))
              : Math.max(0, priceVal + parseStrictNumber(v.priceDelta, 0));
          return `${v.label} (₹${vPrice.toLocaleString("en-IN")} • Stock: ${
            v.stock
          })`;
        })
        .join(" | ")
    );
  }
  pushRow("RAM / Storage", item?.storage || item?.ram);
  pushRow(
    "Connectivity / Power",
    item?.connectivity || item?.wattage || item?.battery
  );
  pushRow("Selling Price", `₹${priceVal.toLocaleString("en-IN")}`);
  if (mrpVal > priceVal) {
    pushRow("M.R.P.", `₹${mrpVal.toLocaleString("en-IN")}`);
    pushRow(
      "You Save",
      `₹${(mrpVal - priceVal).toLocaleString("en-IN")} (${Math.round(
        ((mrpVal - priceVal) / mrpVal) * 100
      )}%)`
    );
  }
  pushRow(
    "Stock Quantity",
    stockVal <= 0 ? "0 units (Out of Stock)" : `${stockVal} units`
  );
  pushRow("Badge / Tag", item?.badge);
  pushRow("Warranty", item?.warranty);
  pushRow("In The Box", item?.inTheBox);

  const skipKeys = new Set([
    "_id",
    "id",
    "_resolvedId",
    "title",
    "name",
    "brand",
    "category",
    "price",
    "sellingPrice",
    "offerPrice",
    "mrp",
    "originalPrice",
    "stock",
    "image",
    "images",
    "badge",
    "rating",
    "reviews",
    "description",
    "desc",
    "highlights",
    "features",
    "specs",
    "color",
    "colors",
    "colorImages",
    "colorOptions",
    "variants",
    "variant",
    "storage",
    "ram",
    "connectivity",
    "wattage",
    "battery",
    "warranty",
    "inTheBox",
    "createdAt",
    "updatedAt",
    "__v",
  ]);

  Object.entries(item || {}).forEach(([key, val]) => {
    if (!skipKeys.has(key) && val !== null && val !== undefined && val !== "") {
      if (typeof val !== "object") {
        pushRow(
          key
            .replace(/([A-Z])/g, " $1")
            .replace(/[_-]+/g, " ")
            .replace(/^\w/, (c) => c.toUpperCase()),
          val
        );
      }
    }
  });

  return rows;
};

const Products = () => {
  const initialCached = useMemo(() => readCachedProducts(), []);
  const [products, setProducts] = useState(initialCached);
  const [loading, setLoading] = useState(initialCached.length === 0);
  const [deletingId, setDeletingId] = useState("");
  const [updatingStockId, setUpdatingStockId] = useState("");
  const [errorMsg, setErrorMsg] = useState("");
  const [productSearch, setProductSearch] = useState("");
  const [productCategoryFilter, setProductCategoryFilter] = useState("All");
  const [stockFilter, setStockFilter] = useState("All");
  const [currentPage, setCurrentPage] = useState(1);
  const [selectedProduct, setSelectedProduct] = useState(null);
  const [modalSelectedColor, setModalSelectedColor] = useState("");
  const [modalSelectedVariantIdx, setModalSelectedVariantIdx] = useState(0);
  const [activeImageIdx, setActiveImageIdx] = useState(0);
  const [toast, setToast] = useState("");

  const touchStartX = useRef(null);
  const touchStartY = useRef(null);
  const touchDeltaX = useRef(0);

  const notify = useCallback((msg) => {
    setToast(msg);
    setTimeout(() => setToast(""), 2500);
  }, []);

  const fetchProducts = useCallback(
    async ({
      showRefreshToast = false,
      forceSpinner = false,
      silent = false,
    } = {}) => {
      const hasExistingItems = forceSpinner
        ? false
        : readCachedProducts().length > 0;
      if (!hasExistingItems && !silent) {
        setLoading(true);
      }
      if (!silent) {
        setErrorMsg("");
      }

      try {
        const { data } = await api.get("/admin/products", {
          params: { _t: Date.now() },
        });
        const list = Array.isArray(data?.products)
          ? data.products
          : Array.isArray(data)
          ? data
          : [];
        setProducts(list);
        writeCachedProducts(list);

        setSelectedProduct((prev) => {
          if (!prev) return null;
          const match = list.find(
            (p, i) => getProductId(p, i) === prev._resolvedId
          );
          return match ? { ...match, _resolvedId: prev._resolvedId } : prev;
        });

        if (showRefreshToast) {
          notify("Catalog database se refresh ho gaya.");
        }
      } catch (err) {
        if (silent) return;
        const status = err?.response?.status;
        if (status === 401 || status === 403) {
          setErrorMsg(
            err?.response?.data?.message ||
              "Admin session invalid ya unauthorized hai. Kripya admin se login karein."
          );
        } else if (!hasExistingItems) {
          setErrorMsg(
            err?.response?.data?.message ||
              "Products load nahi ho paaye. Backend server check karein."
          );
        }
      } finally {
        if (!silent) {
          setLoading(false);
        }
      }
    },
    [notify]
  );

  useEffect(() => {
    fetchProducts({
      showRefreshToast: false,
      forceSpinner: initialCached.length === 0,
    });

    const handleFocusOrVisible = () => {
      if (document.visibilityState === "visible") {
        fetchProducts({ silent: true });
      }
    };

    window.addEventListener("focus", handleFocusOrVisible);
    document.addEventListener("visibilitychange", handleFocusOrVisible);

    return () => {
      window.removeEventListener("focus", handleFocusOrVisible);
      document.removeEventListener("visibilitychange", handleFocusOrVisible);
    };
  }, [fetchProducts, initialCached.length]);

  const openDetailModal = (item, itemId) => {
    const colors = getProductColors(item);
    setModalSelectedColor(colors[0] || "");
    setModalSelectedVariantIdx(0);
    setActiveImageIdx(0);
    setSelectedProduct({ ...item, _resolvedId: itemId });
  };

  const handleSelectModalColor = (colorName) => {
    setModalSelectedColor(colorName);
    setModalSelectedVariantIdx(0);
    setActiveImageIdx(0);
  };

  const handleAdjustStock = async (item, itemId, delta) => {
    if (!itemId || updatingStockId) return;
    const currentStock = Math.max(
      0,
      Math.floor(parseStrictNumber(item?.stock, 0))
    );
    const nextStock = Math.max(0, currentStock + delta);
    if (nextStock === currentStock) return;

    setUpdatingStockId(itemId);
    setErrorMsg("");

    try {
      const { data } = await api.put(
        `/admin/products/${encodeURIComponent(itemId)}`,
        { stock: nextStock }
      );
      const updatedServerProduct =
        data?.product && typeof data.product === "object" ? data.product : null;

      setProducts((prev) => {
        const next = prev.map((prod, idx) => {
          if (getProductId(prod, idx) !== itemId) return prod;
          return updatedServerProduct
            ? {
                ...prod,
                ...updatedServerProduct,
                stock: updatedServerProduct.stock ?? nextStock,
              }
            : { ...prod, stock: nextStock };
        });
        writeCachedProducts(next);
        return next;
      });

      setSelectedProduct((prev) => {
        if (!prev || prev._resolvedId !== itemId) return prev;
        const resolvedNextStock =
          updatedServerProduct?.stock !== undefined
            ? Math.max(
                0,
                Math.floor(
                  parseStrictNumber(updatedServerProduct.stock, nextStock)
                )
              )
            : nextStock;
        return {
          ...prev,
          ...(updatedServerProduct || {}),
          stock: resolvedNextStock,
        };
      });

      notify(
        nextStock === 0
          ? "Stock 0 ho gaya (Out of Stock)."
          : `Stock update hokar ${nextStock} ho gaya.`
      );
    } catch (err) {
      setErrorMsg(
        err?.response?.data?.message ||
          "Stock update nahi ho paya. Kripya dobara try karein."
      );
    } finally {
      setUpdatingStockId("");
    }
  };

  const handleDelete = async (itemId) => {
    if (!itemId || deletingId) return;
    setDeletingId(itemId);
    setErrorMsg("");

    try {
      await api.delete(`/admin/products/${encodeURIComponent(itemId)}`);
      setProducts((prev) => {
        const next = prev.filter(
          (item, idx) => getProductId(item, idx) !== itemId
        );
        writeCachedProducts(next);
        return next;
      });
      if (selectedProduct && selectedProduct._resolvedId === itemId) {
        setSelectedProduct(null);
      }
      notify("Product database se delete kar diya gaya.");
    } catch (err) {
      setErrorMsg(
        err?.response?.data?.message ||
          "Product delete nahi ho paya. Kripya dobara try karein."
      );
    } finally {
      setDeletingId("");
    }
  };

  const handleRefreshCatalog = () => {
    setSelectedProduct(null);
    setCurrentPage(1);
    fetchProducts({ showRefreshToast: true, forceSpinner: true });
  };

  const filteredProducts = useMemo(() => {
    const q = productSearch.trim().toLowerCase();

    return products.filter((item, idx) => {
      const matchesCat =
        productCategoryFilter === "All" ||
        item.category === productCategoryFilter;
      if (!matchesCat) return false;

      const stockVal = Math.max(
        0,
        Math.floor(parseStrictNumber(item?.stock, 0))
      );
      if (stockFilter === "OutOfStock" && stockVal > 0) return false;
      if (stockFilter === "LowStock" && (stockVal <= 0 || stockVal > 3)) {
        return false;
      }
      if (stockFilter === "InStock" && stockVal <= 0) return false;

      if (!q) return true;

      const resolvedId = getProductId(item, idx).toLowerCase();
      const mongoId = String(item?._id || "").toLowerCase();
      const rawId = String(item?.id || "").toLowerCase();
      const title = String(item?.title || item?.name || "").toLowerCase();
      const brand = String(item?.brand || "").toLowerCase();
      const category = String(item?.category || "").toLowerCase();

      return (
        resolvedId.includes(q) ||
        mongoId.includes(q) ||
        rawId.includes(q) ||
        title.includes(q) ||
        brand.includes(q) ||
        category.includes(q)
      );
    });
  }, [products, productCategoryFilter, stockFilter, productSearch]);

  const totalPages = Math.max(
    1,
    Math.ceil(filteredProducts.length / PRODUCTS_PER_PAGE)
  );

  useEffect(() => {
    if (currentPage > totalPages) {
      setCurrentPage(totalPages);
    }
  }, [currentPage, totalPages]);

  const paginatedProducts = useMemo(() => {
    const startIdx = (currentPage - 1) * PRODUCTS_PER_PAGE;
    return filteredProducts.slice(startIdx, startIdx + PRODUCTS_PER_PAGE);
  }, [filteredProducts, currentPage]);

  const startItemNum =
    filteredProducts.length === 0
      ? 0
      : (currentPage - 1) * PRODUCTS_PER_PAGE + 1;
  const endItemNum = Math.min(
    currentPage * PRODUCTS_PER_PAGE,
    filteredProducts.length
  );

  const selectedColorObj = useMemo(
    () =>
      selectedProduct
        ? getColorOptionByName(selectedProduct, modalSelectedColor)
        : null,
    [selectedProduct, modalSelectedColor]
  );

  const baseSelectedPrice = selectedProduct
    ? getProductPrice(selectedProduct)
    : 0;
  const baseSelectedMrp = selectedProduct
    ? getProductMrp(selectedProduct, baseSelectedPrice)
    : 0;
  const selectedStock = selectedProduct
    ? Math.max(0, Math.floor(parseStrictNumber(selectedProduct.stock, 0)))
    : 0;

  const effectiveColorStock = selectedColorObj
    ? Math.max(
        0,
        Math.floor(parseStrictNumber(selectedColorObj.stock, selectedStock))
      )
    : selectedStock;

  const modalVariants = useMemo(
    () =>
      selectedProduct
        ? getProductVariants(
            selectedProduct,
            baseSelectedPrice,
            baseSelectedMrp,
            effectiveColorStock,
            modalSelectedColor
          )
        : [],
    [
      selectedProduct,
      baseSelectedPrice,
      baseSelectedMrp,
      effectiveColorStock,
      modalSelectedColor,
    ]
  );

  const activeVariant = modalVariants[modalSelectedVariantIdx] || null;
  const availableModalStock = activeVariant
    ? Math.max(
        0,
        Math.floor(parseStrictNumber(activeVariant.stock, effectiveColorStock))
      )
    : effectiveColorStock;

  const selectedPrice = activeVariant
    ? Math.max(0, parseStrictNumber(activeVariant.price, baseSelectedPrice))
    : baseSelectedPrice;

  const selectedMrp =
    activeVariant?.mrp && parseStrictNumber(activeVariant.mrp, 0) > selectedPrice
      ? parseStrictNumber(activeVariant.mrp, 0)
      : baseSelectedMrp;

  const discountPct =
    selectedMrp > selectedPrice && selectedMrp > 0
      ? Math.round(((selectedMrp - selectedPrice) / selectedMrp) * 100)
      : 0;

  const modalColors = useMemo(
    () => (selectedProduct ? getProductColors(selectedProduct) : []),
    [selectedProduct]
  );

  const gallery = useMemo(
    () =>
      selectedProduct
        ? getGalleryImages(selectedProduct, modalSelectedColor)
        : [],
    [selectedProduct, modalSelectedColor]
  );

  const mainImage =
    (activeVariant?.image && activeVariant.image.trim()) ||
    gallery[activeImageIdx] ||
    gallery[0] ||
    "";

  const descriptionText = useMemo(
    () => (selectedProduct ? getProductDescription(selectedProduct) : ""),
    [selectedProduct]
  );

  const highlights = useMemo(
    () => (selectedProduct ? getHighlightsList(selectedProduct) : []),
    [selectedProduct]
  );

  const specRows = useMemo(
    () =>
      selectedProduct
        ? getTechnicalSpecsRows(
            selectedProduct,
            selectedProduct._resolvedId,
            selectedPrice,
            selectedMrp,
            availableModalStock
          )
        : [],
    [selectedProduct, selectedPrice, selectedMrp, availableModalStock]
  );

  const hasRating =
    selectedProduct?.rating !== undefined &&
    selectedProduct?.rating !== null &&
    String(selectedProduct.rating).trim() !== "" &&
    Number(selectedProduct.rating) > 0;

  const hasReviews =
    selectedProduct?.reviews !== undefined &&
    selectedProduct?.reviews !== null &&
    String(selectedProduct.reviews).trim() !== "" &&
    Number(selectedProduct.reviews) > 0;

  const handlePrevImage = () => {
    if (gallery.length <= 1) return;
    setActiveImageIdx((prev) => (prev === 0 ? gallery.length - 1 : prev - 1));
  };

  const handleNextImage = () => {
    if (gallery.length <= 1) return;
    setActiveImageIdx((prev) => (prev === gallery.length - 1 ? 0 : prev + 1));
  };

  const handleTouchStart = (e) => {
    const touch = e.touches?.[0];
    if (!touch) return;
    touchStartX.current = touch.clientX;
    touchStartY.current = touch.clientY;
    touchDeltaX.current = 0;
  };

  const handleTouchMove = (e) => {
    const touch = e.touches?.[0];
    if (!touch || touchStartX.current === null) return;
    touchDeltaX.current = touch.clientX - touchStartX.current;
  };

  const handleTouchEnd = (e) => {
    if (touchStartX.current === null) return;
    const touch = e.changedTouches?.[0];
    const deltaX = touch
      ? touch.clientX - touchStartX.current
      : touchDeltaX.current;
    const deltaY = touch
      ? Math.abs(touch.clientY - (touchStartY.current ?? touch.clientY))
      : 0;

    const swipeThreshold = 40;
    if (Math.abs(deltaX) > swipeThreshold && Math.abs(deltaX) > deltaY) {
      if (deltaX < 0) {
        handleNextImage();
      } else {
        handlePrevImage();
      }
    }

    touchStartX.current = null;
    touchStartY.current = null;
    touchDeltaX.current = 0;
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-black text-gray-900">
            Products Management
          </h1>
          <p className="text-xs sm:text-sm text-gray-500">
            Inventory dekhein, stock adjust karein, naya product add karein, ya edit/delete karein
          </p>
        </div>

        <div className="flex items-center gap-2">
          {toast && (
            <div className="bg-emerald-600 text-white text-xs sm:text-sm font-bold px-3.5 py-2 rounded-lg shadow">
              {toast}
            </div>
          )}

          <Link
            to="/admin/products/add"
            className="inline-flex items-center gap-1.5 bg-orange-500 hover:bg-orange-600 text-white font-bold text-xs sm:text-sm px-4 py-2.5 rounded-lg shadow transition"
          >
            <Plus className="w-4 h-4" />
            Add Product
          </Link>
        </div>
      </div>

      {errorMsg && (
        <div className="flex items-start gap-2.5 bg-red-50 border border-red-200 text-red-700 text-xs sm:text-sm font-bold px-4 py-3 rounded-xl">
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
          <span>{errorMsg}</span>
        </div>
      )}

      <div className="bg-white rounded-xl border border-gray-200 shadow-sm p-4 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
          <h2 className="text-base sm:text-lg font-extrabold text-gray-900">
            Inventory ({loading ? "..." : filteredProducts.length})
          </h2>
          <button
            type="button"
            onClick={handleRefreshCatalog}
            disabled={loading}
            className="inline-flex items-center gap-1 text-xs font-bold text-gray-600 hover:text-orange-600 disabled:opacity-60 bg-gray-100 px-3 py-1.5 rounded-lg cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" /> Refresh Catalog
          </button>
        </div>

        <div className="flex flex-col sm:flex-row gap-2.5 mb-4">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-gray-400 absolute left-3 top-2.5" />
            <input
              type="text"
              value={productSearch}
              onChange={(e) => {
                setProductSearch(e.target.value);
                setCurrentPage(1);
              }}
              placeholder="Search by product ID, name or brand..."
              className="w-full border border-gray-300 rounded-lg pl-9 pr-3 py-2 text-xs sm:text-sm outline-none focus:ring-2 focus:ring-orange-500"
            />
          </div>
          <select
            value={productCategoryFilter}
            onChange={(e) => {
              setProductCategoryFilter(e.target.value);
              setCurrentPage(1);
            }}
            className="border border-gray-300 rounded-lg px-3 py-2 text-xs sm:text-sm bg-white outline-none focus:ring-2 focus:ring-orange-500"
          >
            <option value="All">All Categories</option>
            <option value="Smartphones">Smartphones</option>
            <option value="Covers & Cases">Covers &amp; Cases</option>
            <option value="Chargers & Cables">Chargers &amp; Cables</option>
            <option value="Earbuds & Audio">Earbuds &amp; Audio</option>
            <option value="Smartwatches">Smartwatches</option>
          </select>
          <select
            value={stockFilter}
            onChange={(e) => {
              setStockFilter(e.target.value);
              setCurrentPage(1);
            }}
            className="border border-gray-300 rounded-lg px-3 py-2 text-xs sm:text-sm bg-white outline-none focus:ring-2 focus:ring-orange-500"
          >
            <option value="All">All Stock</option>
            <option value="InStock">In Stock</option>
            <option value="LowStock">Low Stock (&le; 3)</option>
            <option value="OutOfStock">Out of Stock (0)</option>
          </select>
        </div>

        <div className="divide-y divide-gray-100">
          {loading && (
            <p className="py-8 text-center text-sm font-medium text-gray-500">
              Products database se load ho rahe hain...
            </p>
          )}

          {!loading &&
            paginatedProducts.map((item, idx) => {
              const actualIdx = (currentPage - 1) * PRODUCTS_PER_PAGE + idx;
              const itemId = getProductId(item, actualIdx);
              const stockVal = Math.max(
                0,
                Math.floor(parseStrictNumber(item.stock, 0))
              );
              const priceVal = getProductPrice(item);
              const titleText = item.title || item.name || "Untitled Product";
              const thumbSrc =
                item.image ||
                (Array.isArray(item.images) ? item.images[0] : "") ||
                "";
              const isDeletingThis = deletingId === itemId;
              const isUpdatingStockThis = updatingStockId === itemId;

              return (
                <div
                  key={itemId}
                  onClick={() => openDetailModal(item, itemId)}
                  className="py-3 px-2 -mx-2 rounded-lg hover:bg-orange-50/50 transition flex items-center justify-between gap-3 cursor-pointer group"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    {thumbSrc ? (
                      <img
                        src={thumbSrc}
                        alt={titleText}
                        className="w-12 h-12 rounded-lg object-cover bg-gray-100 shrink-0"
                      />
                    ) : (
                      <div className="w-12 h-12 rounded-lg bg-gray-100 flex items-center justify-center text-[10px] font-bold text-gray-400 shrink-0">
                        No Img
                      </div>
                    )}
                    <div className="min-w-0">
                      <p className="text-sm font-bold text-gray-900 group-hover:text-orange-600 transition truncate">
                        {titleText}
                      </p>
                      <p className="text-xs text-gray-500">
                        {item.category} &bull;{" "}
                        <span className="font-bold text-orange-600">
                          ₹{priceVal.toLocaleString("en-IN")}
                        </span>{" "}
                        &bull;{" "}
                        <span
                          className={
                            stockVal === 0
                              ? "text-red-600 font-bold"
                              : stockVal <= 3
                              ? "text-amber-600 font-bold"
                              : "text-emerald-700 font-semibold"
                          }
                        >
                          {stockVal === 0
                            ? "Out of Stock (0)"
                            : `Stock: ${stockVal}`}
                        </span>
                      </p>
                    </div>
                  </div>

                  <div
                    onClick={(e) => e.stopPropagation()}
                    className="flex items-center gap-1.5 shrink-0"
                  >
                    <div className="inline-flex items-center border border-gray-200 rounded-lg bg-gray-50 mr-1">
                      <button
                        type="button"
                        disabled={isUpdatingStockThis || stockVal <= 0}
                        onClick={() => handleAdjustStock(item, itemId, -1)}
                        className="p-1.5 text-gray-700 hover:bg-gray-200/70 disabled:opacity-40 disabled:cursor-not-allowed rounded-l-lg cursor-pointer"
                        aria-label="Decrease stock by 1"
                        title="Decrease stock (-1)"
                      >
                        <Minus className="w-3.5 h-3.5" />
                      </button>
                      <span className="px-2 text-xs font-extrabold text-gray-900 tabular-nums">
                        {stockVal}
                      </span>
                      <button
                        type="button"
                        disabled={isUpdatingStockThis}
                        onClick={() => handleAdjustStock(item, itemId, 1)}
                        className="p-1.5 text-gray-700 hover:bg-gray-200/70 disabled:opacity-40 disabled:cursor-not-allowed rounded-r-lg cursor-pointer"
                        aria-label="Increase stock by 1"
                        title="Increase stock (+1)"
                      >
                        <Plus className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    <button
                      type="button"
                      onClick={() => openDetailModal(item, itemId)}
                      className="p-2 rounded-lg bg-gray-100 text-gray-700 hover:bg-gray-200 cursor-pointer"
                      aria-label="View product details"
                      title="View full product details"
                    >
                      <Eye className="w-4 h-4" />
                    </button>
                    <Link
                      to={`/admin/products/edit/${encodeURIComponent(itemId)}`}
                      state={{ product: item }}
                      className="p-2 rounded-lg bg-blue-50 text-blue-600 hover:bg-blue-100"
                      aria-label="Edit product"
                    >
                      <Pencil className="w-4 h-4" />
                    </Link>
                    <button
                      type="button"
                      disabled={isDeletingThis}
                      onClick={() => handleDelete(itemId)}
                      className="p-2 rounded-lg bg-red-50 text-red-600 hover:bg-red-100 disabled:opacity-50 cursor-pointer"
                      aria-label="Delete product"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              );
            })}

          {!loading && filteredProducts.length === 0 && (
            <p className="py-8 text-center text-sm text-gray-500">
              Koi matching product nahi mila.
            </p>
          )}
        </div>

        {/* Pagination Controls (10 products per page) */}
        {!loading && filteredProducts.length > PRODUCTS_PER_PAGE && (
          <div className="mt-4 pt-4 border-t border-gray-100 flex flex-wrap items-center justify-between gap-3 text-xs sm:text-sm">
            <p className="text-gray-500 font-medium">
              Showing{" "}
              <strong className="text-gray-900">
                {startItemNum}–{endItemNum}
              </strong>{" "}
              of{" "}
              <strong className="text-gray-900">
                {filteredProducts.length}
              </strong>{" "}
              products (10 per page)
            </p>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                disabled={currentPage === 1}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-gray-300 bg-white hover:bg-gray-50 disabled:opacity-45 disabled:cursor-not-allowed font-bold text-gray-700 transition cursor-pointer"
              >
                <ChevronLeft className="w-4 h-4" />
                <span>Prev</span>
              </button>

              {Array.from({ length: totalPages }, (_, i) => i + 1).map(
                (pageNum) => (
                  <button
                    key={pageNum}
                    type="button"
                    onClick={() => setCurrentPage(pageNum)}
                    className={`min-w-[34px] h-8 px-2.5 rounded-lg text-xs font-extrabold transition cursor-pointer ${
                      currentPage === pageNum
                        ? "bg-orange-500 text-white shadow-xs"
                        : "border border-gray-300 bg-white text-gray-700 hover:bg-gray-50"
                    }`}
                  >
                    {pageNum}
                  </button>
                )
              )}

              <button
                type="button"
                onClick={() =>
                  setCurrentPage((p) => Math.min(totalPages, p + 1))
                }
                disabled={currentPage === totalPages}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-gray-300 bg-white hover:bg-gray-50 disabled:opacity-45 disabled:cursor-not-allowed font-bold text-gray-700 transition cursor-pointer"
              >
                <span>Next</span>
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Product Detail Modal */}
      {selectedProduct && (
        <div
          onClick={() => setSelectedProduct(null)}
          className="fixed inset-0 z-50 bg-black/65 flex items-center justify-center p-2 sm:p-4 overflow-y-auto"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white w-full max-w-4xl rounded-2xl border border-gray-200 shadow-2xl overflow-hidden my-auto"
          >
            <div className="flex items-center justify-end px-4 py-2.5 border-b border-gray-200 bg-white">
              <button
                type="button"
                onClick={() => setSelectedProduct(null)}
                className="p-1.5 rounded-lg text-gray-500 hover:text-gray-900 hover:bg-gray-100 transition cursor-pointer"
                aria-label="Close modal"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 sm:p-6 max-h-[80vh] overflow-y-auto space-y-6">
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                <div className="lg:col-span-5 space-y-3">
                  <div
                    onTouchStart={handleTouchStart}
                    onTouchMove={handleTouchMove}
                    onTouchEnd={handleTouchEnd}
                    className="aspect-square w-full rounded-xl bg-gray-50 border border-gray-200 overflow-hidden flex items-center justify-center p-2 select-none touch-pan-y"
                  >
                    {mainImage ? (
                      <img
                        src={mainImage}
                        alt={
                          selectedProduct.title ||
                          selectedProduct.name ||
                          "Product"
                        }
                        draggable={false}
                        className="w-full h-full object-contain rounded-lg pointer-events-none"
                      />
                    ) : (
                      <span className="text-xs font-bold text-gray-400">
                        No image available
                      </span>
                    )}
                  </div>

                  {gallery.length > 0 && (
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between text-[11px] font-bold text-gray-500">
                        <span>
                          Gallery ({gallery.length}{" "}
                          {gallery.length === 1 ? "image" : "images"})
                          {modalSelectedColor ? ` • ${modalSelectedColor}` : ""}
                        </span>
                        <span>
                          {activeImageIdx + 1} / {gallery.length}
                        </span>
                      </div>
                      <div className="flex items-center gap-2 overflow-x-auto pb-1">
                        {gallery.map((imgUrl, i) => (
                          <button
                            key={`${imgUrl}_${i}`}
                            type="button"
                            onClick={() => setActiveImageIdx(i)}
                            className={`w-14 h-14 rounded-lg border-2 overflow-hidden shrink-0 cursor-pointer transition ${
                              activeImageIdx === i
                                ? "border-orange-500 ring-2 ring-orange-200"
                                : "border-gray-200 opacity-75 hover:opacity-100"
                            }`}
                          >
                            <img
                              src={imgUrl}
                              alt={`Thumb ${i + 1}`}
                              className="w-full h-full object-cover"
                            />
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                </div>

                <div className="lg:col-span-7 space-y-4">
                  <div className="space-y-2">
                    <div className="flex flex-wrap items-center gap-2">
                      {selectedProduct.brand && (
                        <span className="text-xs font-black uppercase tracking-wider text-orange-600 hover:underline">
                          Brand: {selectedProduct.brand}
                        </span>
                      )}
                      {selectedProduct.category && (
                        <span className="inline-flex items-center gap-1 text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-blue-50 text-blue-700 border border-blue-200">
                          <Layers className="w-3 h-3" />
                          {selectedProduct.category}
                        </span>
                      )}
                      {selectedProduct.badge && (
                        <span className="inline-flex items-center gap-1 text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-amber-50 text-amber-800 border border-amber-200">
                          <Tag className="w-3 h-3" />
                          {selectedProduct.badge}
                        </span>
                      )}
                    </div>

                    <h3 className="text-lg sm:text-xl font-black text-gray-900 leading-snug">
                      {selectedProduct.title || selectedProduct.name}
                    </h3>

                    {(hasRating || hasReviews) && (
                      <div className="flex flex-wrap items-center gap-3 pt-0.5">
                        {hasRating && (
                          <span className="inline-flex items-center gap-1 text-xs font-extrabold text-amber-700 bg-amber-50 border border-amber-200 px-2.5 py-0.5 rounded-md">
                            <Star className="w-3.5 h-3.5 fill-amber-500 text-amber-500" />
                            {selectedProduct.rating} out of 5
                          </span>
                        )}
                        {hasReviews && (
                          <span className="text-xs font-semibold text-sky-700">
                            {Number(selectedProduct.reviews).toLocaleString(
                              "en-IN"
                            )}{" "}
                            ratings &amp; reviews
                          </span>
                        )}
                      </div>
                    )}
                  </div>

                  {(modalColors.length > 0 || modalVariants.length > 0) && (
                    <div className="space-y-4">
                      {modalColors.length > 0 && (
                        <div className="space-y-2">
                          <p className="text-sm font-medium text-gray-900">
                            Colour:{" "}
                            <span className="font-bold">
                              {modalSelectedColor}
                            </span>
                          </p>

                          <div className="flex flex-nowrap items-stretch gap-2.5 overflow-x-auto pb-2 snap-x snap-mandatory [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
                            {modalColors.map((cName) => {
                              const active = modalSelectedColor === cName;
                              const colMeta = getColorOptionByName(
                                selectedProduct,
                                cName
                              );
                              return (
                                <button
                                  key={cName}
                                  type="button"
                                  onClick={() => handleSelectModalColor(cName)}
                                  className={`snap-start shrink-0 w-[132px] h-[142px] p-3 rounded-xl border-2 text-left flex flex-col justify-between transition cursor-pointer ${
                                    active
                                      ? "border-sky-700 bg-sky-50/40 text-gray-900"
                                      : "border-gray-300 bg-white text-gray-800 hover:border-gray-400"
                                  }`}
                                >
                                  <div className="flex-1 flex items-center justify-center">
                                    <span
                                      style={{
                                        backgroundColor: getColorSwatch(
                                          cName,
                                          colMeta?.hex
                                        ),
                                      }}
                                      className="w-16 h-16 rounded-full border border-black/15 shadow-inner shrink-0"
                                    />
                                  </div>
                                  <span className="text-xs font-bold text-gray-900 leading-tight line-clamp-2 pt-1">
                                    {cName}
                                  </span>
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      )}

                      {modalVariants.length > 0 && (
                        <div className="space-y-2">
                          <p className="text-sm font-medium text-gray-900">
                            Size / RAM &amp; Storage:{" "}
                            <span className="font-bold">
                              {activeVariant?.label || ""}
                            </span>
                          </p>

                          <div className="flex flex-nowrap items-stretch gap-2.5 overflow-x-auto pb-2 snap-x snap-mandatory [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
                            {modalVariants.map((v, idx) => {
                              const isSelected = modalSelectedVariantIdx === idx;
                              const vPrice =
                                v.price !== undefined
                                  ? Math.max(
                                      0,
                                      parseStrictNumber(v.price, baseSelectedPrice)
                                    )
                                  : Math.max(
                                      0,
                                      baseSelectedPrice +
                                        parseStrictNumber(v.priceDelta, 0)
                                    );
                              const vMrp =
                                v.mrp && parseStrictNumber(v.mrp, 0) > vPrice
                                  ? parseStrictNumber(v.mrp, 0)
                                  : 0;
                              const vStock = Math.max(
                                0,
                                Math.floor(
                                  parseStrictNumber(
                                    v.stock,
                                    effectiveColorStock
                                  )
                                )
                              );
                              return (
                                <button
                                  key={`${v.label}_${idx}`}
                                  type="button"
                                  onClick={() =>
                                    setModalSelectedVariantIdx(idx)
                                  }
                                  className={`snap-start shrink-0 w-[144px] min-h-[124px] p-3 rounded-xl border-2 text-left flex flex-col justify-between gap-1.5 transition cursor-pointer ${
                                    isSelected
                                      ? "border-sky-700 bg-sky-50/40 text-gray-900"
                                      : "border-gray-300 bg-white text-gray-800 hover:border-gray-400"
                                  }`}
                                >
                                  <span className="text-xs font-bold text-gray-900 leading-snug line-clamp-2">
                                    {v.label}
                                  </span>

                                  <div className="space-y-0.5">
                                    <p className="text-sm font-extrabold text-gray-900 tabular-nums leading-tight">
                                      ₹{vPrice.toLocaleString("en-IN")}
                                    </p>
                                    {vMrp > 0 && (
                                      <p className="text-[11px] text-gray-500 line-through tabular-nums leading-tight">
                                        ₹{vMrp.toLocaleString("en-IN")}
                                      </p>
                                    )}
                                  </div>

                                  <span
                                    className={`text-xs font-semibold leading-tight ${
                                      vStock > 0
                                        ? "text-emerald-700"
                                        : "text-red-600"
                                    }`}
                                  >
                                    {vStock > 0
                                      ? `In stock (${vStock})`
                                      : "Out of stock"}
                                  </span>
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      )}
                    </div>
                  )}

                  <div className="p-4 rounded-xl bg-gray-50 border border-gray-200 space-y-2">
                    <div className="flex flex-wrap items-baseline gap-2.5">
                      {discountPct > 0 && (
                        <span className="text-lg font-extrabold text-rose-600">
                          -{discountPct}%
                        </span>
                      )}
                      <span className="inline-flex items-center text-2xl font-black text-gray-900">
                        <IndianRupee className="w-5 h-5 mr-0.5" />
                        {selectedPrice.toLocaleString("en-IN")}
                      </span>
                      {selectedMrp > selectedPrice && (
                        <span className="text-xs text-gray-500 font-medium">
                          M.R.P.:{" "}
                          <span className="line-through">
                            ₹{selectedMrp.toLocaleString("en-IN")}
                          </span>
                        </span>
                      )}
                    </div>

                    <p className="text-[11px] text-gray-500 font-medium">
                      Sold &amp; managed by{" "}
                      <strong className="text-gray-700">
                        ZD Mobile &amp; Accessories
                      </strong>
                    </p>

                    <div className="pt-1 flex flex-wrap items-center justify-between gap-2">
                      <span
                        className={`text-sm font-extrabold ${
                          availableModalStock === 0
                            ? "text-red-600"
                            : availableModalStock <= 3
                            ? "text-amber-600"
                            : "text-emerald-700"
                        }`}
                      >
                        {availableModalStock === 0
                          ? "Out of Stock"
                          : availableModalStock <= 3
                          ? `Only ${availableModalStock} left in stock`
                          : `In Stock (${availableModalStock} units)`}
                      </span>

                      <div className="inline-flex items-center border border-gray-300 rounded-lg bg-white">
                        <button
                          type="button"
                          disabled={
                            updatingStockId === selectedProduct._resolvedId ||
                            selectedStock <= 0
                          }
                          onClick={() =>
                            handleAdjustStock(
                              selectedProduct,
                              selectedProduct._resolvedId,
                              -1
                            )
                          }
                          className="p-1.5 text-gray-700 hover:bg-gray-100 disabled:opacity-40 disabled:cursor-not-allowed rounded-l-lg cursor-pointer"
                          aria-label="Decrease modal stock by 1"
                        >
                          <Minus className="w-3.5 h-3.5" />
                        </button>
                        <span className="px-2.5 text-xs font-extrabold text-gray-900 tabular-nums">
                          {selectedStock}
                        </span>
                        <button
                          type="button"
                          disabled={
                            updatingStockId === selectedProduct._resolvedId
                          }
                          onClick={() =>
                            handleAdjustStock(
                              selectedProduct,
                              selectedProduct._resolvedId,
                              1
                            )
                          }
                          className="p-1.5 text-gray-700 hover:bg-gray-100 disabled:opacity-40 disabled:cursor-not-allowed rounded-r-lg cursor-pointer"
                          aria-label="Increase modal stock by 1"
                        >
                          <Plus className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-3 gap-2 text-center">
                    <div className="p-2.5 rounded-xl border border-gray-200/80 bg-white">
                      <Truck className="w-4 h-4 mx-auto text-orange-600 mb-1" />
                      <p className="text-[11px] font-bold text-gray-800">
                        Store Pickup
                      </p>
                      <p className="text-[10px] text-gray-400">
                        Gomtipur &amp; Kheda
                      </p>
                    </div>
                    <div className="p-2.5 rounded-xl border border-gray-200/80 bg-white">
                      <ShieldCheck className="w-4 h-4 mx-auto text-emerald-600 mb-1" />
                      <p className="text-[11px] font-bold text-gray-800">
                        Catalog Verified
                      </p>
                      <p className="text-[10px] text-gray-400">
                        MongoDB Live
                      </p>
                    </div>
                    <div className="p-2.5 rounded-xl border border-gray-200/80 bg-white">
                      <CheckCircle2 className="w-4 h-4 mx-auto text-blue-600 mb-1" />
                      <p className="text-[11px] font-bold text-gray-800">
                        Billing Ready
                      </p>
                      <p className="text-[10px] text-gray-400">
                        Store record
                      </p>
                    </div>
                  </div>

                  {highlights.length > 0 && (
                    <div>
                      <h4 className="text-xs font-black uppercase tracking-wider text-gray-800 mb-2">
                        About this item
                      </h4>
                      <ul className="space-y-1.5 text-xs sm:text-sm text-gray-700 list-disc pl-4">
                        {highlights.map((pt, i) => (
                          <li key={i} className="leading-relaxed">
                            {pt}
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
              </div>

              {descriptionText && (
                <div className="border-t border-gray-200 pt-4">
                  <h4 className="text-sm font-black text-gray-900 mb-1.5">
                    Product Description
                  </h4>
                  <p className="text-xs sm:text-sm text-gray-700 leading-relaxed whitespace-pre-line">
                    {descriptionText}
                  </p>
                </div>
              )}

              {specRows.length > 0 && (
                <div className="border-t border-gray-200 pt-4">
                  <h4 className="text-sm font-black text-gray-900 mb-3">
                    Product Information &amp; Specifications
                  </h4>
                  <div className="rounded-xl border border-gray-200 overflow-hidden">
                    <table className="w-full text-left border-collapse text-xs sm:text-sm">
                      <tbody className="divide-y divide-gray-200">
                        {specRows.map((row, rIdx) => (
                          <tr
                            key={`${row.label}_${rIdx}`}
                            className={
                              rIdx % 2 === 0 ? "bg-gray-50/70" : "bg-white"
                            }
                          >
                            <th className="py-2.5 px-4 font-bold text-gray-600 w-2/5 sm:w-1/3 border-r border-gray-200/80">
                              {row.label}
                            </th>
                            <td className="py-2.5 px-4 font-semibold text-gray-900 break-words">
                              {row.value}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2.5 px-5 py-3.5 border-t border-gray-200 bg-gray-50">
              <p className="text-[11px] text-gray-500 font-medium">
                ZD Mobile &amp; Accessories &bull; Gomtipur, Ahmedabad
              </p>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={deletingId === selectedProduct._resolvedId}
                  onClick={() => handleDelete(selectedProduct._resolvedId)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs sm:text-sm font-bold text-red-600 bg-red-50 hover:bg-red-100 disabled:opacity-50 transition cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" />
                  {deletingId === selectedProduct._resolvedId
                    ? "Deleting..."
                    : "Delete"}
                </button>

                <Link
                  to={`/admin/products/edit/${encodeURIComponent(
                    selectedProduct._resolvedId
                  )}`}
                  state={{ product: selectedProduct }}
                  onClick={() => setSelectedProduct(null)}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs sm:text-sm font-bold text-white bg-orange-500 hover:bg-orange-600 transition"
                >
                  <Pencil className="w-4 h-4" />
                  Edit Product
                </Link>

                <button
                  type="button"
                  onClick={() => setSelectedProduct(null)}
                  className="px-4 py-2 rounded-lg text-xs sm:text-sm font-bold text-gray-700 bg-white border border-gray-300 hover:bg-gray-100 transition cursor-pointer"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Products;