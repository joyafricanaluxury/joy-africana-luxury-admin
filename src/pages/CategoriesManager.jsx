import { useState, useEffect } from 'react';
import { Plus, Pencil, Trash2, X, Upload, AlertCircle } from 'lucide-react';
import { adminStore } from '../services/adminStore';
import './CategoriesManager.css';

function toSlug(str) {
  return str
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

function CategoriesManager() {
  const [categories, setCategories] = useState(() => adminStore.getCategories());
  const [subCategories, setSubCategories] = useState(() =>
    adminStore.getSubCategories()
  );
  const [products] = useState(() => adminStore.getProducts());

  const [activeTab, setActiveTab] = useState('main');
  const [subFilter, setSubFilter] = useState('all');
  const [toast, setToast] = useState(null);
  const [warningMsg, setWarningMsg] = useState(null);

  // Main Category Modal State
  const [catModalOpen, setCatModalOpen] = useState(false);
  const [editingCat, setEditingCat] = useState(null);
  const [catName, setCatName] = useState('');
  const [catSlug, setCatSlug] = useState('');
  const [catImage, setCatImage] = useState('');

  // Sub-Category Modal State
  const [subModalOpen, setSubModalOpen] = useState(false);
  const [editingSub, setEditingSub] = useState(null);
  const [subParentId, setSubParentId] = useState('');
  const [subName, setSubName] = useState('');
  const [subSlug, setSubSlug] = useState('');
  const [subImage, setSubImage] = useState('');

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 2800);
    return () => clearTimeout(t);
  }, [toast]);

  const handleFilePreview = (file, setter) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') setter(reader.result);
    };
    reader.readAsDataURL(file);
  };

  // Main Category Handlers
  const openAddCategory = () => {
    setEditingCat(null);
    setCatName('');
    setCatSlug('');
    setCatImage('');
    setCatModalOpen(true);
  };

  const openEditCategory = (cat) => {
    setEditingCat(cat);
    setCatName(cat.name);
    setCatSlug(cat.slug);
    setCatImage(cat.image || '');
    setCatModalOpen(true);
  };

  const handleSaveCategory = (e) => {
    e.preventDefault();
    if (!catName.trim()) return;
    const finalSlug = catSlug.trim() || toSlug(catName);
    let updated;
    if (editingCat) {
      updated = categories.map((c) =>
        c.id === editingCat.id
          ? { ...c, name: catName.trim(), slug: finalSlug, image: catImage.trim() }
          : c
      );
      setToast(`Updated category "${catName.trim()}"`);
    } else {
      const newCat = {
        id: finalSlug || `cat-${Date.now()}`,
        name: catName.trim(),
        slug: finalSlug,
        image:
          catImage.trim() ||
          'https://images.unsplash.com/photo-1515886657613-9f3515b0c78f?auto=format&fit=crop&w=900&q=80',
      };
      updated = [...categories, newCat];
      setToast(`Created category "${newCat.name}"`);
    }
    setCategories(updated);
    adminStore.saveCategories(updated);
    setCatModalOpen(false);
  };

  const handleDeleteCategory = (cat) => {
    const attachedSubs = subCategories.filter(
      (s) => s.parentCategoryId === cat.id
    ).length;
    const attachedProds = products.filter(
      (p) => p.category === cat.name
    ).length;

    if (attachedSubs > 0 || attachedProds > 0) {
      setWarningMsg(
        `Cannot delete "${cat.name}" while it has ${attachedSubs} sub-categories and ${attachedProds} products attached.`
      );
      return;
    }
    const updated = categories.filter((c) => c.id !== cat.id);
    setCategories(updated);
    adminStore.saveCategories(updated);
    setToast(`Deleted category "${cat.name}"`);
  };

  // Sub-Category Handlers
  const openAddSubCategory = () => {
    setEditingSub(null);
    setSubParentId(categories[0]?.id || '');
    setSubName('');
    setSubSlug('');
    setSubImage('');
    setSubModalOpen(true);
  };

  const openEditSubCategory = (sub) => {
    setEditingSub(sub);
    setSubParentId(sub.parentCategoryId);
    setSubName(sub.name);
    setSubSlug(sub.slug);
    setSubImage(sub.image || '');
    setSubModalOpen(true);
  };

  const handleSaveSubCategory = (e) => {
    e.preventDefault();
    if (!subName.trim() || !subParentId) return;
    const parent = categories.find((c) => c.id === subParentId);
    const finalSlug = subSlug.trim() || toSlug(subName);
    let updated;
    if (editingSub) {
      updated = subCategories.map((s) =>
        s.id === editingSub.id
          ? {
              ...s,
              name: subName.trim(),
              slug: finalSlug,
              parentCategoryId: subParentId,
              parentCategoryName: parent?.name || s.parentCategoryName,
              image: subImage.trim(),
            }
          : s
      );
      setToast(`Updated sub-category "${subName.trim()}"`);
    } else {
      const newSub = {
        id: finalSlug || `sub-${Date.now()}`,
        name: subName.trim(),
        slug: finalSlug,
        parentCategoryId: subParentId,
        parentCategoryName: parent?.name || '',
        image:
          subImage.trim() ||
          'https://images.unsplash.com/photo-1595777457583-95e059d581b8?auto=format&fit=crop&w=900&q=80',
      };
      updated = [...subCategories, newSub];
      setToast(`Created sub-category "${newSub.name}"`);
    }
    setSubCategories(updated);
    adminStore.saveSubCategories(updated);
    setSubModalOpen(false);
  };

  const handleDeleteSubCategory = (sub) => {
    if (!window.confirm(`Delete sub-category "${sub.name}"?`)) return;
    const updated = subCategories.filter((s) => s.id !== sub.id);
    setSubCategories(updated);
    adminStore.saveSubCategories(updated);
    setToast(`Deleted sub-category "${sub.name}"`);
  };

  const filteredSubs =
    subFilter === 'all'
      ? subCategories
      : subCategories.filter((s) => s.parentCategoryId === subFilter);

  return (
    <div className="cm-page">
      {/* Top Header Bar */}
      <div className="cm-header">
        <div>
          <span className="dash-eyebrow">Catalog Structure</span>
          <h1 className="dash-title">Categories &amp; Sub-Categories</h1>
        </div>
        <div className="cm-header-actions">
          <button
            type="button"
            className="btn-outline-plum"
            onClick={openAddCategory}
          >
            <Plus size={14} strokeWidth={1.6} />
            <span>Add Category</span>
          </button>
          <button
            type="button"
            className="btn-primary"
            onClick={openAddSubCategory}
          >
            <Plus size={14} strokeWidth={1.6} />
            <span>Add Sub-Category</span>
          </button>
        </div>
      </div>

      {/* Inline Delete Protection Warning */}
      {warningMsg && (
        <div className="cm-warning" role="alert">
          <div className="cm-warning-text">
            <AlertCircle size={16} strokeWidth={1.6} />
            <span>{warningMsg}</span>
          </div>
          <button
            type="button"
            aria-label="Dismiss warning"
            onClick={() => setWarningMsg(null)}
          >
            <X size={15} />
          </button>
        </div>
      )}

      {/* Flush-Underline Tabs */}
      <div className="cm-tabs-bar" role="tablist">
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'main'}
          className={`cm-tab ${activeTab === 'main' ? 'is-active' : ''}`}
          onClick={() => setActiveTab('main')}
        >
          <span>Main Categories</span>
          <span className="cm-tab-badge">{categories.length}</span>
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'sub'}
          className={`cm-tab ${activeTab === 'sub' ? 'is-active' : ''}`}
          onClick={() => setActiveTab('sub')}
        >
          <span>Sub-Categories</span>
          <span className="cm-tab-badge">{subCategories.length}</span>
        </button>
      </div>

      {/* Main Categories Tab */}
      {activeTab === 'main' && (
        <div className="cm-list">
          {categories.map((cat) => {
            const subCount = subCategories.filter(
              (s) => s.parentCategoryId === cat.id
            ).length;
            const prodCount = products.filter(
              (p) => p.category === cat.name
            ).length;

            return (
              <article key={cat.id} className="cm-card">
                <div className="cm-thumb">
                  <img src={cat.image} alt={cat.name} loading="lazy" />
                </div>
                <div className="cm-info">
                  <h2 className="cm-name">{cat.name}</h2>
                  <span className="cm-slug">/{cat.slug}</span>
                  <div className="cm-badges">
                    <span className="cm-badge">
                      {subCount} Sub-Categories
                    </span>
                    <span className="cm-badge">{prodCount} Products</span>
                  </div>
                </div>
                <div className="cm-actions">
                  <button
                    type="button"
                    className="cm-action-btn"
                    onClick={() => openEditCategory(cat)}
                  >
                    <Pencil size={14} strokeWidth={1.5} />
                    <span>Edit</span>
                  </button>
                  <button
                    type="button"
                    className="cm-action-btn cm-delete-btn"
                    onClick={() => handleDeleteCategory(cat)}
                  >
                    <Trash2 size={14} strokeWidth={1.5} />
                    <span>Delete</span>
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Sub-Categories Tab */}
      {activeTab === 'sub' && (
        <div>
          <div className="cm-filter-strip">
            <button
              type="button"
              className={`cm-filter-pill ${
                subFilter === 'all' ? 'is-active' : ''
              }`}
              onClick={() => setSubFilter('all')}
            >
              All
            </button>
            {categories.map((cat) => (
              <button
                key={cat.id}
                type="button"
                className={`cm-filter-pill ${
                  subFilter === cat.id ? 'is-active' : ''
                }`}
                onClick={() => setSubFilter(cat.id)}
              >
                {cat.name}
              </button>
            ))}
          </div>

          <div className="cm-list">
            {filteredSubs.map((sub) => {
              const prodCount = products.filter((p) =>
                p.subCategories?.includes(sub.name)
              ).length;

              return (
                <article key={sub.id} className="cm-card">
                  <div className="cm-thumb">
                    <img src={sub.image} alt={sub.name} loading="lazy" />
                  </div>
                  <div className="cm-info">
                    <h2 className="cm-name">{sub.name}</h2>
                    <div className="cm-badges">
                      <span className="cm-parent-badge">
                        {sub.parentCategoryName}
                      </span>
                      <span className="cm-badge">{prodCount} Products</span>
                    </div>
                  </div>
                  <div className="cm-actions">
                    <button
                      type="button"
                      className="cm-action-btn"
                      onClick={() => openEditSubCategory(sub)}
                    >
                      <Pencil size={14} strokeWidth={1.5} />
                      <span>Edit</span>
                    </button>
                    <button
                      type="button"
                      className="cm-action-btn cm-delete-btn"
                      onClick={() => handleDeleteSubCategory(sub)}
                    >
                      <Trash2 size={14} strokeWidth={1.5} />
                      <span>Delete</span>
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      )}

      {/* Add / Edit Main Category Modal */}
      {catModalOpen && (
        <div
          className="cm-modal-backdrop"
          onClick={() => setCatModalOpen(false)}
        >
          <div
            className="cm-modal"
            role="dialog"
            aria-modal="true"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="cm-modal-head">
              <h2>{editingCat ? 'Edit Category' : 'Add Category'}</h2>
              <button
                type="button"
                aria-label="Close modal"
                onClick={() => setCatModalOpen(false)}
              >
                <X size={18} />
              </button>
            </div>
            <form className="cm-modal-form" onSubmit={handleSaveCategory}>
              <div className="admin-field">
                <label htmlFor="cat-name">Category Name *</label>
                <input
                  id="cat-name"
                  type="text"
                  required
                  value={catName}
                  onChange={(e) => {
                    setCatName(e.target.value);
                    if (!editingCat) setCatSlug(toSlug(e.target.value));
                  }}
                />
              </div>
              <div className="admin-field">
                <label htmlFor="cat-slug">Slug</label>
                <input
                  id="cat-slug"
                  type="text"
                  value={catSlug}
                  onChange={(e) => setCatSlug(toSlug(e.target.value))}
                />
              </div>
              <div className="admin-field">
                <label htmlFor="cat-img">Portrait Cover Image URL (3:4)</label>
                <input
                  id="cat-img"
                  type="url"
                  value={catImage}
                  onChange={(e) => setCatImage(e.target.value)}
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
                      handleFilePreview(e.target.files?.[0], setCatImage)
                    }
                  />
                </label>
              </div>
              {catImage && (
                <div className="cm-preview-frame">
                  <img src={catImage} alt="Preview" />
                </div>
              )}
              <div className="cm-modal-foot">
                <button
                  type="button"
                  className="btn-outline-plum"
                  onClick={() => setCatModalOpen(false)}
                >
                  Cancel
                </button>
                <button type="submit" className="btn-primary">
                  Save Category
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Add / Edit Sub-Category Modal */}
      {subModalOpen && (
        <div
          className="cm-modal-backdrop"
          onClick={() => setSubModalOpen(false)}
        >
          <div
            className="cm-modal"
            role="dialog"
            aria-modal="true"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="cm-modal-head">
              <h2>
                {editingSub ? 'Edit Sub-Category' : 'Add Sub-Category'}
              </h2>
              <button
                type="button"
                aria-label="Close modal"
                onClick={() => setSubModalOpen(false)}
              >
                <X size={18} />
              </button>
            </div>
            <form className="cm-modal-form" onSubmit={handleSaveSubCategory}>
              <div className="admin-field">
                <label htmlFor="sub-parent">Parent Main Category *</label>
                <select
                  id="sub-parent"
                  required
                  value={subParentId}
                  onChange={(e) => setSubParentId(e.target.value)}
                >
                  {categories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>
              <div className="admin-field">
                <label htmlFor="sub-name">Sub-Category Name *</label>
                <input
                  id="sub-name"
                  type="text"
                  required
                  value={subName}
                  onChange={(e) => {
                    setSubName(e.target.value);
                    if (!editingSub) setSubSlug(toSlug(e.target.value));
                  }}
                />
              </div>
              <div className="admin-field">
                <label htmlFor="sub-slug">Slug</label>
                <input
                  id="sub-slug"
                  type="text"
                  value={subSlug}
                  onChange={(e) => setSubSlug(toSlug(e.target.value))}
                />
              </div>
              <div className="admin-field">
                <label htmlFor="sub-img">Portrait Cover Image URL (3:4)</label>
                <input
                  id="sub-img"
                  type="url"
                  value={subImage}
                  onChange={(e) => setSubImage(e.target.value)}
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
                      handleFilePreview(e.target.files?.[0], setSubImage)
                    }
                  />
                </label>
              </div>
              {subImage && (
                <div className="cm-preview-frame">
                  <img src={subImage} alt="Preview" />
                </div>
              )}
              <div className="cm-modal-foot">
                <button
                  type="button"
                  className="btn-outline-plum"
                  onClick={() => setSubModalOpen(false)}
                >
                  Cancel
                </button>
                <button type="submit" className="btn-primary">
                  Save Sub-Category
                </button>
              </div>
            </form>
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

export default CategoriesManager;
