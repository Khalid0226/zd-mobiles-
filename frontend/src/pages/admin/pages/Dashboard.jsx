import React, { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  IndianRupee,
  ShoppingBag,
  AlertTriangle,
  PlusCircle,
  ArrowRight,
  TrendingUp,
} from "lucide-react";
import {
  getStoredProducts,
  getStoredOrders,
} from "../../../utils/storeStorage";

const getOrderAmount = (ord) => {
  const direct = Number(ord?.totalAmount ?? ord?.total ?? ord?.amount ?? NaN);
  if (!Number.isNaN(direct) && direct > 0) return direct;

  if (Array.isArray(ord?.items) && ord.items.length > 0) {
    const itemsSum = ord.items.reduce((acc, item) => {
      const price = Number(item?.price ?? item?.sellingPrice ?? 0) || 0;
      const qty = Number(item?.qty ?? item?.quantity ?? 1) || 1;
      return acc + price * qty;
    }, 0);
    if (itemsSum > 0) return itemsSum;
  }

  return !Number.isNaN(direct) ? direct : 0;
};

const getOrderDateLabel = (ord, idx) => {
  const rawDate = ord?.createdAt || ord?.date || ord?.orderDate;
  if (rawDate) {
    const parsed = new Date(rawDate);
    if (!Number.isNaN(parsed.getTime())) {
      return parsed.toLocaleDateString("en-IN", {
        day: "2-digit",
        month: "short",
      });
    }
  }
  return `#${idx + 1}`;
};

const getStatusBadgeClass = (status) => {
  switch (status) {
    case "Delivered":
      return "bg-emerald-50 text-emerald-700 border-emerald-200";
    case "Confirmed":
    case "Ready for Pickup":
      return "bg-blue-50 text-blue-700 border-blue-200";
    case "Cancelled":
      return "bg-red-50 text-red-700 border-red-200";
    default:
      return "bg-amber-50 text-amber-700 border-amber-200";
  }
};

const formatCompactRupees = (val) => {
  const num = Number(val) || 0;
  if (num >= 100000) return `₹${(num / 100000).toFixed(1)}L`;
  if (num >= 1000) return `₹${(num / 1000).toFixed(1)}k`;
  return `₹${num}`;
};

const buildSmoothPath = (pts) => {
  if (pts.length === 0) return "";
  if (pts.length === 1) return `M ${pts[0].x} ${pts[0].y}`;

  let d = `M ${pts[0].x} ${pts[0].y}`;
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[i === 0 ? i : i - 1];
    const p1 = pts[i];
    const p2 = pts[i + 1];
    const p3 = pts[i + 2 < pts.length ? i + 2 : i + 1];

    const cp1x = p1.x + (p2.x - p0.x) / 6;
    const cp1y = p1.y + (p2.y - p0.y) / 6;
    const cp2x = p2.x - (p3.x - p1.x) / 6;
    const cp2y = p2.y - (p3.y - p1.y) / 6;

    d += ` C ${cp1x.toFixed(1)} ${cp1y.toFixed(1)}, ${cp2x.toFixed(
      1
    )} ${cp2y.toFixed(1)}, ${p2.x} ${p2.y}`;
  }
  return d;
};

