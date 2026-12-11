import mongoose from "mongoose";

const isSafeMediaValue = (val = "") => {
  const clean = String(val || "").trim();
  if (!clean) return true;
  if (/^javascript:/i.test(clean) || /^data:text\/html/i.test(clean)) {
    return false;
  }
  return (
    /^https?:\/\//i.test(clean) ||
    /^data:image\/(png|jpe?g|webp|gif);base64,/i.test(clean) ||
    clean.startsWith("/")
  );
};

const orderItemSchema = new mongoose.Schema(
  {
    productId: {
      type: String,
      required: true,
      trim: true,
    },
    title: {
      type: String,
      required: true,
      trim: true,
    },
    brand: {
      type: String,
      default: "ZD Mobile",
      trim: true,
    },
    variant: {
      type: String,
      default: "",
      trim: true,
    },
    color: {
      type: String,
      default: "",
      trim: true,
    },
    image: {
      type: String,
      default: "",
      validate: {
        validator: isSafeMediaValue,
        message: "Unsafe image URL is not allowed",
      },
    },
    qty: {
      type: Number,
      required: true,
      min: 1,
      default: 1,
    },
    price: {
      type: Number,
      required: true,
      min: 0,
    },
    mrp: {
      type: Number,
      default: 0,
      min: 0,
    },
    lineTotal: {
      type: Number,
      required: true,
      min: 0,
      default: 0,
    },
  },
  { _id: false }
);

const orderSchema = new mongoose.Schema(
  {
    orderNumber: {
      type: String,
      required: true,
      unique: true,
      trim: true,
    },
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
      index: true,
    },
    customerName: {
      type: String,
      required: [true, "Customer name is required"],
      trim: true,
    },
    customerPhone: {
      type: String,
      required: [true, "Customer phone is required"],
      trim: true,
      index: true,
    },
    customerEmail: {
      type: String,
      default: "",
      trim: true,
      lowercase: true,
    },
    fulfillmentMode: {
      type: String,
      enum: ["pickup", "delivery"],
      default: "pickup",
    },
    pickupBranch: {
      type: String,
      default: "",
      trim: true,
    },
    pickupBranchLabel: {
      type: String,
      default: "",
      trim: true,
    },
    pickupSlot: {
      type: String,
      default: "",
      trim: true,
    },
    pincode: {
      type: String,
      default: "380021",
      trim: true,
    },
    deliveryPlace: {
      type: String,
      default: "",
      trim: true,
    },
    deliveryZone: {
      type: String,
      default: "",
      trim: true,
    },
    estimatedDelivery: {
      type: String,
      default: "",
      trim: true,
    },
    address: {
      type: String,
      required: [true, "Address or pickup store is required"],
      trim: true,
    },
    orderNote: {
      type: String,
      default: "",
      trim: true,
    },
    paymentMethod: {
      type: String,
      default: "UPI (GPay / PhonePe / Paytm)",
      trim: true,
    },
    upiId: {
      type: String,
      default: "",
      trim: true,
    },
    items: {
      type: [orderItemSchema],
      validate: [
        (arr) => Array.isArray(arr) && arr.length > 0,
        "Order must contain at least one item",
      ],
    },
    totalItems: {
      type: Number,
      default: 1,
      min: 0,
    },
    mrpTotal: {
      type: Number,
      default: 0,
      min: 0,
    },
    itemDiscount: {
      type: Number,
      default: 0,
      min: 0,
    },
    subtotal: {
      type: Number,
      default: 0,
      min: 0,
    },
    couponCode: {
      type: String,
      default: "",
      trim: true,
    },
    couponDiscount: {
      type: Number,
      default: 0,
      min: 0,
    },
    totalSavings: {
      type: Number,
      default: 0,
      min: 0,
    },
    deliveryFee: {
      type: Number,
      default: 0,
      min: 0,
    },
    totalAmount: {
      type: Number,
      required: true,
      min: 0,
    },
    status: {
      type: String,
      enum: [
        "Pending",
        "Confirmed",
        "Shipped",
        "Out for Delivery",
        "Ready for Pickup",
        "Delivered",
        "Cancelled",
      ],
      default: "Confirmed",
      index: true,
    },
    trackingNumber: {
      type: String,
      default: "",
      trim: true,
    },
    courierPartner: {
      type: String,
      default: "",
      trim: true,
    },
    cancelReason: {
      type: String,
      default: "",
      trim: true,
      maxlength: 300,
    },
    cancelledAt: {
      type: Date,
      default: null,
    },
  },
  { timestamps: true }
);

orderSchema.index({ createdAt: -1 });

export default mongoose.model("Order", orderSchema);