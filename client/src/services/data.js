/**
 * data.js — All data operations using Firebase Realtime Database (RTDB).
 * RTDB uses WebSocket persistent connections → sub-100ms reads/writes.
 *
 * RTDB structure:
 *   /serviceRequests/{pushId}
 *   /referrals/{CODE}
 *   /referralVisits/{pushId}
 *   /admins/{encodedEmail}
 *   /config/services
 *   /users/{uid}
 */

import {
  ref,
  push,
  set,
  get,
  update,
  remove,
  query as rtdbQuery,
  orderByChild,
  limitToLast,
  increment,
  serverTimestamp,
} from 'firebase/database';
import { rtdb, isFirebaseConfigured } from '../firebase';

// ─── Helpers ───────────────────────────────────────────────────────────────────
// RTDB keys cannot contain: . $ # [ ] /
// Encode email for use as a key
const encodeEmail = (email) => email.toLowerCase().trim().replace(/\./g, ',');
const decodeEmail = (key) => key.replace(/,/g, '.');

const API_BASE = import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000';

async function apiFetch(path, options = {}) {
  const response = await fetch(`${API_BASE}${path}`, {
    headers: { 'Content-Type': 'application/json', ...(options.headers || {}) },
    ...options,
  });
  const data = await response.json();
  if (!response.ok || data.success === false) {
    throw new Error(data.message || 'Request failed.');
  }
  return data;
}

/** Convert RTDB snapshot object to array with id */
function snapToArray(val) {
  if (!val) return [];
  return Object.entries(val).map(([id, data]) => ({ id, ...data }));
}

// ─── Default service tiers ─────────────────────────────────────────────────────
const DEFAULT_SERVICES = {
  software: [
    { title: 'Basic', priceUSD: 100, description: 'For basic projects that need a working app, database setup, and core features.', features: ['React frontend with Node.js or Python backend', 'Firebase database setup for forms and project data', 'Basic AI/ML integration or prediction flow', 'Source code delivery with setup notes', 'No monthly service or monthly maintenance'], tierKey: 'basic', popular: false },
    { title: 'Advance', priceUSD: 250, description: 'For larger projects that need stronger backend flows, dashboards, hosting, and ongoing care.', features: ['Everything in Basic', 'Authentication, admin dashboard, and cloud deployment', 'Production Firebase or SQL data structure', 'Basic monthly service or maintenance', 'Three revision rounds'], tierKey: 'advance', popular: true },
    { title: 'Pro', priceUSD: 400, description: 'For fast, polished builds with advanced services bundled into delivery.', features: ['Everything in Advance services', 'Advanced AI/ML model integration', 'Custom tech stack planning and documentation', 'Progress tracking and deployment support', 'Priority delivery planning'], tierKey: 'pro', popular: false },
  ],
  documentation: [
    { title: 'Basic', priceUSD: 5, description: 'Clean report, synopsis, and presentation support for academic and technical submissions.', features: ['Abstract and synopsis drafting', 'Standard report formatting', 'Basic PPT structure', 'Source document delivery', 'No monthly service or monthly maintenance'], tierKey: 'basic', popular: false },
    { title: 'Advance', priceUSD: 15, description: 'Full academic and technical documentation with diagrams, formatting, and monthly maintenance.', features: ['Everything in Basic', 'Full project report', 'Architecture, DFD, ER, and workflow diagrams', 'Basic monthly service or maintenance', 'Three revision rounds'], tierKey: 'advance', popular: true },
    { title: 'Pro', priceUSD: 30, description: 'Advanced documentation service with presentation, paper format, and delivery support.', features: ['Everything in Advance services', 'Research paper style formatting', 'Advanced slide deck', 'Custom templates and Q&A notes', 'Priority delivery planning'], tierKey: 'pro', popular: false },
  ],
};

export { DEFAULT_SERVICES };

// ─── Services config ───────────────────────────────────────────────────────────
export async function fetchServices() {
  if (isFirebaseConfigured && rtdb) {
    try {
      const snap = await get(ref(rtdb, 'config/services'));
      if (snap.exists()) {
        const data = snap.val();
        if (data.software && data.documentation) return data;
      }
    } catch (err) {
      console.warn('Could not fetch services from RTDB:', err.message);
    }
  }
  return DEFAULT_SERVICES;
}

export async function saveServices(servicesData) {
  if (isFirebaseConfigured && rtdb) {
    await set(ref(rtdb, 'config/services'), {
      ...servicesData,
      updatedAt: new Date().toISOString(),
    });
    return;
  }
  throw new Error('Firebase RTDB is not configured. Cannot save services.');
}

