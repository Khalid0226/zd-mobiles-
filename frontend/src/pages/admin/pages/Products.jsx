import React, { useState, useEffect, useMemo, useRef } from "react";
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
} from "lucide-react";
import { mockProducts } from "../../../data/mockProducts";
import {
  getStoredProducts,
  saveStoredProducts,
} from "../../../utils/storeStorage";

const fallbackGalleryPool = [
  "https://images.unsplash.com/photo-1511707171634-5f897ff02aa9?auto=format&fit=crop&w=900&q=80",
  "https://images.unsplash.com/photo-1592899677977-9c10ca588bbd?auto=format&fit=crop&w=900&q=80",
  "https://images.unsplash.com/photo-1601593346740-925612772716?auto=format&fit=crop&w=900&q=80",
  "https://images.unsplash.com/photo-1505740420928-5e560c06d30e?auto=format&fit=crop&w=900&q=80",
  "https://images.unsplash.com/photo-1583394838336-acd977736f90?auto=format&fit=crop&w=900&q=80",
  "https://images.unsplash.com/photo-1546868871-7041f2a55e12?auto=format&fit=crop&w=900&q=80",
  "https://images.unsplash.com/photo-1616348436168-de43ad0db179?auto=format&fit=crop&w=900&q=80",
  "https://images.unsplash.com/photo-1585060544812-6b45742d762f?auto=format&fit=crop&w=900&q=80",
];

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

const getColorSwatch = (label = "") => {
  const lower = String(label).toLowerCase();
  for (const [key, hex] of Object.entries(COLOR_DOT_MAP)) {
    if (lower.includes(key)) return hex;
  }
  return "#ea580c";
};

const getProductPrice = (item) =>
  Number(item?.price ?? item?.sellingPrice ?? item?.offerPrice ?? 0);

const getProductMrp = (item, priceVal) =>
  Number(item?.mrp ?? item?.originalPrice ?? priceVal);

const getProductId = (item, idx) => String(item?._id || item?.id || idx);

const getProductColors = (item) => {
  if (!item) return [];
  const list = Array.isArray(item.colors)
    ? item.colors.map((c) => String(c).trim()).filter(Boolean)
    : typeof item.colors === "string"
    ? item.colors
        .split(",")
        .map((c) => c.trim())
        .filter(Boolean)
    : [];
  const primary = item.color ? String(item.color).trim() : "";
  return Array.from(new Set([primary, ...list].filter(Boolean)));
};

const getProductVariants = (item, basePrice = 0, baseMrp = 0, stockVal = 10) => {
  if (!item || !Array.isArray(item.variants)) return [];
  return item.variants
    .map((v) => {
      if (!v) return null;
      if (typeof v === "string") {
        return {
          label: v.trim(),
          priceDelta: 0,
          mrp: baseMrp,
          inStock: stockVal > 0,
        };
      }
      const label = String(v.label || v.name || "").trim();
      if (!label) return null;
      const delta =
        v.priceDelta !== undefined && v.priceDelta !== ""
          ? Number(v.priceDelta) || 0
          : v.price !== undefined && v.price !== ""
          ? (Number(v.price) || 0) - basePrice
          : 0;
      const vMrp =
        v.mrp !== undefined && v.mrp !== ""
          ? Number(v.mrp) || 0
          : baseMrp > basePrice
          ? Math.max(0, baseMrp + delta)
          : 0;
      const vStock =
        v.stock !== undefined && v.stock !== ""
          ? Number(v.stock)
          : v.inStock !== undefined
          ? Boolean(v.inStock)
            ? stockVal
            : 0
          : stockVal;
      return {
        label,
        priceDelta: delta,
        mrp: vMrp,
        inStock: vStock > 0,
      };
    })
    .filter(Boolean);
};

