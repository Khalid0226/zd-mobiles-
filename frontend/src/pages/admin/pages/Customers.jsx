import React, { useMemo } from "react";
import { getStoredOrders } from "../../../utils/storeStorage";

const Customers = () => {
  const orders = useMemo(() => getStoredOrders(), []);

  const customers = useMemo(() => {
    const map = new Map();

    orders.forEach((ord, index) => {
      const cust = ord.customer || ord.shippingAddress || ord.user || {};
      const name = (
        cust.name ||
        ord.customerName ||
        `Customer #${index + 1}`
      ).trim();
      const phone = (cust.phone || ord.phone || ord.mobile || "").trim();
      const email = (cust.email || ord.email || "").trim();
      const area = (
        cust.area ||
        cust.city ||
        cust.address ||
        "Gomtipur, Ahmedabad"
      ).trim();
      const amount = Number(ord.totalAmount ?? ord.total ?? ord.amount ?? 0);

      const key = phone
        ? `${name.toLowerCase()}_${phone}`
        : `${name.toLowerCase()}_${index}`;

      if (!map.has(key)) {
        map.set(key, {
          id: key,
          name,
          phone: phone || "N/A",
          email: email || "N/A",
          area,
          ordersCount: 1,
          totalSpent: amount,
        });
      } else {
        const existing = map.get(key);
        existing.ordersCount += 1;
        existing.totalSpent += amount;
      }
    });

    return Array.from(map.values());
  }, [orders]);

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-xl sm:text-2xl font-black text-gray-900">
          Customers Directory
        </h1>
        <p className="text-xs sm:text-sm text-gray-500">
          Store customers ki order count aur total purchase history
        </p>
      </div>

      <div className="bg-white rounded-xl border border-gray-200 shadow-sm p-4 sm:p-5">
        <h2 className="text-base sm:text-lg font-extrabold text-gray-900 mb-4">
          Customers ({customers.length})
        </h2>

        {customers.length === 0 ? (
          <p className="py-8 text-center text-sm text-gray-500">
            Abhi tak koi customer order record nahi hai.
          </p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {customers.map((c) => (
              <div
                key={c.id}
                className="border border-gray-200 rounded-xl p-4 flex items-center justify-between gap-3"
              >
                <div>
                  <p className="text-sm font-extrabold text-gray-900">
                    {c.name}
                  </p>
                  <p className="text-xs text-gray-500 mt-0.5">
                    Phone: {c.phone} &bull; {c.area}
                  </p>
                </div>

                <div className="text-right">
                  <p className="text-sm font-black text-orange-600">
                    ₹{c.totalSpent.toLocaleString("en-IN")}
                  </p>
                  <p className="text-xs text-gray-500">
                    {c.ordersCount} {c.ordersCount === 1 ? "Order" : "Orders"}
                  </p>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default Customers;