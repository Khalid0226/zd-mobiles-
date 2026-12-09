import React, { useState, useEffect, useMemo } from "react";
import {
  getStoredOrders,
  saveStoredOrders,
} from "../../../utils/storeStorage";

const ORDER_STATUSES = [
  "Pending",
  "Confirmed",
  "Ready for Pickup",
  "Delivered",
  "Cancelled",
];

const Orders = () => {
  const [orders, setOrders] = useState(() => getStoredOrders());
  const [statusFilter, setStatusFilter] = useState("All");
  const [toast, setToast] = useState("");

  useEffect(() => {
    saveStoredOrders(orders);
  }, [orders]);

  const notify = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(""), 2500);
  };

  const handleStatusChange = (orderId, newStatus) => {
    setOrders((prev) =>
      prev.map((ord, index) => {
        const currentId = ord.id || ord._id || `ord_${index}`;
        return currentId === orderId ? { ...ord, status: newStatus } : ord;
      })
    );
    notify(`Order status "${newStatus}" update ho gaya.`);
  };

  const filteredOrders = useMemo(() => {
    if (statusFilter === "All") return orders;
    return orders.filter(
      (ord) => (ord.status || "Pending") === statusFilter
    );
  }, [orders, statusFilter]);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h1 className="text-xl sm:text-2xl font-black text-gray-900">
            Orders Management
          </h1>
          <p className="text-xs sm:text-sm text-gray-500">
            Customer orders track karein aur delivery/pickup status update karein
          </p>
        </div>

        {toast && (
          <div className="bg-emerald-600 text-white text-xs sm:text-sm font-bold px-4 py-2 rounded-lg shadow">
            {toast}
          </div>
        )}
      </div>

      <div className="bg-white rounded-xl border border-gray-200 shadow-sm p-4 sm:p-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
          <h2 className="text-base sm:text-lg font-extrabold text-gray-900">
            Customer Orders ({filteredOrders.length})
          </h2>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="border border-gray-300 rounded-lg px-3 py-1.5 text-xs sm:text-sm font-semibold bg-white outline-none focus:ring-2 focus:ring-orange-500 w-full sm:w-48"
          >
            <option value="All">All Statuses</option>
            {ORDER_STATUSES.map((st) => (
              <option key={st} value={st}>
                {st}
              </option>
            ))}
          </select>
        </div>

        {filteredOrders.length === 0 ? (
          <p className="py-8 text-center text-sm text-gray-500">
            Is filter ke hisaab se koi order nahi mila.
          </p>
        ) : (
          <div className="space-y-3">
            {filteredOrders.map((ord, idx) => {
              const ordId = ord.id || ord._id || `ord_${idx}`;
              const custName =
                ord.customer?.name || ord.customerName || "Store Customer";
              const total = Number(
                ord.totalAmount ?? ord.total ?? ord.amount ?? 0
              );
              const currentStatus = ord.status || "Pending";

              return (
                <div
                  key={ordId}
                  className="border border-gray-200 rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div>
                    <p className="text-sm font-extrabold text-gray-900">
                      Order #{ordId} &bull; {custName}
                    </p>
                    <p className="text-xs text-gray-500 mt-0.5">
                      Items:{" "}
                      {Array.isArray(ord.items) ? ord.items.length : 1} &bull;
                      Total:{" "}
                      <span className="font-bold text-gray-900">
                        ₹{total.toLocaleString("en-IN")}
                      </span>
                    </p>
                  </div>

                  <div className="flex items-center gap-2">
                    <label className="text-xs font-bold text-gray-600">
                      Status:
                    </label>
                    <select
                      value={currentStatus}
                      onChange={(e) =>
                        handleStatusChange(ordId, e.target.value)
                      }
                      className="border border-gray-300 rounded-lg px-3 py-1.5 text-xs sm:text-sm font-bold bg-white outline-none focus:ring-2 focus:ring-orange-500"
                    >
                      {ORDER_STATUSES.map((st) => (
                        <option key={st} value={st}>
                          {st}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};

export default Orders;