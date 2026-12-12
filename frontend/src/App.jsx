import React, { useState, useEffect, useCallback } from "react";
import {
  BrowserRouter as Router,
  Routes,
  Route,
  useLocation,
  Navigate,
} from "react-router-dom";
import api from "./api/axios";
import Navbar from "./components/Navbar";
import Home from "./pages/Home";
import Shop from "./pages/Shop";
import ProductDetail from "./pages/ProductDetail";
import Cart from "./pages/Cart";
import Orders from "./pages/Orders";
import Login from "./pages/auth/Login";
import Account from "./pages/Account";
import Register from "./pages/auth/Register";
import NotFound from "./pages/NotFound";
import Footer from "./components/Footer";

import AdminLayout from "./pages/admin/components/AdminLayout";
import AdminDashboard from "./pages/admin/pages/Dashboard";
import AdminProducts from "./pages/admin/pages/Products";
import AdminAddProduct from "./pages/admin/pages/AddProduct";
import AdminOrders from "./pages/admin/pages/Orders";
import AdminCustomers from "./pages/admin/pages/Customers";

const getItemPrice = (item) =>
  Number(item?.price ?? item?.sellingPrice ?? item?.offerPrice ?? 0) || 0;

const getVariantKeyPart = (item) => {
  const parts = [
    item?.variant || item?.storage || item?.ram || item?.selectedVariant,
    item?.color || item?.colour || item?.selectedColor,
  ]
    .map((v) => (typeof v === "string" ? v.trim().toLowerCase() : ""))
    .filter(Boolean);
  return parts.join("|");
};

const getCartLineKey = (item) => {
  if (item?._lineKey) return String(item._lineKey);
  if (item?.lineKey) return String(item.lineKey);
  const id = String(item?.productId || item?._id || "");
  const variant = getVariantKeyPart(item);
  const price = getItemPrice(item);
  return `${id}__${variant}__${price}`;
};

const getItemMaxStock = (item) => {
  if (!item || item.stock === undefined || item.stock === null) return null;
  if (String(item.stock).trim() === "") return null;

  const num = Number(item.stock);
  if (!Number.isFinite(num) || num < 0) return null;

  let limit = Math.floor(num);
  const variantLabel = String(
    item?.variant || item?.selectedVariant || item?.storage || ""
  )
    .trim()
    .toLowerCase();

  if (variantLabel && Array.isArray(item?.variants)) {
    const matchedVariant = item.variants.find(
      (v) =>
        v &&
        typeof v === "object" &&
        String(v.label || v.name || "")
          .trim()
          .toLowerCase() === variantLabel
    );
    if (
      matchedVariant &&
      matchedVariant.stock !== undefined &&
      matchedVariant.stock !== null &&
      String(matchedVariant.stock).trim() !== ""
    ) {
      const vNum = Number(matchedVariant.stock);
      if (Number.isFinite(vNum) && vNum >= 0) {
        limit = Math.min(limit, Math.floor(vNum));
      }
    }
  }

  return limit;
};

const SessionLoadingScreen = () => (
  <div className="min-h-screen bg-gray-100 flex items-center justify-center p-4">
    <p className="text-xs sm:text-sm font-bold text-gray-600">
      Session verify ho raha hai...
    </p>
  </div>
);

