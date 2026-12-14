'use client';

import Dexie from 'dexie';

const COLLECTIONS = [
  'vehicles',
  'items',
  'services',
  'jobs',
  'suppliers',
  'supplierInvoices',
  'supplierReturns',
  'expenses'
];

let dbInstance = null;

export function getOfflineDb() {
  if (typeof window === 'undefined') return null;
  if (!dbInstance) {
    dbInstance = new Dexie('AutoCareOfflineDB');
    dbInstance.version(1).stores({
      vehicles: 'id, clientId, vehicleNo, updatedAt, deleted',
      items: 'id, clientId, itemCode, supplierName, updatedAt, deleted',
      services: 'id, clientId, vehicleNo, invoiceNo, serviceDate, updatedAt, deleted',
      jobs: 'id, clientId, jobCode, updatedAt, deleted',
      suppliers: 'id, clientId, supplierName, updatedAt, deleted',
      supplierInvoices: 'id, clientId, supplierName, dueDate, updatedAt, deleted',
      supplierReturns: 'id, clientId, returnNo, returnDate, updatedAt, deleted',
      expenses: 'id, clientId, expenseDate, updatedAt, deleted',
      outbox: '++seq, opId, collection, action, clientId, recordId, updatedAt',
      meta: 'key'
    });
  }
  return dbInstance;
}

