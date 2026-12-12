import React, { useState, useEffect, useMemo, useCallback } from "react";
import { Link, useNavigate, useParams, useLocation } from "react-router-dom";
import {
  ArrowLeft,
  Plus,
  Save,
  Upload,
  X,
  AlertCircle,
  Image as ImageIcon,
  Trash2,
} from "lucide-react";
import api from "../../../api/axios";

const ADMIN_PRODUCTS_CACHE_KEY = "zd_admin_products_cache_v1";
const emptyImages = ["", "", "", "", "", ""];

const createEmptyVariant = (defaultStock = "10") => ({
  label: "",
  priceDelta: "0",
  stock: String(defaultStock ?? "10"),
});

const createEmptyRamRomOption = (
  basePrice = "",
  baseMrp = "",
  defaultStock = "10"
) => ({
  ram: "",
  rom: "",
  price: String(basePrice ?? ""),
  mrp: String(baseMrp ?? ""),
  stock: String(defaultStock ?? "10"),
  image: "",
});

const createEmptyColorOption = (
  colorName = "",
  basePrice = "",
  baseMrp = "",
  defaultStock = "10",
  image = ""
) => ({
  name: colorName,
  hex: "",
  stock: String(defaultStock ?? "10"),
  image: image || "",
  ramRomOptions: [
    createEmptyRamRomOption(basePrice, baseMrp, defaultStock),
  ],
});

const parseStrictInt = (val, fallback = 0) => {
  if (typeof val === "number") {
    return Number.isFinite(val) ? Math.max(0, Math.floor(val)) : fallback;
  }
  if (val === undefined || val === null || String(val).trim() === "") {
    return fallback;
  }
  const num = Number(String(val).trim());
  return Number.isFinite(num) ? Math.max(0, Math.floor(num)) : fallback;
};

const buildUniqueColorList = (
  primaryColor = "",
  colorsText = "",
  colorOptions = []
) => {
  const seen = new Set();
  const result = [];

  const pushColor = (raw) => {
    const clean = String(raw || "").trim();
    if (!clean) return;
    const key = clean.toLowerCase();
    if (seen.has(key)) return;
    seen.add(key);
    result.push(clean);
  };

  pushColor(primaryColor);
  String(colorsText || "")
    .split(",")
    .forEach(pushColor);

  if (Array.isArray(colorOptions)) {
    colorOptions.forEach((c) => pushColor(c?.name));
  }

  return result;
};

const initialFormState = {
  title: "",
  model: "",
  brand: "",
  category: "Smartphones",
  price: "",
  mrp: "",
  stock: "10",
  badge: "HOT DEAL",
  color: "",
  colorsText: "",
  colorImages: {},
  colorOptions: [],
  storage: "",
  connectivity: "",
  processor: "",
  batteryMah: "",
  camera: "",
  displayPixel: "",
  warranty: "Brand / Store Warranty Applicable",
  inTheBox: "1 Main Unit, Accessories & GST Invoice",
  description: "",
  highlightsText: "",
  variants: [createEmptyVariant("10")],
  images: [...emptyImages],
};

const extractInitialImages = (found) => {
  const rawList = [];
  if (Array.isArray(found?.images)) {
    found.images.forEach((img) => {
      const src = typeof img === "string" ? img : img?.url || img?.src || "";
      if (src.trim()) rawList.push(src.trim());
    });
  }
  if (typeof found?.image === "string" && found.image.trim()) {
    const mainImg = found.image.trim();
    if (!rawList.includes(mainImg)) {
      rawList.unshift(mainImg);
    }
  }
  const uniqueList = [...new Set(rawList)];
  return Array.from({ length: 6 }, (_, idx) => uniqueList[idx] || "");
};

const extractInitialVariants = (found, basePriceNum = 0, baseStockNum = 10) => {
  if (Array.isArray(found?.variants) && found.variants.length > 0) {
    return found.variants
      .map((v) => {
        if (!v) return null;
        if (typeof v === "string") {
          return {
            label: v.trim(),
            priceDelta: "0",
            stock: String(baseStockNum),
          };
        }
        const label = String(v.label || v.name || "").trim();
        const delta =
          v.priceDelta !== undefined && v.priceDelta !== ""
            ? Number(v.priceDelta) || 0
            : v.price !== undefined && v.price !== ""
            ? (Number(v.price) || 0) - basePriceNum
            : 0;
        const vStock =
          v.stock !== undefined &&
          v.stock !== null &&
          String(v.stock).trim() !== ""
            ? parseStrictInt(v.stock, baseStockNum)
            : v.inStock === false
            ? 0
            : baseStockNum;
        return {
          label,
          priceDelta: String(delta),
          stock: String(vStock),
        };
      })
      .filter((v) => v && v.label);
  }
  return [createEmptyVariant(String(baseStockNum))];
};

const normalizeColorImages = (rawColorImages) => {
  if (!rawColorImages) return {};
  if (rawColorImages instanceof Map) {
    return Object.fromEntries(rawColorImages.entries());
  }
  if (typeof rawColorImages === "object") {
    return { ...rawColorImages };
  }
  return {};
};

const extractInitialColorOptions = (
  found,
  colorsList = [],
  colorImagesMap = {},
  basePrice = "",
  baseMrp = "",
  baseStock = 10
) => {
  if (Array.isArray(found?.colorOptions) && found.colorOptions.length > 0) {
    return found.colorOptions
      .map((col) => {
        if (!col || typeof col !== "object") return null;
        const name = String(col.name || col.color || col.label || "").trim();
        if (!name) return null;

        const colStock = parseStrictInt(col.stock, baseStock);
        const colImg = String(col.image || colorImagesMap[name] || "").trim();
        const rawRamRom = Array.isArray(col.ramRomOptions)
          ? col.ramRomOptions
          : Array.isArray(col.variants)
          ? col.variants
          : [];

        const ramRomOptions =
          rawRamRom.length > 0
            ? rawRamRom
                .map((opt) => {
                  if (!opt || typeof opt !== "object") return null;
                  const label = String(opt.label || "").trim();
                  const splitParts = label
                    .split("+")
                    .map((s) => s.trim())
                    .filter(Boolean);
                  const ram = String(opt.ram || splitParts[0] || "").trim();
                  const rom = String(
                    opt.rom || opt.storage || splitParts[1] || ""
                  ).trim();
                  const optPrice =
                    opt.price !== undefined &&
                    opt.price !== null &&
                    String(opt.price).trim() !== ""
                      ? String(opt.price)
                      : String(
                          (Number(basePrice) || 0) +
                            (Number(opt.priceDelta) || 0)
                        );
                  const optMrp =
                    opt.mrp !== undefined &&
                    opt.mrp !== null &&
                    String(opt.mrp).trim() !== ""
                      ? String(opt.mrp)
                      : String(baseMrp);
                  const optStock = parseStrictInt(opt.stock, colStock);

                  return {
                    ram,
                    rom,
                    price: optPrice,
                    mrp: optMrp,
                    stock: String(optStock),
                    image: String(opt.image || "").trim(),
                  };
                })
                .filter(Boolean)
            : [
                createEmptyRamRomOption(
                  basePrice,
                  baseMrp,
                  String(colStock)
                ),
              ];

        return {
          name,
          hex: String(col.hex || "").trim(),
          stock: String(colStock),
          image: colImg,
          ramRomOptions,
        };
      })
      .filter(Boolean);
  }

  return colorsList.map((cName) =>
    createEmptyColorOption(
      cName,
      basePrice,
      baseMrp,
      String(baseStock),
      colorImagesMap[cName] || ""
    )
  );
};

