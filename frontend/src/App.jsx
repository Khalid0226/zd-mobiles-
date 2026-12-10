import React, { useState, useEffect } from "react";
import {
  BrowserRouter as Router,
  Routes,
  Route,
  useLocation,
} from "react-router-dom";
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

  const [user, setUser] = useState(() => {
    try {
      const saved = localStorage.getItem("zd_user");
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });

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

  useEffect(() => {
    try {
      if (user) {
        localStorage.setItem("zd_user", JSON.stringify(user));
      } else {
        localStorage.removeItem("zd_user");
      }
    } catch {
      // ignore storage quota errors
    }
  }, [user]);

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
    setUser(userData);
  };

  const handleLogout = () => {
    setUser(null);
  };

  const totalCartItems = cart.reduce((acc, item) => acc + item.qty, 0);

  if (isAdminRoute) {
    return (
      <Routes>
        <Route path="/admin" element={<AdminLayout />}>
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
    );
  }

  return (
    <div className="min-h-screen bg-gray-100 flex flex-col">
      <Navbar cartCount={totalCartItems} user={user} />
      <main className="flex-1">
        <Routes>
          <Route path="/" element={<Home onAddToCart={handleAddToCart} />} />
          <Route
            path="/shop"
            element={<Shop onAddToCart={handleAddToCart} />}
          />
          <Route
            path="/product/:id"
            element={<ProductDetail onAddToCart={handleAddToCart} />}
          />
          <Route
            path="/cart"
            element={
              <Cart
                cart={cart}
                onAddToCart={handleAddToCart}
                onUpdateQty={handleUpdateQty}
                onRemoveItem={handleRemoveItem}
                onClearCart={handleClearCart}
                onPlaceOrder={handlePlaceOrder}
              />
            }
          />
          <Route
            path="/orders"
            element={<Orders orders={orders} onReorder={handleReorder} />}
          />
          <Route
            path="/login"
            element={
              <Login
                user={user}
                onAuthSuccess={handleAuthSuccess}
                onLogout={handleLogout}
              />
            }
          />
          <Route
            path="/account"
            element={
              <Account
                user={user}
                orders={orders}
                cartCount={totalCartItems}
                onAuthSuccess={handleAuthSuccess}
                onLogout={handleLogout}
              />
            }
          />
          <Route
            path="/register"
            element={<Register onAuthSuccess={handleAuthSuccess} />}
          />
          <Route path="*" element={<NotFound />} />
        </Routes>
      </main>
      <Footer />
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