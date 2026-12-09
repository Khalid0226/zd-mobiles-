import React, { useState, useEffect } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import {
  ArrowLeft,
  Plus,
  Save,
  Upload,
  X,
  AlertCircle,
  Image as ImageIcon,
} from "lucide-react";
import {
  getStoredProducts,
  saveStoredProducts,
} from "../../../utils/storeStorage";

const emptyImages = ["", "", "", "", "", ""];

const initialFormState = {
  title: "",
  brand: "",
  category: "Smartphones",
  price: "",
  mrp: "",
  stock: "10",
  badge: "HOT DEAL",
  color: "",
  storage: "",
  connectivity: "",
  warranty: "Brand / Store Warranty Applicable",
  inTheBox: "1 Main Unit, Accessories & GST Invoice",
  description: "",
  highlightsText: "",
  images: [...emptyImages],
};

const extractInitialImages = (found) => {
  const rawList = [];
  if (Array.isArray(found?.images)) {
    found.images.forEach((img) => {
      const src = typeof img === "string" ? img : img?.url || img?.src || "";
      if (src.trim()) rawList.push(src.trim());
    });
  }
  if (typeof found?.image === "string" && found.image.trim()) {
    const mainImg = found.image.trim();
    if (!rawList.includes(mainImg)) {
      rawList.unshift(mainImg);
    }
  }
  const uniqueList = [...new Set(rawList)];
  return Array.from({ length: 6 }, (_, idx) => uniqueList[idx] || "");
};

