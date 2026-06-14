import React, { useEffect, useMemo, useState } from 'react';
import {
  createReferral,
  fetchAdminData,
  fetchAdmins,
  addAdmin,
  removeAdmin,
  fetchServices,
  saveServices,
  DEFAULT_SERVICES,
} from '../services/data';

export default function AdminPanel({ onClose, user, onLogout }) {
  const [activeTab, setActiveTab] = useState('requests');
  const [data, setData] = useState({ requests: [], referrals: [], visits: [] });
  const [adminsList, setAdminsList] = useState([]);
  const [newAdminEmail, setNewAdminEmail] = useState('');
  const [dataLoading, setDataLoading] = useState(false);
  const [referralLoading, setReferralLoading] = useState(false);
  const [adminActionLoading, setAdminActionLoading] = useState(false);
  const [servicesLoading, setServicesLoading] = useState(false);
  const [servicesSaveLoading, setServicesSaveLoading] = useState(false);
  const [servicesSaved, setServicesSaved] = useState(false);
  const [editServices, setEditServices] = useState(null); // null = not loaded yet
  const [error, setError] = useState('');
  const [referralForm, setReferralForm] = useState({
    email: '',
    phone: '',
    college: '',
    city: '',
    name: '',
    custom: '',
  });
  const [newCode, setNewCode] = useState('');

  // Selected request for details modal
  const [selectedRequest, setSelectedRequest] = useState(null);

  useEffect(() => {
    loadData();
    loadAdmins();
  }, []);

  const loadServicesForEdit = async () => {
    setServicesLoading(true);
    try {
      const svc = await fetchServices();
      // Deep clone for editing
      setEditServices(JSON.parse(JSON.stringify(svc)));
    } catch (err) {
      setError(err.message);
      setEditServices(JSON.parse(JSON.stringify(DEFAULT_SERVICES)));
    } finally {
      setServicesLoading(false);
    }
  };

  const metrics = useMemo(() => {
    const contacted = data.requests.filter((item) => item.status === 'contacted').length;
    return {
      requests: data.requests.length,
      referrals: data.referrals.length,
      visits: data.visits.length,
      contacted,
    };
  }, [data]);

  const loadData = async () => {
    setDataLoading(true);
    try {
      setData(await fetchAdminData());
    } catch (err) {
      setError(err.message);
    } finally {
      setDataLoading(false);
    }
  };

  const loadAdmins = async () => {
    try {
      const list = await fetchAdmins();
      setAdminsList(list || []);
    } catch (err) {
      console.warn('Failed to load admin emails:', err.message);
    }
  };

  const handleAddAdminSubmit = async (e) => {
    e.preventDefault();
    if (!newAdminEmail) return;
    setAdminActionLoading(true);
    setError('');
    try {
      await addAdmin(newAdminEmail);
      setNewAdminEmail('');
      await loadAdmins();
    } catch (err) {
      setError(err.message);
    } finally {
      setAdminActionLoading(false);
    }
  };

  const handleRemoveAdmin = async (email) => {
    if (window.confirm(`Are you sure you want to remove admin access for ${email}?`)) {
      setAdminActionLoading(true);
      setError('');
      try {
        await removeAdmin(email);
        await loadAdmins();
      } catch (err) {
        setError(err.message);
      } finally {
        setAdminActionLoading(false);
      }
    }
  };

  const handleReferralSubmit = async (event) => {
    event.preventDefault();
    setReferralLoading(true);
    setError('');
    try {
      const referral = await createReferral(referralForm);
      setNewCode(referral.code);
      setReferralForm({ email: '', phone: '', college: '', city: '', name: '', custom: '' });
      await loadData();
      setActiveTab('referrals');
    } catch (err) {
      setError(err.message);
    } finally {
      setReferralLoading(false);
    }
  };

  return (
    <section className="section-padding admin-panel">
      <div className="container">
        <div className="admin-header">
          <div>
            <span className="badge-sharp">Admin Panel</span>
            <h2>Requests, Progress &amp; Referrals</h2>
            {user && (
              <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', marginTop: '0.25rem' }}>
                Logged in as <strong>{user.displayName || 'Admin'}</strong>
              </p>
            )}
          </div>
          <div className="admin-actions">
            <button className="btn-sharp-outline" onClick={() => { loadData(); loadAdmins(); }} type="button">
              {dataLoading ? 'Refreshing...' : 'Refresh'}
            </button>
            <button className="btn-sharp" onClick={onClose} type="button">Website</button>
            {onLogout && (
              <button className="btn-sharp-outline" onClick={onLogout} type="button">Logout</button>
            )}
          </div>
        </div>

        {error && <div className="admin-alert">{error}</div>}

        <div className="admin-metrics">
          <Metric label="Forms" value={metrics.requests} />
          <Metric label="Contacted" value={metrics.contacted} />
          <Metric label="Referrals" value={metrics.referrals} />
          <Metric label="Visits" value={metrics.visits} />
        </div>

        <div className="admin-tabs" style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem', marginBottom: '2rem' }}>
          {['requests', 'referrals', 'visits', 'add referral', 'edit services', 'manage admins'].map((tab) => (
            <button
              key={tab}
              type="button"
              className={activeTab === tab ? 'btn-sharp' : 'btn-sharp-outline'}
              onClick={() => {
                setActiveTab(tab);
                if (tab === 'edit services' && !editServices) loadServicesForEdit();
              }}
              style={{ textTransform: 'capitalize' }}
            >
              {tab}
            </button>
          ))}
        </div>

        {activeTab === 'requests' && (
          <div className="table-wrap card-sharp">
            {data.requests.length === 0 ? (
              <p style={{ padding: '2rem', textAlign: 'center', color: 'var(--text-secondary)' }}>No requests yet.</p>
            ) : (
              <table>
                <thead>
                  <tr>
                    <th>Project Title</th>
                    <th>Client Name</th>
                    <th>Email</th>
                    <th>Phone</th>
                    <th>Estimated Price</th>
                    <th>Services</th>
                    <th>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {data.requests.map((row) => (
                    <tr key={row.id}>
                      <td style={{ fontWeight: 700 }}>{row.projectTitle || 'Untitled Project'}</td>
                      <td>{row.name || '-'}</td>
                      <td>{row.email || '-'}</td>
                      <td>{row.phone || '-'}</td>
                      <td style={{ color: 'var(--text-accent)', fontWeight: 'bold' }}>
                        {row.estimatedPrice ? `${row.currency || 'USD'} ${row.estimatedPrice}` : '-'}
                      </td>
                      <td style={{ fontSize: '0.8rem', maxWidth: '200px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                        {(row.customSpecs || []).join(' & ')}
                      </td>
                      <td>
                        <button
                          type="button"
                          className="btn-sharp"
                          style={{ padding: '0.2rem 0.6rem', fontSize: '0.75rem', height: 'auto' }}
                          onClick={() => setSelectedRequest(row)}
                        >
                          View Details
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        )}

        {activeTab === 'referrals' && (
          <>
            {newCode && (
              <div className="admin-alert success">
                Generated referral code: <strong>{newCode}</strong>. Link: /?ref={newCode}
              </div>
            )}
            <DataTable
              empty="No referral codes yet."
              columns={['code', 'name', 'email', 'phone', 'college', 'city', 'visited', 'contacted']}
              rows={data.referrals}
            />
          </>
        )}

        {activeTab === 'visits' && (
          <DataTable
            empty="No referral visits tracked yet."
            columns={['referralCode', 'action', 'matched', 'device', 'country', 'link', 'visitedAt']}
            rows={data.visits}
          />
        )}

        {activeTab === 'add referral' && (
          <form className="card-sharp admin-referral-form" onSubmit={handleReferralSubmit}>
            {Object.keys(referralForm).map((field) => (
              <div key={field}>
                <label style={{ textTransform: 'capitalize' }}>{field}</label>
                <input
                  className="input-sharp"
                  value={referralForm[field]}
                  onChange={(event) => setReferralForm({ ...referralForm, [field]: event.target.value })}
                  required={field === 'name'}
                />
              </div>
            ))}
            <button className="btn-sharp" type="submit" disabled={referralLoading}>
              {referralLoading ? 'Generating...' : 'Done: Generate Referral Code'}
            </button>
          </form>
        )}

        {activeTab === 'edit services' && (
          <ServiceEditor
            services={editServices}
            loading={servicesLoading}
            saveLoading={servicesSaveLoading}
            saved={servicesSaved}
            onServiceChange={setEditServices}
            onSave={async () => {
              if (!editServices) return;
              setServicesSaveLoading(true);
              setServicesSaved(false);
              setError('');
              try {
                await saveServices(editServices);
                setServicesSaved(true);
                setTimeout(() => setServicesSaved(false), 3000);
              } catch (err) {
                setError(err.message);
              } finally {
                setServicesSaveLoading(false);
              }
            }}
            onReload={loadServicesForEdit}
          />
        )}

        {activeTab === 'manage admins' && (
          <div className="admin-management-container" style={{ display: 'grid', gridTemplateColumns: '1fr 1.5fr', gap: '2rem' }}>
            {/* Add Admin Form */}
            <div className="card-sharp">
              <h3>Authorize New Admin</h3>
              <p style={{ color: 'var(--text-secondary)', fontSize: '0.85rem', marginBottom: '1.5rem' }}>
                Enter the email of the person you want to allow admin dashboard access to.
              </p>
              <form onSubmit={handleAddAdminSubmit}>
                <div style={{ marginBottom: '1rem' }}>
                  <label className="form-label" htmlFor="new-admin-email">Admin Email *</label>
                  <input
                    id="new-admin-email"
                    type="email"
                    placeholder="partner@example.com"
                    className="input-sharp"
                    value={newAdminEmail}
                    onChange={(e) => setNewAdminEmail(e.target.value)}
                    required
                  />
                </div>
                <button type="submit" className="btn-sharp" style={{ width: '100%' }} disabled={adminActionLoading}>
                  {adminActionLoading ? 'Authorizing...' : 'Authorize Admin'}
                </button>
              </form>
            </div>

            {/* Admins List */}
            <div className="card-sharp">
              <h3>Authorized Admins</h3>
              <p style={{ color: 'var(--text-secondary)', fontSize: '0.85rem', marginBottom: '1.5rem' }}>
                Root access for <code>rutujdhodapkar@gmail.com</code> is always active and cannot be removed.
              </p>
              <div className="admins-list" style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', padding: '0.75rem 1rem', background: 'rgba(255,255,255,0.02)', borderRadius: '4px', border: '1px dashed rgba(255,255,255,0.1)' }}>
                  <span style={{ fontWeight: 'bold' }}>rutujdhodapkar@gmail.com</span>
                  <span style={{ fontSize: '0.78rem', color: 'var(--text-accent)' }}>[ROOT OWNER]</span>
                </div>
                {adminsList.map((email) => (
                  <div key={email} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '0.75rem 1rem', background: 'rgba(255,255,255,0.03)', border: '1px solid var(--border-color)', borderRadius: '4px' }}>
                    <span>{email}</span>
                    <button
                      type="button"
                      className="btn-sharp-outline"
                      style={{ padding: '0.2rem 0.6rem', fontSize: '0.75rem', height: 'auto', color: '#EA4335', borderColor: '#EA4335' }}
                      onClick={() => handleRemoveAdmin(email)}
                      disabled={adminActionLoading}
                    >
                      Revoke
                    </button>
                  </div>
                ))}
                {adminsList.length === 0 && (
                  <p style={{ fontStyle: 'italic', color: 'var(--text-secondary)', fontSize: '0.85rem' }}>
                    No additional administrators authorized.
                  </p>
                )}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Request Details Modal */}
      {selectedRequest && (
        <div className="modal-overlay" onClick={() => setSelectedRequest(null)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()} style={{ width: '92%', maxWidth: '650px', maxHeight: '90vh', overflowY: 'auto', position: 'relative', background: 'var(--bg-primary)', padding: '2.5rem', border: '1px solid var(--border-color)', borderRadius: '4px' }}>
            <button
              onClick={() => setSelectedRequest(null)}
              className="modal-close-btn"
              style={{ position: 'absolute', top: '1.5rem', right: '1.5rem', background: 'none', border: 'none', color: '#fff', fontSize: '1.5rem', cursor: 'pointer' }}
              type="button"
            >
              &times;
            </button>
            
            <div style={{ borderBottom: '1px solid var(--border-color)', paddingBottom: '1rem', marginBottom: '1.5rem' }}>
              <span className="badge-sharp" style={{ marginBottom: '0.5rem' }}>Request Details</span>
              <h2 style={{ fontSize: '1.5rem' }}>{selectedRequest.projectTitle || 'Untitled Project'}</h2>
              <p style={{ fontSize: '0.78rem', color: 'var(--text-secondary)', marginTop: '0.25rem' }}>
                Submitted on: {formatCell(selectedRequest.createdAt)}
              </p>
            </div>

            <div className="request-modal-fields" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1.25rem', marginBottom: '1.5rem' }}>
              <div>
                <strong style={{ display: 'block', fontSize: '0.75rem', color: 'var(--text-secondary)', textTransform: 'uppercase' }}>Client Name</strong>
                <span>{selectedRequest.name || '-'}</span>
              </div>
              <div>
                <strong style={{ display: 'block', fontSize: '0.75rem', color: 'var(--text-secondary)', textTransform: 'uppercase' }}>Email</strong>
                <a href={`mailto:${selectedRequest.email}`} style={{ color: 'var(--text-accent)' }}>{selectedRequest.email || '-'}</a>
              </div>
              <div>
                <strong style={{ display: 'block', fontSize: '0.75rem', color: 'var(--text-secondary)', textTransform: 'uppercase' }}>Phone Number</strong>
                <span>{selectedRequest.phone || '-'}</span>
              </div>
              <div>
                <strong style={{ display: 'block', fontSize: '0.75rem', color: 'var(--text-secondary)', textTransform: 'uppercase' }}>Estimated Price</strong>
                <span style={{ color: 'var(--text-accent)', fontWeight: 'bold' }}>
                  {selectedRequest.currency || 'USD'} {selectedRequest.estimatedPrice || '0'} 
                  <small style={{ fontWeight: 400, color: 'var(--text-secondary)', marginLeft: '0.5rem' }}>(Base: ${selectedRequest.baseAmountUSD || 0})</small>
                </span>
              </div>
              <div>
                <strong style={{ display: 'block', fontSize: '0.75rem', color: 'var(--text-secondary)', textTransform: 'uppercase' }}>College</strong>
                <span>{selectedRequest.college || '-'}</span>
              </div>
              <div>
                <strong style={{ display: 'block', fontSize: '0.75rem', color: 'var(--text-secondary)', textTransform: 'uppercase' }}>City</strong>
                <span>{selectedRequest.city || '-'}</span>
              </div>
              <div>
                <strong style={{ display: 'block', fontSize: '0.75rem', color: 'var(--text-secondary)', textTransform: 'uppercase' }}>Tech Stack</strong>
                <span>{selectedRequest.techStack || '-'}</span>
              </div>
              <div>
                <strong style={{ display: 'block', fontSize: '0.75rem', color: 'var(--text-secondary)', textTransform: 'uppercase' }}>Deadline</strong>
                <span>{selectedRequest.deadline || '-'}</span>
              </div>
              <div>
                <strong style={{ display: 'block', fontSize: '0.75rem', color: 'var(--text-secondary)', textTransform: 'uppercase' }}>Budget</strong>
                <span>{selectedRequest.budget || '-'}</span>
              </div>
              <div>
                <strong style={{ display: 'block', fontSize: '0.75rem', color: 'var(--text-secondary)', textTransform: 'uppercase' }}>Referral Code</strong>
                <span>{selectedRequest.referralCode || '-'}</span>
              </div>
            </div>

            <div style={{ marginBottom: '1.5rem', background: 'rgba(255,255,255,0.02)', padding: '1rem', border: '1px solid var(--border-color)', borderRadius: '4px' }}>
              <strong style={{ display: 'block', fontSize: '0.75rem', color: 'var(--text-secondary)', textTransform: 'uppercase', marginBottom: '0.5rem' }}>Selected Services</strong>
              <ul style={{ paddingLeft: '1.2rem', margin: 0 }}>
                {(selectedRequest.customSpecs || []).map((spec, i) => (
                  <li key={i}>{spec}</li>
                ))}
              </ul>
            </div>

            <div style={{ marginBottom: '2rem' }}>
              <strong style={{ display: 'block', fontSize: '0.75rem', color: 'var(--text-secondary)', textTransform: 'uppercase', marginBottom: '0.5rem' }}>Requirements Description</strong>
              <p style={{ whiteSpace: 'pre-wrap', background: 'rgba(255,255,255,0.01)', padding: '1rem', border: '1px solid var(--border-color)', borderRadius: '4px', fontSize: '0.9rem', lineHeight: '1.5' }}>
                {selectedRequest.requirements || selectedRequest.message || '-'}
              </p>
            </div>

            <div className="button-row" style={{ justifyContent: 'flex-end' }}>
              <button type="button" className="btn-sharp" onClick={() => setSelectedRequest(null)}>
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}

function Metric({ label, value }) {
  return (
    <div className="card-sharp metric-card">
      <span>{label}</span>
      <strong>{value}</strong>
    </div>
  );
}

function DataTable({ columns, rows, empty }) {
  if (!rows.length) return <div className="card-sharp">{empty}</div>;

  return (
    <div className="table-wrap card-sharp">
      <table>
        <thead>
          <tr>
            {columns.map((column) => <th key={column} style={{ textTransform: 'capitalize' }}>{column}</th>)}
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.id || row.code || JSON.stringify(row)}>
              {columns.map((column) => (
                <td key={column}>{formatCell(row[column])}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function formatCell(value) {
  if (value === undefined || value === null || value === '') return '-';
  if (typeof value === 'boolean') return value ? 'yes' : 'no';
  if (typeof value === 'object') {
    if (value.seconds) return new Date(value.seconds * 1000).toLocaleString();
    return Array.isArray(value) ? value.join(', ') : JSON.stringify(value);
  }
  return String(value);
}

// ─── Service Editor Component ──────────────────────────────────────────────────
function ServiceEditor({ services, loading, saveLoading, saved, onServiceChange, onSave, onReload }) {
  if (loading || !services) {
    return (
      <div className="card-sharp" style={{ padding: '2rem', textAlign: 'center', color: 'var(--text-secondary)' }}>
        {loading ? 'Loading services from Firestore...' : 'No service data loaded.'}
        {!loading && (
          <button type="button" className="btn-sharp" style={{ marginTop: '1rem' }} onClick={onReload}>
            Load Services
          </button>
        )}
      </div>
    );
  }

  const updateTier = (category, tierIndex, field, value) => {
    const updated = JSON.parse(JSON.stringify(services));
    updated[category][tierIndex][field] = value;
    onServiceChange(updated);
  };

  const updateFeature = (category, tierIndex, featIndex, value) => {
    const updated = JSON.parse(JSON.stringify(services));
    updated[category][tierIndex].features[featIndex] = value;
    onServiceChange(updated);
  };

  const addFeature = (category, tierIndex) => {
    const updated = JSON.parse(JSON.stringify(services));
    updated[category][tierIndex].features.push('New feature');
    onServiceChange(updated);
  };

  const removeFeature = (category, tierIndex, featIndex) => {
    const updated = JSON.parse(JSON.stringify(services));
    updated[category][tierIndex].features.splice(featIndex, 1);
    onServiceChange(updated);
  };

  const categoryLabels = { software: 'Software Project Services', documentation: 'Technical Documentation Services' };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '2.5rem' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem' }}>
        <div>
          <h3 style={{ margin: 0 }}>Edit Service Tiers</h3>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.85rem', marginTop: '0.25rem' }}>
            Changes are saved to Firestore and reflected live on the website.
          </p>
        </div>
        <div style={{ display: 'flex', gap: '0.75rem', alignItems: 'center' }}>
          {saved && <span style={{ color: '#34A853', fontSize: '0.9rem', fontWeight: 'bold' }}>✓ Saved to Firestore!</span>}
          <button type="button" className="btn-sharp-outline" onClick={onReload} disabled={loading || saveLoading}>
            Reset / Reload
          </button>
          <button type="button" className="btn-sharp" onClick={onSave} disabled={saveLoading}>
            {saveLoading ? 'Saving...' : 'Save All to Firestore'}
          </button>
        </div>
      </div>

      {['software', 'documentation'].map((cat) => (
        <div key={cat}>
          <div style={{ marginBottom: '1rem' }}>
            <span className="badge-sharp">{cat === 'software' ? 'Category 01' : 'Category 02'}</span>
            <h3 style={{ marginTop: '0.25rem', fontSize: '1.25rem' }}>{categoryLabels[cat]}</h3>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))', gap: '1.5rem' }}>
            {(services[cat] || []).map((tier, ti) => (
              <div key={ti} className="card-sharp" style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem', position: 'relative' }}>
                {/* Popular badge toggle */}
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.25rem' }}>
                  <span style={{ fontWeight: 'bold', fontSize: '0.85rem', textTransform: 'uppercase', color: 'var(--text-accent)' }}>
                    Tier {ti + 1}
                  </span>
                  <label style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', fontSize: '0.8rem', cursor: 'pointer' }}>
                    <input
                      type="checkbox"
                      checked={!!tier.popular}
                      onChange={(e) => updateTier(cat, ti, 'popular', e.target.checked)}
                    />
                    Popular
                  </label>
                </div>

                <div>
                  <label style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', textTransform: 'uppercase', display: 'block', marginBottom: '0.25rem' }}>Title</label>
                  <input
                    className="input-sharp"
                    value={tier.title || ''}
                    onChange={(e) => updateTier(cat, ti, 'title', e.target.value)}
                    style={{ fontSize: '0.9rem' }}
                  />
                </div>

                <div>
                  <label style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', textTransform: 'uppercase', display: 'block', marginBottom: '0.25rem' }}>
                    Price (USD) — leave empty for Custom Quote
                  </label>
                  <input
                    className="input-sharp"
                    type="number"
                    min="0"
                    value={tier.priceUSD === null ? '' : tier.priceUSD}
                    placeholder="Custom (leave blank)"
                    onChange={(e) => updateTier(cat, ti, 'priceUSD', e.target.value === '' ? null : Number(e.target.value))}
                    style={{ fontSize: '0.9rem' }}
                  />
                </div>

                <div>
                  <label style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', textTransform: 'uppercase', display: 'block', marginBottom: '0.25rem' }}>Description</label>
                  <textarea
                    className="input-sharp"
                    rows={3}
                    value={tier.description || ''}
                    onChange={(e) => updateTier(cat, ti, 'description', e.target.value)}
                    style={{ fontSize: '0.85rem', resize: 'vertical' }}
                  />
                </div>

                <div>
                  <label style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', textTransform: 'uppercase', display: 'block', marginBottom: '0.5rem' }}>Features</label>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem' }}>
                    {(tier.features || []).map((feat, fi) => (
                      <div key={fi} style={{ display: 'flex', gap: '0.4rem', alignItems: 'center' }}>
                        <input
                          className="input-sharp"
                          value={feat}
                          onChange={(e) => updateFeature(cat, ti, fi, e.target.value)}
                          style={{ flex: 1, fontSize: '0.83rem', padding: '0.35rem 0.6rem' }}
                        />
                        <button
                          type="button"
                          onClick={() => removeFeature(cat, ti, fi)}
                          style={{ background: 'none', border: '1px solid #EA4335', color: '#EA4335', borderRadius: '3px', cursor: 'pointer', padding: '0.2rem 0.45rem', fontSize: '0.85rem', flexShrink: 0 }}
                          title="Remove feature"
                        >
                          ✕
                        </button>
                      </div>
                    ))}
                    <button
                      type="button"
                      className="btn-sharp-outline"
                      onClick={() => addFeature(cat, ti)}
                      style={{ fontSize: '0.8rem', padding: '0.3rem 0.6rem', height: 'auto', marginTop: '0.25rem', alignSelf: 'flex-start' }}
                    >
                      + Add Feature
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}