// ─── Service Requests ──────────────────────────────────────────────────────────
export async function saveInquiry(payload) {
  if (isFirebaseConfigured && rtdb) {
    const newRef = push(ref(rtdb, 'serviceRequests'));
    await set(newRef, {
      ...payload,
      status: payload.status || 'new',
      progress: payload.progress || 'New request',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    });
    return { id: newRef.key };
  }

  const data = await apiFetch('/api/inquire', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
  return { id: data.inquiryId };
}

// ─── Admin Data ────────────────────────────────────────────────────────────────
export async function fetchAdminData() {
  if (isFirebaseConfigured && rtdb) {
    const [requestsSnap, referralsSnap, visitsSnap] = await Promise.all([
      get(ref(rtdb, 'serviceRequests')),
      get(ref(rtdb, 'referrals')),
      get(ref(rtdb, 'referralVisits')),
    ]);

    const requests = snapToArray(requestsSnap.val()).sort((a, b) =>
      (b.createdAt || '').localeCompare(a.createdAt || '')
    );

    const referrals = snapToArray(referralsSnap.val()).sort((a, b) =>
      (b.createdAt || '').localeCompare(a.createdAt || '')
    );

    const visits = snapToArray(visitsSnap.val())
      .sort((a, b) => (b.visitedAt || '').localeCompare(a.visitedAt || ''))
      .slice(0, 200);

    return { requests, referrals, visits };
  }

  const data = await apiFetch('/api/admin-data');
  return data.data;
}

// ─── Referrals ─────────────────────────────────────────────────────────────────
export async function createReferral(details) {
  const code = `REF-${Math.random().toString(36).slice(2, 8).toUpperCase()}`;
  const payload = {
    ...details,
    code,
    visited: 0,
    contacted: 0,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };

  if (isFirebaseConfigured && rtdb) {
    await set(ref(rtdb, `referrals/${code}`), payload);
    return payload;
  }

  const data = await apiFetch('/api/referrals', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
  return data.data;
}

// ─── Referral Visit Tracking ───────────────────────────────────────────────────
export async function trackReferralVisit(referralCode) {
  if (!referralCode) return null;

  const ua = navigator.userAgent;
  let os = 'Unknown OS';
  if (ua.indexOf('Windows') !== -1) os = 'Windows';
  else if (ua.indexOf('Macintosh') !== -1) os = 'MacOS';
  else if (ua.indexOf('Linux') !== -1) os = 'Linux';
  else if (ua.indexOf('Android') !== -1) os = 'Android';
  else if (ua.indexOf('iPhone') !== -1 || ua.indexOf('iPad') !== -1) os = 'iOS';

  const cores = navigator.hardwareConcurrency || 'Unknown';
  const memory = navigator.deviceMemory || 'Unknown';

  let connectionType = 'Unknown', downlink = 'Unknown', rtt = 'Unknown';
  if (navigator.connection) {
    connectionType = navigator.connection.effectiveType || 'Unknown';
    downlink = navigator.connection.downlink || 'Unknown';
    rtt = navigator.connection.rtt || 'Unknown';
  }

  const normalizedCode = referralCode.toUpperCase();

  const visitBase = {
    referralCode: normalizedCode,
    browser: ua.substring(0, 200), // trim very long UA strings
    os,
    hardware: `Cores: ${cores}, RAM: ${memory}GB`,
    network: `Type: ${connectionType}, Downlink: ${downlink}Mbps, RTT: ${rtt}ms`,
    device: getDeviceType(),
    language: navigator.language,
    link: window.location.href,
    visitedAt: new Date().toISOString(),
    ip: 'Unknown',
    country: 'Unknown',
    city: 'Unknown',
    region: 'Unknown',
    isp: 'Unknown',
    action: 'visited',
    matched: false,
  };

  if (isFirebaseConfigured && rtdb) {
    // ── INSTANT write to RTDB — WebSocket, completes in <100ms ──
    const referralRef = ref(rtdb, `referrals/${normalizedCode}`);
    const visitRef = push(ref(rtdb, 'referralVisits'));

    // Write visit + check referral in parallel
    const [referralSnap] = await Promise.all([
      get(referralRef),
      set(visitRef, visitBase),
    ]);

    const matched = referralSnap.exists();
    visitBase.matched = matched;

    // Instantly update visit with matched flag + increment counter if matched
    const patchVisit = update(visitRef, { matched });
    const counterUpdates = matched
      ? update(referralRef, {
          visited: increment(1),
          lastVisitedAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        })
      : Promise.resolve();

    // Patch geo in background — never blocks the return
    const patchGeo = async () => {
      let geo = {};
      try {
        const geoRes = await fetch('https://ipapi.co/json/', { signal: AbortSignal.timeout(4000) });
        if (geoRes.ok) {
          const g = await geoRes.json();
          geo = { ip: g.ip || 'Unknown', country: g.country_name || g.country || 'Unknown', city: g.city || 'Unknown', region: g.region || 'Unknown', isp: g.org || 'Unknown' };
        }
      } catch {
        try {
          const geoRes2 = await fetch('https://ip-api.com/json/', { signal: AbortSignal.timeout(4000) });
          if (geoRes2.ok) {
            const g2 = await geoRes2.json();
            geo = { ip: g2.query || 'Unknown', country: g2.country || 'Unknown', city: g2.city || 'Unknown', region: g2.regionName || 'Unknown', isp: g2.isp || 'Unknown' };
          }
        } catch { /* ignore */ }
      }
      if (Object.keys(geo).length > 0) {
        try { await update(visitRef, geo); } catch { /* ignore */ }
      }
    };

    Promise.all([patchVisit, counterUpdates, patchGeo()]).catch(() => {});
    return { ...visitBase };
  }

  // Fallback to API
  try {
    const geoRes = await fetch('https://ipapi.co/json/', { signal: AbortSignal.timeout(4000) });
    if (geoRes.ok) {
      const g = await geoRes.json();
      visitBase.ip = g.ip || 'Unknown';
      visitBase.country = g.country_name || g.country || 'Unknown';
      visitBase.city = g.city || 'Unknown';
      visitBase.region = g.region || 'Unknown';
      visitBase.isp = g.org || 'Unknown';
    }
  } catch { /* ignore */ }

  const data = await apiFetch('/api/referral-visits', {
    method: 'POST',
    body: JSON.stringify(visitBase),
  });
  return data.data;
}

export async function markReferralContacted(referralCode) {
  if (!referralCode) return;
  const code = referralCode.toUpperCase();

  if (isFirebaseConfigured && rtdb) {
    const referralRef = ref(rtdb, `referrals/${code}`);
    const snap = await get(referralRef);
    if (snap.exists()) {
      await update(referralRef, {
        contacted: increment(1),
        lastContactedAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      });
    }
    return;
  }

  await apiFetch(`/api/referrals/${code}/contacted`, { method: 'POST' });
}

// ─── Admin Management ──────────────────────────────────────────────────────────
export async function checkAdminStatus(email) {
  if (!email) return { isAdmin: false };
  const root = 'rutujdhodapkar@gmail.com';
  if (email.toLowerCase().trim() === root) return { isAdmin: true };

  if (isFirebaseConfigured && rtdb) {
    try {
      const snap = await get(ref(rtdb, `admins/${encodeEmail(email)}`));
      return { isAdmin: snap.exists() };
    } catch {
      return { isAdmin: false };
    }
  }

  return await apiFetch('/api/check-admin', {
    method: 'POST',
    body: JSON.stringify({ email }),
  });
}

export async function fetchAdmins() {
  if (isFirebaseConfigured && rtdb) {
    const snap = await get(ref(rtdb, 'admins'));
    if (!snap.exists()) return [];
    return Object.keys(snap.val()).map(decodeEmail);
  }

  const res = await apiFetch('/api/admins');
  return res.data;
}

export async function addAdmin(email) {
  const cleanEmail = email.toLowerCase().trim();
  if (isFirebaseConfigured && rtdb) {
    await set(ref(rtdb, `admins/${encodeEmail(cleanEmail)}`), {
      email: cleanEmail,
      addedAt: new Date().toISOString(),
    });
    return;
  }

  await apiFetch('/api/admins', {
    method: 'POST',
    body: JSON.stringify({ email: cleanEmail }),
  });
}

export async function removeAdmin(email) {
  const cleanEmail = email.toLowerCase().trim();
  if (isFirebaseConfigured && rtdb) {
    await remove(ref(rtdb, `admins/${encodeEmail(cleanEmail)}`));
    return;
  }

  await apiFetch(`/api/admins/${encodeURIComponent(cleanEmail)}`, {
    method: 'DELETE',
  });
}

// ─── User profile (RTDB) ───────────────────────────────────────────────────────
export async function saveUserProfile(uid, profile) {
  if (isFirebaseConfigured && rtdb) {
    await update(ref(rtdb, `users/${uid}`), {
      ...profile,
      updatedAt: new Date().toISOString(),
    });
  }
}

// ─── Device helper ─────────────────────────────────────────────────────────────
function getDeviceType() {
  const width = window.innerWidth;
  if (/Mobi|Android/i.test(navigator.userAgent) || width < 768) return 'Mobile';
  if (/Tablet|iPad/i.test(navigator.userAgent) || width < 1100) return 'Tablet';
  return 'Desktop';
}