const getGalleryImages = (item, preferredColor = "") => {
  if (!item) return fallbackGalleryPool.slice(0, 6);

  const baseImages = [
    ...(Array.isArray(item.images) ? item.images : []),
    item.image,
  ]
    .map((img) => (typeof img === "string" ? img.trim() : img?.url || ""))
    .filter(Boolean);

  const uniqueBase = [...new Set(baseImages)];

  const seedStr = String(item._id || item.id || item.title || "1");
  const idNum = seedStr
    .split("")
    .reduce((sum, ch) => sum + ch.charCodeAt(0), 0);

  const shift = idNum % fallbackGalleryPool.length;
  const rotatedPool = [
    ...fallbackGalleryPool.slice(shift),
    ...fallbackGalleryPool.slice(0, shift),
  ];

  const merged = [...uniqueBase];
  for (const img of rotatedPool) {
    if (merged.length >= 6) break;
    if (!merged.includes(img)) {
      merged.push(img);
    }
  }

  const mappedImg =
    preferredColor &&
    item.colorImages &&
    typeof item.colorImages === "object" &&
    String(item.colorImages[preferredColor] || "").trim();

  if (mappedImg) {
    return [mappedImg, ...merged.filter((img) => img !== mappedImg)].slice(
      0,
      6
    );
  }

  return merged.slice(0, 6);
};

const getProductDescription = (item) => {
  const customDesc = item?.description || item?.desc;
  if (typeof customDesc === "string" && customDesc.trim()) {
    return customDesc.trim();
  }
  const title = item?.title || item?.name || "This product";
  const brand = item?.brand || "ZD Store";
  const category = item?.category || "Mobile & Accessories";
  return `${title} by ${brand} is listed under ${category} at ZD Mobile & Accessories, Gomtipur, Ahmedabad. Built for daily reliability with genuine quality checking, transparent pricing, and fast store pickup or local delivery.`;
};

const getHighlightsList = (item) => {
  if (Array.isArray(item?.highlights) && item.highlights.length > 0) {
    return item.highlights.map(String);
  }
  if (Array.isArray(item?.features) && item.features.length > 0) {
    return item.features.map(String);
  }

  const title = item?.title || item?.name || "This item";
  const category = item?.category || "Mobile & Accessories";
  const list = [
    `${title} — genuine stock managed via ZD Mobile & Accessories`,
    `Category: ${category}${item?.brand ? ` | Brand: ${item.brand}` : ""}`,
  ];

  const descText = getProductDescription(item);
  const sentences = descText
    .split(/[.\n]+/)
    .map((s) => s.trim())
    .filter((s) => s.length > 12);
  list.push(...sentences.slice(0, 2));

  list.push("Same-day store pickup available at Gomtipur, Ahmedabad");
  return list.slice(0, 5);
};