const mapProductToFormState = (found) => {
  const existingPrice = Number(found.price ?? found.sellingPrice ?? 0) || 0;
  const existingMrp = Number(found.mrp ?? found.originalPrice ?? "") || "";
  const existingStock = parseStrictInt(found.stock, 10);
  const colorImagesMap = normalizeColorImages(found.colorImages);

  const colorsFromOptions = Array.isArray(found.colorOptions)
    ? found.colorOptions
        .map((c) => String(c?.name || c?.color || "").trim())
        .filter(Boolean)
    : [];

  const colorsList = Array.from(
    new Set(
      [
        ...(Array.isArray(found.colors)
          ? found.colors.map((c) => String(c).trim()).filter(Boolean)
          : []),
        ...colorsFromOptions,
        ...(found.color || found.variant
          ? [String(found.color || found.variant).trim()]
          : []),
      ].filter(Boolean)
    )
  );

  const specsObj =
    found.specs && typeof found.specs === "object" ? found.specs : {};

  return {
    title: found.title || found.name || "",
    model: found.model || specsObj.model || "",
    brand: found.brand || "",
    category: found.category || "Smartphones",
    price: String(found.price ?? found.sellingPrice ?? ""),
    mrp: existingMrp ? String(existingMrp) : "",
    stock: String(existingStock),
    badge: found.badge || "HOT DEAL",
    color: found.color || colorsList[0] || "",
    colorsText: colorsList.join(", "),
    colorImages: colorImagesMap,
    colorOptions: extractInitialColorOptions(
      found,
      colorsList,
      colorImagesMap,
      String(found.price ?? found.sellingPrice ?? ""),
      existingMrp ? String(existingMrp) : "",
      existingStock
    ),
    storage: found.storage || found.ram || "",
    connectivity: found.connectivity || found.wattage || found.battery || "",
    processor: found.processor || specsObj.processor || "",
    batteryMah:
      found.batteryMah !== undefined &&
      found.batteryMah !== null &&
      Number(found.batteryMah) > 0
        ? String(found.batteryMah)
        : specsObj.batteryMah
        ? String(specsObj.batteryMah)
        : "",
    camera: found.camera || specsObj.camera || "",
    displayPixel:
      found.displayPixel ||
      specsObj.displayPixel ||
      specsObj.pixel ||
      specsObj.resolution ||
      "",
    warranty: found.warranty || "Brand / Store Warranty Applicable",
    inTheBox: found.inTheBox || "1 Main Unit, Accessories & GST Invoice",
    description: found.description || found.desc || "",
    highlightsText: Array.isArray(found.highlights)
      ? found.highlights.join("\n")
      : Array.isArray(found.features)
      ? found.features.join("\n")
      : "",
    variants: extractInitialVariants(found, existingPrice, existingStock),
    images: extractInitialImages(found),
  };
};

const findProductInCache = (targetId) => {
  if (!targetId) return null;
  try {
    const raw = sessionStorage.getItem(ADMIN_PRODUCTS_CACHE_KEY);
    if (!raw) return null;
    const list = JSON.parse(raw);
    if (!Array.isArray(list)) return null;
    return (
      list.find(
        (item, idx) => String(item?._id || item?.id || idx) === targetId
      ) || null
    );
  } catch {
    return null;
  }
};

const updateProductInCache = (savedProduct, targetId = "") => {
  if (!savedProduct) return;
  try {
    const raw = sessionStorage.getItem(ADMIN_PRODUCTS_CACHE_KEY);
    if (!raw) return;
    const list = JSON.parse(raw);
    if (!Array.isArray(list)) return;
    const savedId = String(savedProduct?._id || savedProduct?.id || targetId);
    const exists = list.some(
      (item, idx) =>
        String(item?._id || item?.id || idx) === savedId ||
        (targetId && String(item?._id || item?.id || idx) === targetId)
    );
    const nextList = exists
      ? list.map((item, idx) => {
          const itemKey = String(item?._id || item?.id || idx);
          return itemKey === savedId || (targetId && itemKey === targetId)
            ? { ...item, ...savedProduct }
            : item;
        })
      : [savedProduct, ...list];
    sessionStorage.setItem(ADMIN_PRODUCTS_CACHE_KEY, JSON.stringify(nextList));
  } catch {
    // Ignore cache write errors
  }
};

