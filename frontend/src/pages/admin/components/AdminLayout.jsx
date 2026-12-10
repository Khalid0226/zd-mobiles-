import React, { useState } from "react";
import { Outlet } from "react-router-dom";
import AdminNavbar from "./AdminNavbar";
import AdminSidebar from "./AdminSidebar";
import AdminFooter from "./AdminFooter";

const AdminLayout = ({ onLogout }) => {
  const [sidebarOpen, setSidebarOpen] = useState(false);

  return (
    <div className="min-h-screen bg-gray-100 flex flex-col">
      {/* Full-width top navbar */}
      <div className="fixed top-0 left-0 right-0 z-40">
        <AdminNavbar
          onToggleSidebar={() => setSidebarOpen((prev) => !prev)}
          onLogout={onLogout}
        />
      </div>

      {/* Content wrapper pushed down by navbar height (h-16 = 64px) */}
      <div className="flex-1 flex pt-16 min-h-0">
        <AdminSidebar
          isOpen={sidebarOpen}
          onClose={() => setSidebarOpen(false)}
          onLogout={onLogout}
        />

        <div className="flex-1 min-w-0 flex flex-col lg:pl-64">
          <main className="flex-1 p-3 sm:p-6 lg:p-8">
            <div className="max-w-[1440px] mx-auto">
              <Outlet />
            </div>
          </main>

          <AdminFooter />
        </div>
      </div>
    </div>
  );
};

export default AdminLayout;