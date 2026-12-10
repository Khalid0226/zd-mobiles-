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
    return <Navigate to={role === "admin" ? "/admin" : "/account"} replace />;
  }

  return children;
};

const AppContent = () => {
  const { pathname } = useLocation();
  const isAdminRoute = pathname.startsWith("/admin");

  const [cart, setCart] = useState(() => {
    try {
      const saved = localStorage.getItem("zd_cart");
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  const [orders, setOrders] = useState(() => {
    try {
      const saved = localStorage.getItem("zd_orders");
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  // User session cookie se load hoga (localStorage use nahi hoga)
  const [user, setUser] = useState(null);
  const [checkingAuth, setCheckingAuth] = useState(true);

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
    try {
      localStorage.setItem("zd_cart", JSON.stringify(cart));
    } catch {
      // ignore storage quota errors
    }
  }, [cart]);

  useEffect(() => {
    try {
      localStorage.setItem("zd_orders", JSON.stringify(orders));
    } catch {
      // ignore storage quota errors
    }
  }, [orders]);

  const handleAddToCart = (product, qty = 1) => {
    const addQty = Math.max(1, Number(qty) || 1);

    setCart((prev) => {
      const exists = prev.find((item) => item._id === product._id);
      if (exists) {
        return prev.map((item) =>
          item._id === product._id ? { ...item, qty: item.qty + addQty } : item
        );
      }
      return [...prev, { ...product, qty: addQty }];
    });
  };

  const handleUpdateQty = (productId, nextQty) => {
    if (nextQty <= 0) {
      setCart((prev) => prev.filter((item) => item._id !== productId));
      return;
    }
    setCart((prev) =>
      prev.map((item) =>
        item._id === productId ? { ...item, qty: nextQty } : item
      )
    );
  };

  const handleRemoveItem = (productId) => {
    setCart((prev) => prev.filter((item) => item._id !== productId));
  };

  const handleClearCart = () => {
    setCart([]);
  };

  const handlePlaceOrder = (newOrder) => {
    setOrders((prev) => [newOrder, ...prev]);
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
      setCheckingAuth(false);
    }
  };

  const totalCartItems = cart.reduce((acc, item) => acc + item.qty, 0);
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
                <Orders orders={orders} onReorder={handleReorder} />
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