import { useState, useEffect, useMemo } from 'react';
import { Plus, Search, Pencil, Trash2, X, MapPin } from 'lucide-react';
import { adminStore } from '../services/adminStore';
import { formatNaira } from '../data/seed';
import {
  COUNTRIES,
  getStatesForCountry,
  getCitiesForState,
  getRegionsForCity,
} from '../data/locations';
import './DeliveryManager.css';

const SCOPE_PILLS = [
  { id: 'all', label: 'All Zones' },
  { id: 'abuja', label: 'Abuja (FCT)' },
  { id: 'nigeria-other', label: 'Other Nigerian States' },
  { id: 'international', label: 'International' },
  { id: 'paused', label: 'Paused' },
];

const TIMEFRAME_PRESETS = [
  'Within 24 hours',
  '3–5 working days',
  '5–12 working days',
];

function DeliveryManager() {
  const [zones, setZones] = useState(() => adminStore.getDeliveryZones());
  const [pickup, setPickup] = useState(() => adminStore.getPickupSettings());
  const [editingPickup, setEditingPickup] = useState(false);

  const [searchQuery, setSearchQuery] = useState('');
  const [scopeFilter, setScopeFilter] = useState('all');
  const [toast, setToast] = useState(null);

  // Zone Modal State
  const [modalOpen, setModalOpen] = useState(false);
  const [editingZone, setEditingZone] = useState(null);
  const [country, setCountry] = useState('Nigeria');
  const [stateName, setStateName] = useState('FCT');
  const [city, setCity] = useState('Abuja');
  const [region, setRegion] = useState('');
  const [fee, setFee] = useState('');
  const [estimatedTimeframe, setEstimatedTimeframe] =
    useState('Within 24 hours');
  const [isActive, setIsActive] = useState(true);
  const [modalError, setModalError] = useState('');

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 2800);
    return () => clearTimeout(t);
  }, [toast]);

  const handleSavePickup = (e) => {
    e.preventDefault();
    adminStore.savePickupSettings(pickup);
    setEditingPickup(false);
    setToast('Store pickup settings saved');
  };

  const openAddZone = () => {
    setEditingZone(null);
    setCountry('Nigeria');
    setStateName('FCT');
    setCity('Abuja');
    setRegion('');
    setFee('');
    setEstimatedTimeframe('Within 24 hours');
    setIsActive(true);
    setModalError('');
    setModalOpen(true);
  };

  const openEditZone = (zone) => {
    setEditingZone(zone);
    setCountry(zone.country);
    setStateName(zone.state);
    setCity(zone.city);
    setRegion(zone.region);
    setFee(String(zone.fee));
    setEstimatedTimeframe(zone.estimatedTimeframe || 'Within 24 hours');
    setIsActive(zone.isActive !== false);
    setModalError('');
    setModalOpen(true);
  };

  const handleCountryChange = (newCountry) => {
    setCountry(newCountry);
    const nextStates = getStatesForCountry(newCountry);
    const firstState = nextStates[0] || '';
    setStateName(firstState);
    const nextCities = getCitiesForState(newCountry, firstState);
    const firstCity = nextCities[0] || '';
    setCity(firstCity);
    setRegion('');
    setEstimatedTimeframe(
      newCountry === 'Nigeria'
        ? firstCity === 'Abuja'
          ? 'Within 24 hours'
          : '3–5 working days'
        : '5–12 working days'
    );
  };

  const handleStateChange = (newState) => {
    setStateName(newState);
    const nextCities = getCitiesForState(country, newState);
    const firstCity = nextCities[0] || '';
    setCity(firstCity);
    setRegion('');
    if (country === 'Nigeria') {
      setEstimatedTimeframe(
        firstCity === 'Abuja' ? 'Within 24 hours' : '3–5 working days'
      );
    }
  };

  const handleCityChange = (newCity) => {
    setCity(newCity);
    setRegion('');
  };

  const handleSaveZone = (e) => {
    e.preventDefault();
    if (!region || fee === '') {
      setModalError('Please select a Region / Area and enter a delivery fee.');
      return;
    }

    const isDuplicate = zones.some(
      (z) =>
        z.id !== editingZone?.id &&
        z.country === country &&
        z.state === stateName &&
        z.city === city &&
        z.region === region
    );
    if (isDuplicate) {
      setModalError(
        `A delivery zone for ${region}, ${city}, ${stateName} already exists.`
      );
      return;
    }
    setModalError('');

    const payload = {
      id: editingZone
        ? editingZone.id
        : `${region.toLowerCase().replace(/\s+/g, '-')}-${Date.now()}`,
      country: country.trim() || 'Nigeria',
      state: stateName.trim(),
      city: city.trim(),
      region: region.trim(),
      fee: Number(fee),
      estimatedTimeframe: estimatedTimeframe.trim() || 'Within 24 hours',
      isActive,
    };

    const updated = editingZone
      ? zones.map((z) => (z.id === editingZone.id ? payload : z))
      : [payload, ...zones];

    setZones(updated);
    adminStore.saveDeliveryZones(updated);
    setModalOpen(false);
    setToast(
      editingZone
        ? `Updated zone "${payload.region}"`
        : `Added zone "${payload.region}"`
    );
  };

  const handleToggleZoneActive = (zone) => {
    const updated = zones.map((z) =>
      z.id === zone.id ? { ...z, isActive: !z.isActive } : z
    );
    setZones(updated);
    adminStore.saveDeliveryZones(updated);
    setToast(
      `"${zone.region}" ${!zone.isActive ? 'activated' : 'paused'}`
    );
  };

  const handleDeleteZone = (zone) => {
    if (!window.confirm(`Delete delivery zone "${zone.region}"?`)) return;
    const updated = zones.filter((z) => z.id !== zone.id);
    setZones(updated);
    adminStore.saveDeliveryZones(updated);
    setToast(`Deleted zone "${zone.region}"`);
  };

  const filteredZones = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return zones.filter((z) => {
      if (scopeFilter === 'abuja') {
        if (z.country !== 'Nigeria' || z.city !== 'Abuja') return false;
      } else if (scopeFilter === 'nigeria-other') {
        if (z.country !== 'Nigeria' || z.city === 'Abuja') return false;
      } else if (scopeFilter === 'international') {
        if (z.country === 'Nigeria') return false;
      } else if (scopeFilter === 'paused') {
        if (z.isActive) return false;
      }

      if (!q) return true;
      return (
        z.region.toLowerCase().includes(q) ||
        z.city.toLowerCase().includes(q) ||
        z.state.toLowerCase().includes(q) ||
        z.country.toLowerCase().includes(q)
      );
    });
  }, [zones, scopeFilter, searchQuery]);

  return (
    <div className="dm-page">
      {/* Top Header Bar */}
      <div className="pm-header">
        <div className="pm-title-wrap">
          <div>
            <span className="dash-eyebrow">Logistics</span>
            <h1 className="dash-title">Delivery Zones &amp; Fees</h1>
          </div>
          <span className="pm-count-badge">{zones.length}</span>
        </div>

        <button type="button" className="btn-primary" onClick={openAddZone}>
          <Plus size={14} strokeWidth={1.6} />
          <span>Add Delivery Zone</span>
        </button>
      </div>

      {/* Physical Shop Collection Card */}
      <section className="dm-pickup-card">
        <div className="dm-pickup-head">
          <div className="dm-pickup-title-wrap">
            <MapPin size={18} strokeWidth={1.5} className="dm-pickup-icon" />
            <div>
              <h2>Online Order &amp; Shop Collection (Store Pickup)</h2>
              <span className="dm-pickup-status">
                {pickup.enabled ? 'Enabled' : 'Disabled'} &middot; Fee:{' '}
                {pickup.fee === 0 ? 'Free (₦0)' : formatNaira(pickup.fee)}
              </span>
            </div>
          </div>

          <div className="dm-pickup-actions">
            <label className="pm-check-label">
              <input
                type="checkbox"
                checked={pickup.enabled}
                onChange={(e) => {
                  const next = { ...pickup, enabled: e.target.checked };
                  setPickup(next);
                  adminStore.savePickupSettings(next);
                  setToast(
                    `Store pickup ${next.enabled ? 'enabled' : 'disabled'}`
                  );
                }}
              />
              <span>Enable Pickup</span>
            </label>
            <button
              type="button"
              className="cm-action-btn"
              onClick={() => setEditingPickup((prev) => !prev)}
            >
              {editingPickup ? 'Cancel' : 'Edit Pickup Details'}
            </button>
          </div>
        </div>

        {editingPickup ? (
          <form className="dm-pickup-form" onSubmit={handleSavePickup}>
            <div className="admin-field">
              <label htmlFor="pk-addr">Shop Address</label>
              <input
                id="pk-addr"
                type="text"
                required
                value={pickup.address}
                onChange={(e) =>
                  setPickup({ ...pickup, address: e.target.value })
                }
              />
            </div>
            <div className="pm-field-row-2">
              <div className="admin-field">
                <label htmlFor="pk-fee">Pickup Fee (₦)</label>
                <input
                  id="pk-fee"
                  type="number"
                  min="0"
                  value={pickup.fee}
                  onChange={(e) =>
                    setPickup({ ...pickup, fee: Number(e.target.value) || 0 })
                  }
                />
              </div>
              <div className="admin-field">
                <label htmlFor="pk-inst">Collection Instructions</label>
                <input
                  id="pk-inst"
                  type="text"
                  value={pickup.instructions}
                  onChange={(e) =>
                    setPickup({ ...pickup, instructions: e.target.value })
                  }
                />
              </div>
            </div>
            <div>
              <button type="submit" className="btn-primary">
                Save Pickup Settings
              </button>
            </div>
          </form>
        ) : (
          <div className="dm-pickup-summary">
            <p>
              <strong>Shop Address:</strong> {pickup.address}
            </p>
            <p>
              <strong>Instructions:</strong> {pickup.instructions}
            </p>
          </div>
        )}
      </section>

      {/* Search & Scope Filter Bar */}
      <div className="pm-filters">
        <div className="pm-search-box">
          <Search size={15} strokeWidth={1.5} className="pm-search-icon" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search by Region/Area, City, State, or Country..."
            aria-label="Search delivery zones"
          />
        </div>
      </div>

      <div className="cm-filter-strip">
        {SCOPE_PILLS.map((pill) => (
          <button
            key={pill.id}
            type="button"
            className={`cm-filter-pill ${
              scopeFilter === pill.id ? 'is-active' : ''
            }`}
            onClick={() => setScopeFilter(pill.id)}
          >
            {pill.label}
          </button>
        ))}
      </div>

      {/* Vertical List Items */}
      <div className="pm-list-card">
        {filteredZones.length === 0 ? (
          <p className="pm-empty">No delivery zones match your search.</p>
        ) : (
          filteredZones.map((zone) => (
            <article key={zone.id} className="dm-row">
              <div className="dm-left">
                <div className="dm-top-line">
                  <h3 className="dm-region">{zone.region}</h3>
                  <span
                    className={`pm-stock-pill ${
                      zone.isActive ? 'is-in' : 'is-out'
                    }`}
                  >
                    {zone.isActive ? 'Active' : 'Paused'}
                  </span>
                </div>
                <p className="dm-meta">
                  {zone.city}, {zone.state}, {zone.country} &bull;{' '}
                  {zone.estimatedTimeframe}
                </p>
              </div>

              <div className="dm-right">
                <span className="dm-fee">{formatNaira(zone.fee)}</span>
                <button
                  type="button"
                  className="pm-toggle-stock-btn"
                  onClick={() => handleToggleZoneActive(zone)}
                >
                  {zone.isActive ? 'Pause' : 'Activate'}
                </button>
                <button
                  type="button"
                  className="cm-action-btn"
                  onClick={() => openEditZone(zone)}
                >
                  <Pencil size={13} strokeWidth={1.5} />
                  <span>Edit</span>
                </button>
                <button
                  type="button"
                  className="cm-action-btn cm-delete-btn"
                  onClick={() => handleDeleteZone(zone)}
                >
                  <Trash2 size={13} strokeWidth={1.5} />
                  <span>Delete</span>
                </button>
              </div>
            </article>
          ))
        )}
      </div>

      {/* Add / Edit Delivery Zone Modal */}
      {modalOpen && (
        <div
          className="cm-modal-backdrop"
          onClick={() => setModalOpen(false)}
        >
          <div
            className="cm-modal"
            role="dialog"
            aria-modal="true"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="cm-modal-head">
              <h2>
                {editingZone ? 'Edit Delivery Zone' : 'Add Delivery Zone'}
              </h2>
              <button
                type="button"
                aria-label="Close modal"
                onClick={() => setModalOpen(false)}
              >
                <X size={18} />
              </button>
            </div>

            <form className="cm-modal-form" onSubmit={handleSaveZone}>
              {modalError && (
                <p className="admin-login-error" role="alert">
                  {modalError}
                </p>
              )}

              <div className="pm-field-row-2">
                <div className="admin-field">
                  <label htmlFor="dz-country">Country *</label>
                  <select
                    id="dz-country"
                    required
                    value={country}
                    onChange={(e) => handleCountryChange(e.target.value)}
                  >
                    {COUNTRIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="admin-field">
                  <label htmlFor="dz-state">State / Province *</label>
                  <select
                    id="dz-state"
                    required
                    value={stateName}
                    onChange={(e) => handleStateChange(e.target.value)}
                  >
                    {getStatesForCountry(country).map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="pm-field-row-2">
                <div className="admin-field">
                  <label htmlFor="dz-city">City *</label>
                  <select
                    id="dz-city"
                    required
                    value={city}
                    onChange={(e) => handleCityChange(e.target.value)}
                  >
                    {getCitiesForState(country, stateName).map((ct) => (
                      <option key={ct} value={ct}>
                        {ct}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="admin-field">
                  <label htmlFor="dz-region">Region / Area / LGA *</label>
                  <select
                    id="dz-region"
                    required
                    value={region}
                    onChange={(e) => setRegion(e.target.value)}
                  >
                    <option value="">Select Region / Area</option>
                    {getRegionsForCity(city).map((r) => (
                      <option key={r} value={r}>
                        {r}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="admin-field">
                <label htmlFor="dz-fee">Delivery Fee (₦) *</label>
                <input
                  id="dz-fee"
                  type="number"
                  min="0"
                  required
                  value={fee}
                  onChange={(e) => setFee(e.target.value)}
                />
              </div>

              <div className="admin-field">
                <label htmlFor="dz-time">Estimated Delivery Timeframe *</label>
                <select
                  id="dz-time"
                  required
                  value={estimatedTimeframe}
                  onChange={(e) => setEstimatedTimeframe(e.target.value)}
                >
                  {TIMEFRAME_PRESETS.map((preset) => (
                    <option key={preset} value={preset}>
                      {preset}
                    </option>
                  ))}
                </select>
              </div>

              <label className="pm-check-label">
                <input
                  type="checkbox"
                  checked={isActive}
                  onChange={(e) => setIsActive(e.target.checked)}
                />
                <span>Active Zone</span>
              </label>

              <div className="cm-modal-foot">
                <button
                  type="button"
                  className="btn-outline-plum"
                  onClick={() => setModalOpen(false)}
                >
                  Cancel
                </button>
                <button type="submit" className="btn-primary">
                  Save Zone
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

export default DeliveryManager;
