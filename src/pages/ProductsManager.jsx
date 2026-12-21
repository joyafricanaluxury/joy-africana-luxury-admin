import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Plus, Search, Pencil, Trash2 } from 'lucide-react';
import { apiFetch, resolveImageUrl } from '../services/api';
import { formatNaira } from '../data/seed';
import './ProductsManager.css';

function ProductsManager() {
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);

  const [searchQuery, setSearchQuery] = useState('');
  const [catFilter, setCatFilter] = useState('all');
  const [stockFilter, setStockFilter] = useState('all');
  const [toast, setToast] = useState(null);

  useEffect(() => {
    apiFetch('/api/admin/categories')
      .then((res) => setCategories(res?.categories || []))
      .catch(() => {});
  }, []);

  const loadProducts = async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (searchQuery.trim()) params.set('search', searchQuery.trim());
      if (catFilter !== 'all') params.set('categoryId', catFilter);
      if (stockFilter === 'in') params.set('stockStatus', 'in_stock');
      else if (stockFilter === 'out') params.set('stockStatus', 'out_of_stock');

      const qs = params.toString();
      const res = await apiFetch(`/api/admin/products${qs ? `?${qs}` : ''}`);
      const items = (res?.products || []).map((p) => {
        const hasVariants = p.totalVariants > 0;
        const inStock = hasVariants ? p.inStockVariants > 0 : p.defaultInStock;
        return {
          ...p,
          price: p.fallbackPrice,
          image: resolveImageUrl(p.defaultImages?.[0] || ''),
          inStock,
          categoryName: p.category?.name || '',
          subCategoryNames: (p.subCategories || []).map((s) => s.name),
        };
      });
      setProducts(items);
    } catch (err) {
      setToast(err.message || 'Failed to load products.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const t = setTimeout(() => {
      loadProducts();
    }, 200);
    return () => clearTimeout(t);
  }, [searchQuery, catFilter, stockFilter]);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 2800);
    return () => clearTimeout(t);
  }, [toast]);

  const filteredProducts = products;

  const handleDeleteProduct = async (prod) => {
    if (!window.confirm(`Delete "${prod.name}"?`)) return;
    try {
      await apiFetch(`/api/admin/products/${prod.id}`, {
        method: 'DELETE',
      });
      setToast(`Deleted "${prod.name}"`);
      await loadProducts();
    } catch (err) {
      setToast(err.message || 'Failed to delete product.');
    }
  };

  return (
    <div className="pm-page">
      {/* Header Bar */}
      <div className="pm-header">
        <div className="pm-title-wrap">
          <div>
            <span className="dash-eyebrow">Catalog</span>
            <h1 className="dash-title">Products</h1>
          </div>
          <span className="pm-count-badge">{products.length}</span>
        </div>

        <Link to="/products/new" className="btn-primary">
          <Plus size={14} strokeWidth={1.6} />
          <span>Add Product</span>
        </Link>
      </div>

      {/* Filter Controls */}
      <div className="pm-filters">
        <div className="pm-search-box">
          <Search size={15} strokeWidth={1.5} className="pm-search-icon" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search by product name or sub-category..."
            aria-label="Search products"
          />
        </div>

        <select
          value={stockFilter}
          onChange={(e) => setStockFilter(e.target.value)}
          className="pm-stock-select"
          aria-label="Filter by stock status"
        >
          <option value="all">All Statuses</option>
          <option value="in">In Stock</option>
          <option value="out">Out of Stock</option>
        </select>
      </div>

      <div className="cm-filter-strip">
        <button
          type="button"
          className={`cm-filter-pill ${catFilter === 'all' ? 'is-active' : ''}`}
          onClick={() => setCatFilter('all')}
        >
          All
        </button>
        {categories.map((cat) => (
          <button
            key={cat.id}
            type="button"
            className={`cm-filter-pill ${
              catFilter === cat.id ? 'is-active' : ''
            }`}
            onClick={() => setCatFilter(cat.id)}
          >
            {cat.name}
          </button>
        ))}
      </div>

      {/* Mobile-Friendly Product List Items */}
      <div className="pm-list-card">
        {filteredProducts.length === 0 ? (
          <p className="pm-empty">No products match your current filters.</p>
        ) : (
          filteredProducts.map((prod) => {
            const thumb = prod.image;
            const colorCount = prod.coloursCount || 0;
            const sizeList = prod.sizes?.length ? prod.sizes.join(', ') : null;
            const varSummary =
              colorCount || sizeList
                ? [
                    colorCount ? `${colorCount} Colors` : null,
                    sizeList ? `Sizes: ${sizeList}` : null,
                  ]
                    .filter(Boolean)
                    .join(' • ')
                : 'No Variations';

            const variantEntries = prod.variants
              ? Object.values(prod.variants)
              : [];
            const totalVars = variantEntries.length;
            const inVars = variantEntries.filter((v) => v.inStock !== false).length;
            const stockBadgeText =
              totalVars > 0
                ? inVars === 0
                  ? 'Out of Stock'
                  : `${inVars} of ${totalVars} Variants In Stock`
                : prod.inStock
                ? 'In Stock'
                : 'Out of Stock';
            const isAnyInStock = totalVars > 0 ? inVars > 0 : prod.inStock;

            return (
              <article key={prod.id} className="pm-item-row">
                <div className="pm-item-left">
                  <div className="pm-thumb">
                    <img src={thumb} alt={prod.name} loading="lazy" />
                  </div>
                  <div className="pm-item-info">
                    <div className="pm-item-title-row">
                      <h2 className="pm-item-name">{prod.name}</h2>
                      <span
                        className={`pm-stock-pill ${
                          isAnyInStock ? 'is-in' : 'is-out'
                        }`}
                      >
                        {stockBadgeText}
                      </span>
                    </div>
                    <p className="pm-item-cats">
                      {prod.categoryName}
                      {prod.subCategories?.length
                        ? ` • ${prod.subCategories.join(', ')}`
                        : ''}
                    </p>
                    <p className="pm-item-vars">{varSummary}</p>
                  </div>
                </div>

                <div className="pm-item-right">
                  <span className="pm-item-price">
                    {formatNaira(prod.fallbackPrice ?? prod.price)}
                  </span>
                  <button
                    type="button"
                    className="pm-toggle-stock-btn"
                    onClick={() => handleToggleStock(prod)}
                  >
                    {prod.inStock ? 'Mark Out' : 'Mark In'}
                  </button>
                  <Link
                    to={`/products/${prod.id}/edit`}
                    className="cm-action-btn"
                  >
                    <Pencil size={13} strokeWidth={1.5} />
                    <span>Edit</span>
                  </Link>
                  <button
                    type="button"
                    className="cm-action-btn cm-delete-btn"
                    onClick={() => handleDeleteProduct(prod)}
                  >
                    <Trash2 size={13} strokeWidth={1.5} />
                    <span>Delete</span>
                  </button>
                </div>
              </article>
            );
          })
        )}
      </div>

      {toast && (
        <div className="cm-toast" role="status">
          {toast}
        </div>
      )}
    </div>
  );
}

export default ProductsManager;
