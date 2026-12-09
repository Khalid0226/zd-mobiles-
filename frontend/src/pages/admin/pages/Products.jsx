import React, { useState, useEffect, useMemo } from "react";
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
  Code2,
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

const getProductPrice = (item) =>
  Number(item?.price ?? item?.sellingPrice ?? item?.offerPrice ?? 0);

const getProductMrp = (item, priceVal) =>
  Number(item?.mrp ?? item?.originalPrice ?? priceVal);

const getProductId = (item, idx) => String(item?._id || item?.id || idx);

const getGalleryImages = (item) => {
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

  return merged.slice(0, 6);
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

  if (typeof item?.description === "string" && item.description.trim()) {
    const sentences = item.description
      .split(/[.\n]+/)
      .map((s) => s.trim())
      .filter((s) => s.length > 12);
    list.push(...sentences.slice(0, 3));
  }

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

  pushRow("Product ID / SKU", resolvedId);
  pushRow("Brand", item?.brand || "ZD Store");
  pushRow("Category", item?.category || "General");
  pushRow("Model / Title", item?.title || item?.name);
  pushRow("Color / Variant", item?.color || item?.variant || "Standard");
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
  const [activeImageIdx, setActiveImageIdx] = useState(0);
  const [showRawJson, setShowRawJson] = useState(false);
  const [toast, setToast] = useState("");

  useEffect(() => {
    saveStoredProducts(products);
  }, [products]);

  const notify = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(""), 2500);
  };

  const openDetailModal = (item, itemId) => {
    setActiveImageIdx(0);
    setShowRawJson(false);
    setSelectedProduct({ ...item, _resolvedId: itemId });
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

  const selectedPrice = selectedProduct ? getProductPrice(selectedProduct) : 0;
  const selectedMrp = selectedProduct
    ? getProductMrp(selectedProduct, selectedPrice)
    : 0;
  const discountPct =
    selectedMrp > selectedPrice && selectedMrp > 0
      ? Math.round(((selectedMrp - selectedPrice) / selectedMrp) * 100)
      : 0;
  const selectedStock = selectedProduct
    ? Number(selectedProduct.stock ?? 10)
    : 0;

  const gallery = useMemo(
    () => (selectedProduct ? getGalleryImages(selectedProduct) : []),
    [selectedProduct]
  );

  const mainImage = gallery[activeImageIdx] || gallery[0] || "";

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

      {/* Amazon-Style Full Product Detail Modal */}
      {selectedProduct && (
        <div
          onClick={() => setSelectedProduct(null)}
          className="fixed inset-0 z-50 bg-black/65 flex items-center justify-center p-2 sm:p-4 overflow-y-auto"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white w-full max-w-4xl rounded-2xl border border-gray-200 shadow-2xl overflow-hidden my-auto"
          >
            {/* Top Bar */}
            <div className="flex items-center justify-between px-5 py-3 border-b border-gray-200 bg-slate-900 text-white">
              <div className="flex items-center gap-2.5 min-w-0">
                <span className="text-[11px] font-extrabold uppercase tracking-wider bg-orange-500 text-white px-2.5 py-0.5 rounded-full">
                  ZD Catalog Detail
                </span>
                <span className="text-xs text-slate-300 truncate">
                  {selectedProduct.category} &rsaquo;{" "}
                  {selectedProduct.brand || "ZD Store"} &rsaquo;{" "}
                  <strong className="text-white">
                    {selectedProduct._resolvedId}
                  </strong>
                </span>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => setShowRawJson((prev) => !prev)}
                  className="inline-flex items-center gap-1 text-xs font-bold px-2.5 py-1 rounded-lg bg-white/10 hover:bg-white/20 text-slate-200 transition cursor-pointer"
                >
                  <Code2 className="w-3.5 h-3.5" />
                  {showRawJson ? "Specs View" : "Raw JSON"}
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedProduct(null)}
                  className="p-1.5 rounded-lg text-slate-300 hover:text-white hover:bg-white/10 transition cursor-pointer"
                  aria-label="Close modal"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Scrollable Detail Content */}
            <div className="p-5 sm:p-6 max-h-[80vh] overflow-y-auto space-y-6">
              {showRawJson ? (
                <div className="bg-slate-950 text-emerald-300 rounded-xl p-4 text-xs font-mono overflow-x-auto border border-slate-800">
                  <pre>{JSON.stringify(selectedProduct, null, 2)}</pre>
                </div>
              ) : (
                <>
                  {/* Top Section: Gallery + Buy/Overview Column */}
                  <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                    {/* Left: Main Image + 6 Demo/Product Thumbnails */}
                    <div className="lg:col-span-5 space-y-3">
                      <div className="aspect-square w-full rounded-xl bg-gray-50 border border-gray-200 overflow-hidden flex items-center justify-center p-2">
                        <img
                          src={mainImage}
                          alt={
                            selectedProduct.title ||
                            selectedProduct.name ||
                            "Product"
                          }
                          className="w-full h-full object-contain rounded-lg"
                        />
                      </div>

                      {gallery.length > 0 && (
                        <div className="space-y-1.5">
                          <div className="flex items-center justify-between text-[11px] font-bold text-gray-500">
                            <span>Gallery ({gallery.length} images)</span>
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

                    {/* Right: Title, Rating, Price, Highlights, Service Badges */}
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
                  {(selectedProduct.description || selectedProduct.desc) && (
                    <div className="border-t border-gray-200 pt-4">
                      <h4 className="text-sm font-black text-gray-900 mb-1.5">
                        Product Description
                      </h4>
                      <p className="text-xs sm:text-sm text-gray-700 leading-relaxed whitespace-pre-line">
                        {selectedProduct.description || selectedProduct.desc}
                      </p>
                    </div>
                  )}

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
                </>
              )}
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