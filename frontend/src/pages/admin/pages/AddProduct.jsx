import React, { useState, useEffect } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { ArrowLeft, Plus, Save } from "lucide-react";
import {
  getStoredProducts,
  saveStoredProducts,
} from "../../../utils/storeStorage";

const AddProduct = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const isEditMode = Boolean(id);

  const [notFound, setNotFound] = useState(false);
  const [formData, setFormData] = useState({
    title: "",
    brand: "",
    category: "Smartphones",
    price: "",
    mrp: "",
    stock: "10",
    image: "",
    badge: "HOT DEAL",
  });

  useEffect(() => {
    if (!isEditMode) {
      setNotFound(false);
      setFormData({
        title: "",
        brand: "",
        category: "Smartphones",
        price: "",
        mrp: "",
        stock: "10",
        image: "",
        badge: "HOT DEAL",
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
      title: found.title || "",
      brand: found.brand || "",
      category: found.category || "Smartphones",
      price: String(found.price ?? ""),
      mrp: String(found.mrp ?? ""),
      stock: String(found.stock ?? "10"),
      image: found.image || "",
      badge: found.badge || "HOT DEAL",
    });
  }, [id, isEditMode]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!formData.title.trim() || !formData.price) return;

    const priceNum = Number(formData.price) || 0;
    const mrpNum = Number(formData.mrp) || priceNum;
    const stockNum = Math.max(0, Number(formData.stock) || 0);
    const fallbackImg =
      "https://images.unsplash.com/photo-1511707171634-5f897ff02aa9?auto=format&fit=crop&w=600&q=80";

    const currentProducts = getStoredProducts();

    if (isEditMode) {
      const targetId = decodeURIComponent(id || "");
      const updated = currentProducts.map((item, idx) => {
        const itemId = String(item._id || item.id || idx);
        if (itemId !== targetId) return item;
        return {
          ...item,
          title: formData.title.trim(),
          brand: formData.brand.trim() || "ZD Store",
          category: formData.category,
          price: priceNum,
          mrp: mrpNum,
          stock: stockNum,
          image: formData.image.trim() || item.image || fallbackImg,
          badge: formData.badge,
        };
      });
      saveStoredProducts(updated);
    } else {
      const newProduct = {
        _id: `prod_${Date.now()}`,
        title: formData.title.trim(),
        brand: formData.brand.trim() || "ZD Store",
        category: formData.category,
        price: priceNum,
        mrp: mrpNum,
        stock: stockNum,
        image: formData.image.trim() || fallbackImg,
        badge: formData.badge,
        rating: 4.5,
        reviews: 12,
      };
      saveStoredProducts([newProduct, ...currentProducts]);
    }

    navigate("/admin/products");
  };

  if (isEditMode && notFound) {
    return (
      <div className="bg-white rounded-xl border border-gray-200 p-6 max-w-xl space-y-3">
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
    <div className="space-y-4 max-w-2xl">
      <div>
        <Link
          to="/admin/products"
          className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-bold text-gray-600 hover:text-orange-600"
        >
          <ArrowLeft className="w-4 h-4" /> Back to Products
        </Link>
      </div>

      <div>
        <h1 className="text-xl sm:text-2xl font-black text-gray-900">
          {isEditMode ? "Edit Product" : "Add New Product"}
        </h1>
        <p className="text-xs sm:text-sm text-gray-500">
          {isEditMode
            ? "Product ki details, price, aur stock update karein"
            : "ZD Mobile & Accessories inventory mein naya item add karein"}
        </p>
      </div>

      <form
        onSubmit={handleSubmit}
        className="bg-white rounded-xl border border-gray-200 shadow-sm p-4 sm:p-6 space-y-4"
      >
        <div>
          <label className="block text-xs font-bold text-gray-700 mb-1">
            Product Title *
          </label>
          <input
            type="text"
            name="title"
            required
            value={formData.title}
            onChange={handleChange}
            placeholder="e.g. iPhone 16 128GB"
            className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-orange-500"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-bold text-gray-700 mb-1">
              Brand
            </label>
            <input
              type="text"
              name="brand"
              value={formData.brand}
              onChange={handleChange}
              placeholder="Apple / Samsung"
              className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-orange-500"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-gray-700 mb-1">
              Category
            </label>
            <select
              name="category"
              value={formData.category}
              onChange={handleChange}
              className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-orange-500 bg-white"
            >
              <option value="Smartphones">Smartphones</option>
              <option value="Covers & Cases">Covers &amp; Cases</option>
              <option value="Chargers & Cables">Chargers &amp; Cables</option>
              <option value="Earbuds & Audio">Earbuds &amp; Audio</option>
              <option value="Smartwatches">Smartwatches</option>
            </select>
          </div>
        </div>

        <div className="grid grid-cols-3 gap-3">
          <div>
            <label className="block text-xs font-bold text-gray-700 mb-1">
              Price (₹) *
            </label>
            <input
              type="number"
              name="price"
              required
              min="0"
              value={formData.price}
              onChange={handleChange}
              placeholder="79900"
              className="w-full border border-gray-300 rounded-lg px-2.5 py-2 text-sm outline-none focus:ring-2 focus:ring-orange-500"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-gray-700 mb-1">
              MRP (₹)
            </label>
            <input
              type="number"
              name="mrp"
              min="0"
              value={formData.mrp}
              onChange={handleChange}
              placeholder="84900"
              className="w-full border border-gray-300 rounded-lg px-2.5 py-2 text-sm outline-none focus:ring-2 focus:ring-orange-500"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-gray-700 mb-1">
              Stock
            </label>
            <input
              type="number"
              name="stock"
              min="0"
              value={formData.stock}
              onChange={handleChange}
              className="w-full border border-gray-300 rounded-lg px-2.5 py-2 text-sm outline-none focus:ring-2 focus:ring-orange-500"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-bold text-gray-700 mb-1">
            Image URL
          </label>
          <input
            type="text"
            name="image"
            value={formData.image}
            onChange={handleChange}
            placeholder="https://..."
            className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-orange-500"
          />
        </div>

        <div className="flex items-center gap-3">
          <button
            type="submit"
            className="inline-flex items-center justify-center gap-2 bg-orange-500 hover:bg-orange-600 text-white font-bold text-sm px-5 py-2.5 rounded-lg shadow transition cursor-pointer"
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

          <Link
            to="/admin/products"
            className="text-xs sm:text-sm font-bold text-gray-500 hover:text-gray-800 px-3 py-2"
          >
            Cancel
          </Link>
        </div>
      </form>
    </div>
  );
};

export default AddProduct;