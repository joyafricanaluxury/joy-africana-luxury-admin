import { useState, useMemo, useEffect } from 'react';
import { Link, useParams, useNavigate } from 'react-router-dom';
import { ArrowLeft, Plus, Upload, Star, X, Pencil, Trash2 } from 'lucide-react';
import { apiFetch, resolveImageUrl, uploadImage } from '../services/api';
import './ProductForm.css';

const CLOTHING_PRESETS = ['XS', 'S', 'M', 'L', 'XL', 'XXL'];
const SHOE_PRESETS = ['36', '37', '38', '39', '40', '41', '42'];
const LUXURY_SWATCH_PRESETS = [
  '#261129',
  '#D47A98',
  '#8E5EA2',
  '#0A0A0A',
  '#F5F3EE',
  '#EAE6DF',
  '#D8CFC2',
  '#C4C7CE',
];

function toSlug(str) {
  return str
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

function hexToRgb(hex) {
  const clean = hex.replace('#', '');
  if (clean.length !== 6) return { r: 38, g: 17, b: 41 };
  const num = parseInt(clean, 16);
  if (Number.isNaN(num)) return { r: 38, g: 17, b: 41 };
  return { r: (num >> 16) & 255, g: (num >> 8) & 255, b: num & 255 };
}

function rgbToHex(r, g, b) {
  const clamp = (n) => Math.max(0, Math.min(255, Math.round(Number(n) || 0)));
  return (
    '#' +
    [clamp(r), clamp(g), clamp(b)]
      .map((x) => x.toString(16).padStart(2, '0'))
      .join('')
      .toUpperCase()
  );
}

function rgbToHsl(r, g, b) {
  r /= 255;
  g /= 255;
  b /= 255;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  let h = 0;
  let s = 0;
  const l = (max + min) / 2;
  if (max !== min) {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    if (max === r) h = (g - b) / d + (g < b ? 6 : 0);
    else if (max === g) h = (b - r) / d + 2;
    else h = (r - g) / d + 4;
    h /= 6;
  }
  return {
    h: Math.round(h * 360),
    s: Math.round(s * 100),
    l: Math.round(l * 100),
  };
}

function hslToHex(h, s, l) {
  h = ((Number(h) || 0) % 360 + 360) % 360;
  s = Math.max(0, Math.min(100, Number(s) || 0)) / 100;
  l = Math.max(0, Math.min(100, Number(l) || 0)) / 100;
  const a = s * Math.min(l, 1 - l);
  const f = (n) => {
    const k = (n + h / 30) % 12;
    const color = l - a * Math.max(Math.min(k - 3, 9 - k, 1), -1);
    return Math.round(255 * color)
      .toString(16)
      .padStart(2, '0');
  };
  return `#${f(0)}${f(8)}${f(4)}`.toUpperCase();
}

function normalizeColor(c) {
  if (typeof c === 'string') {
    return { name: c, hex: '#261129', image: '' };
  }
  return { name: c.name, hex: c.hex || '#261129', image: c.image || '' };
}

function ProductForm() {
  const { id } = useParams();
  const navigate = useNavigate();
  const isEditing = Boolean(id);

  const [categories, setCategories] = useState([]);
  const [subCategories, setSubCategories] = useState([]);
  const [loadingProduct, setLoadingProduct] = useState(isEditing);
  const [saving, setSaving] = useState(false);
  const [uploadingImage, setUploadingImage] = useState(false);
  const existing = null;

  // Section 1: Name & Slug
  const [name, setName] = useState(existing?.name || '');
  const [slug, setSlug] = useState(existing?.slug || '');
  const [isFeatured, setIsFeatured] = useState(Boolean(existing?.isFeatured));
  const [isNewArrival, setIsNewArrival] = useState(
    existing ? Boolean(existing.isNewArrival) : true
  );

  // Section 2: Category & Sub-Categories
  const [categoryId, setCategoryId] = useState(() => {
    if (existing) {
      const m = categories.find(
        (c) => c.id === existing.categoryId || c.name === existing.category
      );
      return m?.id || categories[0]?.id || '';
    }
    return categories[0]?.id || '';
  });
  const [selectedSubs, setSelectedSubs] = useState(
    existing?.subCategories || []
  );

  // Section 3: Default Portrait Gallery
  const [images, setImages] = useState(
    existing?.images?.length
      ? existing.images
      : existing?.image
      ? [existing.image]
      : []
  );
  const [imageUrlInput, setImageUrlInput] = useState('');

  // Section 4: Colours
  const [colors, setColors] = useState(
    (existing?.colors || []).map(normalizeColor)
  );
  const [colorModalOpen, setColorModalOpen] = useState(false);
  const [editingColorIdx, setEditingColorIdx] = useState(null);
  const [cName, setCName] = useState('');
  const [cHex, setCHex] = useState('#D47A98');
  const [cMode, setCMode] = useState('manual');
  const [cImage, setCImage] = useState('');

  // Section 5: Sizes
  const [sizes, setSizes] = useState(existing?.sizes || []);
  const [sizesModalOpen, setSizesModalOpen] = useState(false);
  const [customSizeInput, setCustomSizeInput] = useState('');

  // Section 6: Combination Stock, Pricing & Fallback Price
  const [variants, setVariants] = useState(() => {
    if (existing?.variants) return existing.variants;
    const init = {};
    if (existing?.variantPrices) {
      Object.entries(existing.variantPrices).forEach(([k, v]) => {
        init[k] = { price: v, inStock: existing.inStock !== false };
      });
    }
    return init;
  });
  const [defaultInStock, setDefaultInStock] = useState(
    existing?.defaultInStock !== undefined
      ? existing.defaultInStock
      : existing?.inStock !== false
  );
  const [fallbackPrice, setFallbackPrice] = useState(
    existing ? String(existing.fallbackPrice ?? existing.price ?? '') : ''
  );

  // Section 7: Descriptions
  const [description, setDescription] = useState(existing?.description || '');
  const [detailsAndCare, setDetailsAndCare] = useState(
    existing?.detailsAndCare || ''
  );

  const [formError, setFormError] = useState('');
  const [toast, setToast] = useState(null);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 2500);
    return () => clearTimeout(t);
  }, [toast]);

  const availableSubs = useMemo(
    () => subCategories.filter((s) => s.parentCategoryId === categoryId),
    [subCategories, categoryId]
  );

  const handleCategoryChange = (newCatId) => {
    setCategoryId(newCatId);
    setSelectedSubs([]);
  };

  const toggleSubCategory = (subName) => {
    setSelectedSubs((prev) =>
      prev.includes(subName)
        ? prev.filter((s) => s !== subName)
        : [...prev, subName]
    );
  };

  useEffect(() => {
    let cancelled = false;
    apiFetch('/api/admin/categories')
      .then((res) => {
        if (cancelled) return;
        const cats = res?.categories || [];
        const subs = cats.flatMap((c) =>
          (c.subCategories || []).map((s) => ({
            ...s,
            parentCategoryId: s.categoryId,
            parentCategoryName: c.name,
          }))
        );
        setCategories(cats);
        setSubCategories(subs);
        if (!isEditing && cats.length > 0) {
          setCategoryId((prev) => prev || cats[0].id);
        }
      })
      .catch((err) => {
        if (!cancelled) setFormError(err.message || 'Failed to load categories.');
      });
    return () => {
      cancelled = true;
    };
  }, [isEditing]);

  useEffect(() => {
    if (!isEditing || !id) return;
    let cancelled = false;
    setLoadingProduct(true);
    apiFetch(`/api/admin/products/${id}`)
      .then((res) => {
        if (cancelled || !res?.product) return;
        const p = res.product;
        setName(p.name || '');
        setSlug(p.slug || '');
        setIsFeatured(Boolean(p.isFeatured));
        setIsNewArrival(Boolean(p.isNewArrival));
        setCategoryId(p.categoryId || '');
        setSelectedSubs(p.subCategoryIds || []);
        setImages((p.defaultImages || []).map(resolveImageUrl));
        setColors(
          (p.colours || []).map((c) => ({
            name: c.name,
            hex: c.hex,
            image: c.imageUrl ? resolveImageUrl(c.imageUrl) : '',
          }))
        );
        setSizes(p.sizes || []);
        setFallbackPrice(String(p.fallbackPrice ?? ''));
        setDefaultInStock(p.defaultInStock !== false);
        setDescription(p.description || '');
        setDetailsAndCare(p.detailsAndCare || '');

        const varMap = {};
        (p.variants || []).forEach((v) => {
          const key =
            v.colourName && v.sizeLabel
              ? `${v.colourName}|${v.sizeLabel}`
              : v.colourName || v.sizeLabel || '';
          if (key) {
            varMap[key] = {
              price:
                v.priceOverride !== null && v.priceOverride !== undefined
                  ? v.priceOverride
                  : '',
              inStock: v.inStock !== false,
            };
          }
        });
        setVariants(varMap);
      })
      .catch((err) => {
        if (!cancelled) setFormError(err.message || 'Failed to load product.');
      })
      .finally(() => {
        if (!cancelled) setLoadingProduct(false);
      });
    return () => {
      cancelled = true;
    };
  }, [isEditing, id]);

  // Gallery handlers
  const handleAddGalleryUrl = () => {
    const u = imageUrlInput.trim();
    if (!u || images.length >= 4) return;
    setImages((prev) => [...prev, u]);
    setImageUrlInput('');
  };

  const handleFileRead = async (file, cb) => {
    if (!file) return;
    setUploadingImage(true);
    try {
      const url = await uploadImage(file);
      cb(url);
    } catch (err) {
      setFormError(err.message || 'Image upload failed.');
    } finally {
      setUploadingImage(false);
    }
  };

  const setPrimaryImage = (idx) => {
    if (idx === 0) return;
    setImages((prev) => {
      const copy = [...prev];
      const [picked] = copy.splice(idx, 1);
      return [picked, ...copy];
    });
  };

  // Colour Modal handlers
  const openAddColorModal = () => {
    setEditingColorIdx(null);
    setCName('');
    setCHex('#D47A98');
    setCMode('manual');
    setCImage('');
    setColorModalOpen(true);
  };

  const openEditColorModal = (idx) => {
    const c = colors[idx];
    setEditingColorIdx(idx);
    setCName(c.name);
    setCHex(c.hex);
    setCMode('manual');
    setCImage(c.image || '');
    setColorModalOpen(true);
  };

  const handleSaveColor = (e) => {
    e.preventDefault();
    if (!cName.trim()) return;
    const entry = {
      name: cName.trim(),
      hex: cHex.startsWith('#') ? cHex.toUpperCase() : `#${cHex.toUpperCase()}`,
      image: cImage.trim(),
    };
    if (editingColorIdx !== null) {
      setColors((prev) =>
        prev.map((c, i) => (i === editingColorIdx ? entry : c))
      );
    } else {
      setColors((prev) => [...prev, entry]);
    }
    setColorModalOpen(false);
  };

  const rgb = hexToRgb(cHex);
  const hsl = rgbToHsl(rgb.r, rgb.g, rgb.b);

  // Sizes Modal handlers
  const toggleSize = (sz) => {
    setSizes((prev) =>
      prev.includes(sz) ? prev.filter((s) => s !== sz) : [...prev, sz]
    );
  };

  const handleAddCustomSize = () => {
    const sz = customSizeInput.trim();
    if (!sz || sizes.includes(sz)) return;
    setSizes((prev) => [...prev, sz]);
    setCustomSizeInput('');
  };

  // Combinations
  const combinations = useMemo(() => {
    if (colors.length > 0 && sizes.length > 0) {
      return colors.flatMap((c) =>
        sizes.map((s) => ({
          key: `${c.name}|${s}`,
          label: `${c.name} — ${s}`,
          color: c,
          size: s,
        }))
      );
    }
    if (colors.length > 0) {
      return colors.map((c) => ({
        key: c.name,
        label: c.name,
        color: c,
        size: null,
      }));
    }
    if (sizes.length > 0) {
      return sizes.map((s) => ({
        key: s,
        label: s,
        color: null,
        size: s,
      }));
    }
    return [];
  }, [colors, sizes]);

  const fillEmptyWithFallback = () => {
    if (!fallbackPrice) return;
    setVariants((prev) => {
      const next = { ...prev };
      combinations.forEach((comb) => {
        const cur = next[comb.key] || { inStock: true };
        if (cur.price === undefined || cur.price === '') {
          next[comb.key] = { ...cur, price: Number(fallbackPrice) };
        }
      });
      return next;
    });
  };

  const markAllStock = (status) => {
    setVariants((prev) => {
      const next = { ...prev };
      combinations.forEach((comb) => {
        const cur = next[comb.key] || {};
        next[comb.key] = { ...cur, inStock: status };
      });
      return next;
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!name.trim()) {
      setFormError('Product Name is required.');
      return;
    }
    if (!fallbackPrice || Number(fallbackPrice) <= 0) {
      setFormError('Please enter a valid Fallback Price.');
      return;
    }
    if (!categoryId) {
      setFormError('Please select a Main Category.');
      return;
    }
    if (selectedSubs.length === 0) {
      setFormError('Please select at least one Sub-Category.');
      return;
    }
    setFormError('');
    setSaving(true);

    const finalImages =
      images.length > 0
        ? images
        : [
            'https://images.unsplash.com/photo-1595777457583-95e059d581b8?auto=format&fit=crop&w=900&q=80',
          ];

    const subCategoryIds = selectedSubs.map((s) => {
      const match = subCategories.find((sub) => sub.id === s || sub.name === s);
      return match ? match.id : s;
    });

    const variantsPayload = combinations.map((comb) => {
      const entry = variants[comb.key] || { inStock: true };
      const hasPrice =
        entry.price !== undefined &&
        entry.price !== '' &&
        !Number.isNaN(Number(entry.price));
      return {
        colourName:
          typeof comb.color === 'string'
            ? comb.color
            : comb.color?.name || null,
        sizeLabel:
          typeof comb.size === 'string'
            ? comb.size
            : comb.size?.label || comb.size?.name || null,
        priceOverride: hasPrice ? Number(entry.price) : null,
        inStock: entry.inStock !== false,
      };
    });

    const payload = {
      name: name.trim(),
      slug: slug.trim() || toSlug(name),
      categoryId,
      subCategoryIds,
      fallbackPrice: Number(fallbackPrice),
      defaultInStock,
      defaultImages: finalImages,
      description: description.trim(),
      detailsAndCare: detailsAndCare.trim(),
      isFeatured,
      isNewArrival,
      colours: colors.map((c) => ({
        name: c.name,
        hex: c.hex,
        imageUrl: c.image || null,
      })),
      sizes,
      variants: variantsPayload,
    };

    try {
      if (isEditing) {
        await apiFetch(`/api/admin/products/${id}`, {
          method: 'PATCH',
          body: JSON.stringify(payload),
        });
        setToast('Product updated');
      } else {
        await apiFetch('/api/admin/products', {
          method: 'POST',
          body: JSON.stringify(payload),
        });
        setToast('Product created');
      }
      setTimeout(() => navigate('/products'), 400);
    } catch (err) {
      setFormError(err.message || 'Failed to save product.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="pf-page">
      <div className="pf-topbar">
        <Link to="/products" className="pf-back-link">
          <ArrowLeft size={14} strokeWidth={1.5} />
          <span>Back to Products</span>
        </Link>
        <h1 className="dash-title">
          {isEditing ? 'Edit Product' : 'Add New Product'}
        </h1>
      </div>

      <form className="pf-form" onSubmit={handleSubmit}>
        {formError && (
          <p className="admin-login-error" role="alert">
            {formError}
          </p>
        )}

        {/* Section 1: Product Name & Slug */}
        <section className="pf-card">
          <h2 className="pf-section-title">1. Product Name &amp; Slug</h2>
          <div className="pf-stack">
            <div className="admin-field">
              <label htmlFor="pf-name">Product Name *</label>
              <input
                id="pf-name"
                type="text"
                required
                value={name}
                onChange={(e) => {
                  setName(e.target.value);
                  if (!isEditing) setSlug(toSlug(e.target.value));
                }}
              />
            </div>

            <div className="admin-field">
              <label htmlFor="pf-slug">URL Slug</label>
              <input
                id="pf-slug"
                type="text"
                value={slug}
                onChange={(e) => setSlug(toSlug(e.target.value))}
              />
            </div>

            <div className="pm-checkbox-row">
              <label className="pm-check-label">
                <input
                  type="checkbox"
                  checked={isFeatured}
                  onChange={(e) => setIsFeatured(e.target.checked)}
                />
                <span>Featured</span>
              </label>
              <label className="pm-check-label">
                <input
                  type="checkbox"
                  checked={isNewArrival}
                  onChange={(e) => setIsNewArrival(e.target.checked)}
                />
                <span>New Arrival</span>
              </label>
            </div>
          </div>
        </section>

        {/* Section 2: Category & Sub-Category(ies) */}
        <section className="pf-card">
          <h2 className="pf-section-title">
            2. Category &amp; Sub-Category(ies)
          </h2>
          <div className="pf-stack">
            <div className="admin-field">
              <label htmlFor="pf-cat">Main Category *</label>
              <select
                id="pf-cat"
                required
                value={categoryId}
                onChange={(e) => handleCategoryChange(e.target.value)}
              >
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="admin-field">
              <label>Sub-Categories (Select 1 or more) *</label>
              <div className="pm-sub-pills">
                {availableSubs.map((sub) => {
                  const active = selectedSubs.includes(sub.id);
                  return (
                    <button
                      key={sub.id}
                      type="button"
                      className={`pm-sub-pill ${active ? 'is-selected' : ''}`}
                      onClick={() => toggleSubCategory(sub.id)}
                    >
                      {sub.name}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </section>

        {/* Section 3: Default Portrait Gallery */}
        <section className="pf-card">
          <h2 className="pf-section-title">
            3. Default Portrait Gallery (3:4 Aspect Ratio)
          </h2>
          <div className="pf-stack">
            <div className="pm-url-row">
              <input
                type="url"
                value={imageUrlInput}
                onChange={(e) => setImageUrlInput(e.target.value)}
                placeholder="Paste portrait image URL..."
                className="pf-input"
              />
              <button
                type="button"
                className="btn-outline-plum"
                onClick={handleAddGalleryUrl}
              >
                Add URL
              </button>
            </div>

            <label className="cm-file-upload">
              <Upload size={14} />
              <span>Or upload local image (up to 4)</span>
              <input
                type="file"
                accept="image/*"
                hidden
                onChange={(e) =>
                  handleFileRead(e.target.files?.[0], (url) => {
                    if (images.length < 4) setImages((prev) => [...prev, url]);
                  })
                }
              />
            </label>
            {uploadingImage && (
              <div style={{ marginTop: '8px' }}>
                <div
                  style={{
                    height: '4px',
                    width: '100%',
                    backgroundColor: '#F3E4EE',
                    overflow: 'hidden',
                  }}
                >
                  <div
                    style={{
                      height: '100%',
                      width: '65%',
                      backgroundColor: '#D47A98',
                    }}
                  />
                </div>
                <p style={{ fontSize: '12px', color: '#8E5EA2', marginTop: '4px' }}>
                  Uploading image…
                </p>
              </div>
            )}

            {images.length > 0 && (
              <div className="pm-gallery-grid">
                {images.map((imgUrl, idx) => (
                  <div key={idx} className="pm-gallery-item">
                    <img src={imgUrl} alt="" />
                    <div className="pm-gallery-actions">
                      <button
                        type="button"
                        title="Set Primary"
                        onClick={() => setPrimaryImage(idx)}
                        className={idx === 0 ? 'is-primary' : ''}
                      >
                        <Star size={12} />
                      </button>
                      <button
                        type="button"
                        title="Remove"
                        onClick={() =>
                          setImages((prev) => prev.filter((_, i) => i !== idx))
                        }
                      >
                        <X size={12} />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </section>

        {/* Section 4: Colours */}
        <section className="pf-card">
          <div className="pf-card-head">
            <h2 className="pf-section-title">4. Colours</h2>
            <button
              type="button"
              className="btn-primary"
              onClick={openAddColorModal}
            >
              <Plus size={14} />
              <span>Add Colour</span>
            </button>
          </div>

          {colors.length === 0 ? (
            <p className="empty-note">
              No colour variations added. Leave empty for single-colour items.
            </p>
          ) : (
            <div className="pf-colors-grid">
              {colors.map((c, idx) => (
                <div key={idx} className="pf-color-card">
                  {c.image && (
                    <div className="pf-color-thumb">
                      <img src={c.image} alt={c.name} />
                    </div>
                  )}
                  <div className="pf-color-meta">
                    <div className="pf-color-title-row">
                      <span
                        className="pm-color-dot"
                        style={{ backgroundColor: c.hex }}
                      />
                      <strong>{c.name}</strong>
                    </div>
                    <span className="pf-color-hex">{c.hex}</span>
                    <div className="pf-color-actions">
                      <button
                        type="button"
                        className="cm-action-btn"
                        onClick={() => openEditColorModal(idx)}
                      >
                        <Pencil size={12} /> Edit
                      </button>
                      <button
                        type="button"
                        className="cm-action-btn cm-delete-btn"
                        onClick={() =>
                          setColors((prev) => prev.filter((_, i) => i !== idx))
                        }
                      >
                        <Trash2 size={12} /> Remove
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Section 5: Sizes */}
        <section className="pf-card">
          <div className="pf-card-head">
            <h2 className="pf-section-title">5. Sizes</h2>
            <button
              type="button"
              className="btn-primary"
              onClick={() => setSizesModalOpen(true)}
            >
              <Plus size={14} />
              <span>Add Sizes</span>
            </button>
          </div>

          {sizes.length === 0 ? (
            <p className="empty-note">
              No size variations added. Leave empty for one-size items.
            </p>
          ) : (
            <div className="pm-chip-list">
              {sizes.map((sz) => (
                <span key={sz} className="pf-size-pill">
                  <span>{sz}</span>
                  <button type="button" onClick={() => toggleSize(sz)}>
                    <X size={12} />
                  </button>
                </span>
              ))}
            </div>
          )}
        </section>

        {/* Section 6: Combination Stock Status, Pricing & Fallback Price */}
        <section className="pf-card">
          <div className="pf-card-head">
            <h2 className="pf-section-title">
              6. Combination Stock, Pricing &amp; Fallback Price
            </h2>
            {combinations.length > 0 && (
              <div className="pf-bulk-actions">
                <button
                  type="button"
                  className="pf-fill-btn"
                  onClick={() => markAllStock(true)}
                >
                  Mark All In Stock
                </button>
                <button
                  type="button"
                  className="pf-fill-btn"
                  onClick={() => markAllStock(false)}
                >
                  Mark All Out of Stock
                </button>
                <button
                  type="button"
                  className="pf-fill-btn"
                  onClick={fillEmptyWithFallback}
                >
                  Fill Empty Prices with Fallback
                </button>
              </div>
            )}
          </div>

          {combinations.length > 0 ? (
            <div className="pf-comb-list">
              {combinations.map((comb) => {
                const entry = variants[comb.key] || { inStock: true };
                const isVarIn = entry.inStock !== false;
                return (
                  <div key={comb.key} className="pf-comb-row">
                    <div className="pf-comb-label">
                      {comb.color && (
                        <span
                          className="pm-color-dot"
                          style={{ backgroundColor: comb.color.hex }}
                        />
                      )}
                      {comb.color?.image && (
                        <img
                          src={comb.color.image}
                          alt=""
                          className="pf-comb-thumb"
                        />
                      )}
                      <span>{comb.label}</span>
                    </div>

                    <div className="pf-comb-controls">
                      <div className="pf-seg-toggle">
                        <button
                          type="button"
                          className={`pf-seg-btn ${isVarIn ? 'is-active' : ''}`}
                          onClick={() =>
                            setVariants((prev) => ({
                              ...prev,
                              [comb.key]: { ...entry, inStock: true },
                            }))
                          }
                        >
                          In Stock
                        </button>
                        <button
                          type="button"
                          className={`pf-seg-btn ${!isVarIn ? 'is-out' : ''}`}
                          onClick={() =>
                            setVariants((prev) => ({
                              ...prev,
                              [comb.key]: { ...entry, inStock: false },
                            }))
                          }
                        >
                          Out of Stock
                        </button>
                      </div>

                      <input
                        type="number"
                        min="0"
                        placeholder="Fallback price"
                        value={entry.price ?? ''}
                        onChange={(e) =>
                          setVariants((prev) => ({
                            ...prev,
                            [comb.key]: { ...entry, price: e.target.value },
                          }))
                        }
                        className="pf-comb-input"
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="pf-single-stock">
              <span className="pf-single-stock-label">Product Stock Status</span>
              <div className="pf-seg-toggle">
                <button
                  type="button"
                  className={`pf-seg-btn ${defaultInStock ? 'is-active' : ''}`}
                  onClick={() => setDefaultInStock(true)}
                >
                  In Stock
                </button>
                <button
                  type="button"
                  className={`pf-seg-btn ${!defaultInStock ? 'is-out' : ''}`}
                  onClick={() => setDefaultInStock(false)}
                >
                  Out of Stock
                </button>
              </div>
            </div>
          )}

          <div className="admin-field" style={{ marginTop: '16px' }}>
            <label htmlFor="pf-fallback">Fallback Price (₦) *</label>
            <input
              id="pf-fallback"
              type="number"
              min="0"
              required
              value={fallbackPrice}
              onChange={(e) => setFallbackPrice(e.target.value)}
            />
            <p className="pf-helper">
              Applied automatically to any colour/size combination without a
              custom price set above, or as the standard price for items without
              variations.
            </p>
          </div>
        </section>

        {/* Section 7: Editorial Description & Details */}
        <section className="pf-card">
          <h2 className="pf-section-title">
            7. Editorial Description &amp; Details
          </h2>
          <div className="pf-stack">
            <div className="admin-field">
              <label htmlFor="pf-desc">Editorial Description</label>
              <textarea
                id="pf-desc"
                rows={4}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
              />
            </div>

            <div className="admin-field">
              <label htmlFor="pf-care">Details &amp; Care</label>
              <textarea
                id="pf-care"
                rows={4}
                value={detailsAndCare}
                onChange={(e) => setDetailsAndCare(e.target.value)}
              />
            </div>
          </div>
        </section>

        <div className="pf-bottom-bar">
          <Link to="/products" className="btn-outline-plum">
            Cancel
          </Link>
          <button
            type="submit"
            className="btn-primary"
            disabled={saving || uploadingImage}
          >
            {saving ? 'Saving…' : 'Save Product'}
          </button>
        </div>
      </form>

      {/* Colour Modal */}
      {colorModalOpen && (
        <div
          className="cm-modal-backdrop"
          onClick={() => setColorModalOpen(false)}
        >
          <div
            className="cm-modal"
            role="dialog"
            aria-modal="true"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="cm-modal-head">
              <h2>{editingColorIdx !== null ? 'Edit Colour' : 'Add Colour'}</h2>
              <button
                type="button"
                aria-label="Close colour modal"
                onClick={() => setColorModalOpen(false)}
              >
                <X size={18} />
              </button>
            </div>

            <form className="cm-modal-form" onSubmit={handleSaveColor}>
              <div className="admin-field">
                <label htmlFor="c-name">Colour Name *</label>
                <input
                  id="c-name"
                  type="text"
                  required
                  value={cName}
                  onChange={(e) => setCName(e.target.value)}
                  placeholder="e.g. Dusty Rose, Velvet Plum"
                />
              </div>

              {/* 4 Synchronized Colour Selection Methods */}
              <div className="pf-color-modes">
                {['manual', 'hex', 'rgb', 'hsl'].map((m) => (
                  <button
                    key={m}
                    type="button"
                    className={`pf-mode-pill ${cMode === m ? 'is-active' : ''}`}
                    onClick={() => setCMode(m)}
                  >
                    {m.toUpperCase()}
                  </button>
                ))}
              </div>

              <div className="pf-live-swatch-bar">
                <span
                  className="pf-live-swatch"
                  style={{ backgroundColor: cHex }}
                />
                <span>{cHex}</span>
              </div>

              {cMode === 'manual' && (
                <div className="pf-stack">
                  <input
                    type="color"
                    value={cHex}
                    onChange={(e) => setCHex(e.target.value.toUpperCase())}
                    className="pf-wheel-input"
                  />
                  <div className="pm-chip-list">
                    {LUXURY_SWATCH_PRESETS.map((hex) => (
                      <button
                        key={hex}
                        type="button"
                        className="pf-preset-dot"
                        style={{ backgroundColor: hex }}
                        onClick={() => setCHex(hex)}
                        aria-label={`Select ${hex}`}
                      />
                    ))}
                  </div>
                </div>
              )}

              {cMode === 'hex' && (
                <div className="admin-field">
                  <label htmlFor="c-hex">HEX Code</label>
                  <input
                    id="c-hex"
                    type="text"
                    value={cHex}
                    onChange={(e) => setCHex(e.target.value.toUpperCase())}
                    placeholder="#D47A98"
                  />
                </div>
              )}

              {cMode === 'rgb' && (
                <div className="pf-3col">
                  <div className="admin-field">
                    <label>R (0–255)</label>
                    <input
                      type="number"
                      min="0"
                      max="255"
                      value={rgb.r}
                      onChange={(e) =>
                        setCHex(rgbToHex(e.target.value, rgb.g, rgb.b))
                      }
                    />
                  </div>
                  <div className="admin-field">
                    <label>G (0–255)</label>
                    <input
                      type="number"
                      min="0"
                      max="255"
                      value={rgb.g}
                      onChange={(e) =>
                        setCHex(rgbToHex(rgb.r, e.target.value, rgb.b))
                      }
                    />
                  </div>
                  <div className="admin-field">
                    <label>B (0–255)</label>
                    <input
                      type="number"
                      min="0"
                      max="255"
                      value={rgb.b}
                      onChange={(e) =>
                        setCHex(rgbToHex(rgb.r, rgb.g, e.target.value))
                      }
                    />
                  </div>
                </div>
              )}

              {cMode === 'hsl' && (
                <div className="pf-3col">
                  <div className="admin-field">
                    <label>H (0–360)</label>
                    <input
                      type="number"
                      min="0"
                      max="360"
                      value={hsl.h}
                      onChange={(e) =>
                        setCHex(hslToHex(e.target.value, hsl.s, hsl.l))
                      }
                    />
                  </div>
                  <div className="admin-field">
                    <label>S (0–100)</label>
                    <input
                      type="number"
                      min="0"
                      max="100"
                      value={hsl.s}
                      onChange={(e) =>
                        setCHex(hslToHex(hsl.h, e.target.value, hsl.l))
                      }
                    />
                  </div>
                  <div className="admin-field">
                    <label>L (0–100)</label>
                    <input
                      type="number"
                      min="0"
                      max="100"
                      value={hsl.l}
                      onChange={(e) =>
                        setCHex(hslToHex(hsl.h, hsl.s, e.target.value))
                      }
                    />
                  </div>
                </div>
              )}

              <div className="admin-field">
                <label htmlFor="c-img">Colour-Specific Portrait Image (3:4)</label>
                <input
                  id="c-img"
                  type="url"
                  value={cImage}
                  onChange={(e) => setCImage(e.target.value)}
                  placeholder="https://..."
                />
                <label className="cm-file-upload">
                  <Upload size={14} />
                  <span>Or upload local image</span>
                  <input
                    type="file"
                    accept="image/*"
                    hidden
                    onChange={(e) =>
                      handleFileRead(e.target.files?.[0], setCImage)
                    }
                  />
                </label>
                {uploadingImage && (
                  <div style={{ marginTop: '8px' }}>
                    <div
                      style={{
                        height: '4px',
                        width: '100%',
                        backgroundColor: '#F3E4EE',
                        overflow: 'hidden',
                      }}
                    >
                      <div
                        style={{
                          height: '100%',
                          width: '65%',
                          backgroundColor: '#D47A98',
                        }}
                      />
                    </div>
                    <p style={{ fontSize: '12px', color: '#8E5EA2', marginTop: '4px' }}>
                      Uploading image…
                    </p>
                  </div>
                )}
              </div>

              {cImage && (
                <div className="cm-preview-frame">
                  <img src={cImage} alt="Colour preview" />
                </div>
              )}

              <div className="cm-modal-foot">
                <button
                  type="button"
                  className="btn-outline-plum"
                  onClick={() => setColorModalOpen(false)}
                >
                  Cancel
                </button>
                <button type="submit" className="btn-primary">
                  Save Colour
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Sizes Modal */}
      {sizesModalOpen && (
        <div
          className="cm-modal-backdrop"
          onClick={() => setSizesModalOpen(false)}
        >
          <div
            className="cm-modal"
            role="dialog"
            aria-modal="true"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="cm-modal-head">
              <h2>Manage Sizes</h2>
              <button
                type="button"
                aria-label="Close sizes modal"
                onClick={() => setSizesModalOpen(false)}
              >
                <X size={18} />
              </button>
            </div>

            <div className="pf-stack">
              <div className="admin-field">
                <label>Clothing Size Presets</label>
                <div className="pm-sub-pills">
                  {CLOTHING_PRESETS.map((sz) => (
                    <button
                      key={sz}
                      type="button"
                      className={`pm-sub-pill ${
                        sizes.includes(sz) ? 'is-selected' : ''
                      }`}
                      onClick={() => toggleSize(sz)}
                    >
                      {sz}
                    </button>
                  ))}
                </div>
              </div>

              <div className="admin-field">
                <label>Shoe Size Presets</label>
                <div className="pm-sub-pills">
                  {SHOE_PRESETS.map((sz) => (
                    <button
                      key={sz}
                      type="button"
                      className={`pm-sub-pill ${
                        sizes.includes(sz) ? 'is-selected' : ''
                      }`}
                      onClick={() => toggleSize(sz)}
                    >
                      {sz}
                    </button>
                  ))}
                </div>
              </div>

              <div className="admin-field">
                <label>Custom Size</label>
                <div className="pm-url-row">
                  <input
                    type="text"
                    value={customSizeInput}
                    onChange={(e) => setCustomSizeInput(e.target.value)}
                    placeholder="e.g. One Size, 43..."
                    className="pf-input"
                  />
                  <button
                    type="button"
                    className="btn-outline-plum"
                    onClick={handleAddCustomSize}
                  >
                    Add
                  </button>
                </div>
              </div>

              <div className="cm-modal-foot">
                <button
                  type="button"
                  className="btn-primary"
                  onClick={() => setSizesModalOpen(false)}
                >
                  Done
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {toast && (
        <div className="cm-toast" role="status">
          {toast}
        </div>
      )}
    </div>
  );
}

export default ProductForm;