const AddProduct = () => {
  const { id } = useParams();
  const location = useLocation();
  const navigate = useNavigate();
  const isEditMode = Boolean(id);

  const decodedId = useMemo(
    () => (id ? decodeURIComponent(id) : ""),
    [id]
  );

  const initialEditProduct = useMemo(() => {
    if (!isEditMode) return null;
    const stateProd = location.state?.product;
    if (
      stateProd &&
      (!decodedId ||
        String(stateProd?._id || stateProd?.id || "") === decodedId)
    ) {
      return stateProd;
    }
    return findProductInCache(decodedId);
  }, [isEditMode, location.state, decodedId]);

  const [loadingProduct, setLoadingProduct] = useState(
    Boolean(isEditMode && !initialEditProduct)
  );
  const [submitting, setSubmitting] = useState(false);
  const [notFound, setNotFound] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [formData, setFormData] = useState(() =>
    initialEditProduct
      ? mapProductToFormState(initialEditProduct)
      : {
          ...initialFormState,
          colorOptions: [],
          variants: [createEmptyVariant("10")],
          images: [...emptyImages],
        }
  );

  useEffect(() => {
    let active = true;
    setErrorMsg("");

    if (!isEditMode) {
      setNotFound(false);
      setLoadingProduct(false);
      setFormData({
        ...initialFormState,
        colorOptions: [],
        variants: [createEmptyVariant("10")],
        images: [...emptyImages],
      });
      return () => {
        active = false;
      };
    }

    const cachedOrState = initialEditProduct;
    if (cachedOrState) {
      setNotFound(false);
      setLoadingProduct(false);
      setFormData(mapProductToFormState(cachedOrState));
    } else {
      setLoadingProduct(true);
    }

    const loadProductForEdit = async () => {
      try {
        let found = null;

        try {
          const { data } = await api.get(`/products/${decodedId}`);
          found = data?.product || data?.data || data || null;
          if (
            found &&
            !found._id &&
            !found.id &&
            !found.title &&
            !found.name
          ) {
            found = null;
          }
        } catch {
          const { data } = await api.get("/admin/products");
          const list = Array.isArray(data?.products)
            ? data.products
            : Array.isArray(data)
            ? data
            : [];
          found =
            list.find(
              (item, idx) => String(item?._id || item?.id || idx) === decodedId
            ) || null;
        }

        if (!active) return;

        if (!found) {
          if (!cachedOrState) {
            setNotFound(true);
          }
          return;
        }

        setNotFound(false);
        setFormData(mapProductToFormState(found));
        updateProductInCache(found, decodedId);
      } catch (err) {
        if (!active) return;
        const status = err?.response?.status;
        if (status === 404 && !cachedOrState) {
          setNotFound(true);
        } else if (!cachedOrState) {
          setErrorMsg(
            err?.response?.data?.message ||
              "Product detail load nahi ho payi. Kripya session check karein."
          );
        }
      } finally {
        if (active) {
          setLoadingProduct(false);
        }
      }
    };

    loadProductForEdit();

    return () => {
      active = false;
    };
  }, [decodedId, isEditMode, initialEditProduct]);

  const syncColorCardsFromFields = useCallback(
    (primaryVal, colorsTextVal, { pruneRemoved = false } = {}) => {
      setFormData((prev) => {
        const fromInputs = buildUniqueColorList(primaryVal, colorsTextVal, []);
        const existingByName = new Map(
          (Array.isArray(prev.colorOptions) ? prev.colorOptions : []).map(
            (c) => [String(c?.name || "").trim().toLowerCase(), c]
          )
        );

        const targetNames = pruneRemoved
          ? fromInputs
          : buildUniqueColorList(primaryVal, colorsTextVal, prev.colorOptions);

        const nextOptions = targetNames.map((cName) => {
          const key = cName.toLowerCase();
          const existing = existingByName.get(key);
          const mappedImg = String(prev.colorImages?.[cName] || "").trim();
          if (existing) {
            return {
              ...existing,
              name: cName,
              image: existing.image || mappedImg,
            };
          }
          return createEmptyColorOption(
            cName,
            prev.price,
            prev.mrp,
            prev.stock || "10",
            mappedImg
          );
        });

        return {
          ...prev,
          color: primaryVal,
          colorsText: colorsTextVal,
          colorOptions: nextOptions,
        };
      });
    },
    []
  );

  const handleChange = (e) => {
    const { name, value } = e.target;
    if (errorMsg) setErrorMsg("");

    if (name === "color") {
      setFormData((prev) => ({ ...prev, color: value }));
      return;
    }

    if (name === "colorsText") {
      const prevCommaCount = (
        String(formData.colorsText || "").match(/,/g) || []
      ).length;
      const nextCommaCount = (String(value || "").match(/,/g) || []).length;

      setFormData((prev) => ({ ...prev, colorsText: value }));

      if (nextCommaCount > prevCommaCount) {
        syncColorCardsFromFields(formData.color, value, {
          pruneRemoved: false,
        });
      }
      return;
    }

    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleRemoveColorOption = (colorName) => {
    if (errorMsg) setErrorMsg("");
    const targetKey = String(colorName || "").trim().toLowerCase();

    setFormData((prev) => {
      const nextColorOptions = (prev.colorOptions || []).filter(
        (col) => String(col?.name || "").trim().toLowerCase() !== targetKey
      );

      const nextColorImages = { ...(prev.colorImages || {}) };
      Object.keys(nextColorImages).forEach((key) => {
        if (String(key).trim().toLowerCase() === targetKey) {
          delete nextColorImages[key];
        }
      });

      const isPrimaryRemoved =
        String(prev.color || "").trim().toLowerCase() === targetKey;
      const remainingList = String(prev.colorsText || "")
        .split(",")
        .map((c) => c.trim())
        .filter((c) => c && c.toLowerCase() !== targetKey);

      const nextPrimaryColor = isPrimaryRemoved
        ? remainingList[0] || nextColorOptions[0]?.name || ""
        : prev.color;

      const nextColorsText = isPrimaryRemoved
        ? remainingList.slice(1).join(", ")
        : remainingList.join(", ");

      return {
        ...prev,
        color: nextPrimaryColor,
        colorsText: nextColorsText,
        colorImages: nextColorImages,
        colorOptions: nextColorOptions,
      };
    });
  };

  const handleColorImageChange = (colorName, value) => {
    if (errorMsg) setErrorMsg("");
    setFormData((prev) => ({
      ...prev,
      colorImages: {
        ...(prev.colorImages || {}),
        [colorName]: value,
      },
      colorOptions: (prev.colorOptions || []).map((col) =>
        col.name === colorName ? { ...col, image: value } : col
      ),
    }));
  };

  const handleColorFileUpload = (colorName, file) => {
    if (!file) return;
    if (errorMsg) setErrorMsg("");
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        handleColorImageChange(colorName, reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleColorOptionFieldChange = (colorName, field, value) => {
    if (errorMsg) setErrorMsg("");
    setFormData((prev) => ({
      ...prev,
      colorOptions: (prev.colorOptions || []).map((col) =>
        col.name === colorName ? { ...col, [field]: value } : col
      ),
    }));
  };

  const handleAddRamRomRow = (colorName) => {
    if (errorMsg) setErrorMsg("");
    setFormData((prev) => ({
      ...prev,
      colorOptions: (prev.colorOptions || []).map((col) =>
        col.name === colorName
          ? {
              ...col,
              ramRomOptions: [
                ...(col.ramRomOptions || []),
                createEmptyRamRomOption(
                  prev.price,
                  prev.mrp,
                  col.stock || prev.stock || "10"
                ),
              ],
            }
          : col
      ),
    }));
  };

  const handleRemoveRamRomRow = (colorName, optIdx) => {
    if (errorMsg) setErrorMsg("");
    setFormData((prev) => ({
      ...prev,
      colorOptions: (prev.colorOptions || []).map((col) => {
        if (col.name !== colorName) return col;
        const currentList = col.ramRomOptions || [];
        if (currentList.length <= 1) {
          return {
            ...col,
            ramRomOptions: [
              createEmptyRamRomOption(
                prev.price,
                prev.mrp,
                col.stock || prev.stock || "10"
              ),
            ],
          };
        }
        return {
          ...col,
          ramRomOptions: currentList.filter((_, i) => i !== optIdx),
        };
      }),
    }));
  };

  const handleRamRomFieldChange = (colorName, optIdx, field, value) => {
    if (errorMsg) setErrorMsg("");
    setFormData((prev) => ({
      ...prev,
      colorOptions: (prev.colorOptions || []).map((col) => {
        if (col.name !== colorName) return col;
        const nextList = (col.ramRomOptions || []).map((opt, i) =>
          i === optIdx ? { ...opt, [field]: value } : opt
        );
        const sumStock = nextList.reduce(
          (acc, row) => acc + parseStrictInt(row.stock, 0),
          0
        );
        return {
          ...col,
          stock: String(sumStock),
          ramRomOptions: nextList,
        };
      }),
    }));
  };

  const handleVariantChange = (idx, field, value) => {
    if (errorMsg) setErrorMsg("");
    setFormData((prev) => {
      const nextVariants = prev.variants.map((v, i) =>
        i === idx ? { ...v, [field]: value } : v
      );
      return { ...prev, variants: nextVariants };
    });
  };

  const handleAddVariantRow = () => {
    setFormData((prev) => ({
      ...prev,
      variants: [...prev.variants, createEmptyVariant(prev.stock || "10")],
    }));
  };

  const handleRemoveVariantRow = (idx) => {
    setFormData((prev) => {
      if (prev.variants.length <= 1) {
        return {
          ...prev,
          variants: [createEmptyVariant(prev.stock || "10")],
        };
      }
      return {
        ...prev,
        variants: prev.variants.filter((_, i) => i !== idx),
      };
    });
  };

  const handleImageUrlChange = (idx, value) => {
    if (errorMsg) setErrorMsg("");
    setFormData((prev) => {
      const nextImages = [...prev.images];
      nextImages[idx] = value;
      return { ...prev, images: nextImages };
    });
  };

  const handleImageFileUpload = (idx, file) => {
    if (!file) return;
    if (errorMsg) setErrorMsg("");

    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        handleImageUrlChange(idx, reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleClearImage = (idx) => {
    handleImageUrlChange(idx, "");
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (submitting) return;

    const cleanTitle = formData.title.trim();
    const cleanModel = formData.model.trim();
    const trimmedImages = formData.images.map((img) => img.trim());
    const requiredThree = trimmedImages.slice(0, 3);

    if (!cleanTitle || formData.price === "") {
      setErrorMsg("Product Title aur Price bharna zaroori hai.");
      return;
    }

    if (requiredThree.some((img) => !img)) {
      setErrorMsg("Pehli 3 images (Image 1, Image 2, Image 3) zaroori hain.");
      return;
    }

    const activeGallery = trimmedImages.filter(Boolean);
    const priceNum = Math.max(0, Number(formData.price) || 0);
    const mrpNum = Math.max(priceNum, Number(formData.mrp) || priceNum);
    const stockNum = parseStrictInt(formData.stock, 0);

    const parsedColors = buildUniqueColorList(
      formData.color,
      formData.colorsText,
      formData.colorOptions
    );
    const primaryColor = parsedColors[0] || formData.color.trim() || "Standard";

    const cleanColorImages = {};
    parsedColors.forEach((cName, idx) => {
      const mapped = String(formData.colorImages?.[cName] || "").trim();
      if (mapped) {
        cleanColorImages[cName] = mapped;
      } else if (idx === 0 && activeGallery[0]) {
        cleanColorImages[cName] = activeGallery[0];
      }
    });

    const parsedColorOptions = (formData.colorOptions || [])
      .map((col) => {
        const name = String(col?.name || "").trim();
        if (!name) return null;
        const colImage =
          String(col?.image || cleanColorImages[name] || "").trim();

        const ramRomList = (col?.ramRomOptions || [])
          .map((opt) => {
            const ram = String(opt?.ram || "").trim();
            const rom = String(opt?.rom || "").trim();
            const label = [ram, rom].filter(Boolean).join(" + ");
            if (!label) return null;
            const optPrice = Math.max(
              0,
              Number(opt?.price !== "" ? opt.price : priceNum) || priceNum
            );
            const optMrp = Math.max(
              optPrice,
              Number(opt?.mrp !== "" ? opt.mrp : mrpNum) || mrpNum
            );
            const optStock = parseStrictInt(opt?.stock, 0);

            return {
              ram,
              rom,
              label,
              price: optPrice,
              mrp: optMrp,
              priceDelta: optPrice - priceNum,
              stock: optStock,
              inStock: optStock > 0,
              image: String(opt?.image || colImage || "").trim(),
            };
          })
          .filter(Boolean);

        const colStock =
          ramRomList.length > 0
            ? ramRomList.reduce((s, r) => s + r.stock, 0)
            : parseStrictInt(col?.stock, stockNum);

        return {
          name,
          hex: String(col?.hex || "").trim(),
          stock: colStock,
          image: colImage,
          ramRomOptions: ramRomList,
        };
      })
      .filter(Boolean);

    const parsedVariants = formData.variants
      .map((v) => {
        const label = String(v.label || "").trim();
        if (!label) return null;
        const vStock =
          v.stock !== undefined &&
          v.stock !== null &&
          String(v.stock).trim() !== ""
            ? parseStrictInt(v.stock, stockNum)
            : stockNum;
        return {
          label,
          priceDelta: Number(v.priceDelta) || 0,
          stock: vStock,
          inStock: vStock > 0,
        };
      })
      .filter(Boolean);

    const totalStockFromColors = parsedColorOptions.reduce(
      (sum, c) => sum + parseStrictInt(c.stock, 0),
      0
    );
    const finalStockNum =
      parsedColorOptions.length > 0 && totalStockFromColors > 0
        ? totalStockFromColors
        : stockNum;

    const processor = formData.processor.trim();
    const batteryMahNum = parseStrictInt(formData.batteryMah, 0);
    const camera = formData.camera.trim();
    const displayPixel = formData.displayPixel.trim();

    const highlights = formData.highlightsText
      .split(/\n+/)
      .map((line) => line.trim())
      .filter(Boolean);

    const specs = {
      ...(cleanModel && { model: cleanModel }),
      ...(processor && { processor }),
      ...(batteryMahNum > 0 && { batteryMah: batteryMahNum }),
      ...(camera && { camera }),
      ...(displayPixel && { displayPixel }),
      ...(primaryColor && { colorVariant: primaryColor }),
      ...(parsedColors.length > 0 && {
        availableColors: parsedColors.join(", "),
      }),
      ...(parsedVariants.length > 0 && {
        variantsList: parsedVariants
          .map(
            (v) =>
              `${v.label}${
                v.priceDelta !== 0
                  ? ` (${
                      v.priceDelta > 0
                        ? `+₹${v.priceDelta}`
                        : `-₹${Math.abs(v.priceDelta)}`
                    })`
                  : ""
              } [Stock: ${v.stock}]`
          )
          .join(" | "),
      }),
      ...(formData.storage.trim() && { ramStorage: formData.storage.trim() }),
      ...(formData.connectivity.trim() && {
        connectivityPower: formData.connectivity.trim(),
      }),
      ...(formData.warranty.trim() && { warranty: formData.warranty.trim() }),
      ...(formData.inTheBox.trim() && { inTheBox: formData.inTheBox.trim() }),
    };

    const payload = {
      title: cleanTitle,
      model: cleanModel,
      brand: formData.brand.trim() || "ZD Store",
      category: formData.category,
      price: priceNum,
      mrp: mrpNum,
      stock: finalStockNum,
      image: activeGallery[0],
      images: activeGallery,
      badge: formData.badge.trim() || "HOT DEAL",
      color: primaryColor,
      colors: parsedColors,
      colorImages: cleanColorImages,
      colorOptions: parsedColorOptions,
      variants: parsedVariants,
      storage: formData.storage.trim() || "Standard",
      connectivity: formData.connectivity.trim() || "Standard",
      processor,
      batteryMah: batteryMahNum,
      camera,
      displayPixel,
      warranty: formData.warranty.trim() || "Brand / Store Warranty Applicable",
      inTheBox:
        formData.inTheBox.trim() || "1 Main Unit, Accessories & GST Invoice",
      description: formData.description.trim(),
      highlights,
      specs,
    };

    setSubmitting(true);
    setErrorMsg("");

    try {
      if (isEditMode) {
        const { data } = await api.put(
          `/admin/products/${decodedId}`,
          payload
        );
        updateProductInCache(
          data?.product || { ...payload, _id: decodedId },
          decodedId
        );
      } else {
        const { data } = await api.post("/admin/products", payload);
        if (data?.product) {
          updateProductInCache(data.product);
        } else {
          sessionStorage.removeItem(ADMIN_PRODUCTS_CACHE_KEY);
        }
      }
      navigate("/admin/products", { replace: true });
    } catch (err) {
      const status = err?.response?.status;
      if (status === 401 || status === 403) {
        setErrorMsg(
          err?.response?.data?.message ||
            "Admin session invalid ya unauthorized hai. Kripya admin account se login karein."
        );
      } else {
        setErrorMsg(
          err?.response?.data?.message ||
            (isEditMode
              ? "Product update nahi ho paya. Kripya dobara try karein."
              : "Product save nahi ho paya. Kripya dobara try karein.")
        );
      }
    } finally {
      setSubmitting(false);
    }
  };

  if (isEditMode && loadingProduct) {
    return (
      <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-6 max-w-xl mx-auto">
        <p className="text-sm font-bold text-gray-600">
          Product details load ho rahi hain...
        </p>
      </div>
    );
  }

  if (isEditMode && notFound) {
    return (
      <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-6 max-w-xl mx-auto space-y-3">
        <h1 className="text-lg font-black text-gray-900">Product Not Found</h1>
        <p className="text-sm text-gray-500">
          Jo product edit karna chahte ho, woh inventory mein nahi mila.
        </p>
        <Link
          to="/admin/products"
          className="inline-flex items-center gap-1.5 text-sm font-bold text-orange-600 hover:underline"
        >
          <ArrowLeft className="w-4 h-4" /> Back to Products
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-5 max-w-4xl mx-auto">
      {/* Header Row */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <Link
            to="/admin/products"
            className="inline-flex items-center gap-1.5 text-xs font-bold text-gray-500 hover:text-orange-600 transition mb-1.5"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Back to Products
          </Link>
          <h1 className="text-xl sm:text-2xl font-black text-gray-900 tracking-tight">
            {isEditMode ? "Edit Product" : "Add New Product"}
          </h1>
          <p className="text-xs sm:text-sm text-gray-500 mt-0.5">
            {isEditMode
              ? "Product details, stock, pricing, colour-wise images, RAM/ROM variants, specs, aur gallery update karein"
              : "ZD Mobile & Accessories catalog mein naya product add karein (3 images required, 3 optional)"}
          </p>
        </div>
      </div>

      <form
        onSubmit={handleSubmit}
        className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden"
      >
        <div className="p-5 sm:p-7 space-y-8">
          {errorMsg && (
            <div className="flex items-start gap-2.5 bg-red-50 border border-red-200 text-red-700 text-xs sm:text-sm font-bold px-4 py-3 rounded-xl">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{errorMsg}</span>
            </div>
          )}

          {/* Section 1: Basic Information & Pricing */}
          <section className="space-y-4">
            <div className="flex items-center justify-between border-b border-gray-100 pb-2.5">
              <div>
                <h2 className="text-sm font-black uppercase tracking-wider text-gray-900">
                  1. Basic Information &amp; Pricing
                </h2>
                <p className="text-xs text-gray-400">
                  Title, model, brand, category, badge, stock aur pricing details
                </p>
              </div>
              <span className="text-[11px] font-bold text-orange-600 bg-orange-50 px-2.5 py-1 rounded-full">
                Required
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1.5">
                  Product Title <span className="text-red-600">*</span>
                </label>
                <input
                  type="text"
                  name="title"
                  required
                  value={formData.title}
                  onChange={handleChange}
                  placeholder="e.g. Apple iPhone 17 (256 GB)"
                  className="w-full h-10 border border-gray-300 rounded-xl px-3.5 text-sm text-gray-900 placeholder:text-gray-400 outline-none focus:border-orange-500 focus:ring-2 focus:ring-orange-500/20 transition"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1.5">
                  Model Name / Number
                </label>
                <input
                  type="text"
                  name="model"
                  value={formData.model}
                  onChange={handleChange}
                  placeholder="e.g. SM-S938B / A3290"
                  className="w-full h-10 border border-gray-300 rounded-xl px-3.5 text-sm text-gray-900 placeholder:text-gray-400 outline-none focus:border-orange-500 focus:ring-2 focus:ring-orange-500/20 transition"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1.5">
                  Brand
                </label>
                <input
                  type="text"
                  name="brand"
                  value={formData.brand}
                  onChange={handleChange}
                  placeholder="e.g. Apple / Samsung"
                  className="w-full h-10 border border-gray-300 rounded-xl px-3.5 text-sm text-gray-900 placeholder:text-gray-400 outline-none focus:border-orange-500 focus:ring-2 focus:ring-orange-500/20 transition"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1.5">
                  Category
                </label>
                <select
                  name="category"
                  value={formData.category}
                  onChange={handleChange}
                  className="w-full h-10 border border-gray-300 rounded-xl px-3.5 text-sm text-gray-900 bg-white outline-none focus:border-orange-500 focus:ring-2 focus:ring-orange-500/20 transition"
                >
                  <option value="Smartphones">Smartphones</option>
                  <option value="Covers & Cases">Covers &amp; Cases</option>
                  <option value="Chargers & Cables">Chargers &amp; Cables</option>
                  <option value="Earbuds & Audio">Earbuds &amp; Audio</option>
                  <option value="Smartwatches">Smartwatches</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1.5">
                  Badge / Tag
                </label>
                <input
                  type="text"
                  name="badge"
                  value={formData.badge}
                  onChange={handleChange}
                  placeholder="HOT DEAL / NEW"
                  className="w-full h-10 border border-gray-300 rounded-xl px-3.5 text-sm text-gray-900 placeholder:text-gray-400 outline-none focus:border-orange-500 focus:ring-2 focus:ring-orange-500/20 transition"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1.5">
                  Selling Price (₹) <span className="text-red-600">*</span>
                </label>
                <input
                  type="number"
                  name="price"
                  required
                  min="0"
                  value={formData.price}
                  onChange={handleChange}
                  placeholder="79999"
                  className="w-full h-10 border border-gray-300 rounded-xl px-3.5 text-sm font-semibold tabular-nums text-gray-900 placeholder:text-gray-400 outline-none focus:border-orange-500 focus:ring-2 focus:ring-orange-500/20 transition"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1.5">
                  M.R.P. (₹)
                </label>
                <input
                  type="number"
                  name="mrp"
                  min="0"
                  value={formData.mrp}
                  onChange={handleChange}
                  placeholder="84900"
                  className="w-full h-10 border border-gray-300 rounded-xl px-3.5 text-sm font-semibold tabular-nums text-gray-900 placeholder:text-gray-400 outline-none focus:border-orange-500 focus:ring-2 focus:ring-orange-500/20 transition"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1.5">
                  Stock Quantity
                </label>
                <input
                  type="number"
                  name="stock"
                  min="0"
                  step="1"
                  value={formData.stock}
                  onChange={handleChange}
                  placeholder="10"
                  className="w-full h-10 border border-gray-300 rounded-xl px-3.5 text-sm font-semibold tabular-nums text-gray-900 placeholder:text-gray-400 outline-none focus:border-orange-500 focus:ring-2 focus:ring-orange-500/20 transition"
                />
              </div>
            </div>
          </section>

          {/* Section 2: 6 Product Images (3 Required + 3 Optional) */}
          <section className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-gray-100 pb-2.5">
              <div>
                <h2 className="text-sm font-black uppercase tracking-wider text-gray-900">
                  2. Product Gallery (6 Slots)
                </h2>
                <p className="text-xs text-gray-400">
                  Pehli 3 images zaroori hain, baaki 3 optional hain — URL ya file upload karein
                </p>
              </div>
              <span className="text-[11px] font-bold text-gray-600 bg-gray-100 px-2.5 py-1 rounded-full">
                3 Required &bull; 3 Optional
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {formData.images.map((imgUrl, idx) => {
                const isRequired = idx < 3;
                return (
                  <div
                    key={idx}
                    className="p-3.5 rounded-xl border border-gray-200 bg-gray-50/50 hover:bg-gray-50 transition flex flex-col justify-between gap-3"
                  >
                    <div className="space-y-2.5">
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <span className="w-5 h-5 rounded-md bg-slate-900 text-white text-[11px] font-black flex items-center justify-center">
                            {idx + 1}
                          </span>
                          <label className="text-xs font-bold text-gray-800">
                            Image {idx + 1}{" "}
                            {isRequired ? (
                              <span className="text-red-600">*</span>
                            ) : (
                              <span className="text-gray-400 font-medium">
                                (Optional)
                              </span>
                            )}
                          </label>
                        </div>

                        <div className="flex items-center gap-1.5">
                          <label className="inline-flex items-center gap-1 text-[11px] font-bold text-orange-600 hover:text-orange-700 bg-orange-50 hover:bg-orange-100 px-2.5 py-1 rounded-lg transition cursor-pointer">
                            <Upload className="w-3 h-3" />
                            Upload
                            <input
                              type="file"
                              accept="image/*"
                              onChange={(e) => {
                                handleImageFileUpload(idx, e.target.files?.[0]);
                                e.target.value = "";
                              }}
                              className="hidden"
                            />
                          </label>

                          {imgUrl && (
                            <button
                              type="button"
                              onClick={() => handleClearImage(idx)}
                              className="p-1 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition cursor-pointer"
                              title="Clear image"
                              aria-label={`Clear image ${idx + 1}`}
                            >
                              <X className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </div>

                      <input
                        type="text"
                        required={isRequired}
                        value={imgUrl}
                        onChange={(e) =>
                          handleImageUrlChange(idx, e.target.value)
                        }
                        placeholder={
                          isRequired
                            ? `Required image URL ${idx + 1} (https://...)`
                            : `Optional image URL ${idx + 1} (https://...)`
                        }
                        className="w-full h-9 border border-gray-300 bg-white rounded-lg px-3 text-xs sm:text-sm text-gray-900 placeholder:text-gray-400 outline-none focus:border-orange-500 focus:ring-2 focus:ring-orange-500/20 transition"
                      />
                    </div>

                    <div className="h-24 w-full rounded-lg bg-white border border-dashed border-gray-200 overflow-hidden flex items-center justify-center p-1.5">
                      {imgUrl ? (
                        <img
                          src={imgUrl}
                          alt={`Preview ${idx + 1}`}
                          className="h-full w-full object-contain"
                        />
                      ) : (
                        <div className="flex items-center gap-1.5 text-[11px] text-gray-400 font-medium">
                          <ImageIcon className="w-3.5 h-3.5" />
                          <span>No preview yet</span>
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </section>

          {/* Section 3: Colours, Color-Wise RAM/ROM + Stock + Price/MRP, Processor, Battery, Camera & Pixel */}
          <section className="space-y-4">
            <div className="border-b border-gray-100 pb-2.5">
              <h2 className="text-sm font-black uppercase tracking-wider text-gray-900">
                3. Colours, RAM/ROM Stock &amp; Specs (Processor, Battery, Camera, Pixel)
              </h2>
              <p className="text-xs text-gray-400">
                Har colour ke andar RAM/ROM, stock, price/MRP, photo aur device specs set karein
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1.5">
                  Primary Colour / Variant
                </label>
                <input
                  type="text"
                  name="color"
                  value={formData.color}
                  onChange={handleChange}
                  onBlur={(e) =>
                    syncColorCardsFromFields(
                      e.currentTarget.value,
                      formData.colorsText,
                      { pruneRemoved: false }
                    )
                  }
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      syncColorCardsFromFields(
                        e.currentTarget.value,
                        formData.colorsText,
                        { pruneRemoved: false }
                      );
                    }
                  }}
                  placeholder="e.g. Orange"
                  className="w-full h-10 border border-gray-300 rounded-xl px-3.5 text-sm text-gray-900 placeholder:text-gray-400 outline-none focus:border-orange-500 focus:ring-2 focus:ring-orange-500/20 transition"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1.5">
                  All Colour Options{" "}
                  <span className="text-gray-400 font-medium">
                    (Comma se alag karein / Enter dabayein)
                  </span>
                </label>
                <input
                  type="text"
                  name="colorsText"
                  value={formData.colorsText}
                  onChange={handleChange}
                  onBlur={(e) =>
                    syncColorCardsFromFields(
                      formData.color,
                      e.currentTarget.value,
                      { pruneRemoved: false }
                    )
                  }
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      syncColorCardsFromFields(
                        formData.color,
                        e.currentTarget.value,
                        { pruneRemoved: false }
                      );
                    }
                  }}
                  placeholder="e.g. Orange, Silver, Blue"
                  className="w-full h-10 border border-gray-300 rounded-xl px-3.5 text-sm text-gray-900 placeholder:text-gray-400 outline-none focus:border-orange-500 focus:ring-2 focus:ring-orange-500/20 transition"
                />
              </div>
            </div>

            {/* Per-Colour Photo + RAM/ROM + Price/MRP + Stock */}
            {(formData.colorOptions || []).length > 0 && (
              <div className="rounded-xl border border-orange-200/80 bg-orange-50/40 p-4 space-y-4">
                <div>
                  <p className="text-xs font-black text-gray-900">
                    Colour-Wise Photo &amp; RAM/ROM Inventory
                  </p>
                  <p className="text-[11px] text-gray-500">
                    Har colour ki photo aur uske andar RAM/ROM ki price, MRP aur stock set karein
                  </p>
                </div>

                <div className="space-y-3">
                  {(formData.colorOptions || []).map((col) => {
                    const mappedImg =
                      col.image || formData.colorImages?.[col.name] || "";
                    const ramRomRows = col.ramRomOptions || [];

                    return (
                      <div
                        key={col.name}
                        className="bg-white rounded-xl border border-gray-200 p-3.5 space-y-3"
                      >
                        <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-center">
                          <div className="sm:col-span-3 flex items-center gap-2.5">
                            <div className="w-12 h-12 rounded-lg bg-gray-50 border border-gray-200 flex items-center justify-center overflow-hidden p-1 shrink-0">
                              {mappedImg ? (
                                <img
                                  src={mappedImg}
                                  alt={col.name}
                                  className="h-full w-full object-contain"
                                />
                              ) : (
                                <ImageIcon className="w-4 h-4 text-gray-400" />
                              )}
                            </div>
                            <div className="min-w-0">
                              <p className="text-xs font-black text-gray-900 truncate">
                                {col.name}
                              </p>
                              <p className="text-[11px] font-bold text-orange-600 tabular-nums">
                                Color Stock: {col.stock}
                              </p>
                            </div>
                          </div>

                          <div className="sm:col-span-6 flex items-center gap-2">
                            <input
                              type="text"
                              value={mappedImg}
                              onChange={(e) =>
                                handleColorImageChange(col.name, e.target.value)
                              }
                              placeholder={`${col.name} image URL`}
                              className="w-full h-9 border border-gray-300 rounded-lg px-3 text-xs text-gray-900 placeholder:text-gray-400 outline-none focus:border-orange-500"
                            />
                            <label className="inline-flex items-center gap-1 text-[11px] font-bold text-orange-600 hover:text-orange-700 bg-orange-50 px-2.5 h-9 rounded-lg cursor-pointer shrink-0">
                              <Upload className="w-3 h-3" />
                              Upload
                              <input
                                type="file"
                                accept="image/*"
                                onChange={(e) => {
                                  handleColorFileUpload(
                                    col.name,
                                    e.target.files?.[0]
                                  );
                                  e.target.value = "";
                                }}
                                className="hidden"
                              />
                            </label>
                          </div>

                          <div className="sm:col-span-3 flex items-center justify-between sm:justify-end gap-2">
                            <input
                              type="text"
                              value={col.hex || ""}
                              onChange={(e) =>
                                handleColorOptionFieldChange(
                                  col.name,
                                  "hex",
                                  e.target.value
                                )
                              }
                              placeholder="Hex (e.g. #FF6A00)"
                              className="w-full h-9 border border-gray-300 rounded-lg px-3 text-xs text-gray-900 placeholder:text-gray-400 outline-none focus:border-orange-500"
                            />
                            <button
                              type="button"
                              onClick={() => handleRemoveColorOption(col.name)}
                              className="p-2 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition cursor-pointer shrink-0"
                              title={`Delete ${col.name} colour`}
                              aria-label={`Delete ${col.name} colour`}
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </div>

                        <div className="rounded-lg bg-gray-50 border border-gray-200/80 p-3 space-y-2">
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-[11px] font-extrabold uppercase tracking-wider text-gray-700">
                              {col.name} — RAM / ROM Variants
                            </span>
                            <button
                              type="button"
                              onClick={() => handleAddRamRomRow(col.name)}
                              className="inline-flex items-center gap-1 text-[11px] font-bold text-orange-600 hover:text-orange-700 bg-white border border-orange-200 px-2.5 py-1 rounded-lg cursor-pointer"
                            >
                              <Plus className="w-3 h-3" />
                              Add RAM/ROM
                            </button>
                          </div>

                          <div className="space-y-2">
                            {ramRomRows.map((row, rIdx) => (
                              <div
                                key={rIdx}
                                className="grid grid-cols-2 sm:grid-cols-12 gap-2 items-center bg-white p-2 rounded-lg border border-gray-200"
                              >
                                <div className="sm:col-span-2">
                                  <input
                                    type="text"
                                    value={row.ram}
                                    onChange={(e) =>
                                      handleRamRomFieldChange(
                                        col.name,
                                        rIdx,
                                        "ram",
                                        e.target.value
                                      )
                                    }
                                    placeholder="RAM (8GB)"
                                    className="w-full h-8 border border-gray-300 rounded-md px-2.5 text-xs text-gray-900 outline-none focus:border-orange-500"
                                  />
                                </div>
                                <div className="sm:col-span-2">
                                  <input
                                    type="text"
                                    value={row.rom}
                                    onChange={(e) =>
                                      handleRamRomFieldChange(
                                        col.name,
                                        rIdx,
                                        "rom",
                                        e.target.value
                                      )
                                    }
                                    placeholder="ROM (256GB)"
                                    className="w-full h-8 border border-gray-300 rounded-md px-2.5 text-xs text-gray-900 outline-none focus:border-orange-500"
                                  />
                                </div>
                                <div className="sm:col-span-3">
                                  <input
                                    type="number"
                                    min="0"
                                    value={row.price}
                                    onChange={(e) =>
                                      handleRamRomFieldChange(
                                        col.name,
                                        rIdx,
                                        "price",
                                        e.target.value
                                      )
                                    }
                                    placeholder="Price (₹)"
                                    className="w-full h-8 border border-gray-300 rounded-md px-2.5 text-xs font-semibold tabular-nums text-gray-900 outline-none focus:border-orange-500"
                                  />
                                </div>
                                <div className="sm:col-span-2">
                                  <input
                                    type="number"
                                    min="0"
                                    value={row.mrp}
                                    onChange={(e) =>
                                      handleRamRomFieldChange(
                                        col.name,
                                        rIdx,
                                        "mrp",
                                        e.target.value
                                      )
                                    }
                                    placeholder="MRP (₹)"
                                    className="w-full h-8 border border-gray-300 rounded-md px-2.5 text-xs font-semibold tabular-nums text-gray-900 outline-none focus:border-orange-500"
                                  />
                                </div>
                                <div className="sm:col-span-2">
                                  <input
                                    type="number"
                                    min="0"
                                    step="1"
                                    value={row.stock}
                                    onChange={(e) =>
                                      handleRamRomFieldChange(
                                        col.name,
                                        rIdx,
                                        "stock",
                                        e.target.value
                                      )
                                    }
                                    placeholder="Stock"
                                    className="w-full h-8 border border-gray-300 rounded-md px-2.5 text-xs font-semibold tabular-nums text-gray-900 outline-none focus:border-orange-500"
                                  />
                                </div>
                                <div className="sm:col-span-1 flex justify-end">
                                  <button
                                    type="button"
                                    onClick={() =>
                                      handleRemoveRamRomRow(col.name, rIdx)
                                    }
                                    className="p-1.5 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-md cursor-pointer"
                                    title="Remove RAM/ROM row"
                                  >
                                    <Trash2 className="w-3.5 h-3.5" />
                                  </button>
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Processor, Battery mAh, Camera & Pixel */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1.5">
                  Processor
                </label>
                <input
                  type="text"
                  name="processor"
                  value={formData.processor}
                  onChange={handleChange}
                  placeholder="e.g. Snapdragon 8 Elite / A18 Pro"
                  className="w-full h-10 border border-gray-300 rounded-xl px-3.5 text-sm text-gray-900 placeholder:text-gray-400 outline-none focus:border-orange-500 focus:ring-2 focus:ring-orange-500/20 transition"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1.5">
                  Battery (mAh)
                </label>
                <input
                  type="number"
                  name="batteryMah"
                  min="0"
                  step="1"
                  value={formData.batteryMah}
                  onChange={handleChange}
                  placeholder="e.g. 5000"
                  className="w-full h-10 border border-gray-300 rounded-xl px-3.5 text-sm font-semibold tabular-nums text-gray-900 placeholder:text-gray-400 outline-none focus:border-orange-500 focus:ring-2 focus:ring-orange-500/20 transition"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1.5">
                  Camera Details
                </label>
                <input
                  type="text"
                  name="camera"
                  value={formData.camera}
                  onChange={handleChange}
                  placeholder="e.g. 200MP Main + 50MP Ultra-Wide | 12MP Front"
                  className="w-full h-10 border border-gray-300 rounded-xl px-3.5 text-sm text-gray-900 placeholder:text-gray-400 outline-none focus:border-orange-500 focus:ring-2 focus:ring-orange-500/20 transition"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1.5">
                  Display Resolution / Pixel
                </label>
                <input
                  type="text"
                  name="displayPixel"
                  value={formData.displayPixel}
                  onChange={handleChange}
                  placeholder="e.g. 1206 x 2622 px (1.5K AMOLED)"
                  className="w-full h-10 border border-gray-300 rounded-xl px-3.5 text-sm text-gray-900 placeholder:text-gray-400 outline-none focus:border-orange-500 focus:ring-2 focus:ring-orange-500/20 transition"
                />
              </div>
            </div>

            {/* Dynamic Variants Builder (RAM/ROM, Size, Strap, Style/Edition) */}
            <div className="rounded-xl border border-gray-200 bg-gray-50/60 p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p className="text-xs font-black text-gray-800">
                    General Variants (RAM &amp; Storage / Size / Strap / Edition)
                  </p>
                  <p className="text-[11px] text-gray-500">
                    Price Adjustment (e.g. 0, -5000, 10000) aur variant stock set karein
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleAddVariantRow}
                  className="inline-flex items-center gap-1 text-xs font-bold text-orange-600 hover:text-orange-700 bg-orange-50 hover:bg-orange-100 border border-orange-200 px-3 py-1.5 rounded-lg transition cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  Add Variant
                </button>
              </div>

              <div className="space-y-2.5">
                {formData.variants.map((variant, idx) => (
                  <div
                    key={idx}
                    className="grid grid-cols-1 sm:grid-cols-12 gap-2.5 items-center bg-white p-2.5 rounded-xl border border-gray-200"
                  >
                    <div className="sm:col-span-6">
                      <input
                        type="text"
                        value={variant.label}
                        onChange={(e) =>
                          handleVariantChange(idx, "label", e.target.value)
                        }
                        placeholder="e.g. 256GB Storage / 512GB Storage / 44mm Strap"
                        className="w-full h-9 border border-gray-300 rounded-lg px-3 text-xs sm:text-sm text-gray-900 placeholder:text-gray-400 outline-none focus:border-orange-500 focus:ring-2 focus:ring-orange-500/20 transition"
                      />
                    </div>
                    <div className="sm:col-span-3">
                      <input
                        type="number"
                        value={variant.priceDelta}
                        onChange={(e) =>
                          handleVariantChange(idx, "priceDelta", e.target.value)
                        }
                        placeholder="Price +/- (e.g. 0)"
                        className="w-full h-9 border border-gray-300 rounded-lg px-3 text-xs sm:text-sm font-semibold tabular-nums text-gray-900 placeholder:text-gray-400 outline-none focus:border-orange-500 focus:ring-2 focus:ring-orange-500/20 transition"
                      />
                    </div>
                    <div className="sm:col-span-2">
                      <input
                        type="number"
                        min="0"
                        step="1"
                        value={variant.stock}
                        onChange={(e) =>
                          handleVariantChange(idx, "stock", e.target.value)
                        }
                        placeholder="Stock"
                        className="w-full h-9 border border-gray-300 rounded-lg px-3 text-xs sm:text-sm font-semibold tabular-nums text-gray-900 placeholder:text-gray-400 outline-none focus:border-orange-500 focus:ring-2 focus:ring-orange-500/20 transition"
                      />
                    </div>
                    <div className="sm:col-span-1 flex justify-end">
                      <button
                        type="button"
                        onClick={() => handleRemoveVariantRow(idx)}
                        className="p-2 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition cursor-pointer"
                        title="Remove variant"
                        aria-label={`Remove variant ${idx + 1}`}
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1.5">
                  RAM / Storage Summary
                </label>
                <input
                  type="text"
                  name="storage"
                  value={formData.storage}
                  onChange={handleChange}
                  placeholder="e.g. 8GB / 256GB"
                  className="w-full h-10 border border-gray-300 rounded-xl px-3.5 text-sm text-gray-900 placeholder:text-gray-400 outline-none focus:border-orange-500 focus:ring-2 focus:ring-orange-500/20 transition"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1.5">
                  Connectivity / Power
                </label>
                <input
                  type="text"
                  name="connectivity"
                  value={formData.connectivity}
                  onChange={handleChange}
                  placeholder="e.g. 5G, Type-C / 67W"
                  className="w-full h-10 border border-gray-300 rounded-xl px-3.5 text-sm text-gray-900 placeholder:text-gray-400 outline-none focus:border-orange-500 focus:ring-2 focus:ring-orange-500/20 transition"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1.5">
                  Warranty
                </label>
                <input
                  type="text"
                  name="warranty"
                  value={formData.warranty}
                  onChange={handleChange}
                  placeholder="e.g. 1 Year Brand Warranty"
                  className="w-full h-10 border border-gray-300 rounded-xl px-3.5 text-sm text-gray-900 placeholder:text-gray-400 outline-none focus:border-orange-500 focus:ring-2 focus:ring-orange-500/20 transition"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1.5">
                  In The Box
                </label>
                <input
                  type="text"
                  name="inTheBox"
                  value={formData.inTheBox}
                  onChange={handleChange}
                  placeholder="e.g. Handset, USB-C Cable, GST Invoice"
                  className="w-full h-10 border border-gray-300 rounded-xl px-3.5 text-sm text-gray-900 placeholder:text-gray-400 outline-none focus:border-orange-500 focus:ring-2 focus:ring-orange-500/20 transition"
                />
              </div>
            </div>
          </section>

          {/* Section 4: Description & Highlights */}
          <section className="space-y-4">
            <div className="border-b border-gray-100 pb-2.5">
              <h2 className="text-sm font-black uppercase tracking-wider text-gray-900">
                4. Description &amp; Key Highlights
              </h2>
              <p className="text-xs text-gray-400">
                Overview text aur bullet points jo product page par dikhenge
              </p>
            </div>

            <div>
              <label className="block text-xs font-bold text-gray-700 mb-1.5">
                Product Description
              </label>
              <textarea
                name="description"
                rows={3}
                value={formData.description}
                onChange={handleChange}
                placeholder="Product ke features, performance, aur store details likhein..."
                className="w-full border border-gray-300 rounded-xl px-3.5 py-2.5 text-sm text-gray-900 placeholder:text-gray-400 outline-none focus:border-orange-500 focus:ring-2 focus:ring-orange-500/20 transition"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-gray-700 mb-1.5">
                Key Highlights{" "}
                <span className="text-gray-400 font-medium">
                  (Har line ek bullet point banegi)
                </span>
              </label>
              <textarea
                name="highlightsText"
                rows={3}
                value={formData.highlightsText}
                onChange={handleChange}
                placeholder={
                  "100% Genuine Stock\nFast Store Pickup at Gomtipur, Ahmedabad\nGST Invoice Available"
                }
                className="w-full border border-gray-300 rounded-xl px-3.5 py-2.5 text-sm text-gray-900 placeholder:text-gray-400 outline-none focus:border-orange-500 focus:ring-2 focus:ring-orange-500/20 transition"
              />
            </div>
          </section>
        </div>

        {/* Sticky Action Bar */}
        <div className="sticky bottom-0 z-20 flex flex-wrap items-center justify-between gap-3 px-5 sm:px-7 py-4 border-t border-gray-200 bg-gray-50/95 backdrop-blur-sm">
          <p className="text-[11px] sm:text-xs text-gray-500 font-medium">
            <span className="text-red-600 font-bold">*</span> Title, Price aur
            first 3 images zaroori hain
          </p>

          <div className="flex items-center gap-2.5">
            <Link
              to="/admin/products"
              className="px-4 py-2.5 rounded-xl text-xs sm:text-sm font-bold text-gray-700 bg-white border border-gray-300 hover:bg-gray-100 transition"
            >
              Cancel
            </Link>

            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center justify-center gap-2 bg-orange-500 hover:bg-orange-600 disabled:opacity-60 text-white font-bold text-xs sm:text-sm px-5 py-2.5 rounded-xl shadow-sm transition cursor-pointer"
            >
              {isEditMode ? (
                <>
                  <Save className="w-4 h-4" />
                  {submitting ? "Updating..." : "Update Product"}
                </>
              ) : (
                <>
                  <Plus className="w-4 h-4" />
                  {submitting ? "Saving..." : "Save Product"}
                </>
              )}
            </button>
          </div>
        </div>
      </form>
    </div>
  );
};

export default AddProduct;