export function generateUuid() {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === 'x' ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

function normalizeRecord(rec) {
  if (!rec || typeof rec !== 'object') return null;
  const id = String(rec.id || rec._id || rec.clientId || generateUuid());
  return {
    ...rec,
    id,
    _id: rec._id ? String(rec._id) : id,
    deleted: Boolean(rec.deleted),
    updatedAt: rec.updatedAt || new Date().toISOString()
  };
}

function parseApiRoute(url) {
  const pathOnly = String(url || '').split('?')[0];
  const queryStr = String(url || '').includes('?') ? String(url).split('?')[1] : '';
  const params = new URLSearchParams(queryStr);

  if (pathOnly === '/api/vehicles') return { collection: 'vehicles', id: null, params };
  if (pathOnly.startsWith('/api/vehicles/')) return { collection: 'vehicles', id: decodeURIComponent(pathOnly.slice('/api/vehicles/'.length)), params };

  if (pathOnly === '/api/items') return { collection: 'items', id: null, params };
  if (pathOnly.startsWith('/api/items/')) return { collection: 'items', id: decodeURIComponent(pathOnly.slice('/api/items/'.length)), params };

  if (pathOnly === '/api/services') return { collection: 'services', id: null, params };
  if (pathOnly.startsWith('/api/services/')) return { collection: 'services', id: decodeURIComponent(pathOnly.slice('/api/services/'.length)), params };

  if (pathOnly === '/api/jobs') return { collection: 'jobs', id: null, params };
  if (pathOnly.startsWith('/api/jobs/')) return { collection: 'jobs', id: decodeURIComponent(pathOnly.slice('/api/jobs/'.length)), params };

  if (pathOnly === '/api/suppliers') return { collection: 'suppliers', id: null, params };
  if (pathOnly.startsWith('/api/suppliers/')) return { collection: 'suppliers', id: decodeURIComponent(pathOnly.slice('/api/suppliers/'.length)), params };

  if (pathOnly === '/api/supplier-invoices') return { collection: 'supplierInvoices', id: null, params };
  if (pathOnly.startsWith('/api/supplier-invoices/')) {
    const rest = pathOnly.slice('/api/supplier-invoices/'.length);
    if (rest.endsWith('/pay')) {
      return { collection: 'supplierInvoices', id: decodeURIComponent(rest.slice(0, -4)), subAction: 'pay', params };
    }
    return { collection: 'supplierInvoices', id: decodeURIComponent(rest.split('/')[0]), params };
  }

  if (pathOnly === '/api/supplier-returns') return { collection: 'supplierReturns', id: null, params };
  if (pathOnly.startsWith('/api/supplier-returns/')) return { collection: 'supplierReturns', id: decodeURIComponent(pathOnly.slice('/api/supplier-returns/'.length)), params };

  if (pathOnly === '/api/expenses') return { collection: 'expenses', id: params.get('id') || null, params };
  if (pathOnly.startsWith('/api/expenses/')) return { collection: 'expenses', id: decodeURIComponent(pathOnly.slice('/api/expenses/'.length)), params };

  if (pathOnly === '/api/financials') return { collection: 'financials', id: null, params };

  return null;
}

async function cacheCollectionList(collection, list) {
  const db = getOfflineDb();
  if (!db || !COLLECTIONS.includes(collection) || !Array.isArray(list)) return;
  const normalized = list.map(normalizeRecord).filter(Boolean);
  await db.transaction('rw', db[collection], db.outbox, async () => {
    // Keep any unsynced local records safe inside an atomic transaction
    const outbox = await db.outbox.where('collection').equals(collection).toArray();
    const pendingIds = new Set(outbox.flatMap(o => [o.recordId, o.clientId].filter(Boolean)));
    const existing = await db[collection].toArray();
    const preserved = existing.filter(r => pendingIds.has(r.id) || pendingIds.has(r.clientId));
    await db[collection].clear();
    if (normalized.length > 0) await db[collection].bulkPut(normalized);
    if (preserved.length > 0) await db[collection].bulkPut(preserved);
  });
}

async function readOfflineGet(route) {
  const db = getOfflineDb();
  if (!db) return { success: true, data: [] };

  if (route.collection === 'financials') {
    const todayStr = new Date().toISOString().split('T')[0];
    const currentMonthPrefix = todayStr.slice(0, 7);
    const [services, invoices, expenses, supplierReturns, suppliers] = await Promise.all([
      db.services.filter(r => !r.deleted).toArray(),
      db.supplierInvoices.filter(r => !r.deleted).toArray(),
      db.expenses.filter(r => !r.deleted).toArray(),
      db.supplierReturns.filter(r => !r.deleted).toArray(),
      db.suppliers.filter(r => !r.deleted).toArray()
    ]);

    let totalRevenue = 0;
    let revenueToday = 0;
    let revenueThisMonth = 0;
    services.forEach(s => {
      const amt = Number(s.billTotal || s.grandTotal || s.totalAmount) || 0;
      totalRevenue += amt;
      if (s.serviceDate === todayStr) revenueToday += amt;
      if (s.serviceDate && s.serviceDate.startsWith(currentMonthPrefix)) revenueThisMonth += amt;
    });

    let supplierPayablesTotal = 0;
    let expensesShouldPayToday = 0;
    const paymentsRequiringAttentionToday = [];
    let supplierPaymentsMadeTotal = 0;
    let supplierPaymentsMadeToday = 0;

    invoices.forEach(inv => {
      const bal = Number(inv.balance) || 0;
      if (bal > 0) {
        supplierPayablesTotal += bal;
        if (inv.status === 'OVERDUE' || (inv.dueDate && inv.dueDate <= todayStr)) {
          expensesShouldPayToday += bal;
          paymentsRequiringAttentionToday.push({ ...inv, attentionReason: inv.dueDate === todayStr ? 'DUE TODAY' : 'OVERDUE' });
        }
      }
      if (Array.isArray(inv.payments)) {
        inv.payments.forEach(p => {
          const pAmt = Number(p.amount) || 0;
          supplierPaymentsMadeTotal += pAmt;
          if (p.paymentDate === todayStr) supplierPaymentsMadeToday += pAmt;
        });
      }
    });

    let operatingExpensesPaidTotal = 0;
    let operatingExpensesPaidToday = 0;
    expenses.forEach(exp => {
      const amt = Number(exp.amount) || 0;
      if (exp.status === 'Paid') {
        operatingExpensesPaidTotal += amt;
        if (exp.expenseDate === todayStr) operatingExpensesPaidToday += amt;
      } else if (exp.status === 'Should Pay Today' || (exp.dueDate && exp.dueDate <= todayStr)) {
        expensesShouldPayToday += amt;
      }
    });

    let totalReturnsCredit = 0;
    let cashReturnsCredit = 0;
    let cashReturnsToday = 0;
    supplierReturns.forEach(ret => {
      const amt = Number(ret.refundAmount) || 0;
      totalReturnsCredit += amt;
      if (ret.refundMethod !== 'Deduct from Supplier Balance') {
        cashReturnsCredit += amt;
        if (ret.returnDate === todayStr) cashReturnsToday += amt;
      }
    });

    const totalExpensesPaid = Math.max(0, supplierPaymentsMadeTotal + operatingExpensesPaidTotal - cashReturnsCredit);
    const expensesPaidToday = Math.max(0, supplierPaymentsMadeToday + operatingExpensesPaidToday - cashReturnsToday);

    return {
      todayStr,
      totalRevenue,
      revenueToday,
      revenueThisMonth,
      expensesShouldPayToday,
      supplierPayablesTotal,
      totalExpensesPaid,
      expensesPaidToday,
      totalReturnsCredit,
      netOperatingProfit: totalRevenue - totalExpensesPaid,
      paymentsRequiringAttentionToday,
      recentServicesCount: services.length,
      activeSuppliersCount: suppliers.length
    };
  }

  let list = await db[route.collection].filter(r => !r.deleted).toArray();
  if (route.id) {
    const found = list.find(r => r.id === route.id || r._id === route.id || r.clientId === route.id || r.invoiceNo === route.id);
    return found ? { success: true, database: 'indexeddb_offline', data: found } : { success: false, message: 'Not found offline' };
  }
  if (route.collection === 'services') {
    const vNo = route.params.get('vehicleNo');
    if (vNo) {
      const upper = vNo.trim().toUpperCase();
      list = list.filter(s => (s.vehicleNo || '').toUpperCase() === upper);
    }
    list.sort((a, b) => new Date(b.serviceDate || 0) - new Date(a.serviceDate || 0));
  }
  if (route.collection === 'expenses' && !route.id) {
    return list;
  }
  return { success: true, database: 'indexeddb_offline', data: list };
}

async function writeOfflineMutation(route, method, bodyObj) {
  const db = getOfflineDb();
  if (!db || !COLLECTIONS.includes(route.collection)) {
    return { success: false, message: 'Offline mutation not supported for this route' };
  }
  const now = new Date().toISOString();
  const opId = generateUuid();

  if (method === 'POST' && !route.subAction) {
    const clientId = bodyObj?.clientId || generateUuid();
    const record = normalizeRecord({
      ...(bodyObj || {}),
      id: clientId,
      _id: clientId,
      clientId,
      createdAt: now,
      updatedAt: now,
      deleted: false
    });
    await db[route.collection].put(record);
    if (route.collection === 'services' && Array.isArray(record.parts) && record.parts.length > 0) {
      const allItems = await db.items.toArray();
      for (const part of record.parts) {
        const usedQty = Number(part.quantity || part.qty) || 0;
        if (usedQty <= 0) continue;
        const code = (part.code || '').trim().toUpperCase();
        const sup = (part.supplierName || part.supplier || '').trim();
        const target = allItems.find(i => (part.itemId && (i.id === part.itemId || i._id === part.itemId)) || ((i.itemCode || '').toUpperCase() === code && (!sup || sup === 'General' || i.supplierName === sup)));
        if (target) {
          let qtyOnHand = Number(target.qtyOnHand) || 0;
          const mlPerUnit = Number(target.mlPerUnit) || 0;
          let remainingMl = Number(target.remainingMl) || 0;
          if (mlPerUnit > 0 && part.unit !== 'full_unit') {
            if (qtyOnHand > 0 && remainingMl <= 0) remainingMl = mlPerUnit;
            let toDeduct = usedQty;
            while (toDeduct > 0 && qtyOnHand > 0) {
              if (toDeduct < remainingMl) {
                remainingMl -= toDeduct;
                toDeduct = 0;
              } else {
                toDeduct -= remainingMl;
                qtyOnHand -= 1;
                remainingMl = qtyOnHand > 0 ? mlPerUnit : 0;
              }
            }
          } else {
            qtyOnHand = Math.max(0, qtyOnHand - usedQty);
          }
          const updatedItem = { ...target, qtyOnHand, remainingMl, updatedAt: now };
          await db.items.put(updatedItem);
        }
      }
    }
    await db.outbox.add({
      opId,
      collection: route.collection,
      action: 'create',
      clientId,
      recordId: clientId,
      data: record,
      updatedAt: now
    });
    return { success: true, database: 'indexeddb_offline', data: record };
  }

  if (method === 'POST' && route.subAction === 'pay' && route.id) {
    const existing = await db.supplierInvoices.get(route.id);
    if (existing) {
      const payAmt = Number(bodyObj?.amount) || 0;
      const newPaid = Number(existing.amountPaid || 0) + payAmt;
      const newBal = Math.max(0, Number(existing.invoiceAmount || 0) - newPaid);
      const updated = {
        ...existing,
        amountPaid: newPaid,
        balance: newBal,
        status: newBal <= 0 ? 'PAID' : existing.status,
        payments: [...(existing.payments || []), { paymentId: `PAY-${Date.now().toString().slice(-5)}`, ...bodyObj }],
        updatedAt: now
      };
      await db.supplierInvoices.put(updated);
      await db.outbox.add({
        opId,
        collection: 'supplierInvoices',
        action: 'update',
        subAction: 'pay',
        clientId: existing.clientId || '',
        recordId: route.id,
        data: bodyObj,
        updatedAt: now
      });
      return { success: true, database: 'indexeddb_offline', data: updated };
    }
  }

  if (method === 'PUT' && route.id) {
    const all = await db[route.collection].toArray();
    const existing = all.find(r => r.id === route.id || r._id === route.id || r.clientId === route.id || r.invoiceNo === route.id);
    const updated = normalizeRecord({
      ...(existing || {}),
      ...(bodyObj || {}),
      id: existing?.id || route.id,
      _id: existing?._id || route.id,
      updatedAt: now
    });
    await db[route.collection].put(updated);
    await db.outbox.add({
      opId,
      collection: route.collection,
      action: 'update',
      clientId: existing?.clientId || '',
      recordId: existing?.id || route.id,
      data: bodyObj || {},
      updatedAt: now
    });
    return { success: true, database: 'indexeddb_offline', data: updated };
  }

  if (method === 'DELETE' && route.id) {
    const all = await db[route.collection].toArray();
    const existing = all.find(r => r.id === route.id || r._id === route.id || r.clientId === route.id || r.invoiceNo === route.id);
    if (existing) {
      await db[route.collection].put({ ...existing, deleted: true, updatedAt: now });
    }
    await db.outbox.add({
      opId,
      collection: route.collection,
      action: 'delete',
      clientId: existing?.clientId || '',
      recordId: existing?.id || route.id,
      data: {},
      updatedAt: now
    });
    return { success: true, database: 'indexeddb_offline', message: 'Deleted offline (queued for sync)' };
  }

  return { success: false, message: 'Unsupported offline operation' };
}

/**
 * Offline-first fetch wrapper:
 * - Tries live network API first when online.
 * - Caches GET responses & mutations into IndexedDB (Dexie).
 * - Automatically falls back to IndexedDB + outbox queue when offline or unreachable.
 */
export async function apiFetch(url, options = {}) {
  const method = (options.method || 'GET').toUpperCase();
  const route = parseApiRoute(url);
  let bodyObj = null;
  if (options.body && typeof options.body === 'string') {
    try {
      bodyObj = JSON.parse(options.body);
    } catch {
      bodyObj = null;
    }
  }

  // Attach clientId automatically on POST creates so server sync is idempotent
  let fetchOptions = options;
  if (route && method === 'POST' && !route.subAction && bodyObj && !bodyObj.clientId) {
    bodyObj = { ...bodyObj, clientId: generateUuid() };
    fetchOptions = { ...options, body: JSON.stringify(bodyObj) };
  }

  const isOnline = typeof navigator !== 'undefined' ? navigator.onLine : true;

  if (isOnline) {
    try {
      const res = await fetch(url, fetchOptions);
      if (res.ok) {
        const json = await res.clone().json().catch(() => null);
        if (route && json) {
          const listPayload = Array.isArray(json) ? json : (Array.isArray(json.data) ? json.data : null);
          if (method === 'GET' && !route.id && route.collection !== 'financials' && !route.params.get('vehicleNo') && listPayload) {
            cacheCollectionList(route.collection, listPayload).catch(() => {});
          } else if ((method === 'POST' || method === 'PUT') && COLLECTIONS.includes(route.collection)) {
            const db = getOfflineDb();
            const recordObj = json.data || (json._id || json.id ? json : null);
            const norm = normalizeRecord(recordObj);
            if (db && norm) db[route.collection].put(norm).catch(() => {});
          } else if (method === 'DELETE' && route.id && COLLECTIONS.includes(route.collection)) {
            const db = getOfflineDb();
            if (db) {
              db[route.collection].get(route.id).then(existing => {
                if (existing) db[route.collection].put({ ...existing, deleted: true, updatedAt: new Date().toISOString() });
              }).catch(() => {});
            }
          }
        }
        return res;
      }
      if (res.status < 500) {
        return res;
      }
    } catch {
      // Network error -> fall back to IndexedDB below
    }
  }

  if (route) {
    const offlinePayload = method === 'GET'
      ? await readOfflineGet(route)
      : await writeOfflineMutation(route, method, bodyObj);
    if (method !== 'GET' && offlinePayload?.success) {
      runAutoBackupToFolder().catch(() => {});
    }
    return new Response(JSON.stringify(offlinePayload), {
      status: offlinePayload.success === false ? 404 : 200,
      headers: { 'Content-Type': 'application/json', 'X-Offline-Cache': 'indexeddb' }
    });
  }

  return fetch(url, fetchOptions);
}

let activeSyncPromise = null;

/**
 * Two-way incremental sync:
 * 1. Push queued IndexedDB outbox operations to POST /api/sync/changes
 * 2. Pull incremental server changes since lastSyncedAt from GET /api/sync/changes
 */
export async function syncClientWithServer() {
  if (typeof window === 'undefined') return { success: false };
  if (activeSyncPromise) return activeSyncPromise;

  activeSyncPromise = (async () => {
    const db = getOfflineDb();
    if (!db) return { success: false, pendingCount: 0 };
    if (!navigator.onLine) {
      const pendingCount = await db.outbox.count();
      return { success: false, connected: false, pendingCount };
    }

    try {
      // 1. Push local outbox changes
      const pendingOps = await db.outbox.orderBy('seq').toArray();
      if (pendingOps.length > 0) {
        const pushRes = await fetch('/api/sync/changes', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ ops: pendingOps })
        });
        const pushJson = await pushRes.json();
        if (pushRes.ok && pushJson.success) {
          const okSeqs = [];
          for (const r of (pushJson.results || [])) {
            const matched = pendingOps.find(o => o.opId === r.opId);
            if (r.ok && matched) {
              okSeqs.push(matched.seq);
              // Remap temporary clientId -> real MongoDB _id locally and in remaining outbox ops
              if (matched.action === 'create' && r.id && matched.clientId && r.id !== matched.clientId) {
                const oldRec = await db[matched.collection].get(matched.clientId);
                if (oldRec) {
                  await db[matched.collection].delete(matched.clientId);
                  await db[matched.collection].put({ ...oldRec, id: r.id, _id: r.id });
                }
                const dependentOps = pendingOps.filter(o => o.seq > matched.seq && o.recordId === matched.clientId);
                for (const dep of dependentOps) {
                  await db.outbox.update(dep.seq, { recordId: r.id });
                }
              }
            } else if (!r.ok && matched) {
              const retries = Number(matched.retries || 0) + 1;
              await db.outbox.update(matched.seq, { retries, lastError: r.error || 'Sync failed' });
              if (retries >= 5) {
                await db.meta.put({ key: 'lastSyncError', value: `Item failed after 5 retries: ${r.error || 'Sync error'}` });
              }
            }
          }
          if (okSeqs.length > 0) {
            await db.outbox.bulkDelete(okSeqs);
          }
        } else {
          const pendingCount = await db.outbox.count();
          await db.meta.put({ key: 'lastSyncError', value: pushJson.error || 'Server offline' });
          return { success: false, connected: false, pendingCount };
        }
      }

      // 2. Pull incremental changes since lastSyncedAt
      const metaRow = await db.meta.get('lastSyncedAt');
      const since = metaRow?.value || '';
      const pullUrl = since ? `/api/sync/changes?since=${encodeURIComponent(since)}` : '/api/sync/changes';
      const pullRes = await fetch(pullUrl);
      const pullJson = await pullRes.json();

      if (pullRes.ok && pullJson.success && pullJson.changes) {
        for (const col of COLLECTIONS) {
          const items = pullJson.changes[col];
          if (Array.isArray(items) && items.length > 0) {
            const normalized = items.map(normalizeRecord).filter(Boolean);
            await db[col].bulkPut(normalized);
          }
        }
        await db.meta.put({ key: 'lastSyncedAt', value: pullJson.serverTime });
        await db.meta.put({ key: 'lastSyncError', value: null });
      }

      const pendingCount = await db.outbox.count();
      const lastRow = await db.meta.get('lastSyncedAt');
      runAutoBackupToFolder().catch(() => {});
      return {
        success: true,
        connected: Boolean(pullJson?.connected),
        pendingCount,
        lastSyncedAt: lastRow?.value || null,
        lastSyncError: null
      };
    } catch (err) {
      const pendingCount = await db.outbox.count();
      await db.meta.put({ key: 'lastSyncError', value: err.message }).catch(() => {});
      return { success: false, connected: false, pendingCount, error: err.message };
    } finally {
      activeSyncPromise = null;
    }
  })();

  return activeSyncPromise;
}