const Dashboard = () => {
  const products = useMemo(() => getStoredProducts(), []);
  const orders = useMemo(() => getStoredOrders(), []);
  const [activeIdx, setActiveIdx] = useState(null);

  const totalRevenue = useMemo(
    () =>
      orders
        .filter((o) => (o.status || "Pending") !== "Cancelled")
        .reduce((sum, o) => sum + getOrderAmount(o), 0),
    [orders]
  );

  const lowStockProducts = useMemo(
    () => products.filter((p) => Number(p.stock ?? 10) <= 3),
    [products]
  );

  const uniqueCustomersCount = useMemo(() => {
    const keys = new Set();
    orders.forEach((ord, index) => {
      const cust = ord.customer || ord.shippingAddress || ord.user || {};
      const name = (
        cust.name ||
        ord.customerName ||
        `Customer #${index + 1}`
      )
        .trim()
        .toLowerCase();
      const phone = (cust.phone || ord.phone || ord.mobile || "").trim();
      keys.add(phone ? `${name}_${phone}` : `${name}_${index}`);
    });
    return keys.size;
  }, [orders]);

  const recentOrders = useMemo(() => orders.slice(0, 5), [orders]);

  const chartSeries = useMemo(() => {
    const fallbackBars = [
      { label: "Mon", value: 4500 },
      { label: "Tue", value: 8200 },
      { label: "Wed", value: 6400 },
      { label: "Thu", value: 11800 },
      { label: "Fri", value: 9500 },
      { label: "Sat", value: 14200 },
      { label: "Sun", value: 10900 },
    ];

    if (orders.length === 0) return fallbackBars;

    const mapped = [...orders].reverse().slice(-7).map((ord, idx) => ({
      label: `${getOrderDateLabel(ord, idx)} #${idx + 1}`,
      value: getOrderAmount(ord),
    }));

    const hasPositiveRevenue = mapped.some((d) => d.value > 0);
    return hasPositiveRevenue ? mapped : fallbackBars;
  }, [orders]);

  const isSampleCurve = useMemo(() => {
    if (orders.length === 0) return true;
    const realTotal = orders.reduce((acc, o) => acc + getOrderAmount(o), 0);
    return realTotal <= 0;
  }, [orders]);

  const graphMeta = useMemo(() => {
    const width = 620;
    const height = 215;
    const padLeft = 46;
    const padRight = 18;
    const padTop = 22;
    const padBottom = 28;
    const plotW = width - padLeft - padRight;
    const plotH = height - padTop - padBottom;
    const baselineY = padTop + plotH;

    const rawMax = Math.max(...chartSeries.map((d) => d.value), 0);
    const maxVal = rawMax > 0 ? Math.ceil(rawMax * 1.15) : 1000;
    const stepX =
      chartSeries.length > 1 ? plotW / (chartSeries.length - 1) : 0;

    const points = chartSeries.map((item, idx) => {
      const x =
        chartSeries.length === 1
          ? padLeft + plotW / 2
          : Number((padLeft + idx * stepX).toFixed(1));
      const ratio = Math.min(1, Math.max(0, item.value / maxVal));
      const y = Number((baselineY - ratio * plotH).toFixed(1));
      return { ...item, x, y };
    });

    const linePath = buildSmoothPath(points);
    const areaPath =
      points.length > 0
        ? `${linePath} L ${points[points.length - 1].x} ${baselineY} L ${
            points[0].x
          } ${baselineY} Z`
        : "";

    const yTicks = [1, 0.5, 0].map((frac) => ({
      y: Number((baselineY - frac * plotH).toFixed(1)),
      label: formatCompactRupees(Math.round(maxVal * frac)),
    }));

    return {
      width,
      height,
      padLeft,
      padRight,
      baselineY,
      maxVal,
      peakVal: rawMax,
      points,
      linePath,
      areaPath,
      yTicks,
    };
  }, [chartSeries]);

  const activePoint =
    activeIdx !== null && graphMeta.points[activeIdx]
      ? graphMeta.points[activeIdx]
      : graphMeta.points[graphMeta.points.length - 1] || null;

  const categoryBreakdown = useMemo(() => {
    const map = new Map();
    products.forEach((p) => {
      const cat = p.category || "Other";
      map.set(cat, (map.get(cat) || 0) + 1);
    });
    return Array.from(map.entries())
      .map(([category, count]) => ({ category, count }))
      .sort((a, b) => b.count - a.count);
  }, [products]);

  return (
    <div className="space-y-6">
      {/* Header + Quick Actions */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-black text-gray-900">
            Dashboard Overview
          </h1>
          <p className="text-xs sm:text-sm text-gray-500 mt-0.5">
            ZD Mobile &amp; Accessories, Gomtipur — Live store metrics &amp;
            activity
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <Link
            to="/admin/products/add"
            className="inline-flex items-center gap-1.5 bg-orange-500 hover:bg-orange-600 text-white text-xs sm:text-sm font-bold px-3.5 py-2 rounded-lg shadow transition"
          >
            <PlusCircle className="w-4 h-4" />
            Add Product
          </Link>
          <Link
            to="/admin/orders"
            className="inline-flex items-center gap-1.5 bg-white hover:bg-gray-50 text-gray-800 border border-gray-300 text-xs sm:text-sm font-bold px-3.5 py-2 rounded-lg transition"
          >
            All Orders
          </Link>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="bg-white rounded-xl border border-gray-200 p-4 sm:p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-gray-500">
              Total Revenue
            </span>
            <span className="w-9 h-9 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center">
              <IndianRupee className="w-4 h-4" />
            </span>
          </div>
          <p className="text-2xl font-black text-gray-900 mt-2">
            ₹{totalRevenue.toLocaleString("en-IN")}
          </p>
          <p className="text-xs text-gray-500 mt-1">
            From {orders.length} total orders
          </p>
        </div>

        <div className="bg-white rounded-xl border border-gray-200 p-4 sm:p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-gray-500">
              Total Orders
            </span>
            <span className="w-9 h-9 rounded-lg bg-orange-50 text-orange-600 flex items-center justify-center">
              <ShoppingBag className="w-4 h-4" />
            </span>
          </div>
          <p className="text-2xl font-black text-gray-900 mt-2">
            {orders.length}
          </p>
          <p className="text-xs text-gray-500 mt-1">
            {uniqueCustomersCount} active customers
          </p>
        </div>

        <div className="bg-white rounded-xl border border-gray-200 p-4 sm:p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-gray-500">
              Catalog Items
            </span>
            <span className="w-9 h-9 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center">
              <TrendingUp className="w-4 h-4" />
            </span>
          </div>
          <p className="text-2xl font-black text-gray-900 mt-2">
            {products.length}
          </p>
          <p className="text-xs text-gray-500 mt-1">
            Across {categoryBreakdown.length} categories
          </p>
        </div>

        <div className="bg-white rounded-xl border border-gray-200 p-4 sm:p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-gray-500">
              Low Stock (&le;3)
            </span>
            <span className="w-9 h-9 rounded-lg bg-amber-50 text-amber-600 flex items-center justify-center">
              <AlertTriangle className="w-4 h-4" />
            </span>
          </div>
          <p className="text-2xl font-black text-amber-600 mt-2">
            {lowStockProducts.length}
          </p>
          <p className="text-xs text-gray-500 mt-1">
            {lowStockProducts.length > 0
              ? "Restock needed soon"
              : "All items well stocked"}
          </p>
        </div>
      </div>

      {/* Graph + Category Breakdown */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 bg-white rounded-xl border border-gray-200 p-4 sm:p-5 shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
            <div>
              <h2 className="text-base sm:text-lg font-extrabold text-gray-900">
                Order Value Trend
              </h2>
              <p className="text-xs text-gray-500">
                {!isSampleCurve
                  ? "Recent orders revenue curve (hover points for details)"
                  : "Sample weekly sales curve (paid orders aate hi live update hoga)"}
              </p>
            </div>

            <div className="flex items-center gap-2">
              {activePoint && (
                <span className="text-xs font-extrabold text-gray-900 bg-orange-50 border border-orange-200 px-3 py-1 rounded-full">
                  {activePoint.label}: ₹
                  {Number(activePoint.value).toLocaleString("en-IN")}
                </span>
              )}
              <span className="text-xs font-bold text-gray-500 bg-gray-100 px-2.5 py-1 rounded-full">
                Peak {formatCompactRupees(graphMeta.peakVal)}
              </span>
            </div>
          </div>

          <div className="rounded-xl bg-gradient-to-b from-orange-50/40 to-white border border-gray-100 p-2 sm:p-3">
            <svg
              viewBox={`0 0 ${graphMeta.width} ${graphMeta.height}`}
              className="w-full h-52 sm:h-56 overflow-visible select-none"
              role="img"
              aria-label="Smooth order revenue trend graph"
            >
              <defs>
                <linearGradient
                  id="proOrderAreaGradient"
                  x1="0"
                  y1="0"
                  x2="0"
                  y2="1"
                >
                  <stop offset="0%" stopColor="#f97316" stopOpacity="0.32" />
                  <stop offset="75%" stopColor="#fb923c" stopOpacity="0.08" />
                  <stop offset="100%" stopColor="#ffffff" stopOpacity="0" />
                </linearGradient>
              </defs>

              {graphMeta.yTicks.map((tick, idx) => (
                <g key={idx}>
                  <line
                    x1={graphMeta.padLeft}
                    y1={tick.y}
                    x2={graphMeta.width - graphMeta.padRight}
                    y2={tick.y}
                    stroke="#e5e7eb"
                    strokeWidth="1"
                    strokeDasharray={idx === 2 ? "none" : "4 4"}
                  />
                  <text
                    x={graphMeta.padLeft - 8}
                    y={tick.y + 3.5}
                    textAnchor="end"
                    className="fill-gray-400 text-[10px] font-semibold"
                  >
                    {tick.label}
                  </text>
                </g>
              ))}

              {graphMeta.areaPath && (
                <path
                  d={graphMeta.areaPath}
                  fill="url(#proOrderAreaGradient)"
                />
              )}

              {graphMeta.linePath && (
                <path
                  d={graphMeta.linePath}
                  fill="none"
                  stroke="#ea580c"
                  strokeWidth="3"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              )}

              {graphMeta.points.map((pt, idx) => {
                const isActive =
                  activeIdx === idx ||
                  (activeIdx === null && idx === graphMeta.points.length - 1);

                return (
                  <g
                    key={`${pt.label}_${idx}`}
                    onMouseEnter={() => setActiveIdx(idx)}
                    onMouseLeave={() => setActiveIdx(null)}
                    className="cursor-pointer"
                  >
                    {isActive && (
                      <line
                        x1={pt.x}
                        y1={pt.y}
                        x2={pt.x}
                        y2={graphMeta.baselineY}
                        stroke="#f97316"
                        strokeWidth="1.5"
                        strokeDasharray="3 3"
                        opacity="0.65"
                      />
                    )}
                    <circle
                      cx={pt.x}
                      cy={pt.y}
                      r={isActive ? 9 : 5}
                      fill="#f97316"
                      opacity={isActive ? 0.18 : 0}
                    />
                    <circle
                      cx={pt.x}
                      cy={pt.y}
                      r={isActive ? 5.5 : 4}
                      fill="#ffffff"
                      stroke="#ea580c"
                      strokeWidth={isActive ? 3 : 2.2}
                    />
                    <circle
                      cx={pt.x}
                      cy={pt.y}
                      r="14"
                      fill="transparent"
                    />
                    <text
                      x={pt.x}
                      y={graphMeta.height - 7}
                      textAnchor="middle"
                      className={`text-[11px] ${
                        isActive
                          ? "fill-orange-600 font-extrabold"
                          : "fill-gray-500 font-semibold"
                      }`}
                    >
                      {pt.label}
                    </text>
                  </g>
                );
              })}
            </svg>
          </div>
        </div>

        {/* Category Stock Summary */}
        <div className="bg-white rounded-xl border border-gray-200 p-4 sm:p-5 shadow-sm flex flex-col justify-between">
          <div>
            <h2 className="text-base sm:text-lg font-extrabold text-gray-900">
              Category Distribution
            </h2>
            <p className="text-xs text-gray-500 mb-4">
              Products count by category
            </p>

            <div className="space-y-3">
              {categoryBreakdown.map(({ category, count }) => {
                const widthPct =
                  products.length > 0
                    ? Math.max(10, Math.round((count / products.length) * 100))
                    : 0;
                return (
                  <div key={category} className="space-y-1">
                    <div className="flex items-center justify-between text-xs font-bold">
                      <span className="text-gray-800 truncate">{category}</span>
                      <span className="text-gray-500">{count}</span>
                    </div>
                    <div className="w-full h-2 bg-gray-100 rounded-full overflow-hidden">
                      <div
                        style={{ width: `${widthPct}%` }}
                        className="h-full bg-orange-500 rounded-full"
                      />
                    </div>
                  </div>
                );
              })}

              {categoryBreakdown.length === 0 && (
                <p className="text-xs text-gray-500 py-6 text-center">
                  Koi product data nahi mila.
                </p>
              )}
            </div>
          </div>

          <Link
            to="/admin/products"
            className="mt-5 inline-flex items-center justify-between text-xs font-extrabold text-orange-600 hover:text-orange-700 pt-3 border-t border-gray-100"
          >
            <span>Manage Full Inventory</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      </div>

      {/* 5 Recent Orders */}
      <div className="bg-white rounded-xl border border-gray-200 p-4 sm:p-5 shadow-sm">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h2 className="text-base sm:text-lg font-extrabold text-gray-900">
              Recent Orders (Top 5)
            </h2>
            <p className="text-xs text-gray-500">
              Latest customer orders at a glance
            </p>
          </div>
          <Link
            to="/admin/orders"
            className="inline-flex items-center gap-1 text-xs sm:text-sm font-bold text-orange-600 hover:text-orange-700"
          >
            View All <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        {recentOrders.length === 0 ? (
          <p className="py-8 text-center text-sm text-gray-500">
            Abhi tak koi order place nahi hua hai.
          </p>
        ) : (
          <div className="divide-y divide-gray-100">
            {recentOrders.map((ord, idx) => {
              const ordId = ord.id || ord._id || `ord_${idx + 1}`;
              const custName =
                ord.customer?.name || ord.customerName || "Store Customer";
              const amount = getOrderAmount(ord);
              const status = ord.status || "Pending";
              const itemsCount = Array.isArray(ord.items) ? ord.items.length : 1;

              return (
                <div
                  key={ordId}
                  className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                >
                  <div>
                    <p className="text-sm font-extrabold text-gray-900">
                      Order #{ordId}{" "}
                      <span className="font-semibold text-gray-600">
                        &bull; {custName}
                      </span>
                    </p>
                    <p className="text-xs text-gray-500">
                      {itemsCount} {itemsCount === 1 ? "item" : "items"} &bull;{" "}
                      {getOrderDateLabel(ord, idx)}
                    </p>
                  </div>

                  <div className="flex items-center justify-between sm:justify-end gap-3">
                    <span
                      className={`text-[11px] font-bold px-2.5 py-1 rounded-full border ${getStatusBadgeClass(
                        status
                      )}`}
                    >
                      {status}
                    </span>
                    <span className="text-sm font-black text-gray-900 min-w-[76px] text-right">
                      ₹{amount.toLocaleString("en-IN")}
                    </span>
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

export default Dashboard;