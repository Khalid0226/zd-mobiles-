import mongoose from "mongoose";

const variantSchema = new mongoose.Schema(
  {
    label: { type: String, required: true, trim: true },
    priceDelta: { type: Number, default: 0 },
    stock: { type: Number, default: 0, min: 0 },
    inStock: { type: Boolean, default: true },
  },
  { _id: false }
);

const productSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true },
    brand: { type: String, default: "ZD Store", trim: true },
    category: { type: String, default: "Smartphones", trim: true },
    price: { type: Number, required: true, min: 0 },
    mrp: { type: Number, default: 0, min: 0 },
    stock: { type: Number, default: 10, min: 0 },
    image: { type: String, required: true, trim: true },
    images: { type: [String], default: [] },
    badge: { type: String, default: "HOT DEAL", trim: true },
    color: { type: String, default: "Standard", trim: true },
    colors: { type: [String], default: [] },
    colorImages: {
      type: Map,
      of: String,
      default: {},
    },
    variants: { type: [variantSchema], default: [] },
    storage: { type: String, default: "Standard", trim: true },
    connectivity: { type: String, default: "Standard", trim: true },
    warranty: {
      type: String,
      default: "Brand / Store Warranty Applicable",
      trim: true,
    },
    inTheBox: {
      type: String,
      default: "1 Main Unit, Accessories & GST Invoice",
      trim: true,
    },
    description: { type: String, default: "", trim: true },
    highlights: { type: [String], default: [] },
    specs: {
      type: mongoose.Schema.Types.Mixed,
      default: {},
    },
    rating: { type: Number, default: 4.5 },
    reviews: { type: Number, default: 12 },
  },
  { timestamps: true }
);

export default mongoose.model("Product", productSchema);