export async function getClientSyncStatus() {
  const db = getOfflineDb();
  if (!db) return { pendingCount: 0, lastSyncedAt: null, lastSyncError: null };
  const [pendingCount, lastRow, errRow] = await Promise.all([
    db.outbox.count(),
    db.meta.get('lastSyncedAt'),
    db.meta.get('lastSyncError')
  ]);
  return {
    pendingCount,
    lastSyncedAt: lastRow?.value || null,
    lastSyncError: errRow?.value || null
  };
}

export async function exportOfflineBackupData() {
  const db = getOfflineDb();
  const data = {};
  if (db) {
    for (const col of COLLECTIONS) {
      data[col] = await db[col].toArray();
    }
    data.outbox = await db.outbox.orderBy('seq').toArray();
    data.meta = await db.meta.toArray();
  }
  return {
    app: 'AUTO CARE SERVICE CENTER',
    version: 1,
    exportedAt: new Date().toISOString(),
    data
  };
}

export async function importOfflineBackupData(payload) {
  const db = getOfflineDb();
  if (!db) throw new Error('IndexedDB is not available in this browser.');
  const source = payload?.data || payload;
  if (!source || typeof source !== 'object') {
    throw new Error('Invalid backup file format.');
  }
  let restoredCount = 0;
  for (const col of COLLECTIONS) {
    if (Array.isArray(source[col]) && source[col].length > 0) {
      const normalized = source[col].map(normalizeRecord).filter(Boolean);
      await db[col].bulkPut(normalized);
      restoredCount += normalized.length;
    }
  }
  if (Array.isArray(source.outbox) && source.outbox.length > 0) {
    for (const op of source.outbox) {
      if (op && op.opId) {
        const exists = await db.outbox.where('opId').equals(op.opId).first();
        if (!exists) {
          const { seq, ...rest } = op;
          await db.outbox.add(rest);
        }
      }
    }
  }
  return { restoredCount };
}