const ProtectedRoute = ({ user, checkingAuth, allowedRoles, children }) => {
  if (checkingAuth && !user) {
    return <SessionLoadingScreen />;
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  const role = String(user.role || "").toLowerCase();
  if (Array.isArray(allowedRoles) && !allowedRoles.includes(role)) {
    return <Navigate to={role === "admin" ? "/admin" : "/account"} replace />;
  }

  return children;
};

const CustomerRoute = ({ user, checkingAuth, children }) => {
  if (checkingAuth && !user) {
    return <SessionLoadingScreen />;
  }

  const role = String(user?.role || "").toLowerCase();
  if (role === "admin") {
    return <Navigate to="/admin" replace />;
  }

  return children;
};

const GuestRoute = ({ user, checkingAuth, children }) => {
  if (checkingAuth && !user) {
    return <SessionLoadingScreen />;
  }

  if (user) {
    const role = String(user.role || "").toLowerCase();
    return <Navigate to={role === "admin" ? "/admin" : "/"} replace />;
  }

  return children;
};

const AppContent = () => {
  const { pathname } = useLocation();
  const isAdminRoute = pathname.startsWith("/admin");

  const [cart, setCart] = useState(() => {
    try {
      const saved = localStorage.getItem("zd_cart");
      const parsed = saved ? JSON.parse(saved) : [];
      if (!Array.isArray(parsed)) return [];
      return parsed.map((item) => ({
        ...item,
        _lineKey: getCartLineKey(item),
      }));
    } catch {
      return [];
    }
  });

  // Orders hamesha backend API (/orders/my) aur React state se sync honge (localStorage mein nahi)
  const [orders, setOrders] = useState([]);

  // User session cookie se load hoga (localStorage use nahi hoga)
  const [user, setUser] = useState(null);
  const [checkingAuth, setCheckingAuth] = useState(true);

  const syncMyOrders = useCallback(async () => {
    try {
      const { data } = await api.get("/orders/my");
      const list = Array.isArray(data?.orders)
        ? data.orders
        : Array.isArray(data?.data)
        ? data.data
        : null;
      if (Array.isArray(list)) {
        setOrders(list);
      }
    } catch {
      // Keep existing state orders if endpoint fails
    }
  }, []);

  const restoreSessionUser = useCallback(async (isInitial = false) => {
    if (isInitial) {
      setCheckingAuth(true);
    }
    try {
      const { data } = await api.get("/auth/me");
      if (data?.ok && data?.user) {
        setUser(data.user);
      } else {
        setUser(null);
      }
    } catch {
      setUser(null);
    } finally {
      setCheckingAuth(false);
    }
  }, []);

  useEffect(() => {
    restoreSessionUser(true);
  }, [restoreSessionUser]);

  useEffect(() => {
    const role = String(user?.role || "").toLowerCase();
    if (user?._id && role !== "admin") {
      syncMyOrders();
    } else if (!user?._id) {
      setOrders([]);
    }
  }, [user?._id, user?.role, syncMyOrders]);

  useEffect(() => {
    try {
      localStorage.setItem("zd_cart", JSON.stringify(cart));
    } catch {
      // ignore storage quota errors
    }
  }, [cart]);

  const handleAddToCart = (product, qty = 1) => {
    const addQty = Math.max(1, Number(qty) || 1);
    const lineKey = getCartLineKey(product);
    const maxStock = getItemMaxStock(product);

    if (maxStock !== null && maxStock <= 0) {
      return;
    }

    setCart((prev) => {
      const exists = prev.some((item) => getCartLineKey(item) === lineKey);
      if (exists) {
        return prev.map((item) => {
          if (getCartLineKey(item) !== lineKey) return item;
          const itemMax = getItemMaxStock(item) ?? maxStock;
          const combinedQty = Number(item.qty || 1) + addQty;
          const cappedQty =
            itemMax !== null ? Math.min(itemMax, combinedQty) : combinedQty;
          return {
            ...item,
            stock: itemMax !== null ? itemMax : item.stock,
            _lineKey: lineKey,
            qty: cappedQty,
          };
        });
      }
      const initialQty =
        maxStock !== null ? Math.min(maxStock, addQty) : addQty;
      return [
        ...prev,
        { ...product, _lineKey: lineKey, qty: Math.max(1, initialQty) },
      ];
    });
  };

  const handleUpdateQty = (targetKey, nextQty) => {
    if (nextQty <= 0) {
      setCart((prev) =>
        prev.filter(
          (item) => getCartLineKey(item) !== targetKey && item._id !== targetKey
        )
      );
      return;
    }
    setCart((prev) =>
      prev.map((item) => {
        if (getCartLineKey(item) !== targetKey && item._id !== targetKey) {
          return item;
        }
        const maxStock = getItemMaxStock(item);
        const safeQty =
          maxStock !== null && maxStock > 0
            ? Math.min(maxStock, Math.max(1, nextQty))
            : Math.max(1, nextQty);
        return { ...item, qty: safeQty };
      })
    );
  };

  const handleRemoveItem = (targetKey) => {
    setCart((prev) =>
      prev.filter(
        (item) => getCartLineKey(item) !== targetKey && item._id !== targetKey
      )
    );
  };

  const handleClearCart = () => {
    setCart([]);
  };

  const handlePlaceOrder = (newOrder) => {
    if (newOrder) {
      setOrders((prev) => [newOrder, ...prev]);
    }
    syncMyOrders();
  };

  const handleReorder = (items = []) => {
    items.forEach((item) => {
      handleAddToCart(item, item.qty || 1);
    });
  };

  const handleAuthSuccess = (userData) => {
    setUser(userData || null);
    setCheckingAuth(false);
  };

  const handleLogout = async () => {
    try {
      await api.post("/auth/logout");
    } catch {
      // ignore logout network errors and clear client state
    } finally {
      setUser(null);
      setOrders([]);
      setCart([]);
      try {
        localStorage.removeItem("zd_orders");
        localStorage.removeItem("zd_cart");
      } catch {
        // ignore
      }
      setCheckingAuth(false);
    }
  };

  const totalCartItems = cart.reduce((acc, item) => acc + Number(item.qty || 1), 0);
  const isAdminUser = String(user?.role || "").toLowerCase() === "admin";

  if (isAdminRoute) {
    return (
      <ProtectedRoute
        user={user}
        checkingAuth={checkingAuth}
        allowedRoles={["admin"]}
      >
        <Routes>
          <Route
            path="/admin"
            element={<AdminLayout user={user} onLogout={handleLogout} />}
          >
            <Route index element={<AdminDashboard />} />
            <Route path="products" element={<AdminProducts />} />
            <Route path="products/add" element={<AdminAddProduct />} />
            <Route path="products/edit/:id" element={<AdminAddProduct />} />
            <Route path="orders" element={<AdminOrders />} />
            <Route path="customers" element={<AdminCustomers />} />
            <Route path="*" element={<NotFound />} />
          </Route>
          <Route path="*" element={<NotFound />} />
        </Routes>
      </ProtectedRoute>
    );
  }

  return (
    <div className="min-h-screen bg-gray-100 flex flex-col">
      {!isAdminUser && <Navbar cartCount={totalCartItems} user={user} />}
      <main className="flex-1">
        <Routes>
          <Route
            path="/"
            element={
              <CustomerRoute user={user} checkingAuth={checkingAuth}>
                <Home onAddToCart={handleAddToCart} />
              </CustomerRoute>
            }
          />
          <Route
            path="/shop"
            element={
              <CustomerRoute user={user} checkingAuth={checkingAuth}>
                <Shop onAddToCart={handleAddToCart} />
              </CustomerRoute>
            }
          />
          <Route
            path="/product/:id"
            element={
              <CustomerRoute user={user} checkingAuth={checkingAuth}>
                <ProductDetail onAddToCart={handleAddToCart} />
              </CustomerRoute>
            }
          />
          <Route
            path="/cart"
            element={
              <CustomerRoute user={user} checkingAuth={checkingAuth}>
                <Cart
                  cart={cart}
                  user={user}
                  onAddToCart={handleAddToCart}
                  onUpdateQty={handleUpdateQty}
                  onRemoveItem={handleRemoveItem}
                  onClearCart={handleClearCart}
                  onPlaceOrder={handlePlaceOrder}
                />
              </CustomerRoute>
            }
          />
          <Route
            path="/orders"
            element={
              <CustomerRoute user={user} checkingAuth={checkingAuth}>
                <Orders
                  orders={orders}
                  user={user}
                  onReorder={handleReorder}
                  onRefreshOrders={syncMyOrders}
                />
              </CustomerRoute>
            }
          />
          <Route
            path="/login"
            element={
              <GuestRoute user={user} checkingAuth={checkingAuth}>
                <Login
                  user={user}
                  onAuthSuccess={handleAuthSuccess}
                  onLogout={handleLogout}
                />
              </GuestRoute>
            }
          />
          <Route
            path="/account"
            element={
              <ProtectedRoute
                user={user}
                checkingAuth={checkingAuth}
                allowedRoles={["customer"]}
              >
                <Account
                  user={user}
                  orders={orders}
                  cartCount={totalCartItems}
                  onAuthSuccess={handleAuthSuccess}
                  onLogout={handleLogout}
                />
              </ProtectedRoute>
            }
          />
          <Route
            path="/register"
            element={
              <GuestRoute user={user} checkingAuth={checkingAuth}>
                <Register onAuthSuccess={handleAuthSuccess} />
              </GuestRoute>
            }
          />
          <Route path="*" element={<NotFound />} />
        </Routes>
      </main>
      {!isAdminUser && <Footer />}
    </div>
  );
};

function App() {
  return (
    <Router>
      <AppContent />
    </Router>
  );
}

export default App;