const AddProduct = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const isEditMode = Boolean(id);

  const [notFound, setNotFound] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [formData, setFormData] = useState(initialFormState);

  useEffect(() => {
    setErrorMsg("");

    if (!isEditMode) {
      setNotFound(false);
      setFormData({
        ...initialFormState,
        images: [...emptyImages],
      });
      return;
    }

    const products = getStoredProducts();
    const targetId = decodeURIComponent(id || "");
    const found = products.find(
      (item, idx) => String(item._id || item.id || idx) === targetId
    );

    if (!found) {
      setNotFound(true);
      return;
    }

    setNotFound(false);
    setFormData({
      title: found.title || found.name || "",
      brand: found.brand || "",
      category: found.category || "Smartphones",
      price: String(found.price ?? found.sellingPrice ?? ""),
      mrp: String(found.mrp ?? found.originalPrice ?? ""),
      stock: String(found.stock ?? "10"),
      badge: found.badge || "HOT DEAL",
      color: found.color || found.variant || "",
      storage: found.storage || found.ram || "",
      connectivity: found.connectivity || found.wattage || found.battery || "",
      warranty: found.warranty || "Brand / Store Warranty Applicable",
      inTheBox: found.inTheBox || "1 Main Unit, Accessories & GST Invoice",
      description: found.description || found.desc || "",
      highlightsText: Array.isArray(found.highlights)
        ? found.highlights.join("\n")
        : Array.isArray(found.features)
        ? found.features.join("\n")
        : "",
      images: extractInitialImages(found),
    });
  }, [id, isEditMode]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    if (errorMsg) setErrorMsg("");
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleImageUrlChange = (idx, value) => {
    if (errorMsg) setErrorMsg("");
    setFormData((prev) => {
      const nextImages = [...prev.images];
      nextImages[idx] = value;
      return { ...prev, images: nextImages };
    });
  };

  const handleImageFileUpload = (idx, file) => {
    if (!file) return;
    if (errorMsg) setErrorMsg("");

    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        handleImageUrlChange(idx, reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleClearImage = (idx) => {
    handleImageUrlChange(idx, "");
  };

  const handleSubmit = (e) => {
    e.preventDefault();

    const cleanTitle = formData.title.trim();
    const trimmedImages = formData.images.map((img) => img.trim());
    const requiredThree = trimmedImages.slice(0, 3);

    if (!cleanTitle || !formData.price) {
      setErrorMsg("Product Title aur Price bharna zaroori hai.");
      return;
    }

    if (requiredThree.some((img) => !img)) {
      setErrorMsg("Pehli 3 images (Image 1, Image 2, Image 3) zaroori hain.");
      return;
    }

    const activeGallery = trimmedImages.filter(Boolean);
    const priceNum = Number(formData.price) || 0;
    const mrpNum = Number(formData.mrp) || priceNum;
    const stockNum = Math.max(0, Number(formData.stock) || 0);

    const highlights = formData.highlightsText
      .split(/\n+/)
      .map((line) => line.trim())
      .filter(Boolean);

    const specs = {
      ...(formData.color.trim() && { colorVariant: formData.color.trim() }),
      ...(formData.storage.trim() && { ramStorage: formData.storage.trim() }),
      ...(formData.connectivity.trim() && {
        connectivityPower: formData.connectivity.trim(),
      }),
      ...(formData.warranty.trim() && { warranty: formData.warranty.trim() }),
      ...(formData.inTheBox.trim() && { inTheBox: formData.inTheBox.trim() }),
    };

    const currentProducts = getStoredProducts();

    if (isEditMode) {
      const targetId = decodeURIComponent(id || "");
      const updated = currentProducts.map((item, idx) => {
        const itemId = String(item._id || item.id || idx);
        if (itemId !== targetId) return item;
        return {
          ...item,
          title: cleanTitle,
          brand: formData.brand.trim() || "ZD Store",
          category: formData.category,
          price: priceNum,
          mrp: mrpNum,
          stock: stockNum,
          image: activeGallery[0],
          images: activeGallery,
          badge: formData.badge.trim() || "HOT DEAL",
          color: formData.color.trim() || "Standard",
          storage: formData.storage.trim() || "Standard",
          connectivity: formData.connectivity.trim() || "Standard",
          warranty: formData.warranty.trim() || "Brand / Store Warranty Applicable",
          inTheBox:
            formData.inTheBox.trim() || "1 Main Unit, Accessories & GST Invoice",
          description: formData.description.trim(),
          highlights,
          specs: {
            ...(item.specs || {}),
            ...specs,
          },
        };
      });
      saveStoredProducts(updated);
    } else {
      const newProduct = {
        _id: `prod_${Date.now()}`,
        title: cleanTitle,
        brand: formData.brand.trim() || "ZD Store",
        category: formData.category,
        price: priceNum,
        mrp: mrpNum,
        stock: stockNum,
        image: activeGallery[0],
        images: activeGallery,
        badge: formData.badge.trim() || "HOT DEAL",
        color: formData.color.trim() || "Standard",
        storage: formData.storage.trim() || "Standard",
        connectivity: formData.connectivity.trim() || "Standard",
        warranty: formData.warranty.trim() || "Brand / Store Warranty Applicable",
        inTheBox:
          formData.inTheBox.trim() || "1 Main Unit, Accessories & GST Invoice",
        description: formData.description.trim(),
        highlights,
        specs,
        rating: 4.5,
        reviews: 12,
      };
      saveStoredProducts([newProduct, ...currentProducts]);
    }

    navigate("/admin/products");
  };

  if (isEditMode && notFound) {
    return (
      <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-6 max-w-xl mx-auto space-y-3">
        <h1 className="text-lg font-black text-gray-900">Product Not Found</h1>
        <p className="text-sm text-gray-500">
          Jo product edit karna chahte ho, woh inventory mein nahi mila.
        </p>
        <Link
          to="/admin/products"
          className="inline-flex items-center gap-1.5 text-sm font-bold text-orange-600 hover:underline"
        >
          <ArrowLeft className="w-4 h-4" /> Back to Products
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-5 max-w-4xl mx-auto">
      {/* Header Row */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <Link
            to="/admin/products"
            className="inline-flex items-center gap-1.5 text-xs font-bold text-gray-500 hover:text-orange-600 transition mb-1.5"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Back to Products
          </Link>
          <h1 className="text-xl sm:text-2xl font-black text-gray-900 tracking-tight">
            {isEditMode ? "Edit Product" : "Add New Product"}
          </h1>
          <p className="text-xs sm:text-sm text-gray-500 mt-0.5">
            {isEditMode
              ? "Product details, pricing, 6 gallery images, aur specifications update karein"
              : "ZD Mobile & Accessories catalog mein naya product add karein (3 images required, 3 optional)"}
          </p>
        </div>
      </div>

      <form
        onSubmit={handleSubmit}
        className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden"
      >
        <div className="p-5 sm:p-7 space-y-8">
          {errorMsg && (
            <div className="flex items-start gap-2.5 bg-red-50 border border-red-200 text-red-700 text-xs sm:text-sm font-bold px-4 py-3 rounded-xl">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{errorMsg}</span>
            </div>
          )}

          {/* Section 1: Basic Information & Pricing */}
          <section className="space-y-4">
            <div className="flex items-center justify-between border-b border-gray-100 pb-2.5">
              <div>
                <h2 className="text-sm font-black uppercase tracking-wider text-gray-900">
                  1. Basic Information &amp; Pricing
                </h2>
                <p className="text-xs text-gray-400">
                  Title, brand, category, badge aur pricing details
                </p>
              </div>
              <span className="text-[11px] font-bold text-orange-600 bg-orange-50 px-2.5 py-1 rounded-full">
                Required *
              </span>
            </div>

            <div>
              <label className="block text-xs font-bold text-gray-700 mb-1.5">
                Product Title <span className="text-red-600">*</span>
              </label>
              <input
                type="text"
                name="title"
                required
                value={formData.title}
                onChange={handleChange}
                placeholder="e.g. iPhone 16 (128 GB) - Ultramarine"
                className="w-full h-10 border border-gray-300 rounded-xl px-3.5 text-sm text-gray-900 placeholder:text-gray-400 outline-none focus:border-orange-500 focus:ring-2 focus:ring-orange-500/20 transition"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1.5">
                  Brand
                </label>
                <input
                  type="text"
                  name="brand"
                  value={formData.brand}
                  onChange={handleChange}
                  placeholder="e.g. Apple / Samsung"
                  className="w-full h-10 border border-gray-300 rounded-xl px-3.5 text-sm text-gray-900 placeholder:text-gray-400 outline-none focus:border-orange-500 focus:ring-2 focus:ring-orange-500/20 transition"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1.5">
                  Category
                </label>
                <select
                  name="category"
                  value={formData.category}
                  onChange={handleChange}
                  className="w-full h-10 border border-gray-300 rounded-xl px-3.5 text-sm text-gray-900 bg-white outline-none focus:border-orange-500 focus:ring-2 focus:ring-orange-500/20 transition"
                >
                  <option value="Smartphones">Smartphones</option>
                  <option value="Covers & Cases">Covers &amp; Cases</option>
                  <option value="Chargers & Cables">Chargers &amp; Cables</option>
                  <option value="Earbuds & Audio">Earbuds &amp; Audio</option>
                  <option value="Smartwatches">Smartwatches</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1.5">
                  Badge / Tag
                </label>
                <input
                  type="text"
                  name="badge"
                  value={formData.badge}
                  onChange={handleChange}
                  placeholder="HOT DEAL / NEW"
                  className="w-full h-10 border border-gray-300 rounded-xl px-3.5 text-sm text-gray-900 placeholder:text-gray-400 outline-none focus:border-orange-500 focus:ring-2 focus:ring-orange-500/20 transition"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1.5">
                  Selling Price (₹) <span className="text-red-600">*</span>
                </label>
                <input
                  type="number"
                  name="price"
                  required
                  min="0"
                  value={formData.price}
                  onChange={handleChange}
                  placeholder="73499"
                  className="w-full h-10 border border-gray-300 rounded-xl px-3.5 text-sm font-semibold tabular-nums text-gray-900 placeholder:text-gray-400 outline-none focus:border-orange-500 focus:ring-2 focus:ring-orange-500/20 transition"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1.5">
                  M.R.P. (₹)
                </label>
                <input
                  type="number"
                  name="mrp"
                  min="0"
                  value={formData.mrp}
                  onChange={handleChange}
                  placeholder="79900"
                  className="w-full h-10 border border-gray-300 rounded-xl px-3.5 text-sm font-semibold tabular-nums text-gray-900 placeholder:text-gray-400 outline-none focus:border-orange-500 focus:ring-2 focus:ring-orange-500/20 transition"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1.5">
                  Stock Quantity
                </label>
                <input
                  type="number"
                  name="stock"
                  min="0"
                  value={formData.stock}
                  onChange={handleChange}
                  placeholder="10"
                  className="w-full h-10 border border-gray-300 rounded-xl px-3.5 text-sm font-semibold tabular-nums text-gray-900 placeholder:text-gray-400 outline-none focus:border-orange-500 focus:ring-2 focus:ring-orange-500/20 transition"
                />
              </div>
            </div>
          </section>

          {/* Section 2: 6 Product Images (3 Required + 3 Optional) */}
          <section className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-gray-100 pb-2.5">
              <div>
                <h2 className="text-sm font-black uppercase tracking-wider text-gray-900">
                  2. Product Gallery (6 Slots)
                </h2>
                <p className="text-xs text-gray-400">
                  Pehli 3 images zaroori hain, baaki 3 optional hain — URL ya file upload karein
                </p>
              </div>
              <span className="text-[11px] font-bold text-gray-600 bg-gray-100 px-2.5 py-1 rounded-full">
                3 Required &bull; 3 Optional
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {formData.images.map((imgUrl, idx) => {
                const isRequired = idx < 3;
                return (
                  <div
                    key={idx}
                    className="p-3.5 rounded-xl border border-gray-200 bg-gray-50/50 hover:bg-gray-50 transition flex flex-col justify-between gap-3"
                  >
                    <div className="space-y-2.5">
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <span className="w-5 h-5 rounded-md bg-slate-900 text-white text-[11px] font-black flex items-center justify-center">
                            {idx + 1}
                          </span>
                          <label className="text-xs font-bold text-gray-800">
                            Image {idx + 1}{" "}
                            {isRequired ? (
                              <span className="text-red-600">*</span>
                            ) : (
                              <span className="text-gray-400 font-medium">
                                (Optional)
                              </span>
                            )}
                          </label>
                        </div>

                        <div className="flex items-center gap-1.5">
                          <label className="inline-flex items-center gap-1 text-[11px] font-bold text-orange-600 hover:text-orange-700 bg-orange-50 hover:bg-orange-100 px-2.5 py-1 rounded-lg transition cursor-pointer">
                            <Upload className="w-3 h-3" />
                            Upload
                            <input
                              type="file"
                              accept="image/*"
                              onChange={(e) => {
                                handleImageFileUpload(idx, e.target.files?.[0]);
                                e.target.value = "";
                              }}
                              className="hidden"
                            />
                          </label>

                          {imgUrl && (
                            <button
                              type="button"
                              onClick={() => handleClearImage(idx)}
                              className="p-1 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition cursor-pointer"
                              title="Clear image"
                              aria-label={`Clear image ${idx + 1}`}
                            >
                              <X className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </div>

                      <input
                        type="text"
                        required={isRequired}
                        value={imgUrl}
                        onChange={(e) =>
                          handleImageUrlChange(idx, e.target.value)
                        }
                        placeholder={
                          isRequired
                            ? `Required image URL ${idx + 1} (https://...)`
                            : `Optional image URL ${idx + 1} (https://...)`
                        }
                        className="w-full h-9 border border-gray-300 bg-white rounded-lg px-3 text-xs sm:text-sm text-gray-900 placeholder:text-gray-400 outline-none focus:border-orange-500 focus:ring-2 focus:ring-orange-500/20 transition"
                      />
                    </div>

                    <div className="h-24 w-full rounded-lg bg-white border border-dashed border-gray-200 overflow-hidden flex items-center justify-center p-1.5">
                      {imgUrl ? (
                        <img
                          src={imgUrl}
                          alt={`Preview ${idx + 1}`}
                          className="h-full w-full object-contain"
                        />
                      ) : (
                        <div className="flex items-center gap-1.5 text-[11px] text-gray-400 font-medium">
                          <ImageIcon className="w-3.5 h-3.5" />
                          <span>No preview yet</span>
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </section>

          {/* Section 3: Specifications & Variant Details */}
          <section className="space-y-4">
            <div className="border-b border-gray-100 pb-2.5">
              <h2 className="text-sm font-black uppercase tracking-wider text-gray-900">
                3. Specifications &amp; Box Details
              </h2>
              <p className="text-xs text-gray-400">
                Product detail page aur admin modal ki specs table mein show hoga
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1.5">
                  Color / Variant
                </label>
                <input
                  type="text"
                  name="color"
                  value={formData.color}
                  onChange={handleChange}
                  placeholder="e.g. Ultramarine"
                  className="w-full h-10 border border-gray-300 rounded-xl px-3.5 text-sm text-gray-900 placeholder:text-gray-400 outline-none focus:border-orange-500 focus:ring-2 focus:ring-orange-500/20 transition"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1.5">
                  RAM / Storage
                </label>
                <input
                  type="text"
                  name="storage"
                  value={formData.storage}
                  onChange={handleChange}
                  placeholder="e.g. 8GB / 128GB"
                  className="w-full h-10 border border-gray-300 rounded-xl px-3.5 text-sm text-gray-900 placeholder:text-gray-400 outline-none focus:border-orange-500 focus:ring-2 focus:ring-orange-500/20 transition"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1.5">
                  Connectivity / Power
                </label>
                <input
                  type="text"
                  name="connectivity"
                  value={formData.connectivity}
                  onChange={handleChange}
                  placeholder="e.g. 5G, Type-C / 67W"
                  className="w-full h-10 border border-gray-300 rounded-xl px-3.5 text-sm text-gray-900 placeholder:text-gray-400 outline-none focus:border-orange-500 focus:ring-2 focus:ring-orange-500/20 transition"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1.5">
                  Warranty
                </label>
                <input
                  type="text"
                  name="warranty"
                  value={formData.warranty}
                  onChange={handleChange}
                  placeholder="e.g. 1 Year Brand Warranty"
                  className="w-full h-10 border border-gray-300 rounded-xl px-3.5 text-sm text-gray-900 placeholder:text-gray-400 outline-none focus:border-orange-500 focus:ring-2 focus:ring-orange-500/20 transition"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1.5">
                  In The Box
                </label>
                <input
                  type="text"
                  name="inTheBox"
                  value={formData.inTheBox}
                  onChange={handleChange}
                  placeholder="e.g. Handset, USB-C Cable, GST Invoice"
                  className="w-full h-10 border border-gray-300 rounded-xl px-3.5 text-sm text-gray-900 placeholder:text-gray-400 outline-none focus:border-orange-500 focus:ring-2 focus:ring-orange-500/20 transition"
                />
              </div>
            </div>
          </section>

          {/* Section 4: Description & Highlights */}
          <section className="space-y-4">
            <div className="border-b border-gray-100 pb-2.5">
              <h2 className="text-sm font-black uppercase tracking-wider text-gray-900">
                4. Description &amp; Key Highlights
              </h2>
              <p className="text-xs text-gray-400">
                Overview text aur bullet points jo product page par dikhenge
              </p>
            </div>

            <div>
              <label className="block text-xs font-bold text-gray-700 mb-1.5">
                Product Description
              </label>
              <textarea
                name="description"
                rows={3}
                value={formData.description}
                onChange={handleChange}
                placeholder="Product ke features, performance, aur store details likhein..."
                className="w-full border border-gray-300 rounded-xl px-3.5 py-2.5 text-sm text-gray-900 placeholder:text-gray-400 outline-none focus:border-orange-500 focus:ring-2 focus:ring-orange-500/20 transition"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-gray-700 mb-1.5">
                Key Highlights{" "}
                <span className="text-gray-400 font-medium">
                  (Har line ek bullet point banegi)
                </span>
              </label>
              <textarea
                name="highlightsText"
                rows={3}
                value={formData.highlightsText}
                onChange={handleChange}
                placeholder={
                  "100% Genuine Stock\nFast Store Pickup at Gomtipur, Ahmedabad\nGST Invoice Available"
                }
                className="w-full border border-gray-300 rounded-xl px-3.5 py-2.5 text-sm text-gray-900 placeholder:text-gray-400 outline-none focus:border-orange-500 focus:ring-2 focus:ring-orange-500/20 transition"
              />
            </div>
          </section>
        </div>

        {/* Sticky Action Bar */}
        <div className="sticky bottom-0 z-20 flex flex-wrap items-center justify-between gap-3 px-5 sm:px-7 py-4 border-t border-gray-200 bg-gray-50/95 backdrop-blur-sm">
          <p className="text-[11px] sm:text-xs text-gray-500 font-medium">
            <span className="text-red-600 font-bold">*</span> Title, Price aur
            first 3 images zaroori hain
          </p>

          <div className="flex items-center gap-2.5">
            <Link
              to="/admin/products"
              className="px-4 py-2.5 rounded-xl text-xs sm:text-sm font-bold text-gray-700 bg-white border border-gray-300 hover:bg-gray-100 transition"
            >
              Cancel
            </Link>

            <button
              type="submit"
              className="inline-flex items-center justify-center gap-2 bg-orange-500 hover:bg-orange-600 text-white font-bold text-xs sm:text-sm px-5 py-2.5 rounded-xl shadow-sm transition cursor-pointer"
            >
              {isEditMode ? (
                <>
                  <Save className="w-4 h-4" />
                  Update Product
                </>
              ) : (
                <>
                  <Plus className="w-4 h-4" />
                  Save Product
                </>
              )}
            </button>
          </div>
        </div>
      </form>
    </div>
  );
};

export default AddProduct;