export async function setAutoBackupDirHandle(dirHandle) {
  const db = getOfflineDb();
  if (!db) return;
  if (!dirHandle) {
    await db.meta.delete('autoBackupDirHandle');
    return;
  }
  await db.meta.put({ key: 'autoBackupDirHandle', value: dirHandle });
}

export async function getAutoBackupDirInfo() {
  const db = getOfflineDb();
  if (!db) return { connected: false, name: '', needsPermission: false };
  const row = await db.meta.get('autoBackupDirHandle');
  const handle = row?.value;
  if (!handle) return { connected: false, name: '', needsPermission: false };
  try {
    const perm = typeof handle.queryPermission === 'function'
      ? await handle.queryPermission({ mode: 'readwrite' })
      : 'prompt';
    return {
      connected: perm === 'granted',
      needsPermission: perm !== 'granted',
      name: handle.name || 'Selected Folder',
      handle
    };
  } catch {
    return { connected: false, needsPermission: true, name: handle.name || 'Selected Folder', handle };
  }
}

let lastAutoBackupMs = 0;

export async function runAutoBackupToFolder(force = false) {
  const now = Date.now();
  if (!force && now - lastAutoBackupMs < 30000) {
    return { saved: false, throttled: true };
  }
  const info = await getAutoBackupDirInfo();
  if (!info.connected || !info.handle) return { saved: false };
  lastAutoBackupMs = now;
  const backup = await exportOfflineBackupData();
  const fileHandle = await info.handle.getFileHandle('autocare-auto-backup.json', { create: true });
  const writable = await fileHandle.createWritable();
  await writable.write(JSON.stringify(backup, null, 2));
  await writable.close();
  return { saved: true, folderName: info.name };
}