const getTechnicalSpecsRows = (item, resolvedId, priceVal, mrpVal, stockVal) => {
  const rows = [];
  const pushRow = (label, value) => {
    if (value === undefined || value === null || String(value).trim() === "") {
      return;
    }
    if (!rows.some((r) => r.label.toLowerCase() === label.toLowerCase())) {
      rows.push({ label, value: String(value) });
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
  pushRow("Brand", item?.brand || "ZD Store");
  pushRow("Category", item?.category || "General");
  pushRow("Model / Title", item?.title || item?.name);
  pushRow(
    "Color / Variant",
    colors.join(", ") || item?.color || item?.variant || "Standard"
  );
  if (variants.length > 0) {
    pushRow(
      "Variants",
      variants
        .map((v) => {
          const vPrice = Math.max(0, priceVal + Number(v.priceDelta || 0));
          return `${v.label} (₹${vPrice.toLocaleString("en-IN")})`;
        })
        .join(" | ")
    );
  }
  pushRow("RAM / Storage", item?.storage || item?.ram || "Standard");
  pushRow(
    "Connectivity / Power",
    item?.connectivity || item?.wattage || item?.battery || "Standard"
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
  pushRow("Stock Quantity", `${stockVal} units`);
  pushRow("Badge / Tag", item?.badge || "Standard Listing");
  pushRow("Warranty", item?.warranty || "Brand / Store Warranty Applicable");
  pushRow("In The Box", item?.inTheBox || "1 Main Unit, Accessories & Invoice");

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
    "variants",
    "variant",
    "storage",
    "ram",
    "connectivity",
    "wattage",
    "battery",
    "warranty",
    "inTheBox",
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
  const [products, setProducts] = useState(() => getStoredProducts());
  const [productSearch, setProductSearch] = useState("");
  const [productCategoryFilter, setProductCategoryFilter] = useState("All");
  const [selectedProduct, setSelectedProduct] = useState(null);
  const [modalSelectedColor, setModalSelectedColor] = useState("");
  const [modalSelectedVariantIdx, setModalSelectedVariantIdx] = useState(0);
  const [activeImageIdx, setActiveImageIdx] = useState(0);
  const [toast, setToast] = useState("");

  const touchStartX = useRef(null);
  const touchStartY = useRef(null);
  const touchDeltaX = useRef(0);

  useEffect(() => {
    saveStoredProducts(products);
  }, [products]);

  const notify = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(""), 2500);
  };

  const openDetailModal = (item, itemId) => {
    const colors = getProductColors(item);
    setModalSelectedColor(colors[0] || "");
    setModalSelectedVariantIdx(0);
    setActiveImageIdx(0);
    setSelectedProduct({ ...item, _resolvedId: itemId });
  };

  const handleSelectModalColor = (colorName) => {
    setModalSelectedColor(colorName);
    setActiveImageIdx(0);
  };

  const handleDelete = (itemId) => {
    setProducts((prev) =>
      prev.filter((item, idx) => getProductId(item, idx) !== itemId)
    );
    if (selectedProduct && selectedProduct._resolvedId === itemId) {
      setSelectedProduct(null);
    }
    notify("Product delete kar diya gaya.");
  };

  const handleResetDefaultProducts = () => {
    setProducts(mockProducts);
    setSelectedProduct(null);
    notify("Default mock products reset ho gaye.");
  };

  const filteredProducts = useMemo(() => {
    return products.filter((item) => {
      const matchesCat =
        productCategoryFilter === "All" ||
        item.category === productCategoryFilter;
      const q = productSearch.trim().toLowerCase();
      const matchesQuery =
        !q ||
        (item.title || item.name || "").toLowerCase().includes(q) ||
        (item.brand || "").toLowerCase().includes(q);
      return matchesCat && matchesQuery;
    });
  }, [products, productCategoryFilter, productSearch]);

  const baseSelectedPrice = selectedProduct
    ? getProductPrice(selectedProduct)
    : 0;
  const baseSelectedMrp = selectedProduct
    ? getProductMrp(selectedProduct, baseSelectedPrice)
    : 0;
  const selectedStock = selectedProduct
    ? Number(selectedProduct.stock ?? 10)
    : 0;

  const modalVariants = useMemo(
    () =>
      selectedProduct
        ? getProductVariants(
            selectedProduct,
            baseSelectedPrice,
            baseSelectedMrp,
            selectedStock
          )
        : [],
    [selectedProduct, baseSelectedPrice, baseSelectedMrp, selectedStock]
  );

  const activeVariant = modalVariants[modalSelectedVariantIdx] || null;
  const selectedPrice = Math.max(
    0,
    baseSelectedPrice + Number(activeVariant?.priceDelta || 0)
  );
  const selectedMrp = activeVariant?.mrp
    ? Number(activeVariant.mrp)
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

  const mainImage = gallery[activeImageIdx] || gallery[0] || "";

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
            selectedStock
          )
        : [],
    [selectedProduct, selectedPrice, selectedMrp, selectedStock]
  );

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
            Inventory dekhein, naya product add karein, ya edit/delete karein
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

      <div className="bg-white rounded-xl border border-gray-200 shadow-sm p-4 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
          <h2 className="text-base sm:text-lg font-extrabold text-gray-900">
            Inventory ({filteredProducts.length})
          </h2>
          <button
            type="button"
            onClick={handleResetDefaultProducts}
            className="inline-flex items-center gap-1 text-xs font-bold text-gray-600 hover:text-orange-600 bg-gray-100 px-3 py-1.5 rounded-lg cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" /> Reset Mock Data
          </button>
        </div>

        <div className="flex flex-col sm:flex-row gap-2.5 mb-4">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-gray-400 absolute left-3 top-2.5" />
            <input
              type="text"
              value={productSearch}
              onChange={(e) => setProductSearch(e.target.value)}
              placeholder="Search product or brand..."
              className="w-full border border-gray-300 rounded-lg pl-9 pr-3 py-2 text-xs sm:text-sm outline-none focus:ring-2 focus:ring-orange-500"
            />
          </div>
          <select
            value={productCategoryFilter}
            onChange={(e) => setProductCategoryFilter(e.target.value)}
            className="border border-gray-300 rounded-lg px-3 py-2 text-xs sm:text-sm bg-white outline-none focus:ring-2 focus:ring-orange-500"
          >
            <option value="All">All Categories</option>
            <option value="Smartphones">Smartphones</option>
            <option value="Covers & Cases">Covers &amp; Cases</option>
            <option value="Chargers & Cables">Chargers &amp; Cables</option>
            <option value="Earbuds & Audio">Earbuds &amp; Audio</option>
            <option value="Smartwatches">Smartwatches</option>
          </select>
        </div>

        <div className="divide-y divide-gray-100">
          {filteredProducts.map((item, idx) => {
            const itemId = getProductId(item, idx);
            const stockVal = Number(item.stock ?? 10);
            const priceVal = getProductPrice(item);
            const titleText = item.title || item.name || "Untitled Product";

            return (
              <div
                key={itemId}
                onClick={() => openDetailModal(item, itemId)}
                className="py-3 px-2 -mx-2 rounded-lg hover:bg-orange-50/50 transition flex items-center justify-between gap-3 cursor-pointer group"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <img
                    src={item.image}
                    alt={titleText}
                    className="w-12 h-12 rounded-lg object-cover bg-gray-100 shrink-0"
                  />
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
                          stockVal <= 3
                            ? "text-amber-600 font-bold"
                            : "text-gray-600"
                        }
                      >
                        Stock: {stockVal}
                      </span>
                    </p>
                  </div>
                </div>

                <div
                  onClick={(e) => e.stopPropagation()}
                  className="flex items-center gap-1.5 shrink-0"
                >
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
                    className="p-2 rounded-lg bg-blue-50 text-blue-600 hover:bg-blue-100"
                    aria-label="Edit product"
                  >
                    <Pencil className="w-4 h-4" />
                  </Link>
                  <button
                    type="button"
                    onClick={() => handleDelete(itemId)}
                    className="p-2 rounded-lg bg-red-50 text-red-600 hover:bg-red-100 cursor-pointer"
                    aria-label="Delete product"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            );
          })}

          {filteredProducts.length === 0 && (
            <p className="py-8 text-center text-sm text-gray-500">
              Koi matching product nahi mila.
            </p>
          )}
        </div>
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
            {/* Clean Top Bar */}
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

            {/* Scrollable Detail Content */}
            <div className="p-5 sm:p-6 max-h-[80vh] overflow-y-auto space-y-6">
              {/* Top Section: Gallery + Buy/Overview Column */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                {/* Left: Swipeable Main Image + 6 Demo/Product Thumbnails */}
                <div className="lg:col-span-5 space-y-3">
                  <div
                    onTouchStart={handleTouchStart}
                    onTouchMove={handleTouchMove}
                    onTouchEnd={handleTouchEnd}
                    className="aspect-square w-full rounded-xl bg-gray-50 border border-gray-200 overflow-hidden flex items-center justify-center p-2 select-none touch-pan-y"
                  >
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
                  </div>

                  {gallery.length > 0 && (
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between text-[11px] font-bold text-gray-500">
                        <span>
                          Gallery ({gallery.length} images)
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

                {/* Right: Title, Rating, Price, Amazon-Style Swipes, Service Badges */}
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

                    <div className="flex flex-wrap items-center gap-3 pt-0.5">
                      <span className="inline-flex items-center gap-1 text-xs font-extrabold text-amber-700 bg-amber-50 border border-amber-200 px-2.5 py-0.5 rounded-md">
                        <Star className="w-3.5 h-3.5 fill-amber-500 text-amber-500" />
                        {selectedProduct.rating ?? "4.5"} out of 5
                      </span>
                      <span className="text-xs font-semibold text-sky-700">
                        {(selectedProduct.reviews ?? 24).toLocaleString(
                          "en-IN"
                        )}{" "}
                        ratings &amp; reviews
                      </span>
                    </div>
                  </div>

                  {/* Amazon Mobile Style: Tall Colour Cards + Tall Variant/Size Cards (1-Line Horizontal Swipe) */}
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
                                        backgroundColor: getColorSwatch(cName),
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
                              const vPrice = Math.max(
                                0,
                                baseSelectedPrice + Number(v.priceDelta || 0)
                              );
                              const vMrp =
                                v.mrp && Number(v.mrp) > vPrice
                                  ? Number(v.mrp)
                                  : 0;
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
                                      v.inStock
                                        ? "text-emerald-700"
                                        : "text-red-600"
                                    }`}
                                  >
                                    {v.inStock ? "In stock" : "Out of stock"}
                                  </span>
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      )}
                    </div>
                  )}

                  {/* Price & Stock Block */}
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
                      Inclusive of all taxes &bull; Sold &amp; managed by{" "}
                      <strong className="text-gray-700">
                        ZD Mobile &amp; Accessories
                      </strong>
                    </p>

                    <div className="pt-1">
                      <span
                        className={`text-sm font-extrabold ${
                          selectedStock === 0
                            ? "text-red-600"
                            : selectedStock <= 3
                            ? "text-amber-600"
                            : "text-emerald-700"
                        }`}
                      >
                        {selectedStock === 0
                          ? "Currently Unavailable / Out of Stock"
                          : selectedStock <= 3
                          ? `Only ${selectedStock} left in stock — Order / Restock soon`
                          : `In Stock (${selectedStock} units ready)`}
                      </span>
                    </div>
                  </div>

                  {/* Service / Trust Strip */}
                  <div className="grid grid-cols-3 gap-2 text-center">
                    <div className="p-2.5 rounded-xl border border-gray-200/80 bg-white">
                      <Truck className="w-4 h-4 mx-auto text-orange-600 mb-1" />
                      <p className="text-[11px] font-bold text-gray-800">
                        Local &amp; Store Pickup
                      </p>
                      <p className="text-[10px] text-gray-400">
                        Gomtipur, Ahmedabad
                      </p>
                    </div>
                    <div className="p-2.5 rounded-xl border border-gray-200/80 bg-white">
                      <ShieldCheck className="w-4 h-4 mx-auto text-emerald-600 mb-1" />
                      <p className="text-[11px] font-bold text-gray-800">
                        100% Genuine
                      </p>
                      <p className="text-[10px] text-gray-400">
                        Verified catalog item
                      </p>
                    </div>
                    <div className="p-2.5 rounded-xl border border-gray-200/80 bg-white">
                      <CheckCircle2 className="w-4 h-4 mx-auto text-blue-600 mb-1" />
                      <p className="text-[11px] font-bold text-gray-800">
                        Easy Billing
                      </p>
                      <p className="text-[10px] text-gray-400">
                        GST / Store receipt
                      </p>
                    </div>
                  </div>

                  {/* About This Item / Highlights */}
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
                </div>
              </div>

              {/* Full Description */}
              <div className="border-t border-gray-200 pt-4">
                <h4 className="text-sm font-black text-gray-900 mb-1.5">
                  Product Description
                </h4>
                <p className="text-xs sm:text-sm text-gray-700 leading-relaxed whitespace-pre-line">
                  {descriptionText}
                </p>
              </div>

              {/* Technical & Product Details Table */}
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
            </div>

            {/* Bottom Action Bar */}
            <div className="flex flex-wrap items-center justify-between gap-2.5 px-5 py-3.5 border-t border-gray-200 bg-gray-50">
              <p className="text-[11px] text-gray-500 font-medium">
                ZD Mobile &amp; Accessories &bull; Gomtipur, Ahmedabad
              </p>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => handleDelete(selectedProduct._resolvedId)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs sm:text-sm font-bold text-red-600 bg-red-50 hover:bg-red-100 transition cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" />
                  Delete
                </button>

                <Link
                  to={`/admin/products/edit/${encodeURIComponent(
                    selectedProduct._resolvedId
                  )}`}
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