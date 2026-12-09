import React, { useState, useEffect, useMemo } from "react";
import { Link } from "react-router-dom";
import { Plus, Pencil, Trash2, RotateCcw, Search } from "lucide-react";
import { mockProducts } from "../../../data/mockProducts";
import {
  getStoredProducts,
  saveStoredProducts,
} from "../../../utils/storeStorage";

const getProductPrice = (item) =>
  Number(item?.price ?? item?.sellingPrice ?? item?.offerPrice ?? 0);

const Products = () => {
  const [products, setProducts] = useState(() => getStoredProducts());
  const [productSearch, setProductSearch] = useState("");
  const [productCategoryFilter, setProductCategoryFilter] = useState("All");
  const [toast, setToast] = useState("");

  useEffect(() => {
    saveStoredProducts(products);
  }, [products]);

  const notify = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(""), 2500);
  };

  const handleDelete = (itemId) => {
    setProducts((prev) =>
      prev.filter((item, idx) => String(item._id || item.id || idx) !== itemId)
    );
    notify("Product delete kar diya gaya.");
  };

  const handleResetDefaultProducts = () => {
    setProducts(mockProducts);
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
        (item.title || "").toLowerCase().includes(q) ||
        (item.brand || "").toLowerCase().includes(q);
      return matchesCat && matchesQuery;
    });
  }, [products, productCategoryFilter, productSearch]);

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
            const itemId = String(item._id || item.id || idx);
            const stockVal = Number(item.stock ?? 10);
            const priceVal = getProductPrice(item);

            return (
              <div
                key={itemId}
                className="py-3 flex items-center justify-between gap-3"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <img
                    src={item.image}
                    alt={item.title}
                    className="w-12 h-12 rounded-lg object-cover bg-gray-100 shrink-0"
                  />
                  <div className="min-w-0">
                    <p className="text-sm font-bold text-gray-900 truncate">
                      {item.title}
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

                <div className="flex items-center gap-1.5 shrink-0">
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
    </div>
  );
};

export default Products;