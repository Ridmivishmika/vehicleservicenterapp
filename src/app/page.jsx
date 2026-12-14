'use client';

import React, { useState, useEffect, useMemo } from 'react';
import { apiFetch, syncClientWithServer, getClientSyncStatus } from '@/lib/clientOfflineDb';
import { exportAllDataToExcel } from '@/lib/exportExcel';
import {
  Car,
  Wrench,
  Calendar,
  Clock,
  Gauge,
  User,
  Phone,
  MapPin,
  Save,
  Plus,
  RefreshCw,
  Trash2,
  Edit3,
  FileText,
  Download,
  Printer,
  History,
  CheckCircle2,
  AlertCircle,
  Database,
  X,
  Receipt,
  Package,
  Calculator,
  ChevronDown,
  Sparkles,
  Truck,
  CreditCard,
  AlertTriangle,
  Check,
  Search,
  Eye,
  Building2,
  ArrowRight,
  DollarSign,
  TrendingUp,
  TrendingDown,
  Layers,
  PieChart,
  CalendarCheck,
  BellRing,
  Info,
  Mail,
  Lock,
  LogOut,
  EyeOff,
  RotateCcw,
  Home,
  Menu,
  Upload,
  Image as ImageIcon
} from 'lucide-react';

// Standard Service Package Definitions (Inspection & Service Checklist Options)
const SERVICE_PACKAGES = [
  {
    name: 'Full Service',
    baseFee: 6500,
    description: 'Comprehensive 25-point inspection, fluid checks, filter & engine servicing',
    recommendedItems: [],
    checklist: [
      'Engine Oil Replaced',
      'Engine Oil Filter Replaced',
      'Air Filter Cleaned / Replaced',
      'Cabin / AC Filter Replaced',
      'Brake Fluid Checked & Flushed',
      'Coolant Level & Radiator Checked',
      'Battery Voltage & Terminals Tested',
      'Tire Pressure & Rotation Done',
      'Underbody Wash & Detailing'
    ]
  },
  {
    name: 'Oil & Filter Change',
    baseFee: 3500,
    description: 'Lube service, engine oil replacement, oil filter replacement and level inspection',
    recommendedItems: [],
    checklist: [
      'Engine Oil Replaced',
      'Engine Oil Filter Replaced',
      'Underbody Inspection',
      'Tire Pressure Checked'
    ]
  },
  {
    name: 'Brake Service',
    baseFee: 5000,
    description: 'Brake pad replacement, rotor skim check, brake line flush & cleaning',
    recommendedItems: [],
    checklist: [
      'Brake Pads Inspected / Replaced',
      'Brake Fluid Checked & Flushed',
      'Wheel Alignment & Balancing'
    ]
  },
  {
    name: 'Transmission Service',
    baseFee: 4500,
    description: 'Automatic / CVT transmission fluid change & gearbox oil filter replacement',
    recommendedItems: [],
    checklist: [
      'Transmission / Gear Oil Inspected',
      'Gearbox Filter Replaced',
      'Underbody Inspection'
    ]
  },
  {
    name: 'Engine Tuning',
    baseFee: 6000,
    description: 'Ignition timing, spark plugs inspection, throttle body cleaning & diagnostic scan',
    recommendedItems: [],
    checklist: [
      'Spark Plugs Checked / Replaced',
      'Battery Voltage & Terminals Tested',
      'Electronic Diagnostic Scan'
    ]
  },
  {
    name: 'General Repair',
    baseFee: 4000,
    description: 'Custom repair or diagnostic service',
    recommendedItems: [],
    checklist: []
  }
];

const ALL_CHECKLIST_OPTIONS = [
  'Engine Oil Replaced',
  'Engine Oil Filter Replaced',
  'Air Filter Cleaned / Replaced',
  'Cabin / AC Filter Replaced',
  'Brake Fluid Checked & Flushed',
  'Brake Pads Inspected / Replaced',
  'Spark Plugs Checked / Replaced',
  'Coolant Level & Radiator Checked',
  'Battery Voltage & Terminals Tested',
  'Tire Pressure & Rotation Done',
  'Wheel Alignment & Balancing',
  'Transmission / Gear Oil Inspected',
  'Gearbox Filter Replaced',
  'Suspension & Shock Absorbers Inspected',
  'Underbody Wash & Detailing',
  'Electronic Diagnostic Scan'
];

export default function ServiceCenterApp() {
  // Dummy Login State
  const [authChecked, setAuthChecked] = useState(false);
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [showLoginModal, setShowLoginModal] = useState(false);
  const [pendingAction, setPendingAction] = useState(null);
  const [loginUsername, setLoginUsername] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [showLoginPassword, setShowLoginPassword] = useState(false);
  const [loginError, setLoginError] = useState('');
  const [authMode, setAuthMode] = useState('login'); // 'login' | 'signup'
  const [signupName, setSignupName] = useState('');
  const [signupEmail, setSignupEmail] = useState('');
  const [signupPassword, setSignupPassword] = useState('');
  const [signupConfirmPassword, setSignupConfirmPassword] = useState('');
  const [authBusy, setAuthBusy] = useState(false);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const res = await fetch('/api/auth/me');
        if (!active) return;
        if (res.ok) {
          const data = await res.json();
          setIsLoggedIn(Boolean(data?.authenticated));
        } else {
          setIsLoggedIn(false);
        }
      } catch {
        // If offline and server is unreachable, keep unauthenticated unless already logged in this session
        if (active) setIsLoggedIn(false);
      } finally {
        if (active) setAuthChecked(true);
      }
    })();
    return () => { active = false; };
  }, []);

  const requireAuth = (action) => {
    if (isLoggedIn) {
      if (typeof action === 'function') action();
    } else {
      setPendingAction(() => (typeof action === 'function' ? action : null));
      setLoginError('');
      setShowLoginModal(true);
    }
  };

  const handleDummyLogin = async (e) => {
    e.preventDefault();
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          username: loginUsername,
          password: loginPassword
        })
      });
      const json = await res.json();
      if (res.ok && json.success) {
        setLoginError('');
        setIsLoggedIn(true);
        setShowLoginModal(false);
        await Promise.all([
          fetchDbStatus(),
          fetchSyncStatus(),
          loadVehicles(),
          loadCatalogItems(),
          loadSuppliers(),
          loadSupplierInvoices(),
          loadSupplierReturns(),
          loadFinancials(),
          loadExpenses(),
          loadJobs(),
          loadAllServices()
        ]);
        if (typeof pendingAction === 'function') {
          const nextAction = pendingAction;
          setPendingAction(null);
          nextAction();
        }
      } else {
        setLoginError(json.message || 'Invalid username or password.');
      }
    } catch {
      setLoginError('Unable to reach auth service.');
    }
  };

  const handleSignup = async (e) => {
    e.preventDefault();
    if (signupPassword !== signupConfirmPassword) {
      setLoginError('Passwords do not match.');
      return;
    }
    setAuthBusy(true);
    setLoginError('');
    try {
      const res = await fetch('/api/auth/signup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: signupName,
          email: signupEmail,
          password: signupPassword
        })
      });
      const json = await res.json();
      if (res.ok && json.success) {
        setLoginError('');
        setIsLoggedIn(true);
        setShowLoginModal(false);
        setSignupName('');
        setSignupEmail('');
        setSignupPassword('');
        setSignupConfirmPassword('');
        setAuthMode('login');
        await Promise.all([
          fetchDbStatus(),
          fetchSyncStatus(),
          loadVehicles(),
          loadCatalogItems(),
          loadSuppliers(),
          loadSupplierInvoices(),
          loadSupplierReturns(),
          loadFinancials(),
          loadExpenses(),
          loadJobs(),
          loadAllServices()
        ]);
        showNotification(`Welcome, ${json.user?.name || 'User'}! Account created.`);
        if (typeof pendingAction === 'function') {
          const nextAction = pendingAction;
          setPendingAction(null);
          nextAction();
        }
      } else {
        setLoginError(json.message || 'Sign up failed.');
      }
    } catch {
      setLoginError('Unable to reach auth service.');
    } finally {
      setAuthBusy(false);
    }
  };

  const handleDummyLogout = async () => {
    try {
      await fetch('/api/auth/logout', { method: 'POST' });
    } catch {
      // ignore network error on logout
    }
    setIsLoggedIn(false);
    setPendingAction(null);
    setShowLoginModal(false);
    setActiveTab('Home');
    setLoginPassword('');
    setLoginError('');
  };

  // Navigation Tabs: Home | Vehicle | Suppliers | Expenses | Job
  const [activeTab, setActiveTab] = useState('Home');
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [expenseSubTab, setExpenseSubTab] = useState('expenses'); // 'expenses' | 'pay_today' | 'analysis'
  const [dbStatus, setDbStatus] = useState({ connected: false, mode: 'Checking...', uriMasked: '', host: '', name: '' });
  const [showDbConfigModal, setShowDbConfigModal] = useState(false);
  const [demoBillData, setDemoBillData] = useState(null);
  const [demoBillsByService, setDemoBillsByService] = useState({});
  const [stockLogItem, setStockLogItem] = useState(null);
  const [deleteItemModal, setDeleteItemModal] = useState(null);
  const [removedCatalogItemsLog, setRemovedCatalogItemsLog] = useState([]);
  const [stockAdditionsLog, setStockAdditionsLog] = useState([]);

  useEffect(() => {
    try {
      const rawRemoved = window.localStorage.getItem('autocare_removed_catalog_items');
      if (rawRemoved) setRemovedCatalogItemsLog(JSON.parse(rawRemoved));
      const rawAdded = window.localStorage.getItem('autocare_stock_additions_log');
      if (rawAdded) setStockAdditionsLog(JSON.parse(rawAdded));
    } catch {
      // ignore storage errors
    }
  }, []);

  const recordStockAddition = (entry) => {
    const nowMs = Date.now();
    setStockAdditionsLog((prev) => {
      const first = prev[0];
      if (
        first &&
        String(first.itemId || '') === String(entry.itemId || '') &&
        Number(first.addedQty || 0) === Number(entry.addedQty || 0) &&
        String(first.note || '') === String(entry.note || '') &&
        nowMs - (Number(first.ts) || 0) < 3000
      ) {
        return prev;
      }
      const next = [{ addId: `add-${nowMs}-${Math.random().toString(36).slice(2, 6)}`, ts: nowMs, ...entry }, ...prev];
      try {
        window.localStorage.setItem('autocare_stock_additions_log', JSON.stringify(next));
      } catch {
        // ignore storage errors
      }
      return next;
    });
  };

  useEffect(() => {
    const syncDemoBillsFromStorage = () => {
      try {
        const raw = window.localStorage.getItem('autocare_demo_bills_by_service');
        if (raw) {
          setDemoBillsByService(JSON.parse(raw));
        }
      } catch {
        // ignore storage errors
      }
    };
    syncDemoBillsFromStorage();
    window.addEventListener('storage', syncDemoBillsFromStorage);
    window.addEventListener('focus', syncDemoBillsFromStorage);
    return () => {
      window.removeEventListener('storage', syncDemoBillsFromStorage);
      window.removeEventListener('focus', syncDemoBillsFromStorage);
    };
  }, []);

  const openDemoBill = (srv = null, existingDemo = null) => {
    if (existingDemo) {
      setDemoBillData({ ...existingDemo });
      return;
    }
    const sourceKey = String(srv?._id || srv?.id || srv?.invoiceNo || 'general');
    const rawParts = Array.isArray(srv?.partsUsed)
      ? srv.partsUsed
      : Array.isArray(srv?.items)
        ? srv.items.filter((i) => i.itemType !== 'job')
        : [];
    const mappedParts = rawParts.map((p) => ({
      name: p.name || p.description || 'Service Part',
      code: p.code || p.itemCode || '',
      qty: Number(p.qty || p.quantity || 1),
      unitPrice: Number(p.unitPrice || p.rate || p.price || 0),
    }));
    const rawLabor = Number(srv?.serviceFee ?? srv?.serviceCharge ?? srv?.laborCharges ?? srv?.jobTotal ?? 0);
    const fallbackTotal = Number(srv?.billTotal || srv?.grandTotal || srv?.totalAmount || 0);
    const partsSum = mappedParts.reduce((s, p) => s + p.qty * p.unitPrice, 0);
    const initialServiceCharge = rawLabor > 0 ? rawLabor : Math.max(0, fallbackTotal - partsSum);

    setDemoBillData({
      sourceKey,
      demoId: `demo-${Date.now()}`,
      demoInvoiceNo: srv?.invoiceNo || srv?.serviceNo || '001',
      serviceDate: srv?.serviceDate || new Date().toISOString().split('T')[0],
      serviceTime: srv?.serviceTime || '',
      vehicleNo: srv?.vehicleNo || '',
      csName: srv?.csName || 'Valued Customer',
      csPhone: srv?.csPhone || '',
      odometer: Number(srv?.meterReading || srv?.odometer || 0),
      serviceType: srv?.serviceType || 'Vehicle Service',
      paymentType: srv?.paymentType || srv?.paymentMethod || 'CASH',
      technician: srv?.technician || 'Workshop Staff',
      nextServiceMeter: srv?.nextServiceMeter || srv?.nextServiceMileage || '',
      nextServiceDate: srv?.nextServiceDate || '',
      serviceCharge: initialServiceCharge,
      discount: Number(srv?.discount || srv?.totalDis || 0),
      parts: mappedParts,
      notes: srv?.technicianNotes || '',
    });
  };

  const buildDemoBillPrintHtml = (billObj) => {
    const parts = billObj.parts || [];
    const partsTotal = parts.reduce(
      (sum, p) => sum + (Number(p.qty) || 0) * (Number(p.unitPrice) || 0),
      0
    );
    const serviceCharge = Number(billObj.serviceCharge || 0);
    const discount = Number(billObj.discount || 0);
    const grandTotal = Math.max(0, serviceCharge + partsTotal - discount);
    const esc = (v) => String(v ?? '').replace(/</g, '&lt;').replace(/>/g, '&gt;');

    const rowsHtml = parts.length === 0
      ? `<tr><td colspan="5" style="padding:14px;text-align:center;color:#94a3b8;font-style:italic;">No replacement parts or consumables required for this service.</td></tr>`
      : parts
        .map(
          (p, idx) => `
          <tr>
            <td style="text-align:center;color:#94a3b8;font-family:monospace;">${idx + 1}</td>
            <td style="font-weight:600;color:#0f172a;">
              ${esc(p.name)}
              ${p.code ? `<div style="font-size:10px;color:#94a3b8;font-family:monospace;">${esc(p.code)}</div>` : ''}
            </td>
            <td style="text-align:center;font-family:monospace;font-weight:bold;">${Number(p.qty || 0)}</td>
            <td style="text-align:right;font-family:monospace;">${Number(p.unitPrice || 0).toLocaleString(undefined, { minimumFractionDigits: 2 })}</td>
            <td style="text-align:right;font-family:monospace;font-weight:bold;color:#0f172a;">${((Number(p.qty) || 0) * (Number(p.unitPrice) || 0)).toLocaleString(undefined, { minimumFractionDigits: 2 })}</td>
          </tr>`
        )
        .join('');

    return `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8" />
  <title>Demo Bill - ${esc(billObj.demoInvoiceNo)}</title>
  <style>
    @page { size: A4 portrait; margin: 10mm; }
    body { font-family: Arial, sans-serif; color: #1e293b; padding: 24px; max-width: 780px; margin: 0 auto; background: #fff; }
    .letterhead { text-align: center; border-bottom: 2px solid #0f172a; padding-bottom: 14px; margin-bottom: 18px; }
    .letterhead h1 { margin: 0; font-size: 26px; font-weight: 900; color: #0f172a; letter-spacing: -0.5px; text-transform: uppercase; }
    .letterhead p { margin: 3px 0 0; font-size: 12px; color: #334155; }
    .pill { display: inline-block; margin-top: 8px; background: #0f172a; color: #fff; font-size: 11px; font-weight: 900; text-transform: uppercase; letter-spacing: 1.5px; padding: 3px 14px; border-radius: 999px; }
    .meta { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; background: #f8fafc; border: 1px solid #cbd5e1; border-radius: 10px; padding: 14px; margin-bottom: 18px; font-size: 12px; line-height: 1.6; }
    .meta-right { text-align: right; }
    .meta-label { font-size: 10px; text-transform: uppercase; color: #475569; font-weight: bold; }
    .section-title { display: flex; justify-content: space-between; align-items: center; font-size: 11px; font-weight: bold; text-transform: uppercase; letter-spacing: 0.8px; color: #1e293b; margin-bottom: 6px; }
    table { width: 100%; border-collapse: collapse; margin-bottom: 16px; font-size: 12px; border: 1px solid #cbd5e1; }
    th { background: #f1f5f9; color: #1e293b; text-align: left; padding: 8px 10px; font-size: 10px; text-transform: uppercase; border-bottom: 1px solid #cbd5e1; }
    td { padding: 8px 10px; border-bottom: 1px solid #e2e8f0; }
    .totals { border-top: 2px solid #0f172a; padding-top: 10px; font-size: 12px; }
    .totals-row { display: flex; justify-content: space-between; padding: 3px 0; color: #334155; }
    .totals-grand { display: flex; justify-content: space-between; align-items: center; border-top: 2px solid #0f172a; margin-top: 8px; padding-top: 8px; font-size: 16px; font-weight: 900; color: #0f172a; }
    .grand-amt { font-family: monospace; font-size: 20px; color: #1e3a8a; }
    .next-box { margin-top: 14px; border: 1px solid #cbd5e1; border-radius: 10px; padding: 10px 14px; font-size: 12px; display: flex; justify-content: space-between; align-items: center; background: #eff6ff; color: #1e3a8a; }
    .notes-box { margin-top: 12px; background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 8px; padding: 10px 12px; font-size: 12px; color: #334155; }
    .sigs { display: grid; grid-template-columns: 1fr 1fr; gap: 32px; padding-top: 42px; text-align: center; font-size: 12px; color: #334155; }
    .sig-line { border-top: 1px solid #94a3b8; width: 190px; margin: 0 auto 4px; }
    @media print { body { padding: 0; } .pill { background: #e2e8f0 !important; color: #000 !important; } .next-box { background: #fff !important; } }
  </style>
</head>
<body>
  <div class="letterhead">
    <h1>AUTO CARE SERVICE CENTER</h1>
    <p style="font-weight:bold;">Business Registration No: <span style="font-family:monospace;font-weight:900;">7/3594</span></p>
    <p>No 146, Deniyaya Road, Akuressa, Sri Lanka</p>
    <p style="font-family:monospace;color:#475569;">Tel: +94 412283131 / +94 704909320 | Email: lakshanwasindu@gmail.com</p>
    <div class="pill">Customer Service Invoice &amp; Receipt</div>
  </div>

  <div class="meta">
    <div>
      <div><span class="meta-label">Invoice / Job No:</span> <strong style="font-family:monospace;font-size:13px;">${esc(billObj.demoInvoiceNo)}</strong></div>
      <div><span class="meta-label">Vehicle Registration No:</span> <strong style="font-family:monospace;font-size:15px;color:#1e3a8a;">${esc(billObj.vehicleNo || 'N/A')}</strong></div>
      <div><span class="meta-label">Customer Name:</span> <strong>${esc(billObj.csName || 'Valued Customer')}</strong></div>
      <div><span class="meta-label">Odometer Mileage:</span> <strong style="font-family:monospace;">${Number(billObj.odometer || 0).toLocaleString()} KM</strong></div>
    </div>
    <div class="meta-right">
      <div><span class="meta-label">Service Date:</span> <strong style="font-family:monospace;">${esc(billObj.serviceDate)}</strong> ${billObj.serviceTime ? `(${esc(billObj.serviceTime)})` : ''}</div>
      <div><span class="meta-label">Service Package / Job:</span> <strong>${esc(billObj.serviceType)}</strong></div>
      <div><span class="meta-label">Payment Method:</span> <strong style="color:#065f46;text-transform:uppercase;">${esc(billObj.paymentType || 'CASH')}</strong></div>
      <div><span class="meta-label">Lead Technician:</span> ${esc(billObj.technician || 'Workshop Staff')}</div>
    </div>
  </div>

  <div class="section-title">
    <span>Parts, Lubricants &amp; Consumables Supplied</span>
    <span style="font-family:monospace;color:#64748b;">${parts.length} Item${parts.length === 1 ? '' : 's'}</span>
  </div>
  <table>
    <thead>
      <tr>
        <th style="width:36px;text-align:center;">#</th>
        <th>Item Description &amp; Part Code</th>
        <th style="width:60px;text-align:center;">Qty</th>
        <th style="width:115px;text-align:right;">Unit Price (LKR)</th>
        <th style="width:125px;text-align:right;">Amount (LKR)</th>
      </tr>
    </thead>
    <tbody>
      ${rowsHtml}
    </tbody>
  </table>

  <div class="totals">
    <div class="totals-row"><span><strong>${esc(billObj.serviceType)} Base Labor Fee:</strong></span><span style="font-family:monospace;font-weight:bold;">LKR ${serviceCharge.toLocaleString(undefined, { minimumFractionDigits: 2 })}</span></div>
    <div class="totals-row"><span><strong>Used Items &amp; Replacement Parts Subtotal:</strong></span><span style="font-family:monospace;font-weight:bold;">LKR ${partsTotal.toLocaleString(undefined, { minimumFractionDigits: 2 })}</span></div>
    ${discount > 0 ? `<div class="totals-row" style="color:#e11d48;font-weight:600;"><span>Less Promotional Discount:</span><span style="font-family:monospace;font-weight:bold;">- LKR ${discount.toLocaleString(undefined, { minimumFractionDigits: 2 })}</span></div>` : ''}
    <div class="totals-grand">
      <span style="text-transform:uppercase;letter-spacing:0.6px;">Grand Total Bill Amount:</span>
      <span class="grand-amt">LKR ${grandTotal.toLocaleString(undefined, { minimumFractionDigits: 2 })}</span>
    </div>
  </div>

  ${(billObj.nextServiceMeter || billObj.nextServiceDate) ? `
  <div class="next-box">
    <span style="font-weight:bold;text-transform:uppercase;font-size:11px;">Next Service Due Recommendation:</span>
    <span style="font-family:monospace;font-weight:900;">${billObj.nextServiceMeter ? `${Number(billObj.nextServiceMeter).toLocaleString()} KM` : ''}${billObj.nextServiceDate ? ` (on or before ${esc(billObj.nextServiceDate)})` : ''}</span>
  </div>` : ''}

  ${billObj.notes ? `
  <div class="notes-box">
    <div style="font-size:10px;text-transform:uppercase;font-weight:bold;color:#64748b;margin-bottom:2px;">Technician Remarks &amp; Inspection Findings:</div>
    <div>${esc(billObj.notes)}</div>
  </div>` : ''}

  <div class="sigs">
    <div><div class="sig-line"></div><strong>Customer Signature</strong></div>
    <div><div class="sig-line"></div><strong>Authorized Signature &amp; Workshop Seal</strong></div>
  </div>
  <script>window.onload = function() { window.print(); };</script>
</body>
</html>`;
  };

  const saveDemoBillForDisplay = (billObj) => {
    if (!billObj) return;
    const key = billObj.sourceKey || 'general';
    const partsTotal = (billObj.parts || []).reduce(
      (sum, p) => sum + (Number(p.qty) || 0) * (Number(p.unitPrice) || 0),
      0
    );
    const grandTotal = Math.max(0, Number(billObj.serviceCharge || 0) + partsTotal - Number(billObj.discount || 0));
    const entry = { ...billObj, grandTotal, createdAt: new Date().toLocaleTimeString() };
    setDemoBillsByService((prev) => {
      const existing = prev[key] || [];
      const filtered = existing.filter((d) => d.demoId !== entry.demoId);
      return { ...prev, [key]: [entry, ...filtered] };
    });
  };

  const handlePrintDemoBill = (billOverride = null) => {
    const targetBill = billOverride || demoBillData;
    if (!targetBill) return;
    saveDemoBillForDisplay(targetBill);
    const key = targetBill.sourceKey;
    if (key && key !== 'general') {
      try {
        window.sessionStorage.setItem(
          `autocare_demo_bill_${key}`,
          JSON.stringify({
            laborCharge: Number(targetBill.serviceCharge || 0),
            discount: Number(targetBill.discount || 0),
            jobs: [],
            parts: (targetBill.parts || []).map((p) => ({
              name: p.name,
              code: p.code || '',
              quantity: Number(p.qty || 1),
              unitPrice: Number(p.unitPrice || 0),
            })),
          })
        );
      } catch {
        // ignore storage errors
      }
      window.open(`/bill/${encodeURIComponent(key)}?demo=1`, '_blank');
      return;
    }
    const html = buildDemoBillPrintHtml(targetBill);
    const win = window.open('', '_blank', 'width=850,height=780');
    if (win) {
      win.document.open();
      win.document.write(html);
      win.document.close();
    }
  };
  const [dbConfigUri, setDbConfigUri] = useState('');
  const [dbSaving, setDbSaving] = useState(false);
  const [syncStatus, setSyncStatus] = useState({ pendingCount: 0, lastSyncedAt: null, lastSyncError: null, syncing: false });

  // Vehicles state
  const [vehicles, setVehicles] = useState([]);
  const [loadingVehicles, setLoadingVehicles] = useState(true);
  const [savingService, setSavingService] = useState(false);

  // Items catalog
  const [catalogItems, setCatalogItems] = useState([]);
  const emptyItemForm = {
    id: '',
    itemCode: '',
    barcode: '',
    description: '',
    supplierName: '',
    category: 'Oils & Fluids',
    qtyOnHand: 0,
    stockUnit: 'Bottles',
    costPrice: 0,
    sellingPrice: 0,
    stockDate: '',
    stockTime: ''
  };
  const [itemForm, setItemForm] = useState(emptyItemForm);
  const [itemCategories, setItemCategories] = useState([
    'Oils & Fluids',
    'Filters',
    'Brake Components',
    'Batteries',
    'Engine Parts',
    'Accessories',
    'General',
    'Other'
  ]);
  const [customItemCategory, setCustomItemCategory] = useState('');
  const [isEditingItem, setIsEditingItem] = useState(false);
  const [editingItemId, setEditingItemId] = useState(null);
  const [editingItemRowId, setEditingItemRowId] = useState(null);
  const [editingItemRowData, setEditingItemRowData] = useState({});
  const [showItemForm, setShowItemForm] = useState(false);
  const [supplierItemFilter, setSupplierItemFilter] = useState('ALL');
  const [stockEntryForm, setStockEntryForm] = useState({
    selectedItemId: '',
    costPrice: '',
    sellingPrice: '',
    qtyToAdd: '',
    stockUnit: 'Bottles',
    customStockUnit: '',
    volumeUnit: 'L',
    mlPerUnit: '',
    stockDate: new Date().toISOString().split('T')[0],
    stockTime: new Date().toTimeString().slice(0, 5)
  });

  // Quick Part selector for Vehicle Service Logger
  const [quickSelectedPartCode, setQuickSelectedPartCode] = useState('');
  const [quickPartQty, setQuickPartQty] = useState(1);
  const [quickPartSupplierFilter, setQuickPartSupplierFilter] = useState('ALL');
  const [showAddCustomSupplierPartModal, setShowAddCustomSupplierPartModal] = useState(false);
  const [customSupplierPartForm, setCustomSupplierPartForm] = useState({
    supplierName: '',
    description: '',
    itemCode: '',
    quantity: 1,
    unitPrice: '',
    saveToCatalog: true
  });

  // Modal to add parts to an already existing service visit in history while servicing:
  const [serviceToAppendParts, setServiceToAppendParts] = useState(null);
  const [appendPartSelectedCode, setAppendPartSelectedCode] = useState('');
  const [appendPartSupplierFilter, setAppendPartSupplierFilter] = useState('ALL');
  const [appendPartQty, setAppendPartQty] = useState(1);
  const [customerReturnModal, setCustomerReturnModal] = useState(null);

  // Suppliers & Invoices state
  const [suppliers, setSuppliers] = useState([]);
  const [supplierInvoices, setSupplierInvoices] = useState([]);
  const [supplierReturns, setSupplierReturns] = useState([]);
  const [loadingSuppliers, setLoadingSuppliers] = useState(true);
  const [supplierSubTab, setSupplierSubTab] = useState('register'); // 'register' | 'items' | 'add_invoice' | 'tracker' | 'payments' | 'returns'
  const [returnsSubTab, setReturnsSubTab] = useState('supplier'); // 'supplier' | 'vehicle'
  const emptyReturnForm = {
    itemId: '',
    supplierName: '',
    itemCode: '',
    barcode: '',
    description: '',
    category: 'General',
    stockUnit: 'Units',
    availableQty: 0,
    returnQty: 1,
    costPrice: 0,
    refundAmount: '',
    returnDate: new Date().toISOString().split('T')[0],
    returnTime: new Date().toTimeString().slice(0, 5),
    reason: 'Old / Expired Stock',
    refundMethod: 'Deduct from Supplier Balance',
    returnImage: '',
    notes: ''
  };
  const [returnItemForm, setReturnItemForm] = useState(emptyReturnForm);
  const [showSupplierReturnModal, setShowSupplierReturnModal] = useState(false);
  const [returnImageModal, setReturnImageModal] = useState(null);

  const compressImageFile = (file, onDone) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const rawDataUrl = reader.result;
      const img = new window.Image();
      img.onload = () => {
        try {
          const maxW = 900;
          const scale = img.width > maxW ? maxW / img.width : 1;
          const canvas = document.createElement('canvas');
          canvas.width = Math.round(img.width * scale);
          canvas.height = Math.round(img.height * scale);
          const ctx = canvas.getContext('2d');
          ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
          onDone(canvas.toDataURL('image/jpeg', 0.75));
        } catch {
          onDone(rawDataUrl);
        }
      };
      img.onerror = () => onDone(rawDataUrl);
      img.src = rawDataUrl;
    };
    reader.readAsDataURL(file);
  };

  const handleSaveReturnImageModal = async (nextImage) => {
    if (!returnImageModal) return;
    setReturnImageModal(prev => prev ? { ...prev, saving: true } : prev);
    try {
      if (returnImageModal.type === 'vehicle') {
        const srv = returnImageModal.serviceRecord;
        const rIdx = returnImageModal.returnIndex;
        const srvId = srv._id || srv.id || srv.invoiceNo;
        const updatedReturnedParts = (Array.isArray(srv.returnedParts) ? srv.returnedParts : []).map((rp, idx) =>
          idx === rIdx ? { ...rp, returnImage: nextImage } : rp
        );
        const res = await apiFetch(`/api/services/${encodeURIComponent(srvId)}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ returnedParts: updatedReturnedParts })
        });
        const json = await res.json();
        if (res.ok && json.success) {
          await Promise.all([
            loadAllServices(),
            selectedServiceVehicleNo ? fetchServiceHistory(selectedServiceVehicleNo) : Promise.resolve(),
            fetchSyncStatus()
          ]);
          showNotification(nextImage ? 'Vehicle return image updated!' : 'Vehicle return image deleted!');
          setReturnImageModal(null);
        } else {
          showNotification(json.message || 'Failed to update return image', 'error');
          setReturnImageModal(prev => prev ? { ...prev, saving: false } : prev);
        }
        return;
      }

      if (!returnImageModal.record) return;
      const rec = returnImageModal.record;
      const recId = rec.id || rec._id || rec.returnNo;
      const res = await apiFetch(`/api/supplier-returns/${encodeURIComponent(recId)}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ returnImage: nextImage })
      });
      const json = await res.json();
      if (res.ok && json.success) {
        await loadSupplierReturns();
        await fetchSyncStatus();
        showNotification(nextImage ? 'Return image updated!' : 'Return image deleted!');
        setReturnImageModal(null);
      } else {
        showNotification(json.message || 'Failed to update return image', 'error');
        setReturnImageModal(prev => prev ? { ...prev, saving: false } : prev);
      }
    } catch (err) {
      showNotification('Error updating return image: ' + err.message, 'error');
      setReturnImageModal(prev => prev ? { ...prev, saving: false } : prev);
    }
  };
  const [supplierFilterStatus, setSupplierFilterStatus] = useState('ALL'); // 'ALL' | 'OVERDUE' | 'ONGOING' | 'PAID'
  const [supplierSearchQuery, setSupplierSearchQuery] = useState('');
  const [registerItemSupplierSearch, setRegisterItemSupplierSearch] = useState('');
  const [stockEntrySupplierSearch, setStockEntrySupplierSearch] = useState('');
  const [stockEntrySupplierFilter, setStockEntrySupplierFilter] = useState('');
  const [stockEntryItemSearch, setStockEntryItemSearch] = useState('');

  // Supplier & Invoice Editing states
  const [isEditingSupplier, setIsEditingSupplier] = useState(false);
  const [editingSupplierId, setEditingSupplierId] = useState(null);
  const [isEditingInvoice, setIsEditingInvoice] = useState(false);
  const [editingInvoiceId, setEditingInvoiceId] = useState(null);

  // Expense Editing state
  const [isEditingExpense, setIsEditingExpense] = useState(false);
  const [editingExpenseId, setEditingExpenseId] = useState(null);

  // Payment Modal state for Supplier Invoices
  const [payingInvoice, setPayingInvoice] = useState(null);
  const [paymentFormData, setPaymentFormData] = useState({
    amount: '',
    paymentDate: new Date().toISOString().split('T')[0],
    method: 'Cheque', // Cheque | Cash | Bank Transfer
    chequeNo: '',
    chequeIssueDate: new Date().toISOString().split('T')[0],
    chequeStatus: 'Issued',
    clearedDate: '',
    bankAccount: 'Commercial Bank - Main',
    notes: ''
  });

  // New Supplier Form
  const [newSupplierData, setNewSupplierData] = useState({
    supplierName: '',
    contactPerson: '',
    telephone: '',
    email: '',
    address: '',
    defaultCreditDays: 30,
    suppliedCategories: 'Oils, Filters'
  });

  // New Supplier Invoice Form
  const [newInvoiceData, setNewInvoiceData] = useState({
    supplierName: '',
    invoiceNo: '',
    poGrnNo: '',
    receivedDate: new Date().toISOString().split('T')[0],
    invoiceDate: new Date().toISOString().split('T')[0],
    creditDays: 30,
    dueDate: new Date(Date.now() + 30 * 86400000).toISOString().split('T')[0],
    invoiceAmount: '',
    items: [{ description: '', quantity: 1, unitPrice: 0, total: 0 }],
    grnImage: '',
    notes: ''
  });

  // Vehicle Form State (Cs/Vehicle - Exact match to user screenshot)
  const emptyVehicleForm = {
    id: '',
    rNo: '',
    vehicleNo: '',
    editVehicleNo: '',
    tagNo: '',
    csName: '',
    address: '',
    mobileTel: '',
    homeTel: '',
    officeTel: '',
    email: '',
    city: 'Colombo',
    csStatus: 'Regular',
    vType: 'Car',
    vModel: '',
    colour: '',
    engineNo: '',
    chassisNo: '',
    birthDay: '',
    deliveryDate: ''
  };
  const [vehicleForm, setVehicleForm] = useState(emptyVehicleForm);
  const [isEditingVehicle, setIsEditingVehicle] = useState(false);
  const [vehicleSearchQuery, setVehicleSearchQuery] = useState('');

  // Lookups
  const [cities, setCities] = useState(['Colombo', 'Kandy', 'Galle', 'Negombo', 'Maharagama', 'Gampaha', 'Kurunegala']);
  const [statuses, setStatuses] = useState(['Regular', 'VIP', 'Corporate', 'New Customer', 'Priority']);
  const [colours, setColours] = useState(['Pearl White', 'Metallic Black', 'Silver', 'Deep Blue', 'Crimson Red', 'Gunmetal Grey', 'Beige']);
  const [types] = useState(['Car', 'SUV', 'Van', 'Motorcycle', 'Lorry', 'Cab / Pickup', 'Bus', 'Three-Wheeler']);
  const [modalType, setModalType] = useState(null);
  const [modalNewItem, setModalNewItem] = useState('');

  // Table Filters (Cs/Vehicle)
  const [vehicleFilters, setVehicleFilters] = useState({
    vehicleNumber: '',
    tagNumber: '',
    csName: '',
    city: '',
    vehicleModel: '',
    deliveryDate: ''
  });

  // Service Module State
  const [selectedServiceVehicleNo, setSelectedServiceVehicleNo] = useState('');
  const [serviceVehicleSearchQuery, setServiceVehicleSearchQuery] = useState('');
  const [serviceTypeSearchQuery, setServiceTypeSearchQuery] = useState('');
  const [showServicePickerDropdown, setShowServicePickerDropdown] = useState(false);
  const [editingPickerJobPrices, setEditingPickerJobPrices] = useState({});
  const [savingPickerJobId, setSavingPickerJobId] = useState(null);
  const [allServices, setAllServices] = useState([]);
  const [serviceHistory, setServiceHistory] = useState([]);
  const [loadingHistory, setLoadingHistory] = useState(false);
  const [vehicleSubTab, setVehicleSubTab] = useState('registration'); // 'registration' | 'service' | 'history' | 'waiting_payment' | 'all_services' | 'catalog'
  const [serviceSubTab, setServiceSubTab] = useState('add'); // 'add' | 'catalog' | 'history'

  // Waiting Payment & Full Service List State
  const [fullServiceSearch, setFullServiceSearch] = useState('');
  const [historyVehicleSearch, setHistoryVehicleSearch] = useState('');
  const [fullServiceStatusFilter, setFullServiceStatusFilter] = useState('ALL'); // 'ALL' | 'Waiting Payment' | 'Paid'
  const [settlePaymentModal, setSettlePaymentModal] = useState(null);
  const [viewPhotoModal, setViewPhotoModal] = useState(null);

  const isDeferredPaymentMethod = (method) => {
    const m = String(method || '').trim().toLowerCase();
    return m === 'cheque' || m === 'credit (pay later)' || m === 'credit';
  };

  const isServiceWaitingPayment = (srv) => {
    if (!srv) return false;
    if (srv.paymentStatus) return srv.paymentStatus === 'Waiting Payment';
    return isDeferredPaymentMethod(srv.paymentType || srv.paymentMethod);
  };

  const waitingPaymentServices = useMemo(() => {
    return (allServices || []).filter(isServiceWaitingPayment);
  }, [allServices]);

  const handlePaymentPhotoChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const rawDataUrl = reader.result;
      const img = new window.Image();
      img.onload = () => {
        try {
          const maxW = 900;
          const scale = img.width > maxW ? maxW / img.width : 1;
          const canvas = document.createElement('canvas');
          canvas.width = Math.round(img.width * scale);
          canvas.height = Math.round(img.height * scale);
          const ctx = canvas.getContext('2d');
          ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
          const compressed = canvas.toDataURL('image/jpeg', 0.75);
          setSettlePaymentModal(prev => prev ? { ...prev, paymentProofPhoto: compressed } : prev);
        } catch {
          setSettlePaymentModal(prev => prev ? { ...prev, paymentProofPhoto: rawDataUrl } : prev);
        }
      };
      img.onerror = () => {
        setSettlePaymentModal(prev => prev ? { ...prev, paymentProofPhoto: rawDataUrl } : prev);
      };
      img.src = rawDataUrl;
    };
    reader.readAsDataURL(file);
  };

  const handleConfirmServicePayment = async (e) => {
    if (e) e.preventDefault();
    if (!settlePaymentModal?.service) return;
    const srv = settlePaymentModal.service;
    const srvId = srv._id || srv.id || srv.invoiceNo;
    setSettlePaymentModal(prev => prev ? { ...prev, submitting: true } : prev);
    try {
      const res = await apiFetch(`/api/services/${encodeURIComponent(srvId)}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          paymentStatus: 'Paid',
          paidDate: settlePaymentModal.paidDate || todayStr,
          settledPaymentMethod: settlePaymentModal.settledPaymentMethod || 'Cash',
          paymentProofPhoto: settlePaymentModal.paymentProofPhoto || '',
          paymentNotes: settlePaymentModal.paymentNotes || ''
        })
      });
      const json = await res.json();
      if (res.ok && json.success) {
        await Promise.all([
          loadAllServices(),
          selectedServiceVehicleNo ? fetchServiceHistory(selectedServiceVehicleNo) : Promise.resolve(),
          loadFinancials(),
          fetchSyncStatus()
        ]);
        showNotification(`Payment confirmed for ${srv.vehicleNo} (${srv.invoiceNo || srv.serviceNo || ''})!`);
        setSettlePaymentModal(null);
      } else {
        showNotification(json.message || 'Failed to update payment status', 'error');
        setSettlePaymentModal(prev => prev ? { ...prev, submitting: false } : prev);
      }
    } catch (err) {
      showNotification('Payment update error: ' + err.message, 'error');
      setSettlePaymentModal(prev => prev ? { ...prev, submitting: false } : prev);
    }
  };

  // Period Financial Report State (Revenue & Expenses by Date/Month)
  const [reportFilterType, setReportFilterType] = useState('month'); // 'date' | 'range' | 'month' | 'all'
  const [reportDate, setReportDate] = useState(new Date().toISOString().split('T')[0]);
  const [reportStartDate, setReportStartDate] = useState(new Date().toISOString().split('T')[0]);
  const [reportEndDate, setReportEndDate] = useState(new Date().toISOString().split('T')[0]);
  const [reportMonth, setReportMonth] = useState(new Date().toISOString().slice(0, 7)); // 'YYYY-MM'
  const [reportViewTab, setReportViewTab] = useState('all'); // 'all' | 'revenue' | 'expenses'

  // Jobs / Services Catalog Master State (Separately managed jobs)
  const [jobs, setJobs] = useState([]);
  const [loadingJobs, setLoadingJobs] = useState(false);
  const [jobSearchQuery, setJobSearchQuery] = useState('');
  const [jobFilterCategory, setJobFilterCategory] = useState('ALL');
  const [isEditingJob, setIsEditingJob] = useState(false);
  const [editingJobId, setEditingJobId] = useState(null);

  const emptyJobForm = {
    jobCode: '',
    jobName: '',
    category: 'Vehicle Service', // Vehicle Service | Car Wash | Mechanical | Diagnostics | Other
    standardLaborFee: '',
    nextServiceOdometer: '',
    description: '',
    checklistText: ''
  };
  const [jobForm, setJobForm] = useState(emptyJobForm);

  // Service Form State
  const todayStr = new Date().toISOString().split('T')[0];
  const initialFullServicePkg = SERVICE_PACKAGES[0]; // Full Service

  const [serviceForm, setServiceForm] = useState({
    serviceNo: '',
    serviceDate: todayStr,
    serviceTime: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    meterReading: '',
    serviceType: 'Full Service',
    selectedServices: [],
    paymentMethod: 'Cash', // Cash | Card | Bank Transfer | Cheque | Credit (Pay Later)
    laborCharges: initialFullServicePkg.baseFee, // 6500
    checklist: [...initialFullServicePkg.checklist],
    parts: [],
    discount: 0,
    technician: '',
    status: 'Completed',
    nextServiceDate: '',
    nextServiceMeter: '',
    jobDetails: 'Full periodic maintenance inspection and servicing',
    technicianNotes: ''
  });

  // Invoice / Bill Modal
  const [invoiceRecord, setInvoiceRecord] = useState(null);

  // Toast notification
  const [notification, setNotification] = useState(null);
  const showNotification = (message, type = 'success') => {
    setNotification({ message, type });
    setTimeout(() => setNotification(null), 3500);
  };

  // Financial Analytics & Dynamic Revenue / Should Pay Today
  const [financials, setFinancials] = useState({
    todayStr: new Date().toISOString().split('T')[0],
    totalRevenue: 0,
    revenueToday: 0,
    revenueThisMonth: 0,
    expensesShouldPayToday: 0,
    supplierPayablesTotal: 0,
    totalExpensesPaid: 0,
    expensesPaidToday: 0,
    netOperatingProfit: 0,
    paymentsRequiringAttentionToday: [],
    recentServicesCount: 0,
    activeSuppliersCount: 0
  });
  const [loadingFinancials, setLoadingFinancials] = useState(false);
  const [expenses, setExpenses] = useState([]);
  const [loadingExpenses, setLoadingExpenses] = useState(false);
  const [expenseFilterCategory, setExpenseFilterCategory] = useState('ALL');
  const [expenseFilterStatus, setExpenseFilterStatus] = useState('ALL');
  const [attentionFilter, setAttentionFilter] = useState('ALL'); // 'ALL' | 'OVERDUE' | 'DUE_TODAY'

  // Operating Expense Categories matching user's Excel photo (Daily Sale.xlsx Lists):
  const [expenseCategories, setExpenseCategories] = useState([
    'Supplier',
    'Electricity',
    'Telephone',
    'CCS Bank',
    'Salary',
    'Medicine',
    'Maintenance',
    'Tea & Sugar',
    'Staff',
    'Meals',
    'Kerosine oil',
    'Cash payments',
    'Seylan',
    'Other'
  ]);
  const [customExpenseCategory, setCustomExpenseCategory] = useState('');
  const [workerSearchQuery, setWorkerSearchQuery] = useState('');

  const INCOME_CATEGORIES = [
    'Vehicle Service',
    'Car Wash',
    'Mechanical',
    'Diagnostics',
    'Other'
  ];

  const [newExpenseData, setNewExpenseData] = useState({
    category: 'Electricity',
    description: '',
    payeeType: 'Other',
    payee: '',
    amount: '',
    expenseDate: new Date().toISOString().split('T')[0],
    dueDate: new Date().toISOString().split('T')[0],
    txnType: 'Staff - Advance',
    paymentMethod: 'Cash',
    status: 'Should Pay Today',
    notes: ''
  });

  // Initial load
  useEffect(() => {
    fetchDbStatus();
    fetchSyncStatus();
    loadVehicles();
    loadCatalogItems();
    loadSuppliers();
    loadSupplierInvoices();
    loadSupplierReturns();
    loadFinancials();
    loadExpenses();
    loadJobs();
    loadAllServices();
    checkAndSendServiceReminders();

    const onOnline = () => {
      handleSyncNow(true);
    };
    window.addEventListener('online', onOnline);
    const intervalId = setInterval(() => {
      fetchSyncStatus(true);
    }, 30000);
    return () => {
      window.removeEventListener('online', onOnline);
      clearInterval(intervalId);
    };
  }, []);

  // Automatically populate data-label attributes on table cells for mobile card layout
  useEffect(() => {
    const syncTableLabels = () => {
      const tables = document.querySelectorAll('table');
      tables.forEach((table) => {
        const headerCells = table.querySelectorAll('thead tr th');
        if (!headerCells.length) return;
        const headers = Array.from(headerCells).map((th) => (th.textContent || '').replace(/\s+/g, ' ').trim());
        const rows = table.querySelectorAll('tbody tr');
        rows.forEach((row) => {
          const cells = row.querySelectorAll('td');
          cells.forEach((td, idx) => {
            if (td.hasAttribute('colspan')) {
              td.removeAttribute('data-label');
              return;
            }
            const label = headers[idx] || '';
            if (label && td.getAttribute('data-label') !== label) {
              td.setAttribute('data-label', label);
            }
          });
        });
      });
    };

    syncTableLabels();
    const observer = new MutationObserver(() => syncTableLabels());
    observer.observe(document.body, { childList: true, subtree: true });
    return () => observer.disconnect();
  }, []);

  const checkAndSendServiceReminders = async () => {
    try {
      const res = await fetch('/api/reminders/send', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ mode: 'auto' })
      });
      const json = await res.json();
      if (json.success && json.sentCount > 0) {
        showNotification(`Sent ${json.sentCount} service reminder email(s) for vehicles due within 7 days!`);
        loadAllServices();
      }
    } catch (err) {
      console.error('Auto service reminder check failed:', err);
    }
  };

  const handleSendServiceReminder = async (srv) => {
    const serviceId = srv._id || srv.id;
    try {
      const res = await fetch('/api/reminders/send', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ serviceId, mode: 'manual', force: Boolean(srv.reminderSent) })
      });
      const json = await res.json();
      if (json.success && json.sentCount > 0) {
        showNotification(`Reminder email sent to vehicle owner (${srv.vehicleNo})!`);
        await Promise.all([
          fetchServiceHistory(srv.vehicleNo),
          loadAllServices()
        ]);
      } else {
        showNotification(json.message || 'Could not send reminder email', 'error');
      }
    } catch (err) {
      showNotification('Email error: ' + err.message, 'error');
    }
  };

  const loadAllServices = async () => {
    try {
      const res = await apiFetch('/api/services');
      const json = await res.json();
      if (json.success && Array.isArray(json.data)) {
        setAllServices(json.data);
      }
    } catch (err) {
      console.error('Failed to load all services:', err);
    }
  };

  // Seed standard services from user's Daily Sale.xlsx lists
  const handleSeedStandardJobs = async () => {
    const standardServices = [
      { code: 'JOB-FS-01', name: 'Full Service (Package)', category: 'Vehicle Service', fee: 6500, duration: '2 Hours', checklist: ['Engine Oil Replaced', 'Oil Filter Replaced', 'Air Filter Cleaned', 'Brake Fluid Checked', 'Battery Tested', 'Underbody Wash'] },
      { code: 'JOB-WSH-01', name: 'Body Wash', category: 'Car Wash', fee: 1200, duration: '30 mins', checklist: ['Body Shampoo Wash', 'Glass Detailing', 'Tire Dressing'] },
      { code: 'JOB-WSH-02', name: 'Under Wash', category: 'Car Wash', fee: 1500, duration: '30 mins', checklist: ['High-Pressure Chassis Wash', 'Mud & Grease Removal'] },
      { code: 'JOB-WSH-03', name: 'Exterior Wash', category: 'Car Wash', fee: 1000, duration: '20 mins', checklist: ['Exterior Foam Wash', 'Rinse & Dry'] },
      { code: 'JOB-WSH-04', name: 'Interior Wash / Cleaning', category: 'Car Wash', fee: 3000, duration: '1 Hour', checklist: ['Vacuum Carpets & Seats', 'Dashboard Polish', 'Door Panels Cleaning'] },
      { code: 'JOB-TUN-01', name: 'Engine Tuning', category: 'Diagnostics', fee: 5500, duration: '1.5 Hours', checklist: ['Spark Plugs Tested', 'Throttle Body Cleaned', 'OBD-II Scan'] },
      { code: 'JOB-INJ-01', name: 'Injector Cleaning', category: 'Mechanical', fee: 4500, duration: '1 Hour', checklist: ['Ultrasonic Injector Flush', 'Flow Rate Test'] },
      { code: 'JOB-BRK-01', name: 'Brake Service', category: 'Mechanical', fee: 4000, duration: '1 Hour', checklist: ['Brake Pads Checked', 'Caliper Grease Lubrication', 'Brake Fluid Flush'] },
      { code: 'JOB-TRN-01', name: 'Transmission Service', category: 'Vehicle Service', fee: 4500, duration: '1.5 Hours', checklist: ['Gearbox Oil Drained & Replaced', 'Transmission Filter Inspected'] },
      { code: 'JOB-OIL-01', name: 'Engine Oil & Filter Change only', category: 'Vehicle Service', fee: 2500, duration: '30 mins', checklist: ['Engine Oil Replaced', 'Filter Replaced'] },
      { code: 'JOB-POL-01', name: 'Cut & Polish', category: 'Car Wash', fee: 8500, duration: '3 Hours', checklist: ['Machine Compound Polish', 'Wax Coat Application', 'Swirl Marks Removal'] },
      { code: 'JOB-SIL-01', name: 'Silencer Wash', category: 'Car Wash', fee: 800, duration: '20 mins', checklist: ['Exhaust Pipe & Silencer Wash'] }
    ];

    try {
      let added = 0;
      for (const s of standardServices) {
        const res = await apiFetch('/api/jobs', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            jobCode: s.code,
            jobName: s.name,
            category: s.category,
            standardLaborFee: s.fee,
            estimatedDuration: s.duration,
            description: `Standard ${s.name} procedure`,
            defaultChecklist: s.checklist
          })
        });
        if (res.ok) added++;
      }
      showNotification(`Added ${added} standard services from reference catalog!`);
      const resAfter = await apiFetch('/api/jobs');
      const jsonAfter = await resAfter.json();
      if (jsonAfter.success && Array.isArray(jsonAfter.data)) {
        const seen = new Set();
        const uniqueJobs = jsonAfter.data.filter(j => {
          const key = j.jobCode || j.id || j._id;
          if (seen.has(key)) return false;
          seen.add(key);
          return true;
        });
        setJobs(uniqueJobs);
      }
    } catch (err) {
      console.error('Error seeding services:', err);
    }
  };

  const loadJobs = async () => {
    try {
      setLoadingJobs(true);
      const res = await apiFetch('/api/jobs');
      const json = await res.json();
      if (json.success && Array.isArray(json.data)) {
        if (json.data.length === 0) {
          await handleSeedStandardJobs();
        } else {
          const seen = new Set();
          const uniqueJobs = json.data.filter(j => {
            const key = j.jobCode || j.id || j._id;
            if (seen.has(key)) return false;
            seen.add(key);
            return true;
          });
          setJobs(uniqueJobs);
        }
      }
    } catch (err) {
      console.error('Failed to load jobs:', err);
    } finally {
      setLoadingJobs(false);
    }
  };

  const handleSaveJob = async (e) => {
    if (e) e.preventDefault();
    if (!jobForm.jobName.trim()) {
      showNotification('Service / Job Name is required!', 'error');
      return;
    }

    const checklist = jobForm.checklistText
      ? jobForm.checklistText.split('\n').map(s => s.trim()).filter(Boolean)
      : [];

    const payload = {
      jobCode: jobForm.jobCode.trim() || `JOB-${String(Date.now()).slice(-4)}`,
      jobName: jobForm.jobName.trim(),
      category: jobForm.category || 'Vehicle Service',
      standardLaborFee: Number(jobForm.standardLaborFee) || 0,
      nextServiceOdometer: Number(jobForm.nextServiceOdometer) || 0,
      description: jobForm.description || '',
      defaultChecklist: checklist
    };

    try {
      const url = isEditingJob && editingJobId ? `/api/jobs/${editingJobId}` : '/api/jobs';
      const method = isEditingJob && editingJobId ? 'PUT' : 'POST';

      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      const json = await res.json();

      if (json.success) {
        showNotification(isEditingJob ? `Updated job "${payload.jobName}"` : `Added job "${payload.jobName}" to catalog!`);
        setJobForm(emptyJobForm);
        setIsEditingJob(false);
        setEditingJobId(null);
        await loadJobs();
      } else {
        showNotification(json.message || 'Error saving job', 'error');
      }
    } catch (err) {
      showNotification('Error saving job: ' + err.message, 'error');
    }
  };

  const handleEditJob = (job) => {
    setJobForm({
      jobCode: job.jobCode || '',
      jobName: job.jobName || '',
      category: job.category || 'Vehicle Service',
      standardLaborFee: job.standardLaborFee !== undefined ? String(job.standardLaborFee) : '',
      nextServiceOdometer: job.nextServiceOdometer ? String(job.nextServiceOdometer) : '',
      description: job.description || '',
      checklistText: Array.isArray(job.defaultChecklist) ? job.defaultChecklist.join('\n') : ''
    });
    setIsEditingJob(true);
    setEditingJobId(job.id || job._id);
    window.scrollTo({ top: 300, behavior: 'smooth' });
  };

  const handleDeleteJob = async (id) => {
    if (!confirm('Are you sure you want to delete this job from the catalog?')) return;
    try {
      const res = await apiFetch(`/api/jobs/${id}`, { method: 'DELETE' });
      const json = await res.json();
      if (json.success) {
        showNotification('Job deleted from catalog');
        await loadJobs();
      } else {
        showNotification(json.message || 'Failed to delete job', 'error');
      }
    } catch (err) {
      showNotification('Error: ' + err.message, 'error');
    }
  };

  const loadFinancials = async () => {
    try {
      setLoadingFinancials(true);
      const res = await apiFetch('/api/financials');
      const data = await res.json();
      if (data && !data.error) {
        setFinancials(data);
      }
    } catch (err) {
      console.error('Failed to load financials:', err);
    } finally {
      setLoadingFinancials(false);
    }
  };

  const loadExpenses = async () => {
    try {
      setLoadingExpenses(true);
      const res = await apiFetch('/api/expenses');
      const data = await res.json();
      if (Array.isArray(data)) {
        setExpenses(data);
      }
    } catch (err) {
      console.error('Failed to load expenses:', err);
    } finally {
      setLoadingExpenses(false);
    }
  };

  const handleAddCustomExpenseCategory = () => {
    const trimmed = customExpenseCategory.trim();
    if (!trimmed) {
      showNotification('Please enter a custom category name', 'error');
      return;
    }
    if (!expenseCategories.includes(trimmed)) {
      setExpenseCategories((prev) => {
        const withoutOther = prev.filter((c) => c !== 'Other');
        return [...withoutOther, trimmed, 'Other'];
      });
    }
    setNewExpenseData((prev) => ({ ...prev, category: trimmed }));
    setCustomExpenseCategory('');
    showNotification(`Category "${trimmed}" added!`);
  };

  const handleSaveExpense = async (e) => {
    e.preventDefault();
    if (!newExpenseData.description || !newExpenseData.amount) {
      showNotification('Description and amount are required', 'error');
      return;
    }
    let finalCategory = newExpenseData.category;
    if (finalCategory === 'Other' && customExpenseCategory.trim()) {
      finalCategory = customExpenseCategory.trim();
      if (!expenseCategories.includes(finalCategory)) {
        setExpenseCategories((prev) => {
          const withoutOther = prev.filter((c) => c !== 'Other');
          return [...withoutOther, finalCategory, 'Other'];
        });
      }
    }
    try {
      const url = isEditingExpense && editingExpenseId ? `/api/expenses?id=${editingExpenseId}` : '/api/expenses';
      const method = isEditingExpense && editingExpenseId ? 'PUT' : 'POST';
      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...newExpenseData,
          category: finalCategory,
          amount: Number(newExpenseData.amount)
        })
      });
      const data = await res.json();
      if (res.ok) {
        showNotification(isEditingExpense ? 'Expense updated!' : `Expense logged: LKR ${Number(newExpenseData.amount).toLocaleString()}`);
        setNewExpenseData({
          category: 'Electricity',
          description: '',
          payeeType: 'Other',
          payee: '',
          amount: '',
          expenseDate: new Date().toISOString().split('T')[0],
          dueDate: new Date().toISOString().split('T')[0],
          txnType: 'Staff - Advance',
          paymentMethod: 'Cash',
          status: 'Should Pay Today',
          notes: ''
        });
        setCustomExpenseCategory('');
        setIsEditingExpense(false);
        setEditingExpenseId(null);
        await Promise.all([loadExpenses(), loadFinancials()]);
      } else {
        showNotification(data.error || 'Failed to save expense', 'error');
      }
    } catch (err) {
      showNotification('Error: ' + err.message, 'error');
    }
  };

  const handleEditExpense = (exp) => {
    const cat = exp.category || 'Electricity';
    if (cat && !expenseCategories.includes(cat)) {
      setExpenseCategories((prev) => {
        const withoutOther = prev.filter((c) => c !== 'Other');
        return [...withoutOther, cat, 'Other'];
      });
    }
    setNewExpenseData({
      category: cat,
      description: exp.description || '',
      payeeType: exp.payeeType === 'Worker' ? 'Worker' : 'Other',
      payee: exp.payee || '',
      amount: exp.amount || '',
      expenseDate: exp.expenseDate || new Date().toISOString().split('T')[0],
      dueDate: exp.dueDate || new Date().toISOString().split('T')[0],
      txnType: exp.txnType || 'Expense',
      paymentMethod: exp.paymentMethod || 'Cash',
      status: exp.status || 'Should Pay Today',
      notes: exp.notes || ''
    });
    setIsEditingExpense(true);
    setEditingExpenseId(exp.id || exp._id);
    window.scrollTo({ top: 200, behavior: 'smooth' });
    showNotification(`Editing expense "${exp.description}"`);
  };

  const handleDeleteExpense = async (id) => {
    if (!confirm('Are you sure you want to delete this expense entry?')) return;
    try {
      const res = await apiFetch(`/api/expenses?id=${id}`, { method: 'DELETE' });
      if (res.ok) {
        showNotification('Expense deleted');
        await Promise.all([loadExpenses(), loadFinancials()]);
      }
    } catch (err) {
      showNotification('Error deleting expense: ' + err.message, 'error');
    }
  };

  const fetchDbStatus = async () => {
    try {
      const res = await fetch('/api/database/config');
      const data = await res.json();
      setDbStatus(data);
      if (data.uriMasked && !dbConfigUri) {
        setDbConfigUri(data.uriMasked);
      }
    } catch {
      setDbStatus({ connected: false, mode: 'Offline' });
    }
  };

  const fetchSyncStatus = async (autoSyncIfOnline = false) => {
    try {
      const clientStatus = await getClientSyncStatus();
      const res = await fetch('/api/sync');
      const data = await res.json();
      const totalPending = (data.pendingCount || 0) + (clientStatus.pendingCount || 0);
      setSyncStatus(prev => ({
        ...prev,
        pendingCount: totalPending,
        lastSyncedAt: clientStatus.lastSyncedAt || data.lastSyncedAt || null,
        lastSyncError: clientStatus.lastSyncError || data.lastSyncError || null
      }));
      if (typeof data.connected === 'boolean') {
        setDbStatus(prev => ({ ...prev, connected: data.connected }));
      }
      if (autoSyncIfOnline && data.connected) {
        if (totalPending > 0) {
          await handleSyncNow(true);
        } else {
          // Incremental pull of any online changes made by other devices
          await syncClientWithServer();
        }
      }
    } catch {
      const clientStatus = await getClientSyncStatus().catch(() => ({ pendingCount: 0 }));
      setSyncStatus(prev => ({
        ...prev,
        pendingCount: clientStatus.pendingCount || prev.pendingCount || 0
      }));
    }
  };

  const handleSyncNow = async (silent = false) => {
    setSyncStatus(prev => ({ ...prev, syncing: true }));
    try {
      const clientResult = await syncClientWithServer();
      const res = await fetch('/api/sync', { method: 'POST' });
      const data = await res.json();
      const totalPending = (data.pendingCount || 0) + (clientResult.pendingCount || 0);
      setSyncStatus({
        pendingCount: totalPending,
        lastSyncedAt: clientResult.lastSyncedAt || data.lastSyncedAt || null,
        lastSyncError: clientResult.error || data.error || data.lastSyncError || null,
        syncing: false
      });
      await fetchDbStatus();
      if (data.success || clientResult.success) {
        await Promise.all([
          loadVehicles(),
          loadCatalogItems(),
          loadSuppliers(),
          loadSupplierInvoices(),
          loadFinancials(),
          loadExpenses(),
          loadJobs(),
          loadAllServices()
        ]);
        if (!silent || (data.syncedCount || 0) > 0) {
          showNotification(
            (data.syncedCount || 0) > 0
              ? `Synced ${data.syncedCount} offline change(s) & pulled latest online data!`
              : 'Synced & refreshed latest online data!'
          );
        }
      } else if (!silent) {
        showNotification(data.error || 'Still offline. Changes remain saved locally.', 'error');
      }
    } catch (err) {
      setSyncStatus(prev => ({ ...prev, syncing: false }));
      if (!silent) {
        showNotification('Sync failed: ' + err.message, 'error');
      }
    }
  };

  const handleSaveDbUri = async (e) => {
    if (e) e.preventDefault();
    if (!dbConfigUri.trim()) {
      showNotification('Please enter a MongoDB connection string!', 'error');
      return;
    }
    try {
      setDbSaving(true);
      const res = await fetch('/api/database/config', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ uri: dbConfigUri.trim() })
      });
      const data = await res.json();
      setDbStatus(data);
      if (data.connected) {
        showNotification('Successfully connected to MongoDB! Connection link saved.');
        setShowDbConfigModal(false);
      } else {
        showNotification(data.message || 'Connection failed. Please check credentials or network access.', 'error');
      }
      await Promise.all([
        loadVehicles(),
        loadCatalogItems(),
        loadSuppliers(),
        loadSupplierInvoices(),
        loadSupplierReturns(),
        loadFinancials(),
        loadExpenses()
      ]);
    } catch (err) {
      showNotification('Error saving DB link: ' + err.message, 'error');
    } finally {
      setDbSaving(false);
    }
  };

  const loadVehicles = async () => {
    try {
      setLoadingVehicles(true);
      const res = await apiFetch('/api/vehicles');
      const json = await res.json();
      if (json.success && Array.isArray(json.data)) {
        setVehicles(json.data);
      }
    } catch (err) {
      console.error('Failed to load vehicles:', err);
    } finally {
      setLoadingVehicles(false);
    }
  };

  const loadCatalogItems = async () => {
    try {
      const res = await apiFetch('/api/items');
      const json = await res.json();
      if (json.success && Array.isArray(json.data)) {
        setCatalogItems(json.data);
      }
    } catch (err) {
      console.error('Failed to load catalog items:', err);
    }
  };

  const loadSuppliers = async () => {
    try {
      setLoadingSuppliers(true);
      const res = await apiFetch('/api/suppliers');
      const json = await res.json();
      if (json.success && Array.isArray(json.data)) {
        setSuppliers(json.data);
      }
    } catch (err) {
      console.error('Failed to load suppliers:', err);
    } finally {
      setLoadingSuppliers(false);
    }
  };

  const loadSupplierInvoices = async () => {
    try {
      const res = await apiFetch('/api/supplier-invoices');
      const json = await res.json();
      if (json.success && Array.isArray(json.data)) {
        setSupplierInvoices(json.data);
      }
    } catch (err) {
      console.error('Failed to load supplier invoices:', err);
    }
  };

  // When selected vehicle changes, fetch service history
  useEffect(() => {
    if (selectedServiceVehicleNo) {
      fetchServiceHistory(selectedServiceVehicleNo);
      const selectedVeh = vehicles.find(v => v.vehicleNo.toUpperCase() === selectedServiceVehicleNo.toUpperCase());
      if (selectedVeh) {
        setServiceForm(prev => ({
          ...prev,
          vehicleNo: selectedVeh.vehicleNo,
          parts: []
        }));
      }
    } else {
      setServiceHistory([]);
    }
  }, [selectedServiceVehicleNo]);

  const fetchServiceHistory = async (vehNo) => {
    try {
      setLoadingHistory(true);
      const res = await apiFetch(`/api/services?vehicleNo=${encodeURIComponent(vehNo)}`);
      const json = await res.json();
      if (json.success && Array.isArray(json.data)) {
        setServiceHistory(json.data);
        if (json.data.length > 0) {
          const lastOdo = json.data[0].meterReading || json.data[0].odometer || 0;
          setServiceForm(prev => ({
            ...prev,
            meterReading: prev.meterReading || (lastOdo ? lastOdo + 5000 : ''),
            nextServiceMeter: lastOdo ? lastOdo + 10000 : ''
          }));
        }
      }
    } catch (err) {
      console.error('Failed to load services:', err);
    } finally {
      setLoadingHistory(false);
    }
  };

  const currentServiceVehicle = useMemo(() => {
    return vehicles.find(v => v.vehicleNo.toUpperCase() === selectedServiceVehicleNo.toUpperCase()) || null;
  }, [vehicles, selectedServiceVehicleNo]);

  // When user selects/adds a Service Type (supports multiple services from Job Master)
  const handleServiceTypeChange = (typeName) => {
    if (!typeName) return;
    const registeredJob = jobs.find(j => j.jobName === typeName || j.jobCode === typeName);
    const pkg = !registeredJob ? SERVICE_PACKAGES.find(p => p.name === typeName) : null;

    const jobName = registeredJob ? registeredJob.jobName : (pkg ? pkg.name : typeName);
    const jobCode = registeredJob ? (registeredJob.jobCode || '') : '';
    const laborFee = registeredJob
      ? (Number(registeredJob.standardLaborFee) || 0)
      : (pkg ? Number(pkg.baseFee) || 0 : 4000);
    const nextOdo = registeredJob ? (Number(registeredJob.nextServiceOdometer) || 0) : 0;
    const newChecklist = registeredJob
      ? (registeredJob.defaultChecklist || [])
      : (pkg ? pkg.checklist || [] : []);
    const desc = registeredJob
      ? (registeredJob.description || `${jobName} service`)
      : (pkg?.description || '');

    setServiceForm(prev => {
      const currentList = Array.isArray(prev.selectedServices) ? prev.selectedServices : [];
      if (currentList.some(s => s.jobName === jobName)) {
        return prev;
      }
      const updatedList = [...currentList, { jobCode, jobName, laborFee, nextServiceOdometer: nextOdo }];
      const totalLabor = updatedList.reduce((sum, s) => sum + (Number(s.laborFee) || 0), 0);
      const mergedChecklist = Array.from(new Set([...(prev.checklist || []), ...newChecklist]));
      return {
        ...prev,
        selectedServices: updatedList,
        serviceType: updatedList.map(s => s.jobName).join(' + '),
        laborCharges: totalLabor,
        nextServiceMeter: nextOdo > 0 ? String(nextOdo) : prev.nextServiceMeter,
        checklist: mergedChecklist.length > 0 ? mergedChecklist : prev.checklist,
        jobDetails: updatedList.length === 1 && desc ? desc : updatedList.map(s => s.jobName).join(', ')
      };
    });

    showNotification(`Added "${jobName}" (LKR ${laborFee.toLocaleString()})`);
  };

  const handleRemoveSelectedService = (jobName) => {
    setServiceForm(prev => {
      const currentList = Array.isArray(prev.selectedServices) ? prev.selectedServices : [];
      const updatedList = currentList.filter(s => s.jobName !== jobName);
      const totalLabor = updatedList.reduce((sum, s) => sum + (Number(s.laborFee) || 0), 0);
      return {
        ...prev,
        selectedServices: updatedList,
        serviceType: updatedList.map(s => s.jobName).join(' + '),
        laborCharges: totalLabor
      };
    });
  };

  const handleSavePickerJobPrice = async (job, rawPrice) => {
    const parsedFee = Number(rawPrice);
    if (rawPrice === '' || Number.isNaN(parsedFee) || parsedFee < 0) {
      showNotification('Please enter a valid non-negative price.', 'error');
      return;
    }
    const jobId = job.id || job._id;
    const jobKey = jobId || job.jobCode || job.jobName;
    const baseName = String(job.jobName || 'Service').replace(/\s*\(LKR\s+[\d,]+\)\s*$/i, '').trim();
    const newJobName = `${baseName} (LKR ${parsedFee.toLocaleString()})`;
    const baseCode = String(job.jobCode || 'JOB').replace(/[^A-Z0-9-]/gi, '').slice(0, 8).toUpperCase() || 'JOB';
    const newJobCode = `${baseCode}-${String(Date.now()).slice(-4)}`;

    try {
      setSavingPickerJobId(jobKey);
      const res = await apiFetch('/api/jobs', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          jobCode: newJobCode,
          jobName: newJobName,
          category: job.category || 'Vehicle Service',
          standardLaborFee: parsedFee,
          nextServiceOdometer: Number(job.nextServiceOdometer) || 0,
          description: job.description || '',
          defaultChecklist: Array.isArray(job.defaultChecklist) ? job.defaultChecklist : []
        })
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.message || data.error || 'Failed to add new service');
      }
      const createdJob = data.data || { jobCode: newJobCode, jobName: newJobName, standardLaborFee: parsedFee, nextServiceOdometer: Number(job.nextServiceOdometer) || 0 };
      await loadJobs();
      setServiceForm(prev => {
        const currentList = Array.isArray(prev.selectedServices) ? prev.selectedServices : [];
        const newEntry = {
          jobCode: createdJob.jobCode || newJobCode,
          jobName: createdJob.jobName || newJobName,
          laborFee: parsedFee,
          nextServiceOdometer: Number(createdJob.nextServiceOdometer) || 0
        };
        const hadOriginal = currentList.some(s => s.jobName === job.jobName);
        const updatedList = hadOriginal
          ? currentList.map(s => (s.jobName === job.jobName ? newEntry : s))
          : [...currentList, newEntry];
        const totalLabor = updatedList.reduce((sum, s) => sum + (Number(s.laborFee) || 0), 0);
        return {
          ...prev,
          selectedServices: updatedList,
          serviceType: updatedList.map(s => s.jobName).join(' + '),
          laborCharges: totalLabor
        };
      });
      setEditingPickerJobPrices(prev => {
        const next = { ...prev };
        delete next[jobKey];
        return next;
      });
      showNotification(`Added "${newJobName}" as a new service in Services & Jobs List!`);
    } catch (err) {
      showNotification(err.message || 'Error adding new service', 'error');
    } finally {
      setSavingPickerJobId(null);
    }
  };

  // Auto-fill recommended items for the selected package (e.g. Full Service items)
  const handleApplyRecommendedPackageItems = () => {
    const pkg = SERVICE_PACKAGES.find(p => p.name === serviceForm.serviceType);
    if (!pkg || pkg.recommendedItems.length === 0) {
      showNotification('No preset items for this service type. You can add items manually below.', 'error');
      return;
    }
    setServiceForm(prev => ({
      ...prev,
      parts: [...pkg.recommendedItems]
    }));
    showNotification(`Applied ${pkg.recommendedItems.length} recommended items for ${pkg.name}!`);
  };

  // Used Items calculations
  const handleAddCustomPart = () => {
    setServiceForm(prev => ({
      ...prev,
      parts: [
        ...prev.parts,
        { code: '', name: '', supplier: '', supplierName: '', quantity: 1, unitPrice: 0, discount: 0, total: 0 }
      ]
    }));
  };

  const handleSelectCatalogItem = (index, selectedVal) => {
    const found = catalogItems.find(
      i => i.id === selectedVal || i._id === selectedVal || i.itemCode === selectedVal
    );
    if (!found) return;

    setServiceForm(prev => {
      const updated = [...prev.parts];
      const qty = updated[index]?.quantity || 1;
      const price = found.sellingPrice || 0;
      updated[index] = {
        itemId: found.id || found._id || '',
        code: found.itemCode,
        name: found.description,
        supplier: found.supplierName || 'General',
        supplierName: found.supplierName || 'General',
        quantity: qty,
        unitPrice: price,
        discount: 0,
        total: qty * price
      };
      return { ...prev, parts: updated };
    });
  };

  // Add custom on-the-spot part from supplier during active servicing
  const handleSaveCustomSupplierPart = async (e) => {
    if (e) e.preventDefault();
    if (!customSupplierPartForm.description) {
      showNotification('Please enter the part name/description!', 'error');
      return;
    }
    const qty = Number(customSupplierPartForm.quantity) > 0 ? Number(customSupplierPartForm.quantity) : 1;
    const price = Number(customSupplierPartForm.unitPrice) || 0;
    const supName = customSupplierPartForm.supplierName.trim() || 'General';
    const code = customSupplierPartForm.itemCode.trim() || `PART-${Date.now().toString().slice(-5)}`;

    setServiceForm(prev => ({
      ...prev,
      parts: [
        ...prev.parts,
        {
          code,
          name: customSupplierPartForm.description,
          supplier: supName,
          supplierName: supName,
          quantity: qty,
          unitPrice: price,
          discount: 0,
          total: qty * price
        }
      ]
    }));

    if (customSupplierPartForm.saveToCatalog) {
      try {
        await apiFetch('/api/items', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            supplierName: supName,
            itemCode: code,
            description: customSupplierPartForm.description,
            category: 'Auto Parts',
            sellingPrice: price,
            costPrice: price * 0.75,
            qtyOnHand: 10
          })
        });
        await loadCatalogItems();
      } catch (err) {
        console.warn('Could not save part to catalog:', err);
      }
    }

    showNotification(`Added ${qty}x "${customSupplierPartForm.description}" (${supName}) to service bill!`);
    setShowAddCustomSupplierPartModal(false);
    setCustomSupplierPartForm({
      supplierName: '',
      description: '',
      itemCode: '',
      quantity: 1,
      unitPrice: '',
      saveToCatalog: true
    });
  };

  // Add supplier part to an already logged service record while job finishes
  const handleAddPartToExistingService = async (serviceRecord) => {
    if (!appendPartSelectedCode) {
      showNotification('Please select a supplier part to add!', 'error');
      return;
    }
    const found = catalogItems.find(
      i => i.id === appendPartSelectedCode || i._id === appendPartSelectedCode || i.itemCode === appendPartSelectedCode
    );
    if (!found) return;

    const foundId = found.id || found._id || '';
    const foundSupplier = found.supplierName || 'General';
    const qty = Number(appendPartQty) > 0 ? Number(appendPartQty) : 1;
    const price = Number(found.sellingPrice) || 0;
    const addedTotal = qty * price;

    const existingParts = serviceRecord.parts || [];
    const updatedParts = [...existingParts];
    const existingIdx = updatedParts.findIndex(p => {
      const sameItem = foundId && p.itemId ? p.itemId === foundId : p.code === found.itemCode;
      const samePrice = Number(p.unitPrice || p.rate || 0) === price;
      const sameSupplier = (p.supplierName || p.supplier || 'General') === foundSupplier;
      return sameItem && samePrice && sameSupplier;
    });
    if (existingIdx !== -1) {
      const cur = updatedParts[existingIdx];
      const newQty = (cur.quantity || cur.qty || 1) + qty;
      updatedParts[existingIdx] = {
        ...cur,
        supplier: foundSupplier,
        supplierName: foundSupplier,
        quantity: newQty,
        total: newQty * (cur.unitPrice || cur.rate || price)
      };
    } else {
      updatedParts.push({
        itemId: foundId,
        code: found.itemCode,
        name: found.description,
        supplier: foundSupplier,
        supplierName: foundSupplier,
        quantity: qty,
        unitPrice: price,
        total: addedTotal
      });
    }

    const newPartsTotal = updatedParts.reduce((s, p) => s + (Number(p.total) || 0), 0);
    const labor = Number(serviceRecord.jobTotal || serviceRecord.laborCharges || 0);
    const dis = Number(serviceRecord.totalDis || serviceRecord.discount || 0);
    const newGrandTotal = Math.max(0, labor + newPartsTotal - dis);

    const updatedItems = [
      ...updatedParts.map((p, i) => ({
        no: i + 1,
        code: p.code || `ITEM-${i + 1}`,
        supplierName: p.supplier || p.supplierName || '',
        description: p.name,
        qty: p.quantity,
        rate: p.unitPrice,
        dis: 0,
        amount: p.total,
        itemType: 'item'
      })),
      {
        no: updatedParts.length + 1,
        code: 'JOB-SVC-FEE',
        description: `${serviceRecord.serviceType || 'Service'} Labor Charge`,
        qty: 1,
        rate: labor,
        dis: 0,
        amount: labor,
        itemType: 'job'
      }
    ];

    try {
      const res = await apiFetch(`/api/services/${serviceRecord._id || serviceRecord.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          parts: updatedParts,
          items: updatedItems,
          partsTotal: newPartsTotal,
          totalAmount: labor + newPartsTotal,
          grandTotal: newGrandTotal,
          billTotal: newGrandTotal
        })
      });
      const json = await res.json();
      if (json.success) {
        showNotification(`Added ${qty}x "${found.description}" to bill #${serviceRecord.invoiceNo}! Total is now LKR ${newGrandTotal.toLocaleString()}`);
        setServiceToAppendParts(null);
        setAppendPartSelectedCode('');
        setAppendPartQty(1);
        if (selectedServiceVehicleNo) {
          await fetchServiceHistory(selectedServiceVehicleNo);
        }
        await loadFinancials();
      } else {
        showNotification(json.message || 'Could not update service bill', 'error');
      }
    } catch (err) {
      showNotification('Error updating bill: ' + err.message, 'error');
    }
  };

  const handlePartFieldChange = (index, field, value) => {
    setServiceForm(prev => {
      const updated = [...prev.parts];
      const cur = { ...updated[index], [field]: value };
      if (field === 'quantity' || field === 'unitPrice' || field === 'discount') {
        const q = Number(field === 'quantity' ? value : cur.quantity) || 0;
        const p = Number(field === 'unitPrice' ? value : cur.unitPrice) || 0;
        const d = Math.max(0, Number(field === 'discount' ? value : cur.discount) || 0);
        cur.total = Math.max(0, Math.round((q * p - d) * 100) / 100);
      }
      updated[index] = cur;
      return { ...prev, parts: updated };
    });
  };

  const handleRemovePart = (index) => {
    setServiceForm(prev => ({
      ...prev,
      parts: prev.parts.filter((_, i) => i !== index)
    }));
  };

  // REAL-TIME TOTAL CALCULATIONS:
  const usedItemsSubtotal = useMemo(() => {
    return serviceForm.parts.reduce((sum, p) => sum + (Number(p.total) || 0), 0);
  }, [serviceForm.parts]);

  const serviceLaborCharge = useMemo(() => {
    return Number(serviceForm.laborCharges) || 0;
  }, [serviceForm.laborCharges]);

  const discountAmount = useMemo(() => {
    return Number(serviceForm.discount) || 0;
  }, [serviceForm.discount]);

  const totalServiceCharges = useMemo(() => {
    return Math.max(0, serviceLaborCharge + usedItemsSubtotal - discountAmount);
  }, [serviceLaborCharge, usedItemsSubtotal, discountAmount]);

  const toggleChecklist = (task) => {
    setServiceForm(prev => {
      const has = prev.checklist.includes(task);
      return {
        ...prev,
        checklist: has ? prev.checklist.filter(t => t !== task) : [...prev.checklist, task]
      };
    });
  };

  // SAVE SERVICE TO MONGODB
  const handleSaveServiceRecord = async (e) => {
    if (e) e.preventDefault();
    if (!selectedServiceVehicleNo) {
      showNotification('Please select a vehicle first!', 'error');
      return;
    }
    if (!serviceForm.serviceDate) {
      showNotification('Please select the Service Date!', 'error');
      return;
    }
    if (!serviceForm.meterReading) {
      showNotification('Please enter the current odometer / mileage reading (KM)!', 'error');
      return;
    }
    if (!serviceForm.serviceType) {
      showNotification('Please select a Service / Job Type!', 'error');
      return;
    }

    setSavingService(true);
    try {
      const payload = {
        vehicleNo: selectedServiceVehicleNo.toUpperCase(),
        invoiceNo: serviceForm.serviceNo || `INV-N${Math.floor(8000 + Math.random() * 1999)}`,
        customerType: currentServiceVehicle?.csStatus || 'Regular',
        csName: currentServiceVehicle?.csName || '',
        csAddress: currentServiceVehicle?.address || '',
        telephone: currentServiceVehicle?.mobileTel || currentServiceVehicle?.homeTel || '',
        city: currentServiceVehicle?.city || '',
        vModel: currentServiceVehicle?.vModel || '',
        engineNo: currentServiceVehicle?.engineNo || '',
        chassisNo: currentServiceVehicle?.chassisNo || '',
        jobDetails: serviceForm.jobDetails || `${serviceForm.serviceType} performed with used parts`,
        meterReading: Number(serviceForm.meterReading) || 0,
        jobDone: 'Completed',
        serviceDate: serviceForm.serviceDate || todayStr,
        serviceTime: serviceForm.serviceTime,
        serviceType: serviceForm.serviceType,
        paymentType: serviceForm.paymentMethod || 'CASH',
        paymentStatus: isDeferredPaymentMethod(serviceForm.paymentMethod) ? 'Waiting Payment' : 'Paid',
        paidDate: isDeferredPaymentMethod(serviceForm.paymentMethod) ? '' : (serviceForm.serviceDate || todayStr),
        // Breakdown calculations:
        partsTotal: usedItemsSubtotal,
        jobTotal: serviceLaborCharge,
        totalAmount: serviceLaborCharge + usedItemsSubtotal,
        totalDis: discountAmount,
        grandTotal: totalServiceCharges,
        billTotal: totalServiceCharges,
        nextServiceDate: serviceForm.nextServiceDate || new Date(Date.now() + 180 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
        nextServiceMeter: Number(serviceForm.nextServiceMeter) || (Number(serviceForm.meterReading) + 5000),
        status: 'Invoiced',
        checklist: serviceForm.checklist,
        parts: serviceForm.parts.map(p => ({
          itemId: p.itemId || '',
          code: p.code || '',
          name: p.name || '',
          supplier: p.supplier || p.supplierName || 'General',
          supplierName: p.supplier || p.supplierName || 'General',
          quantity: Number(p.quantity) || 1,
          unit: p.unit || '',
          isMlUsage: Boolean(p.isMlUsage),
          unitPrice: Number(p.unitPrice) || 0,
          discount: Number(p.discount) || 0,
          total: Number(p.total) || 0
        })),
        technician: serviceForm.technician,
        technicianNotes: serviceForm.technicianNotes,
        items: [
          ...serviceForm.parts.map((p, i) => ({
            no: i + 1,
            code: p.code || `ITEM-${i + 1}`,
            supplierName: p.supplier || p.supplierName || 'General',
            description: p.name,
            qty: Number(p.quantity) || 1,
            rate: Number(p.unitPrice) || 0,
            dis: Number(p.discount) || 0,
            amount: Number(p.total) || 0,
            itemType: 'item'
          })),
          ...(Array.isArray(serviceForm.selectedServices) && serviceForm.selectedServices.length > 0
            ? serviceForm.selectedServices.map((srv, idx) => ({
              no: serviceForm.parts.length + idx + 1,
              code: srv.jobCode || `JOB-${idx + 1}`,
              description: srv.jobName,
              qty: 1,
              rate: Number(srv.laborFee) || 0,
              dis: 0,
              amount: Number(srv.laborFee) || 0,
              itemType: 'job'
            }))
            : [{
              no: serviceForm.parts.length + 1,
              code: 'JOB-SVC-FEE',
              description: `${serviceForm.serviceType} Base Labor & Safety Inspection Fee`,
              qty: 1,
              rate: serviceLaborCharge,
              dis: 0,
              amount: serviceLaborCharge,
              itemType: 'job'
            }])
        ]
      };

      const res = await apiFetch('/api/services', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      const json = await res.json();

      if (res.ok && json.success) {
        await Promise.all([
          fetchServiceHistory(selectedServiceVehicleNo),
          loadFinancials(),
          loadAllServices(),
          loadCatalogItems(),
          fetchSyncStatus()
        ]);
        // Automatically open the printable invoice / customer bill in another page
        const billKey = json.data._id || json.data.id || json.data.invoiceNo;
        let popupBlocked = false;
        if (typeof window !== 'undefined') {
          const popup = window.open(`/bill/${encodeURIComponent(billKey)}`, '_blank');
          if (!popup) popupBlocked = true;
        }
        showNotification(
          popupBlocked
            ? `Service saved (LKR ${totalServiceCharges.toLocaleString()})! Tap "Print Bill" in History to view invoice.`
            : `Service recorded! Total Charges: LKR ${totalServiceCharges.toLocaleString()}`
        );
        setServiceForm(prev => ({
          ...prev,
          parts: [],
          discount: 0,
          technicianNotes: ''
        }));
        setVehicleSubTab('all_services');
        setServiceSubTab('history');
      } else {
        showNotification(json.message || 'Error saving service', 'error');
      }
    } catch (err) {
      showNotification('Save error: ' + err.message, 'error');
    } finally {
      setSavingService(false);
    }
  };

  // --- VEHICLE REGISTRATION CRUD (Cs/Vehicle) ---
  const handleSaveVehicle = async (e) => {
    if (e) e.preventDefault();
    if (isEditingVehicle) {
      return handleUpdateVehicle();
    }
    if (!vehicleForm.vehicleNo.trim() || !vehicleForm.csName.trim()) {
      showNotification('Vehicle Number and Customer Name are required!', 'error');
      return;
    }

    try {
      const payload = {
        ...vehicleForm,
        rNo: vehicleForm.rNo || `R-${String(vehicles.length + 1).padStart(3, '0')}`,
        vehicleNo: vehicleForm.vehicleNo.trim().toUpperCase(),
        tagNo: vehicleForm.tagNo || `TAG-${Math.floor(100 + Math.random() * 900)}`
      };

      const res = await apiFetch('/api/vehicles', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      const json = await res.json();

      if (json.success) {
        showNotification(`Vehicle ${payload.vehicleNo} saved successfully!`);
        await loadVehicles();
        setVehicleForm({ ...payload, id: json.data._id || json.data.id });
        setIsEditingVehicle(true);
      } else {
        showNotification(json.message || 'Failed to save', 'error');
      }
    } catch (err) {
      showNotification('Error saving: ' + err.message, 'error');
    }
  };

  const handleUpdateVehicle = async () => {
    const targetId = vehicleForm.id || vehicleForm._id;
    if (!targetId) return showNotification('Please select an existing vehicle to update.', 'error');

    try {
      const res = await apiFetch(`/api/vehicles/${targetId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(vehicleForm)
      });
      const json = await res.json();
      if (json.success) {
        showNotification(`Vehicle ${vehicleForm.vehicleNo} updated.`);
        await loadVehicles();
      }
    } catch (err) {
      showNotification('Error: ' + err.message, 'error');
    }
  };

  const handleDeleteVehicle = async () => {
    const targetId = vehicleForm.id || vehicleForm._id;
    if (!targetId) return showNotification('No vehicle selected to delete', 'error');
    if (!confirm(`Delete vehicle ${vehicleForm.vehicleNo}?`)) return;

    try {
      const res = await apiFetch(`/api/vehicles/${targetId}`, { method: 'DELETE' });
      const json = await res.json();
      if (json.success) {
        showNotification(`Vehicle ${vehicleForm.vehicleNo} deleted.`);
        await loadVehicles();
        handleClearVehicleForm();
      }
    } catch (err) {
      showNotification('Error: ' + err.message, 'error');
    }
  };

  const handleClearVehicleForm = () => {
    setVehicleForm({
      ...emptyVehicleForm,
      rNo: `R-${String(vehicles.length + 1).padStart(3, '0')}`
    });
    setIsEditingVehicle(false);
  };

  const handleLoadVehicleIntoForm = (row) => {
    setVehicleForm({
      ...row,
      email: row.email || '',
      id: row._id || row.id,
      editVehicleNo: row.vehicleNo
    });
    setIsEditingVehicle(true);
    window.scrollTo({ top: 120, behavior: 'smooth' });
    showNotification(`Loaded vehicle ${row.vehicleNo}`);
  };

  // --- SUPPLIER ACTIONS (ADD, EDIT, DELETE) ---
  const handleSaveSupplier = async (e) => {
    if (e) e.preventDefault();
    if (!newSupplierData.supplierName || !newSupplierData.supplierName.trim()) {
      showNotification('Supplier Name is required!', 'error');
      return;
    }
    try {
      const payload = {
        supplierName: newSupplierData.supplierName.trim(),
        contactPerson: (newSupplierData.contactPerson || '').trim(),
        telephone: (newSupplierData.telephone || '').trim(),
        email: (newSupplierData.email || '').trim(),
        address: (newSupplierData.address || '').trim(),
        defaultCreditDays: newSupplierData.defaultCreditDays === '' ? 0 : Math.max(0, parseInt(newSupplierData.defaultCreditDays, 10) || 0),
        suppliedCategories: typeof newSupplierData.suppliedCategories === 'string'
          ? newSupplierData.suppliedCategories.split(',').map(s => s.trim()).filter(Boolean)
          : (Array.isArray(newSupplierData.suppliedCategories) ? newSupplierData.suppliedCategories : [])
      };

      const url = isEditingSupplier && editingSupplierId ? `/api/suppliers/${editingSupplierId}` : '/api/suppliers';
      const method = isEditingSupplier && editingSupplierId ? 'PUT' : 'POST';

      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      const json = await res.json();
      if (json.success) {
        showNotification(isEditingSupplier ? `Supplier "${payload.supplierName}" updated successfully!` : `Supplier "${payload.supplierName}" registered!`);
        await loadSuppliers();
        await loadCatalogItems();
        setNewSupplierData({
          supplierName: '',
          contactPerson: '',
          telephone: '',
          email: '',
          address: '',
          defaultCreditDays: 30,
          suppliedCategories: 'Oils, Filters'
        });
        setIsEditingSupplier(false);
        setEditingSupplierId(null);
      } else {
        showNotification(json.message || 'Failed to save supplier', 'error');
      }
    } catch (err) {
      showNotification('Error: ' + err.message, 'error');
    }
  };

  const handleEditSupplier = (sup) => {
    setNewSupplierData({
      supplierName: sup.supplierName || '',
      contactPerson: sup.contactPerson || '',
      telephone: sup.telephone || '',
      email: sup.email || '',
      address: sup.address || '',
      defaultCreditDays: sup.defaultCreditDays !== undefined ? sup.defaultCreditDays : 30,
      suppliedCategories: Array.isArray(sup.suppliedCategories) ? sup.suppliedCategories.join(', ') : (sup.suppliedCategories || '')
    });
    setIsEditingSupplier(true);
    setEditingSupplierId(sup._id || sup.id);
    setActiveTab('Supplier');
    setSupplierSubTab('register');
    setTimeout(() => {
      const el = document.getElementById('supplier-edit-anchor');
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'center' });
      } else {
        window.scrollTo({ top: 100, behavior: 'smooth' });
      }
    }, 100);
    showNotification(`Editing supplier "${sup.supplierName}". Make your changes and click Save.`);
  };

  const handleDeleteSupplier = async (id, name) => {
    if (!confirm(`Are you sure you want to delete supplier "${name}"? This action cannot be undone.`)) return;
    try {
      const res = await apiFetch(`/api/suppliers/${id}`, { method: 'DELETE' });
      const json = await res.json();
      if (json.success) {
        showNotification(`Supplier "${name}" deleted`);
        await loadSuppliers();
      } else {
        showNotification(json.message || 'Failed to delete supplier', 'error');
      }
    } catch (err) {
      showNotification('Error: ' + err.message, 'error');
    }
  };

  // --- SUPPLIER INVOICE ACTIONS (ADD, EDIT, DELETE) ---
  const handleSaveSupplierInvoice = async (e) => {
    if (e) e.preventDefault();
    if (!newInvoiceData.supplierName || !newInvoiceData.invoiceNo || !newInvoiceData.invoiceAmount) {
      showNotification('Please fill all required invoice fields (Supplier, Invoice No, and Total Amount)!', 'error');
      return;
    }
    try {
      let finalDueDate = newInvoiceData.dueDate;
      if (!finalDueDate || !finalDueDate.trim()) {
        const invDate = newInvoiceData.invoiceDate ? new Date(newInvoiceData.invoiceDate) : new Date();
        invDate.setDate(invDate.getDate() + (Number(newInvoiceData.creditDays) || 0));
        finalDueDate = invDate.toISOString().split('T')[0];
      }

      const payload = {
        ...newInvoiceData,
        supplierName: newInvoiceData.supplierName.trim(),
        invoiceNo: newInvoiceData.invoiceNo.trim(),
        poGrnNo: (newInvoiceData.poGrnNo || '').trim(),
        invoiceAmount: Number(newInvoiceData.invoiceAmount) || 0,
        creditDays: newInvoiceData.creditDays !== undefined && newInvoiceData.creditDays !== '' ? Number(newInvoiceData.creditDays) : 30,
        dueDate: finalDueDate,
        items: (newInvoiceData.items || [])
          .filter(it => it && (it.description?.trim() || it.itemCode?.trim() || Number(it.total) > 0 || Number(it.unitPrice) > 0))
          .map(it => ({
            itemCode: (it.itemCode || '').trim(),
            description: (it.description || it.itemCode || 'Invoice Item').trim(),
            quantity: Number(it.quantity) || 1,
            unitPrice: Number(it.unitPrice) || 0,
            total: Number(it.total) || (Number(it.quantity || 1) * Number(it.unitPrice || 0))
          }))
      };

      const url = isEditingInvoice && editingInvoiceId ? `/api/supplier-invoices/${editingInvoiceId}` : '/api/supplier-invoices';
      const method = isEditingInvoice && editingInvoiceId ? 'PUT' : 'POST';

      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      const json = await res.json();
      if (json.success) {
        showNotification(isEditingInvoice ? `Invoice #${newInvoiceData.invoiceNo} updated!` : `Invoice #${newInvoiceData.invoiceNo} saved to database! Due on: ${json.data.dueDate}`);
        await Promise.all([loadSupplierInvoices(), loadFinancials()]);
        setNewInvoiceData({
          supplierName: '',
          invoiceNo: '',
          poGrnNo: '',
          receivedDate: new Date().toISOString().split('T')[0],
          invoiceDate: new Date().toISOString().split('T')[0],
          creditDays: 30,
          dueDate: new Date(Date.now() + 30 * 86400000).toISOString().split('T')[0],
          invoiceAmount: '',
          items: [{ description: '', quantity: 1, unitPrice: 0, total: 0 }],
          grnImage: '',
          notes: ''
        });
        setIsEditingInvoice(false);
        setEditingInvoiceId(null);
        setSupplierSubTab('tracker');
      } else {
        showNotification(json.message || 'Failed to save invoice', 'error');
      }
    } catch (err) {
      showNotification('Error: ' + err.message, 'error');
    }
  };

  const handleEditSupplierInvoice = (inv) => {
    setNewInvoiceData({
      supplierName: inv.supplierName || '',
      invoiceNo: inv.invoiceNo || '',
      poGrnNo: inv.poGrnNo || '',
      receivedDate: inv.receivedDate || new Date().toISOString().split('T')[0],
      invoiceDate: inv.invoiceDate || new Date().toISOString().split('T')[0],
      creditDays: inv.creditDays || 30,
      dueDate: inv.dueDate || '',
      invoiceAmount: inv.invoiceAmount || '',
      items: inv.items && inv.items.length > 0 ? inv.items : [{ description: '', quantity: 1, unitPrice: 0, total: 0 }],
      grnImage: inv.grnImage || '',
      notes: inv.notes || ''
    });
    setIsEditingInvoice(true);
    setEditingInvoiceId(inv.id || inv._id || inv.invoiceId);
    setSupplierSubTab('add_invoice');
    window.scrollTo({ top: 120, behavior: 'smooth' });
    showNotification(`Editing invoice #${inv.invoiceNo}`);
  };

  const handleDeleteSupplierInvoice = async (id, invoiceNo) => {
    if (!confirm(`Are you sure you want to delete invoice #${invoiceNo}?`)) return;
    try {
      const res = await apiFetch(`/api/supplier-invoices/${id}`, { method: 'DELETE' });
      const json = await res.json();
      if (json.success) {
        showNotification(`Invoice #${invoiceNo} deleted`);
        await Promise.all([loadSupplierInvoices(), loadFinancials()]);
      } else {
        showNotification(json.message || 'Failed to delete invoice', 'error');
      }
    } catch (err) {
      showNotification('Error: ' + err.message, 'error');
    }
  };

  // --- SUPPLIER PAYMENT & CHEQUE ACTIONS ---
  const handleUpdatePaymentStatus = async (invoiceId, paymentId, newStatus) => {
    try {
      const res = await apiFetch(`/api/supplier-invoices/${invoiceId}/payments/${paymentId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          chequeStatus: newStatus,
          clearedDate: newStatus === 'Cleared' ? new Date().toISOString().split('T')[0] : ''
        })
      });
      const json = await res.json();
      if (json.success) {
        showNotification(`Payment status updated to ${newStatus}`);
        await Promise.all([loadSupplierInvoices(), loadFinancials()]);
      } else {
        showNotification(json.message || 'Failed to update payment status', 'error');
      }
    } catch (err) {
      showNotification('Error: ' + err.message, 'error');
    }
  };

  const handleDeletePayment = async (invoiceId, paymentId) => {
    if (!confirm('Are you sure you want to delete this payment record? The amount will be restored to the invoice balance.')) return;
    try {
      const res = await apiFetch(`/api/supplier-invoices/${invoiceId}/payments/${paymentId}`, {
        method: 'DELETE'
      });
      const json = await res.json();
      if (json.success) {
        showNotification('Payment record deleted and invoice balance restored');
        await Promise.all([loadSupplierInvoices(), loadFinancials()]);
      } else {
        showNotification(json.message || 'Failed to delete payment', 'error');
      }
    } catch (err) {
      showNotification('Error: ' + err.message, 'error');
    }
  };

  // --- ITEM CATALOG ACTIONS (ADD, EDIT, DELETE) ---
  const handleSaveItem = async (e) => {
    e.preventDefault();
    if (!itemForm.description.trim()) {
      showNotification('Item description is required', 'error');
      return;
    }
    let finalCategory = itemForm.category || 'General';
    if (finalCategory === 'Other') {
      const trimmed = customItemCategory.trim();
      if (!trimmed) {
        showNotification('Please enter the new category name!', 'error');
        return;
      }
      finalCategory = trimmed;
      if (!itemCategories.includes(trimmed)) {
        setItemCategories(prev => {
          const withoutOther = prev.filter(c => c !== 'Other');
          return [...withoutOther, trimmed, 'Other'];
        });
      }
    }
    try {
      const url = isEditingItem && editingItemId ? `/api/items/${editingItemId}` : '/api/items';
      const method = isEditingItem && editingItemId ? 'PUT' : 'POST';
      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...itemForm, category: finalCategory })
      });
      const json = await res.json();
      if (json.success) {
        showNotification(isEditingItem ? `Item "${itemForm.description}" updated!` : `Item "${itemForm.description}" registered! Now add price & stock in Part 2.`);
        await loadCatalogItems();
        if (!isEditingItem && json.data) {
          setStockEntrySupplierFilter(json.data.supplierName || '');
          setStockEntryItemSearch('');
          setStockEntryForm((prev) => ({
            ...prev,
            selectedItemId: json.data.id || json.data._id || '',
            costPrice: json.data.costPrice || '',
            sellingPrice: json.data.sellingPrice || '',
            qtyToAdd: '',
            stockDate: new Date().toISOString().split('T')[0],
            stockTime: new Date().toTimeString().slice(0, 5)
          }));
        }
        setItemForm(emptyItemForm);
        setCustomItemCategory('');
        setIsEditingItem(false);
        setEditingItemId(null);
        setRegisterItemSupplierSearch('');
      } else {
        showNotification(json.message || 'Failed to save item', 'error');
      }
    } catch (err) {
      showNotification('Error: ' + err.message, 'error');
    }
  };

  const handleAddItemStock = async (e) => {
    e.preventDefault();
    if (!stockEntryForm.selectedItemId) {
      showNotification('Please select a registered item first!', 'error');
      return;
    }
    const targetItem = catalogItems.find(
      (i) => (i.id || i._id) === stockEntryForm.selectedItemId
    );
    if (!targetItem) {
      showNotification('Selected item not found', 'error');
      return;
    }
    const addedQty = Number(stockEntryForm.qtyToAdd) || 0;
    const rawVol = Number(stockEntryForm.mlPerUnit) || 0;
    const isWeightUnit = stockEntryForm.volumeUnit === 'kg' || stockEntryForm.volumeUnit === 'g';
    const computedMlPerUnit = (stockEntryForm.volumeUnit === 'L' || stockEntryForm.volumeUnit === 'kg')
      ? rawVol * 1000
      : ((stockEntryForm.volumeUnit === 'ml' || stockEntryForm.volumeUnit === 'g') ? rawVol : 0);
    const mlPerUnitVal = computedMlPerUnit > 0 ? computedMlPerUnit : (Number(targetItem.mlPerUnit) || 0);
    const subUnitTypeVal = computedMlPerUnit > 0
      ? (isWeightUnit ? 'g' : 'ml')
      : (targetItem.subUnitType || 'ml');
    const finalStockUnit = stockEntryForm.stockUnit === 'Other'
      ? (stockEntryForm.customStockUnit || '').trim()
      : (stockEntryForm.stockUnit || targetItem.stockUnit || 'Bottles');
    if (stockEntryForm.stockUnit === 'Other' && !finalStockUnit) {
      showNotification('Please enter the custom unit / measurement name!', 'error');
      return;
    }
    const stockDate = stockEntryForm.stockDate || new Date().toISOString().split('T')[0];
    const stockTime = stockEntryForm.stockTime || new Date().toTimeString().slice(0, 5);
    const isInitialUnstocked =
      Number(targetItem.qtyOnHand || 0) === 0 &&
      Number(targetItem.costPrice || 0) === 0 &&
      Number(targetItem.sellingPrice || 0) === 0 &&
      !targetItem.stockDate;

    try {
      const res = isInitialUnstocked
        ? await apiFetch(`/api/items/${targetItem.id || targetItem._id}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            costPrice: Number(stockEntryForm.costPrice) || 0,
            sellingPrice: Number(stockEntryForm.sellingPrice) || 0,
            qtyOnHand: addedQty,
            stockUnit: finalStockUnit,
            mlPerUnit: mlPerUnitVal,
            subUnitType: subUnitTypeVal,
            remainingMl: addedQty > 0 && mlPerUnitVal > 0 ? mlPerUnitVal : 0,
            stockDate,
            stockTime
          })
        })
        : await apiFetch('/api/items', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            itemCode: targetItem.itemCode,
            barcode: targetItem.barcode || '',
            description: targetItem.description,
            supplierName: targetItem.supplierName || '',
            category: targetItem.category || 'General',
            costPrice: Number(stockEntryForm.costPrice) || 0,
            sellingPrice: Number(stockEntryForm.sellingPrice) || 0,
            qtyOnHand: addedQty,
            stockUnit: finalStockUnit,
            mlPerUnit: mlPerUnitVal,
            subUnitType: subUnitTypeVal,
            remainingMl: addedQty > 0 && mlPerUnitVal > 0 ? mlPerUnitVal : 0,
            stockDate,
            stockTime
          })
        });
      const json = await res.json();
      if (json.success) {
        if (addedQty > 0) {
          recordStockAddition({
            itemId: String(json.data?.id || json.data?._id || targetItem.id || targetItem._id || ''),
            itemCode: targetItem.itemCode || '',
            description: targetItem.description || '',
            supplierName: targetItem.supplierName || 'General',
            addedQty,
            stockUnit: finalStockUnit,
            costPrice: Number(stockEntryForm.costPrice) || 0,
            sellingPrice: Number(stockEntryForm.sellingPrice) || 0,
            date: stockDate,
            time: stockTime,
            note: isInitialUnstocked ? 'Initial Stock Added' : 'New Stock Entry',
          });
        }
        showNotification(
          isInitialUnstocked
            ? `Saved "${targetItem.description}" stock (+${addedQty} ${finalStockUnit}) & pricing!`
            : `Added new stock & price entry for "${targetItem.description}" (+${addedQty} ${finalStockUnit})!`
        );
        await loadCatalogItems();
        setStockEntryItemSearch('');
        setStockEntryForm({
          selectedItemId: '',
          costPrice: '',
          sellingPrice: '',
          qtyToAdd: '',
          stockUnit: 'Bottles',
          customStockUnit: '',
          volumeUnit: 'L',
          mlPerUnit: '',
          stockDate: new Date().toISOString().split('T')[0],
          stockTime: new Date().toTimeString().slice(0, 5)
        });
      } else {
        showNotification(json.message || 'Failed to save stock & price', 'error');
      }
    } catch (err) {
      showNotification('Error: ' + err.message, 'error');
    }
  };

  const handleEditItem = (item, fromSupplierTab = false) => {
    setItemForm({
      id: item.id || item._id,
      itemCode: item.itemCode || '',
      barcode: item.barcode || '',
      description: item.description || '',
      supplierName: item.supplierName || '',
      category: item.category || 'Oils & Fluids',
      qtyOnHand: item.qtyOnHand || 0,
      costPrice: item.costPrice || 0,
      sellingPrice: item.sellingPrice || 0
    });
    setIsEditingItem(true);
    setEditingItemId(item.id || item._id);
    setShowItemForm(true);
    if (fromSupplierTab) {
      setSupplierSubTab('items');
    }
    window.scrollTo({ top: 120, behavior: 'smooth' });
  };

  const handleStartInlineItemEdit = (item) => {
    const rowId = item.id || item._id || item.itemCode;
    setEditingItemRowId(rowId);
    setEditingItemRowData({
      supplierName: item.supplierName || '',
      itemCode: item.itemCode || '',
      barcode: item.barcode || '',
      description: item.description || '',
      category: item.category || 'General',
      qtyOnHand: item.qtyOnHand ?? 0,
      stockUnit: item.stockUnit || 'Bottles',
      mlPerUnit: item.mlPerUnit ?? 0,
      subUnitType: item.subUnitType || 'ml',
      remainingMl: item.remainingMl ?? 0,
      costPrice: item.costPrice ?? 0,
      sellingPrice: item.sellingPrice ?? 0,
      stockDate: item.stockDate || '',
      stockTime: item.stockTime || ''
    });
  };

  const handleSaveInlineItemEdit = async (id) => {
    try {
      const prevItem = catalogItems.find((i) => (i.id || i._id || i.itemCode) === id);
      const prevQty = Number(prevItem?.qtyOnHand || 0);
      const nextQty = Number(editingItemRowData.qtyOnHand) || 0;
      const res = await apiFetch(`/api/items/${encodeURIComponent(id)}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...editingItemRowData,
          qtyOnHand: nextQty,
          mlPerUnit: Number(editingItemRowData.mlPerUnit) || 0,
          remainingMl: editingItemRowData.remainingMl !== undefined
            ? (Number(editingItemRowData.remainingMl) || 0)
            : (nextQty > 0 && (Number(editingItemRowData.mlPerUnit) || 0) > 0 ? Number(editingItemRowData.mlPerUnit) : 0),
          costPrice: Number(editingItemRowData.costPrice) || 0,
          sellingPrice: Number(editingItemRowData.sellingPrice) || 0
        })
      });
      const json = await res.json();
      if (json.success) {
        if (nextQty > prevQty) {
          const now = new Date();
          recordStockAddition({
            itemId: String(prevItem?.id || prevItem?._id || id || ''),
            itemCode: editingItemRowData.itemCode || prevItem?.itemCode || '',
            description: editingItemRowData.description || prevItem?.description || '',
            supplierName: editingItemRowData.supplierName || prevItem?.supplierName || 'General',
            addedQty: nextQty - prevQty,
            stockUnit: prevItem?.stockUnit || '',
            costPrice: Number(editingItemRowData.costPrice) || 0,
            sellingPrice: Number(editingItemRowData.sellingPrice) || 0,
            date: now.toISOString().split('T')[0],
            time: now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
            note: 'Admin Added Qty (Inline Edit)',
          });
        }
        showNotification(`Updated "${editingItemRowData.description}"!`);
        setEditingItemRowId(null);
        setEditingItemRowData({});
        await loadCatalogItems();
      } else {
        showNotification(json.message || 'Failed to update item', 'error');
      }
    } catch (err) {
      showNotification('Error updating item: ' + err.message, 'error');
    }
  };

  const handleCancelInlineItemEdit = () => {
    setEditingItemRowId(null);
    setEditingItemRowData({});
  };

  const handleOpenCustomerPartReturn = (srv, partIndex, part) => {
    const qty = Number(part.quantity || part.qty || 1);
    const unitPrice = Number(part.unitPrice || part.rate || 0);
    setCustomerReturnModal({
      serviceRecord: srv,
      partIndex,
      part,
      maxQty: qty,
      returnQty: qty,
      refundAmount: String(qty * unitPrice),
      restoreStock: true,
      reason: 'Customer Returned',
      notes: '',
      returnImage: ''
    });
  };

  const handleSubmitCustomerPartReturn = async (e) => {
    e.preventDefault();
    if (!customerReturnModal) return;
    const { serviceRecord, partIndex, part, maxQty, returnQty, refundAmount: customRefund, restoreStock, reason, notes } = customerReturnModal;
    const retQty = Math.min(maxQty, Math.max(1, Number(returnQty) || 1));
    const unitPrice = Number(part.unitPrice || part.rate || 0);
    const refundAmount = Math.max(0, Number(customRefund ?? (retQty * unitPrice)) || 0);
    const remainingQty = maxQty - retQty;

    const existingParts = serviceRecord.parts || (serviceRecord.items ? serviceRecord.items.filter(i => i.itemType === 'item') : []);
    const updatedParts = existingParts
      .map((p, idx) => {
        if (idx !== partIndex) return p;
        if (remainingQty <= 0) return null;
        return {
          ...p,
          quantity: remainingQty,
          total: remainingQty * unitPrice
        };
      })
      .filter(Boolean);

    const newPartsTotal = updatedParts.reduce((s, p) => s + (Number(p.total || ((p.quantity || p.qty || 1) * (p.unitPrice || p.rate || 0))) || 0), 0);
    const jobLines = (serviceRecord.items || []).filter(i => i.itemType === 'job');
    const labor = Number(serviceRecord.jobTotal || serviceRecord.laborCharges || 0);
    const dis = Number(serviceRecord.totalDis || serviceRecord.discount || 0);
    const newTotalAmount = labor + newPartsTotal;
    const newGrandTotal = Math.max(0, newTotalAmount - dis);

    const updatedItems = [
      ...updatedParts.map((p, i) => ({
        no: i + 1,
        code: p.code || `ITEM-${i + 1}`,
        supplierName: p.supplier || p.supplierName || 'General',
        description: p.name || p.description,
        qty: Number(p.quantity || p.qty || 1),
        rate: Number(p.unitPrice || p.rate || 0),
        dis: 0,
        amount: Number(p.total || p.amount || 0),
        itemType: 'item'
      })),
      ...(jobLines.length > 0
        ? jobLines.map((j, idx) => ({ ...j, no: updatedParts.length + idx + 1 }))
        : [{
          no: updatedParts.length + 1,
          code: 'JOB-SVC-FEE',
          description: `${serviceRecord.serviceType || 'Service'} Base Labor & Safety Inspection Fee`,
          qty: 1,
          rate: labor,
          dis: 0,
          amount: labor,
          itemType: 'job'
        }])
    ];

    const newReturnEntry = {
      name: part.name || part.description || 'Item',
      code: part.code || '',
      supplierName: part.supplierName || part.supplier || 'General',
      returnQty: retQty,
      unitPrice,
      refundAmount,
      returnDate: todayStr,
      reason,
      notes,
      returnImage: customerReturnModal.returnImage || ''
    };
    const updatedReturnedParts = [...(serviceRecord.returnedParts || []), newReturnEntry];

    try {
      const res = await apiFetch(`/api/services/${encodeURIComponent(serviceRecord._id || serviceRecord.id)}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          parts: updatedParts,
          items: updatedItems,
          returnedParts: updatedReturnedParts,
          partsTotal: newPartsTotal,
          totalAmount: newTotalAmount,
          grandTotal: newGrandTotal,
          billTotal: newGrandTotal
        })
      });
      const json = await res.json();
      if (json.success) {
        if (restoreStock) {
          const code = (part.code || '').trim().toUpperCase();
          const sup = (part.supplierName || part.supplier || '').trim();
          const matchItem = catalogItems.find(i =>
            (part.itemId && (i.id === part.itemId || i._id === part.itemId)) ||
            (code && (i.itemCode || '').toUpperCase() === code && (!sup || sup === 'General' || i.supplierName === sup)) ||
            (code && (i.itemCode || '').toUpperCase() === code)
          );
          if (matchItem) {
            await apiFetch(`/api/items/${encodeURIComponent(matchItem.id || matchItem._id)}`, {
              method: 'PUT',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                qtyOnHand: (Number(matchItem.qtyOnHand) || 0) + retQty
              })
            });
          }
        }

        // Also log refund in Operating Expenses so Expenses reflects the customer return
        if (refundAmount > 0) {
          await apiFetch('/api/expenses', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              txnType: 'Customer Return Refund',
              category: 'Customer Return',
              payeeType: 'Other',
              payee: `${serviceRecord.vehicleNo}${serviceRecord.csName ? ` (${serviceRecord.csName})` : ''}`,
              description: `Customer Return: ${retQty}x ${newReturnEntry.name} (Bill #${serviceRecord.invoiceNo || ''})`,
              amount: refundAmount,
              expenseDate: todayStr,
              dueDate: todayStr,
              paymentMethod: 'Cash',
              status: 'Paid',
              notes: `${reason}${notes ? ` - ${notes}` : ''}`
            })
          });
        }

        showNotification(`Updated service bill, logged expense refund & ${restoreStock ? 'restored stock' : 'recorded return'} for ${retQty}x "${newReturnEntry.name}"!`);
        setCustomerReturnModal(null);
        await Promise.all([
          fetchServiceHistory(selectedServiceVehicleNo),
          loadAllServices(),
          loadCatalogItems(),
          loadExpenses(),
          loadFinancials(),
          fetchSyncStatus()
        ]);
      } else {
        showNotification(json.message || 'Failed to update service record', 'error');
      }
    } catch (err) {
      showNotification('Error processing customer return: ' + err.message, 'error');
    }
  };

  const loadSupplierReturns = async () => {
    try {
      const res = await apiFetch('/api/supplier-returns');
      const json = await res.json();
      if (json.success && Array.isArray(json.data)) {
        setSupplierReturns(json.data);
      }
    } catch (err) {
      console.error('Failed to load supplier returns:', err);
    }
  };

  const handleOpenItemReturn = (item) => {
    const qty = Number(item.qtyOnHand) || 1;
    const cost = Number(item.costPrice) || 0;
    setReturnItemForm({
      itemId: item.id || item._id || '',
      supplierName: item.supplierName || 'General',
      itemCode: item.itemCode || '',
      barcode: item.barcode || '',
      description: item.description || '',
      category: item.category || 'General',
      stockUnit: item.stockUnit || 'Units',
      availableQty: Number(item.qtyOnHand) || 0,
      returnQty: qty,
      costPrice: cost,
      refundAmount: String(qty * cost),
      returnDate: new Date().toISOString().split('T')[0],
      returnTime: new Date().toTimeString().slice(0, 5),
      reason: 'Old / Expired Stock',
      refundMethod: 'Deduct from Supplier Balance',
      notes: ''
    });
    setShowSupplierReturnModal(true);
  };

  const handleSubmitSupplierReturn = async (e) => {
    e.preventDefault();
    if (!returnItemForm.description.trim() || !returnItemForm.supplierName.trim()) {
      showNotification('Please select an item and supplier to return.', 'error');
      return;
    }
    try {
      const res = await apiFetch('/api/supplier-returns', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(returnItemForm)
      });
      const json = await res.json();
      if (json.success) {
        showNotification(`Returned "${returnItemForm.description}" to ${returnItemForm.supplierName} & updated stock/expenses!`);
        setShowSupplierReturnModal(false);
        setReturnItemForm(emptyReturnForm);
        await Promise.all([
          loadCatalogItems(),
          loadSupplierReturns(),
          loadSupplierInvoices(),
          loadFinancials(),
          fetchSyncStatus()
        ]);
      } else {
        showNotification(json.message || 'Failed to record return', 'error');
      }
    } catch (err) {
      showNotification('Error recording return: ' + err.message, 'error');
    }
  };

  const handleDeleteSupplierReturn = async (id) => {
    if (!confirm('Delete this return log record?')) return;
    try {
      const res = await apiFetch(`/api/supplier-returns/${encodeURIComponent(id)}`, { method: 'DELETE' });
      const json = await res.json();
      if (json.success) {
        showNotification('Return record deleted');
        await Promise.all([loadSupplierReturns(), loadFinancials()]);
      } else {
        showNotification(json.message || 'Failed to delete return record', 'error');
      }
    } catch (err) {
      showNotification('Error: ' + err.message, 'error');
    }
  };

  const handleQuickAddPartToService = () => {
    if (!quickSelectedPartCode) {
      showNotification('Please select an item from the dropdown first!', 'error');
      return;
    }
    const found = catalogItems.find(
      i => i.id === quickSelectedPartCode || i._id === quickSelectedPartCode || i.itemCode === quickSelectedPartCode
    );
    if (!found) return;

    const foundId = found.id || found._id || '';
    const foundSupplier = found.supplierName || 'General';
    const isMlItem = Number(found.mlPerUnit) > 0;
    const subUnitLabel = found.subUnitType === 'g' ? 'g' : 'ml';
    const qty = Number(quickPartQty) > 0 ? Number(quickPartQty) : 1;
    const price = isMlItem
      ? Number(((Number(found.sellingPrice) || 0) / Number(found.mlPerUnit)).toFixed(4))
      : (Number(found.sellingPrice) || 0);
    const addedTotal = Math.round(qty * price * 100) / 100;

    setServiceForm(prev => {
      const existingIdx = prev.parts.findIndex(p => {
        const sameItem = foundId && p.itemId ? p.itemId === foundId : p.code === found.itemCode;
        const samePrice = Number(p.unitPrice) === price;
        const sameSupplier = (p.supplierName || p.supplier || 'General') === foundSupplier;
        return sameItem && samePrice && sameSupplier;
      });
      if (existingIdx !== -1) {
        const updated = [...prev.parts];
        const newQty = updated[existingIdx].quantity + qty;
        const existingDis = Number(updated[existingIdx].discount) || 0;
        updated[existingIdx] = {
          ...updated[existingIdx],
          supplier: foundSupplier,
          supplierName: foundSupplier,
          quantity: newQty,
          unit: isMlItem ? subUnitLabel : (updated[existingIdx].unit || found.stockUnit || ''),
          isMlUsage: isMlItem || Boolean(updated[existingIdx].isMlUsage),
          discount: existingDis,
          total: Math.max(0, Math.round((newQty * updated[existingIdx].unitPrice - existingDis) * 100) / 100)
        };
        return { ...prev, parts: updated };
      }

      return {
        ...prev,
        parts: [
          ...prev.parts,
          {
            itemId: foundId,
            code: found.itemCode,
            name: found.description,
            supplier: foundSupplier,
            supplierName: foundSupplier,
            quantity: qty,
            unit: isMlItem ? subUnitLabel : (found.stockUnit || ''),
            isMlUsage: isMlItem,
            unitPrice: price,
            discount: 0,
            total: addedTotal
          }
        ]
      };
    });

    showNotification(
      isMlItem
        ? `Added ${qty.toLocaleString()} ${subUnitLabel} of "${found.description}" (${found.supplierName || 'General'}) to bill (LKR ${addedTotal.toLocaleString()})`
        : `Added ${qty}x "${found.description}" (${found.supplierName || 'General'}) to bill (LKR ${addedTotal.toLocaleString()})`
    );
    setQuickSelectedPartCode('');
    setQuickPartQty(1);
  };

  const saveRemovedCatalogLog = (nextLog) => {
    setRemovedCatalogItemsLog(nextLog);
    try {
      window.localStorage.setItem('autocare_removed_catalog_items', JSON.stringify(nextLog));
    } catch {
      // ignore storage errors
    }
  };

  const handleConfirmDeleteItem = async (e) => {
    e.preventDefault();
    if (!deleteItemModal) return;
    const { id, item, reason } = deleteItemModal;
    const now = new Date();
    const removedDate = now.toISOString().split('T')[0];
    const removedTime = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    const cleanReason = (reason || '').trim() || 'Removed by Admin';

    try {
      const res = await apiFetch(`/api/items/${id}`, { method: 'DELETE' });
      const json = await res.json();
      if (json.success) {
        const entry = {
          logId: `rem-${Date.now()}`,
          itemId: id,
          itemCode: item?.itemCode || '',
          description: item?.description || 'Item',
          supplierName: item?.supplierName || 'General',
          qtyOnHand: Number(item?.qtyOnHand || 0),
          stockUnit: item?.stockUnit || '',
          reason: cleanReason,
          removedDate,
          removedTime,
        };
        saveRemovedCatalogLog([entry, ...removedCatalogItemsLog]);
        setDeleteItemModal(null);
        showNotification(`Item "${entry.description}" removed (${cleanReason})`);
        await loadCatalogItems();
      } else {
        showNotification(json.message || 'Failed to delete item', 'error');
      }
    } catch (err) {
      showNotification('Error: ' + err.message, 'error');
    }
  };

  const handleDeleteItem = async (id, description, itemObj = null) => {
    if (itemObj) {
      setDeleteItemModal({ id, item: itemObj, reason: 'Return to Supplier' });
      return;
    }
    if (!confirm(`Are you sure you want to delete item "${description}"?`)) return;
    try {
      const res = await apiFetch(`/api/items/${id}`, { method: 'DELETE' });
      const json = await res.json();
      if (json.success) {
        showNotification(`Item "${description}" deleted`);
        await loadCatalogItems();
      } else {
        showNotification(json.message || 'Failed to delete item', 'error');
      }
    } catch (err) {
      showNotification('Error: ' + err.message, 'error');
    }
  };

  const handleOpenPaymentModal = (invoice) => {
    setPayingInvoice(invoice);
    setPaymentFormData({
      amount: invoice.balance,
      paymentDate: new Date().toISOString().split('T')[0],
      method: 'Cheque',
      chequeNo: `CHQ-${Math.floor(100000 + Math.random() * 900000)}`,
      chequeIssueDate: new Date().toISOString().split('T')[0],
      chequeStatus: 'Issued',
      clearedDate: '',
      bankAccount: 'Commercial Bank - Main',
      notes: `Settlement for Invoice #${invoice.invoiceNo}`
    });
  };

  const handleSubmitSupplierPayment = async (e) => {
    e.preventDefault();
    if (!payingInvoice) return;
    try {
      const res = await apiFetch(`/api/supplier-invoices/${payingInvoice.id || payingInvoice._id}/pay`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(paymentFormData)
      });
      const json = await res.json();
      if (json.success) {
        showNotification(`Payment of LKR ${Number(paymentFormData.amount).toLocaleString()} recorded for ${payingInvoice.supplierName}!`);
        await Promise.all([loadSupplierInvoices(), loadFinancials()]);
        setPayingInvoice(null);
      } else {
        showNotification(json.message || 'Payment recording failed', 'error');
      }
    } catch (err) {
      showNotification('Error: ' + err.message, 'error');
    }
  };

  // Supplier metrics calculations
  const supplierMetrics = useMemo(() => {
    let totalOutstanding = 0;
    let overdueCount = 0;
    let overdueAmount = 0;
    let upcomingDueCount = 0;

    supplierInvoices.forEach(inv => {
      const bal = Number(inv.balance) || 0;
      totalOutstanding += bal;
      if (inv.status === 'OVERDUE' && bal > 0) {
        overdueCount++;
        overdueAmount += bal;
      } else if (inv.status === 'ONGOING' && bal > 0) {
        upcomingDueCount++;
      }
    });

    return { totalOutstanding, overdueCount, overdueAmount, upcomingDueCount };
  }, [supplierInvoices]);

  // Filtered supplier invoices
  const filteredSupplierInvoices = useMemo(() => {
    return supplierInvoices.filter(inv => {
      const matchStatus = supplierFilterStatus === 'ALL' || inv.status === supplierFilterStatus;
      const q = supplierSearchQuery.toLowerCase();
      const matchQuery = !q ||
        inv.supplierName.toLowerCase().includes(q) ||
        inv.invoiceNo.toLowerCase().includes(q) ||
        (inv.poGrnNo && inv.poGrnNo.toLowerCase().includes(q)) ||
        inv.invoiceId.includes(q);
      return matchStatus && matchQuery;
    });
  }, [supplierInvoices, supplierFilterStatus, supplierSearchQuery]);

  // All recorded payments for Cheque Register
  const allRecordedPayments = useMemo(() => {
    const list = [];
    supplierInvoices.forEach(inv => {
      if (Array.isArray(inv.payments)) {
        inv.payments.forEach(p => {
          list.push({
            ...p,
            supplierName: inv.supplierName,
            invoiceNo: inv.invoiceNo,
            invoiceId: inv.invoiceId,
            invoiceDbId: inv.id || inv._id
          });
        });
      }
    });
    // Sort by paymentDate descending
    list.sort((a, b) => new Date(b.paymentDate) - new Date(a.paymentDate));
    return list;
  }, [supplierInvoices]);

  // Filtered vehicles
  const filteredVehicles = useMemo(() => {
    return vehicles.filter(v => {
      const matchVehNo = vehicleFilters.vehicleNumber
        ? v.vehicleNo.toLowerCase().includes(vehicleFilters.vehicleNumber.toLowerCase())
        : true;
      const matchTag = vehicleFilters.tagNumber
        ? v.tagNo.toLowerCase().includes(vehicleFilters.tagNumber.toLowerCase())
        : true;
      const matchCsName = vehicleFilters.csName
        ? v.csName.toLowerCase().includes(vehicleFilters.csName.toLowerCase())
        : true;
      const matchCity = vehicleFilters.city
        ? v.city.toLowerCase().includes(vehicleFilters.city.toLowerCase())
        : true;
      const matchModel = vehicleFilters.vehicleModel
        ? v.vModel.toLowerCase().includes(vehicleFilters.vehicleModel.toLowerCase())
        : true;
      const matchDelivery = vehicleFilters.deliveryDate
        ? v.deliveryDate === vehicleFilters.deliveryDate
        : true;

      return matchVehNo && matchTag && matchCsName && matchCity && matchModel && matchDelivery;
    });
  }, [vehicles, vehicleFilters]);

  // Period Financial Report Computations (Revenue & Expenses Filtered by Date / Range / Month)
  const periodFilteredServices = useMemo(() => {
    return allServices.filter(s => {
      const d = s.serviceDate || s.createdAt?.split('T')[0];
      if (!d) return false;
      if (reportFilterType === 'date') return d === reportDate;
      if (reportFilterType === 'range') return (!reportStartDate || d >= reportStartDate) && (!reportEndDate || d <= reportEndDate);
      if (reportFilterType === 'month') return d.startsWith(reportMonth);
      return true; // 'all'
    });
  }, [allServices, reportFilterType, reportDate, reportStartDate, reportEndDate, reportMonth]);

  const periodFilteredExpenses = useMemo(() => {
    return expenses.filter(e => {
      const d = e.expenseDate || e.createdAt?.split('T')[0];
      if (!d) return false;
      if (reportFilterType === 'date') return d === reportDate;
      if (reportFilterType === 'range') return (!reportStartDate || d >= reportStartDate) && (!reportEndDate || d <= reportEndDate);
      if (reportFilterType === 'month') return d.startsWith(reportMonth);
      return true; // 'all'
    });
  }, [expenses, reportFilterType, reportDate, reportStartDate, reportEndDate, reportMonth]);

  const periodFilteredSupplierPayments = useMemo(() => {
    return allRecordedPayments.filter(p => {
      const d = p.paymentDate || p.createdAt?.split('T')[0];
      if (!d) return false;
      if (reportFilterType === 'date') return d === reportDate;
      if (reportFilterType === 'range') return (!reportStartDate || d >= reportStartDate) && (!reportEndDate || d <= reportEndDate);
      if (reportFilterType === 'month') return d.startsWith(reportMonth);
      return true; // 'all'
    });
  }, [allRecordedPayments, reportFilterType, reportDate, reportStartDate, reportEndDate, reportMonth]);

  const periodRevenueTotal = useMemo(() => {
    return periodFilteredServices.reduce((sum, s) => sum + Number(s.billTotal || s.grandTotal || s.totalAmount || 0), 0);
  }, [periodFilteredServices]);

  const periodOperatingExpensesTotal = useMemo(() => {
    return periodFilteredExpenses.reduce((sum, e) => sum + Number(e.amount || 0), 0);
  }, [periodFilteredExpenses]);

  const periodSupplierPaymentsTotal = useMemo(() => {
    return periodFilteredSupplierPayments.reduce((sum, p) => sum + Number(p.amount || 0), 0);
  }, [periodFilteredSupplierPayments]);

  const periodTotalExpenses = periodOperatingExpensesTotal + periodSupplierPaymentsTotal;
  const periodNetProfit = periodRevenueTotal - periodTotalExpenses;

  if (!authChecked) {
    return (
      <div className="min-h-screen bg-slate-900 flex items-center justify-center text-white text-sm font-bold">
        Loading AUTO CARE SERVICE CENTER...
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-100 text-slate-800 pb-20 overflow-x-hidden">
      {/* Login Modal (triggered when accessing protected tabs/actions while logged out) */}
      {showLoginModal && !isLoggedIn && (
        <div className="fixed inset-0 z-50 bg-slate-950/75 backdrop-blur-xs flex items-center justify-center px-4 py-8">
          <div className="w-full max-w-md bg-white rounded-2xl shadow-2xl border border-slate-200 overflow-hidden">
            <div className="bg-slate-950 text-white px-6 py-5 flex items-center justify-between gap-3 border-b border-slate-800">
              <div className="flex items-center gap-3">
                <div className="bg-blue-600 p-2.5 rounded-xl shadow-md shadow-blue-500/20">
                  <Wrench className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="text-base font-black tracking-wider uppercase">AUTO CARE SERVICE CENTER</h2>
                  <p className="text-[11px] text-slate-400">
                    {authMode === 'signup' ? 'Create an account with your name & email' : 'Sign in to access this section'}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  setShowLoginModal(false);
                  setPendingAction(null);
                  setLoginError('');
                }}
                className="text-slate-400 hover:text-white p-1 rounded-lg hover:bg-slate-800 transition cursor-pointer"
                title="Close"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="px-6 pt-4 flex gap-2 border-b border-slate-200 bg-slate-50">
              <button
                type="button"
                onClick={() => {
                  setAuthMode('login');
                  setLoginError('');
                }}
                className={`flex-1 py-2 text-xs font-bold border-b-2 transition cursor-pointer ${authMode === 'login'
                  ? 'border-blue-600 text-blue-700'
                  : 'border-transparent text-slate-500 hover:text-slate-800'
                  }`}
              >
                Sign In
              </button>
              <button
                type="button"
                onClick={() => {
                  setAuthMode('signup');
                  setLoginError('');
                }}
                className={`flex-1 py-2 text-xs font-bold border-b-2 transition cursor-pointer ${authMode === 'signup'
                  ? 'border-blue-600 text-blue-700'
                  : 'border-transparent text-slate-500 hover:text-slate-800'
                  }`}
              >
                Sign Up
              </button>
            </div>

            {authMode === 'login' ? (
              <form onSubmit={handleDummyLogin} className="p-6 space-y-4 text-xs">
                {loginError && (
                  <div className="bg-rose-50 border border-rose-200 text-rose-700 px-3 py-2 rounded-lg font-semibold flex items-center gap-2">
                    <AlertCircle className="w-4 h-4 shrink-0" />
                    <span>{loginError}</span>
                  </div>
                )}

                <div>
                  <label className="block font-bold text-slate-700 mb-1">Email or Username</label>
                  <div className="relative">
                    <User className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      type="text"
                      value={loginUsername}
                      onChange={(e) => setLoginUsername(e.target.value)}
                      placeholder="Enter email or username"
                      className="w-full bg-slate-50 border border-slate-300 rounded-lg pl-9 pr-3 py-2.5 text-sm text-slate-900 font-semibold outline-none focus:ring-2 focus:ring-blue-500 focus:bg-white"
                      required
                      autoFocus
                    />
                  </div>
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">Password</label>
                  <div className="relative">
                    <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      type={showLoginPassword ? 'text' : 'password'}
                      value={loginPassword}
                      onChange={(e) => setLoginPassword(e.target.value)}
                      placeholder="Enter password"
                      className="w-full bg-slate-50 border border-slate-300 rounded-lg pl-9 pr-9 py-2.5 text-sm text-slate-900 font-semibold outline-none focus:ring-2 focus:ring-blue-500 focus:bg-white"
                      required
                    />
                    <button
                      type="button"
                      onClick={() => setShowLoginPassword((prev) => !prev)}
                      className="text-slate-400 hover:text-slate-700 absolute right-3 top-1/2 -translate-y-1/2 cursor-pointer"
                      title={showLoginPassword ? 'Hide password' : 'Show password'}
                    >
                      {showLoginPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                <button
                  type="submit"
                  className="w-full bg-blue-600 hover:bg-blue-700 text-white font-bold py-2.5 rounded-lg text-sm transition shadow-sm cursor-pointer"
                >
                  Sign In
                </button>
              </form>
            ) : (
              <form onSubmit={handleSignup} className="p-6 space-y-3.5 text-xs">
                {loginError && (
                  <div className="bg-rose-50 border border-rose-200 text-rose-700 px-3 py-2 rounded-lg font-semibold flex items-center gap-2">
                    <AlertCircle className="w-4 h-4 shrink-0" />
                    <span>{loginError}</span>
                  </div>
                )}

                <div>
                  <label className="block font-bold text-slate-700 mb-1">Full Name</label>
                  <div className="relative">
                    <User className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      type="text"
                      value={signupName}
                      onChange={(e) => setSignupName(e.target.value)}
                      placeholder="Enter your name"
                      className="w-full bg-slate-50 border border-slate-300 rounded-lg pl-9 pr-3 py-2 text-sm text-slate-900 font-semibold outline-none focus:ring-2 focus:ring-blue-500 focus:bg-white"
                      required
                      autoFocus
                    />
                  </div>
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">Email Address</label>
                  <div className="relative">
                    <Mail className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      type="email"
                      value={signupEmail}
                      onChange={(e) => setSignupEmail(e.target.value)}
                      placeholder="Enter your email"
                      className="w-full bg-slate-50 border border-slate-300 rounded-lg pl-9 pr-3 py-2 text-sm text-slate-900 font-semibold outline-none focus:ring-2 focus:ring-blue-500 focus:bg-white"
                      required
                    />
                  </div>
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">Password</label>
                  <div className="relative">
                    <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      type={showLoginPassword ? 'text' : 'password'}
                      value={signupPassword}
                      onChange={(e) => setSignupPassword(e.target.value)}
                      placeholder="Create password (min 4 chars)"
                      minLength={4}
                      className="w-full bg-slate-50 border border-slate-300 rounded-lg pl-9 pr-9 py-2 text-sm text-slate-900 font-semibold outline-none focus:ring-2 focus:ring-blue-500 focus:bg-white"
                      required
                    />
                    <button
                      type="button"
                      onClick={() => setShowLoginPassword((prev) => !prev)}
                      className="text-slate-400 hover:text-slate-700 absolute right-3 top-1/2 -translate-y-1/2 cursor-pointer"
                      title={showLoginPassword ? 'Hide password' : 'Show password'}
                    >
                      {showLoginPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">Confirm Password</label>
                  <div className="relative">
                    <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      type={showLoginPassword ? 'text' : 'password'}
                      value={signupConfirmPassword}
                      onChange={(e) => setSignupConfirmPassword(e.target.value)}
                      placeholder="Re-enter password"
                      minLength={4}
                      className="w-full bg-slate-50 border border-slate-300 rounded-lg pl-9 pr-3 py-2 text-sm text-slate-900 font-semibold outline-none focus:ring-2 focus:ring-blue-500 focus:bg-white"
                      required
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={authBusy}
                  className="w-full bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white font-bold py-2.5 rounded-lg text-sm transition shadow-sm cursor-pointer"
                >
                  {authBusy ? 'Creating Account...' : 'Create Account & Sign In'}
                </button>
              </form>
            )}
          </div>
        </div>
      )}

      {/* Top Application Header */}
      <header className="bg-slate-900 text-white shadow-md border-b border-slate-800 sticky top-0 z-40">
        <div className="max-w-7xl mx-auto px-3 sm:px-4 py-2.5 sm:py-3 flex items-center justify-between gap-2 sm:gap-3">
          {/* Logo & Clean Brand Title */}
          <div className="flex items-center space-x-2 sm:space-x-3 min-w-0">
            <div className="bg-blue-600 p-1.5 sm:p-2.5 rounded-xl text-white shadow-md shadow-blue-500/20 shrink-0">
              <Wrench className="w-4 h-4 sm:w-5 sm:h-5" />
            </div>
            <h1 className="text-xs sm:text-lg font-black tracking-wider text-white uppercase truncate">
              AUTO CARE SERVICE CENTER
            </h1>
          </div>

          {/* Right Controls: Status / Sync / Auth + Mobile Hamburger Toggle */}
          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            {isLoggedIn ? (
              <>
                <div
                  title={dbStatus.connected ? 'Connected' : 'Offline Cache Mode'}
                  className={`hidden sm:flex px-2.5 py-1.5 rounded-lg text-[11px] font-bold items-center gap-1.5 border ${dbStatus.connected
                    ? 'bg-emerald-950/60 border-emerald-500/40 text-emerald-300'
                    : 'bg-amber-950/60 border-amber-500/40 text-amber-300'
                    }`}
                >
                  <span className={`w-2 h-2 rounded-full ${dbStatus.connected ? 'bg-emerald-400' : 'bg-amber-400'}`}></span>
                  <span>{dbStatus.connected ? 'ONLINE' : 'OFFLINE CACHE'}</span>
                  {syncStatus.pendingCount > 0 && (
                    <span className="ml-1 bg-amber-500 text-slate-950 px-1.5 py-0.5 rounded font-black text-[10px]">
                      {syncStatus.pendingCount} pending
                    </span>
                  )}
                </div>

                <button
                  type="button"
                  onClick={() => handleSyncNow(false)}
                  disabled={syncStatus.syncing}
                  title={syncStatus.lastSyncedAt ? `Last synced: ${new Date(syncStatus.lastSyncedAt).toLocaleString()}` : 'Push offline changes & pull online updates'}
                  className="bg-blue-600 hover:bg-blue-500 disabled:opacity-60 text-white px-2.5 sm:px-3 py-1.5 rounded-lg text-[11px] font-bold flex items-center gap-1.5 transition cursor-pointer shadow-xs"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${syncStatus.syncing ? 'animate-spin' : ''}`} />
                  <span className="hidden sm:inline">{syncStatus.syncing ? 'Syncing...' : 'Sync Now'}</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    try {
                      const fileName = exportAllDataToExcel({
                        allServices,
                        vehicles,
                        catalogItems,
                        suppliers,
                        supplierInvoices,
                        supplierReturns,
                        expenses
                      });
                      showNotification(`Excel file saved (${fileName})!`);
                    } catch (err) {
                      showNotification('Excel export failed: ' + err.message, 'error');
                    }
                  }}
                  title="Download all data as readable Excel (.xlsx) file"
                  className="bg-emerald-700 hover:bg-emerald-600 text-white px-2.5 sm:px-3 py-1.5 rounded-lg text-[11px] font-bold flex items-center gap-1.5 transition cursor-pointer shadow-xs"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Excel</span>
                </button>

                <button
                  type="button"
                  onClick={handleDummyLogout}
                  title="Logout"
                  className="hidden sm:flex bg-slate-800 hover:bg-rose-600 text-slate-200 hover:text-white px-2.5 py-1.5 rounded-lg text-[11px] font-bold items-center gap-1 transition cursor-pointer border border-slate-700"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  <span>Logout</span>
                </button>
              </>
            ) : (
              <button
                type="button"
                onClick={() => {
                  setPendingAction(null);
                  setLoginError('');
                  setShowLoginModal(true);
                }}
                className="bg-blue-600 hover:bg-blue-500 text-white px-3 sm:px-4 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 transition cursor-pointer shadow-xs"
              >
                <Lock className="w-3.5 h-3.5" />
                <span>Login</span>
              </button>
            )}

            {/* Mobile Hamburger Button */}
            <button
              type="button"
              onClick={() => setMobileNavOpen((prev) => !prev)}
              aria-label="Toggle navigation menu"
              className="md:hidden bg-slate-800 hover:bg-slate-700 text-white p-2 rounded-lg border border-slate-700 transition cursor-pointer"
            >
              {mobileNavOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
            </button>
          </div>
        </div>

        {/* Desktop Main Navigation Tabs: Home, Vehicle, Suppliers, Expenses, Job */}
        <div className="hidden md:flex max-w-7xl mx-auto px-4 border-t border-slate-800 overflow-x-auto scrollbar-none">
          {[
            { id: 'Home', label: 'Home', icon: Home },
            { id: 'Cs/Vehicle', label: 'Vehicle', icon: Car },
            { id: 'Supplier', label: 'Suppliers', icon: Truck },
            { id: 'Expenses', label: 'Expenses', icon: TrendingUp },
            { id: 'Job', label: 'Job', icon: History },
          ].map(({ id, label, icon: Icon }) => {
            const isActive = (isLoggedIn ? activeTab : 'Home') === id;
            return (
              <button
                key={id}
                onClick={() => {
                  if (id === 'Home') {
                    setActiveTab('Home');
                  } else {
                    requireAuth(() => {
                      setActiveTab(id);
                      if (id === 'Cs/Vehicle') {
                        setVehicleSubTab('registration');
                      }
                    });
                  }
                }}
                className={`px-6 py-3.5 text-sm font-bold tracking-wide transition-all border-b-2 whitespace-nowrap flex items-center gap-2.5 cursor-pointer ${isActive
                  ? 'border-blue-500 text-white bg-slate-800/90 shadow-inner'
                  : 'border-transparent text-slate-300 hover:text-white hover:bg-slate-800/40'
                  }`}
              >
                <Icon className={`w-4 h-4 ${isActive ? 'text-blue-400' : 'text-slate-400'}`} />
                <span className="text-sm font-black tracking-wider uppercase">{label}</span>
              </button>
            );
          })}
        </div>

        {/* Mobile Hamburger Dropdown Navigation */}
        {mobileNavOpen && (
          <div className="md:hidden border-t border-slate-800 bg-slate-950/95 px-3 py-3 space-y-1.5">
            {[
              { id: 'Home', label: 'Home', icon: Home },
              { id: 'Cs/Vehicle', label: 'Vehicle', icon: Car },
              { id: 'Supplier', label: 'Suppliers', icon: Truck },
              { id: 'Expenses', label: 'Expenses', icon: TrendingUp },
              { id: 'Job', label: 'Job', icon: History },
            ].map(({ id, label, icon: Icon }) => {
              const isActive = (isLoggedIn ? activeTab : 'Home') === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => {
                    setMobileNavOpen(false);
                    if (id === 'Home') {
                      setActiveTab('Home');
                    } else {
                      requireAuth(() => {
                        setActiveTab(id);
                        if (id === 'Cs/Vehicle') {
                          setVehicleSubTab('registration');
                        }
                      });
                    }
                  }}
                  className={`w-full px-3.5 py-2.5 rounded-lg text-xs font-black tracking-wider uppercase flex items-center justify-between transition cursor-pointer ${isActive
                    ? 'bg-blue-600 text-white shadow-sm'
                    : 'bg-slate-900 text-slate-300 hover:bg-slate-800 hover:text-white'
                    }`}
                >
                  <span className="flex items-center gap-2.5">
                    <Icon className={`w-4 h-4 ${isActive ? 'text-white' : 'text-blue-400'}`} />
                    {label}
                  </span>
                  {isActive && <span className="text-[10px] bg-white/20 px-2 py-0.5 rounded-full">Active</span>}
                </button>
              );
            })}

            {isLoggedIn && (
              <div className="pt-2 mt-2 border-t border-slate-800 flex items-center justify-between gap-2">
                <div
                  className={`flex-1 px-3 py-2 rounded-lg text-[11px] font-bold flex items-center justify-center gap-1.5 border ${dbStatus.connected
                    ? 'bg-emerald-950/60 border-emerald-500/40 text-emerald-300'
                    : 'bg-amber-950/60 border-amber-500/40 text-amber-300'
                    }`}
                >
                  <span className={`w-2 h-2 rounded-full ${dbStatus.connected ? 'bg-emerald-400' : 'bg-amber-400'}`}></span>
                  <span>{dbStatus.connected ? 'ONLINE' : 'OFFLINE CACHE'}</span>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setMobileNavOpen(false);
                    handleDummyLogout();
                  }}
                  className="bg-rose-600/90 hover:bg-rose-600 text-white px-3.5 py-2 rounded-lg text-[11px] font-bold flex items-center gap-1.5 cursor-pointer"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  Logout
                </button>
              </div>
            )}
          </div>
        )}
      </header>

      {/* Toast Alert */}
      {notification && (
        <div
          className={`fixed top-16 sm:top-20 left-3 right-3 sm:left-auto sm:right-5 z-50 flex items-center gap-2.5 px-4 py-3 rounded-xl shadow-2xl text-xs sm:text-sm font-semibold transition-all transform animate-bounce ${notification.type === 'error'
            ? 'bg-rose-600 text-white shadow-rose-900/40'
            : 'bg-emerald-600 text-white shadow-emerald-900/40'
            }`}
        >
          {notification.type === 'error' ? (
            <AlertCircle className="w-5 h-5 flex-shrink-0" />
          ) : (
            <CheckCircle2 className="w-5 h-5 flex-shrink-0" />
          )}
          <span>{notification.message}</span>
        </div>
      )}

      {/* Main Content Area */}
      <main className="max-w-7xl mx-auto px-2.5 sm:px-4 py-4 sm:py-6 space-y-4 sm:space-y-6">

        {/* =========================================================================
            TAB: HOME DASHBOARD (OVERVIEW, QUICK ACTIONS, RECENT SERVICES & ALERTS)
            ========================================================================= */}
        {activeTab === 'Home' && (
          <div className="space-y-6">
            {/* Split-Screen Hero Banner (Inspired by Modern Auto Care Landing) */}
            <div className="bg-white rounded-2xl shadow-md border border-slate-200 overflow-hidden grid grid-cols-1 lg:grid-cols-2">
              {/* Left Column: Brand Messaging & Primary CTAs */}
              <div className="p-6 sm:p-9 lg:p-10 flex flex-col justify-center bg-gradient-to-br from-white via-slate-50 to-cyan-50/40">
                <div className="inline-flex items-center gap-2 self-start bg-white border border-slate-200 shadow-xs rounded-full px-3.5 py-1.5 mb-5">
                  <span className="w-2 h-2 rounded-full bg-cyan-500" />
                  <span className="text-[11px] font-bold tracking-widest uppercase text-slate-700">
                    Trusted Auto Care • {todayStr}
                  </span>
                </div>

                <h2 className="text-3xl sm:text-4xl lg:text-5xl font-black tracking-tight leading-tight">
                  <span className="text-cyan-600 block">AUTO CARE</span>
                  <span className="text-slate-900">Service Center</span>
                </h2>
                <div className="w-14 h-1 bg-cyan-500 rounded-full my-3.5" />

                <p className="text-base sm:text-lg font-bold text-slate-800">
                  Drive Without Worries.
                </p>
                <p className="text-xs sm:text-sm text-slate-500 mt-1.5 leading-relaxed max-w-md">
                  Experience premium diagnostics, certified technicians, and performance-driven repairs engineered for reliability and excellence.
                </p>

                <div className="flex flex-wrap gap-3 mt-6">
                  <button
                    type="button"
                    onClick={() => requireAuth(() => {
                      setActiveTab('Cs/Vehicle');
                      setVehicleSubTab('service');
                      setServiceSubTab('add');
                    })}
                    className="bg-gradient-to-r from-cyan-700 to-teal-700 hover:from-cyan-600 hover:to-teal-600 text-white text-xs font-bold uppercase tracking-wider px-5 py-3 rounded-xl flex items-center gap-2 shadow-sm transition cursor-pointer"
                  >
                    <Wrench className="w-4 h-4" />
                    New Service â†’
                  </button>
                  <button
                    type="button"
                    onClick={() => requireAuth(() => {
                      setActiveTab('Cs/Vehicle');
                      setVehicleSubTab('registration');
                    })}
                    className="bg-white hover:bg-slate-50 text-cyan-700 border-2 border-cyan-600 text-xs font-bold uppercase tracking-wider px-5 py-3 rounded-xl flex items-center gap-2 transition cursor-pointer"
                  >
                    <Car className="w-4 h-4" />
                    Register Vehicle
                  </button>
                </div>

                {/* Compact Low Stock Items & Attention Alerts */}
                <div className="mt-5 bg-white/90 border border-slate-200 rounded-xl overflow-hidden shadow-xs">
                  <div className="bg-slate-50 border-b border-slate-200 px-3.5 py-2 flex items-center justify-between">
                    <span className="font-bold text-[11px] uppercase tracking-wider text-slate-800 flex items-center gap-1.5">
                      <AlertTriangle className="w-3.5 h-3.5 text-amber-600" />
                      Low Stock Items &amp; Attention Alerts
                    </span>
                    <button
                      type="button"
                      onClick={() => requireAuth(() => { setActiveTab('Supplier'); setSupplierSubTab('items'); })}
                      className="text-[11px] font-bold text-indigo-600 hover:underline cursor-pointer"
                    >
                      Manage Stock â†’
                    </button>
                  </div>
                  <div className="p-3 space-y-2 text-xs max-h-40 overflow-y-auto">
                    {catalogItems.filter(i => Number(i.qtyOnHand || 0) <= 3).length === 0 && (financials.paymentsRequiringAttentionToday || []).length === 0 ? (
                      <div className="py-2 text-center text-slate-400">
                        All stock levels and supplier payments look good!
                      </div>
                    ) : (
                      <>
                        {catalogItems
                          .filter(i => Number(i.qtyOnHand || 0) <= 3)
                          .slice(0, 3)
                          .map((it, idx) => (
                            <div key={it.id || it._id || idx} className="flex items-center justify-between bg-amber-50 border border-amber-200 rounded-lg px-2.5 py-1.5">
                              <div className="truncate pr-2">
                                <span className="font-bold text-slate-900">{it.description}</span>
                                <span className="ml-1.5 font-mono text-[10px] text-slate-500">({it.itemCode})</span>
                              </div>
                              <span className="font-mono font-black text-rose-700 shrink-0">
                                {it.qtyOnHand || 0} {it.stockUnit || ''} left
                              </span>
                            </div>
                          ))}
                        {(financials.paymentsRequiringAttentionToday || []).slice(0, 3).map((inv, idx) => (
                          <div
                            key={inv.id || inv._id || idx}
                            onClick={() => requireAuth(() => { setActiveTab('Expenses'); setExpenseSubTab('pay_today'); })}
                            className="flex items-center justify-between bg-rose-50 border border-rose-200 rounded-lg px-2.5 py-1.5 cursor-pointer hover:bg-rose-100/70"
                          >
                            <div className="truncate pr-2">
                              <span className="font-bold text-rose-900">{inv.supplierName}</span>
                              <span className="ml-1.5 text-[10px] font-bold text-rose-700">({inv.attentionReason})</span>
                            </div>
                            <span className="font-mono font-black text-rose-800 shrink-0">
                              LKR {Number(inv.balance || 0).toLocaleString()}
                            </span>
                          </div>
                        ))}
                      </>
                    )}
                  </div>
                </div>

                <div className="flex flex-wrap gap-2 mt-4 pt-4 border-t border-slate-200/80">
                  <button
                    type="button"
                    onClick={() => requireAuth(() => {
                      setActiveTab('Supplier');
                      setSupplierSubTab('items');
                    })}
                    className="text-xs font-semibold text-slate-600 hover:text-indigo-700 bg-slate-100 hover:bg-indigo-50 px-3 py-1.5 rounded-lg flex items-center gap-1.5 transition cursor-pointer"
                  >
                    <Package className="w-3.5 h-3.5 text-indigo-600" />
                    Supplier Stock
                  </button>
                  <button
                    type="button"
                    onClick={() => requireAuth(() => {
                      setActiveTab('Expenses');
                      setExpenseSubTab('expenses');
                    })}
                    className="text-xs font-semibold text-slate-600 hover:text-emerald-700 bg-slate-100 hover:bg-emerald-50 px-3 py-1.5 rounded-lg flex items-center gap-1.5 transition cursor-pointer"
                  >
                    <TrendingUp className="w-3.5 h-3.5 text-emerald-600" />
                    Daily Expenses
                  </button>
                </div>
              </div>

              {/* Right Column: Full-Bleed Workshop Bay Visual with Floating Stat Badges */}
              <div className="relative min-h-[280px] sm:min-h-[340px] lg:min-h-[380px] bg-slate-900">
                <img
                  src="/images/hero-service-bay.jpg"
                  alt="Auto Care Service Center Workshop Bay"
                  className="absolute inset-0 w-full h-full object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-slate-950/75 via-slate-900/20 to-slate-950/40" />

                {/* Top-Left Floating Badge */}
                <div className="absolute top-4 left-4 bg-slate-900/75 backdrop-blur-md border border-white/15 text-white px-4 py-2.5 rounded-xl shadow-lg">
                  <div className="text-[10px] font-bold uppercase tracking-widest text-cyan-300">
                    Registered Fleet
                  </div>
                  <div className="text-lg sm:text-xl font-black font-mono">
                    {vehicles.length} Vehicles
                  </div>
                </div>

                {/* Bottom-Right Floating Badge */}
                <div className="absolute bottom-4 right-4 bg-slate-900/75 backdrop-blur-md border border-white/15 text-white px-4 py-2.5 rounded-xl text-right shadow-lg">
                  <div className="text-[10px] font-bold uppercase tracking-widest text-slate-300">
                    Services Recorded
                  </div>
                  <div className="text-lg sm:text-xl font-black font-mono text-cyan-300">
                    {allServices.length} Jobs
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* =========================================================================
            TAB: SUPPLIER PAYMENT TRACKER & SUPPLIER REGISTRATION (MATCHES USER EXCEL)
            ========================================================================= */}
        {activeTab === 'Supplier' && (
          <div className="space-y-6">

            {/* Supplier Navigation Sub-Navbar (5 Focused Tabs) */}
            <div className="bg-slate-900 border border-slate-800 rounded-xl p-2 flex flex-wrap items-center gap-2 shadow-sm">
              <button
                type="button"
                onClick={() => setSupplierSubTab('register')}
                className={`px-3.5 py-2 rounded-lg text-xs font-bold transition flex items-center gap-2 cursor-pointer ${supplierSubTab === 'register'
                  ? 'bg-blue-600 text-white shadow-sm'
                  : 'bg-slate-800/80 text-slate-300 hover:text-white hover:bg-slate-800'
                  }`}
              >
                <Building2 className="w-4 h-4" />
                1. Register Suppliers (Supplier Master)
                {suppliers.length > 0 && (
                  <span className="bg-blue-500/30 text-blue-200 border border-blue-400/30 text-[10px] px-1.5 py-0.5 rounded-full font-bold">
                    {suppliers.length}
                  </span>
                )}
              </button>

              <button
                type="button"
                onClick={() => setSupplierSubTab('items')}
                className={`px-3.5 py-2 rounded-lg text-xs font-bold transition flex items-center gap-2 cursor-pointer ${supplierSubTab === 'items'
                  ? 'bg-blue-600 text-white shadow-sm'
                  : 'bg-slate-800/80 text-slate-300 hover:text-white hover:bg-slate-800'
                  }`}
              >
                <Package className="w-4 h-4" />
                2. Supplier Items & Parts Catalog ({catalogItems.length})
              </button>

              <button
                type="button"
                onClick={() => setSupplierSubTab('add_invoice')}
                className={`px-3.5 py-2 rounded-lg text-xs font-bold transition flex items-center gap-2 cursor-pointer ${supplierSubTab === 'add_invoice'
                  ? 'bg-blue-600 text-white shadow-sm'
                  : 'bg-slate-800/80 text-slate-300 hover:text-white hover:bg-slate-800'
                  }`}
              >
                <Plus className="w-4 h-4" />
                3. Add Supplier Invoice / GRN
                {isEditingInvoice && (
                  <span className="bg-amber-500 text-white text-[10px] px-1.5 py-0.5 rounded font-bold">
                    Editing
                  </span>
                )}
              </button>

              <button
                type="button"
                onClick={() => setSupplierSubTab('tracker')}
                className={`px-3.5 py-2 rounded-lg text-xs font-bold transition flex items-center gap-2 cursor-pointer ${supplierSubTab === 'tracker'
                  ? 'bg-blue-600 text-white shadow-sm'
                  : 'bg-slate-800/80 text-slate-300 hover:text-white hover:bg-slate-800'
                  }`}
              >
                <FileText className="w-4 h-4" />
                4. Supplier Payment Tracker (Due Dates & Overdue Monitor)
                {supplierMetrics.overdueCount > 0 && (
                  <span className="bg-rose-600 text-white text-[10px] px-1.5 py-0.5 rounded-full font-bold">
                    {supplierMetrics.overdueCount} Overdue
                  </span>
                )}
              </button>

              <button
                type="button"
                onClick={() => setSupplierSubTab('payments')}
                className={`px-3.5 py-2 rounded-lg text-xs font-bold transition flex items-center gap-2 cursor-pointer ${supplierSubTab === 'payments'
                  ? 'bg-blue-600 text-white shadow-sm'
                  : 'bg-slate-800/80 text-slate-300 hover:text-white hover:bg-slate-800'
                  }`}
              >
                <CreditCard className="w-4 h-4" />
                5. Payments Log & Cheque Register
                {allRecordedPayments.length > 0 && (
                  <span className="bg-slate-700 text-slate-200 text-[10px] px-1.5 py-0.5 rounded-full font-bold">
                    {allRecordedPayments.length}
                  </span>
                )}
              </button>

              <button
                type="button"
                onClick={() => setSupplierSubTab('returns')}
                className={`px-3.5 py-2 rounded-lg text-xs font-bold transition flex items-center gap-2 cursor-pointer ${supplierSubTab === 'returns'
                  ? 'bg-amber-600 text-white shadow-sm'
                  : 'bg-slate-800/80 text-slate-300 hover:text-white hover:bg-slate-800'
                  }`}
              >
                <RotateCcw className="w-4 h-4" />
                6. Returned Items ({supplierReturns.length})
              </button>
            </div>

            <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">

              {/* =========================================================================
                  SUB-VIEW 1: SUPPLIER MASTER REGISTRATION & VENDOR LIST (ADD, EDIT, DELETE)
                  ========================================================================= */}
              {supplierSubTab === 'register' && (
                <div className="p-6 space-y-6">
                  {/* Edit Banner if in edit mode */}
                  {isEditingSupplier ? (
                    <div className="flex items-center justify-between bg-amber-50 border border-amber-300 p-4 rounded-xl">
                      <div className="flex items-center gap-2.5">
                        <Edit3 className="w-5 h-5 text-amber-600" />
                        <div>
                          <h4 className="font-bold text-sm text-amber-900">
                            Editing Supplier: <span className="underline">{newSupplierData.supplierName}</span>
                          </h4>
                          <p className="text-xs text-amber-700">
                            Update contact person, credit days, telephone, or addresses and click "Update Supplier".
                          </p>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          setIsEditingSupplier(false);
                          setEditingSupplierId(null);
                          setNewSupplierData({
                            supplierName: '',
                            contactPerson: '',
                            telephone: '',
                            email: '',
                            address: '',
                            defaultCreditDays: 30,
                            suppliedCategories: 'Oils, Filters'
                          });
                        }}
                        className="bg-white hover:bg-slate-50 text-slate-700 border border-slate-300 font-bold text-xs px-3 py-1.5 rounded-lg transition"
                      >
                        Cancel Edit
                      </button>
                    </div>
                  ) : (
                    <div className="border-b border-slate-200 pb-3">
                      <h3 className="font-bold text-base text-slate-900 flex items-center gap-2">
                        <Building2 className="w-5 h-5 text-blue-600" />
                        Register Suppliers (Supplier Master)
                      </h3>
                    </div>
                  )}

                  {/* Supplier Registration / Edit Form */}
                  <form
                    id="supplier-edit-anchor"
                    onSubmit={handleSaveSupplier}
                    className={`space-y-4 max-w-4xl p-5 rounded-xl border transition-all ${isEditingSupplier
                      ? 'bg-amber-50/70 border-2 border-amber-400 shadow-md ring-2 ring-amber-200'
                      : 'bg-slate-50/70 border border-slate-200'
                      }`}
                  >
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                      <div>
                        <label className="block text-xs font-bold text-slate-700 uppercase mb-1">
                          Supplier / Business Name *
                        </label>
                        <input
                          type="text"
                          value={newSupplierData.supplierName}
                          onChange={(e) => setNewSupplierData({ ...newSupplierData, supplierName: e.target.value })}
                          placeholder="e.g. Mobil Lubricants or Evac"
                          className="w-full bg-white border border-slate-300 rounded-lg px-3 py-2 text-sm font-bold text-slate-900 outline-none focus:ring-2 focus:ring-blue-500"
                          required
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-bold text-slate-700 uppercase mb-1">
                          Contact Person
                        </label>
                        <input
                          type="text"
                          value={newSupplierData.contactPerson}
                          onChange={(e) => setNewSupplierData({ ...newSupplierData, contactPerson: e.target.value })}
                          placeholder="Sales Representative / Manager"
                          className="w-full bg-white border border-slate-300 rounded-lg px-3 py-2 text-sm text-slate-800 outline-none"
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-bold text-slate-700 uppercase mb-1">
                          Telephone / Mobile
                        </label>
                        <input
                          type="text"
                          value={newSupplierData.telephone}
                          onChange={(e) => setNewSupplierData({ ...newSupplierData, telephone: e.target.value })}
                          placeholder="e.g. 011-2345678"
                          className="w-full bg-white border border-slate-300 rounded-lg px-3 py-2 text-sm text-slate-800 outline-none"
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-bold text-slate-700 uppercase mb-1">
                          Email Address
                        </label>
                        <input
                          type="email"
                          value={newSupplierData.email}
                          onChange={(e) => setNewSupplierData({ ...newSupplierData, email: e.target.value })}
                          placeholder="sales@supplier.com"
                          className="w-full bg-white border border-slate-300 rounded-lg px-3 py-2 text-sm text-slate-800 outline-none"
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-bold text-slate-700 uppercase mb-1">
                          Default Credit Days Allowed (Days)
                        </label>
                        <div className="relative">
                          <input
                            type="number"
                            min="0"
                            step="1"
                            value={newSupplierData.defaultCreditDays !== undefined ? newSupplierData.defaultCreditDays : ''}
                            onChange={(e) => setNewSupplierData({ ...newSupplierData, defaultCreditDays: e.target.value === '' ? '' : Math.max(0, parseInt(e.target.value, 10) || 0) })}
                            placeholder="e.g. 30"
                            className="w-full bg-white border border-slate-300 rounded-lg pl-3 pr-16 py-2 text-sm font-bold text-slate-900 outline-none focus:ring-2 focus:ring-blue-500 font-mono shadow-xs"
                            required
                          />
                          <span className="absolute right-2.5 top-1/2 -translate-y-1/2 text-xs font-bold text-slate-500 bg-slate-100 px-2 py-0.5 rounded border border-slate-200 pointer-events-none">
                            Days
                          </span>
                        </div>
                      </div>

                      <div>
                        <label className="block text-xs font-bold text-slate-700 uppercase mb-1">
                          Supplied Item Categories
                        </label>
                        <input
                          type="text"
                          value={newSupplierData.suppliedCategories}
                          onChange={(e) => setNewSupplierData({ ...newSupplierData, suppliedCategories: e.target.value })}
                          placeholder="e.g. Oils, Filters, Brake Pads..."
                          className="w-full bg-white border border-slate-300 rounded-lg px-3 py-2 text-sm text-slate-800 outline-none"
                        />
                      </div>

                      <div className="sm:col-span-2 lg:col-span-3">
                        <label className="block text-xs font-bold text-slate-700 uppercase mb-1">
                          Supplier Office Address
                        </label>
                        <input
                          type="text"
                          value={newSupplierData.address}
                          onChange={(e) => setNewSupplierData({ ...newSupplierData, address: e.target.value })}
                          placeholder="Street, City, Postal Code"
                          className="w-full bg-white border border-slate-300 rounded-lg px-3 py-2 text-sm text-slate-800 outline-none"
                        />
                      </div>
                    </div>

                    <div className="pt-2 flex items-center gap-3">
                      <button
                        type="submit"
                        className={`font-bold py-2.5 px-6 rounded-lg text-sm shadow transition flex items-center gap-2 cursor-pointer ${isEditingSupplier ? 'bg-amber-600 hover:bg-amber-700 text-white shadow-amber-200' : 'bg-blue-600 hover:bg-blue-700 text-white'
                          }`}
                      >
                        <Save className="w-4 h-4" />
                        {isEditingSupplier ? `Save Changes (${newSupplierData.supplierName || 'Supplier'})` : 'Register Supplier in System'}
                      </button>

                      {isEditingSupplier && (
                        <button
                          type="button"
                          onClick={() => {
                            setIsEditingSupplier(false);
                            setEditingSupplierId(null);
                            setNewSupplierData({
                              supplierName: '',
                              contactPerson: '',
                              telephone: '',
                              email: '',
                              address: '',
                              defaultCreditDays: 30,
                              suppliedCategories: 'Oils, Filters'
                            });
                          }}
                          className="bg-slate-200 hover:bg-slate-300 text-slate-700 font-bold py-2.5 px-4 rounded-lg text-sm transition cursor-pointer"
                        >
                          Cancel
                        </button>
                      )}
                    </div>
                  </form>

                  {/* Registered Suppliers Table with Edit & Delete */}
                  <div className="space-y-3 pt-3">
                    <div className="flex items-center justify-between">
                      <h4 className="font-bold text-sm text-slate-800 flex items-center gap-2">
                        <Truck className="w-4 h-4 text-blue-600" />
                        Registered Suppliers Directory ({suppliers.length})
                      </h4>
                      <span className="text-xs text-slate-500">
                        Supports Add, Edit, Delete in both Live Database and Offline Cache
                      </span>
                    </div>

                    <div className="overflow-x-auto border border-slate-200 rounded-lg">
                      <table className="w-full text-left text-xs border-collapse">
                        <thead>
                          <tr className="bg-slate-900 text-white font-mono text-[11px] uppercase tracking-wider">
                            <th className="py-2.5 px-3">Supplier Name</th>
                            <th className="py-2.5 px-3">Contact Person</th>
                            <th className="py-2.5 px-3">Telephone</th>
                            <th className="py-2.5 px-3">Email</th>
                            <th className="py-2.5 px-3 text-center">Credit Terms</th>
                            <th className="py-2.5 px-3">Supplied Categories</th>
                            <th className="py-2.5 px-3">Address</th>
                            <th className="py-2.5 px-3 text-center">Actions</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-200 bg-white">
                          {suppliers.length === 0 ? (
                            <tr>
                              <td colSpan="8" className="py-8 text-center text-slate-400">
                                No suppliers registered yet. Use the form above to register your first supplier.
                              </td>
                            </tr>
                          ) : (
                            suppliers.map((sup) => (
                              <tr key={sup.id || sup._id} className="hover:bg-slate-50 transition">
                                <td className="py-2.5 px-3 font-bold text-slate-900">{sup.supplierName}</td>
                                <td className="py-2.5 px-3 text-slate-700">{sup.contactPerson || '-'}</td>
                                <td className="py-2.5 px-3 font-mono text-slate-700">{sup.telephone || '-'}</td>
                                <td className="py-2.5 px-3 text-slate-600">{sup.email || '-'}</td>
                                <td className="py-2.5 px-3 text-center">
                                  <span className={`font-bold px-2 py-0.5 rounded text-[10px] border ${Number(sup.defaultCreditDays) === 0
                                    ? 'bg-amber-50 text-amber-800 border-amber-300'
                                    : 'bg-blue-50 text-blue-700 border-blue-200'
                                    }`}>
                                    {sup.defaultCreditDays !== undefined && sup.defaultCreditDays !== null && sup.defaultCreditDays !== ''
                                      ? `${sup.defaultCreditDays} Days`
                                      : '30 Days'}
                                  </span>
                                </td>
                                <td className="py-2.5 px-3 text-slate-600">
                                  {Array.isArray(sup.suppliedCategories)
                                    ? sup.suppliedCategories.join(', ')
                                    : (sup.suppliedCategories || '-')}
                                </td>
                                <td className="py-2.5 px-3 text-slate-500 truncate max-w-xs">{sup.address || '-'}</td>
                                <td className="py-2.5 px-3 text-center">
                                  <div className="flex items-center justify-center gap-1.5">
                                    <button
                                      type="button"
                                      onClick={() => {
                                        setSupplierItemFilter(sup.supplierName);
                                        setSupplierSubTab('items');
                                      }}
                                      className="bg-indigo-50 hover:bg-indigo-100 text-indigo-700 font-bold px-2 py-1 rounded text-xs transition flex items-center gap-1 cursor-pointer"
                                      title="View / Edit items supplied by this vendor"
                                    >
                                      <Package className="w-3 h-3" />
                                      Items ({catalogItems.filter(i => i.supplierName === sup.supplierName).length})
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => handleEditSupplier(sup)}
                                      className="bg-blue-50 hover:bg-blue-100 text-blue-700 font-bold px-2.5 py-1 rounded text-xs transition flex items-center gap-1 cursor-pointer"
                                      title="Edit Supplier"
                                    >
                                      <Edit3 className="w-3 h-3" />
                                      Edit
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => handleDeleteSupplier(sup.id || sup._id, sup.supplierName)}
                                      className="bg-rose-50 hover:bg-rose-100 text-rose-700 font-bold px-2 py-1 rounded text-xs transition flex items-center gap-1 cursor-pointer"
                                      title="Delete Supplier"
                                    >
                                      <Trash2 className="w-3 h-3" />
                                      Delete
                                    </button>
                                  </div>
                                </td>
                              </tr>
                            ))
                          )}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </div>
              )}

              {/* =========================================================================
                  SUB-VIEW 2: SUPPLIER ITEMS & PARTS CATALOG (VISIBLE & EDITABLE UNDER SUPPLIER)
                  ========================================================================= */}
              {supplierSubTab === 'items' && (
                <div className="p-4 sm:p-6 space-y-6">
                  {/* Sub-view Header */}
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-200 pb-3">
                    <div>
                      <h3 className="font-bold text-base text-slate-900 flex items-center gap-2">
                        <Package className="w-5 h-5 text-indigo-600" />
                        Supplier Items & Parts Catalog ({catalogItems.length})
                      </h3>
                    </div>
                  </div>

                  {/* 2-Part Item Management: Part 1 (Register Item) & Part 2 (Add Stock & Pricing for Selected Item) */}
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                    {/* PART 1: Register Item */}
                    <form onSubmit={handleSaveItem} className="bg-slate-50 border border-slate-200 rounded-xl p-4 sm:p-5 space-y-4">
                      <div className="flex items-center justify-between border-b border-slate-200 pb-2">
                        <h4 className="font-bold text-sm text-slate-900 flex items-center gap-2">
                          {isEditingItem ? <Edit3 className="w-4 h-4 text-amber-600" /> : <Plus className="w-4 h-4 text-indigo-600" />}
                          {isEditingItem ? `Edit Registered Item: ${itemForm.itemCode}` : '1. Register Item'}
                        </h4>
                        {isEditingItem && (
                          <button
                            type="button"
                            onClick={() => {
                              setItemForm(emptyItemForm);
                              setIsEditingItem(false);
                              setEditingItemId(null);
                              setRegisterItemSupplierSearch('');
                            }}
                            className="text-xs text-slate-500 hover:text-slate-800 underline cursor-pointer"
                          >
                            Cancel
                          </button>
                        )}
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                        <div className="relative">
                          <label className="block font-bold text-slate-700 mb-1">Supplied by Vendor *</label>
                          <div className="relative mb-1.5">
                            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                            <input
                              type="text"
                              value={registerItemSupplierSearch}
                              onChange={(e) => setRegisterItemSupplierSearch(e.target.value)}
                              placeholder="Search supplier..."
                              className="w-full bg-white border border-slate-300 rounded pl-8 pr-7 py-1.5 text-xs text-slate-800 outline-none focus:ring-1 focus:ring-indigo-500"
                            />
                            {registerItemSupplierSearch && (
                              <button
                                type="button"
                                onClick={() => setRegisterItemSupplierSearch('')}
                                className="text-slate-400 hover:text-slate-600 absolute right-2 top-1/2 -translate-y-1/2 cursor-pointer"
                                title="Clear supplier search"
                              >
                                <X className="w-3.5 h-3.5" />
                              </button>
                            )}
                            {registerItemSupplierSearch.trim() && (() => {
                              const q = registerItemSupplierSearch.trim().toLowerCase();
                              const matches = suppliers.filter(s =>
                                (s.supplierName && s.supplierName.toLowerCase().includes(q)) ||
                                (s.contactPerson && s.contactPerson.toLowerCase().includes(q)) ||
                                (s.telephone && s.telephone.toLowerCase().includes(q))
                              );
                              return (
                                <div className="absolute left-0 right-0 top-full mt-1 z-30 bg-white border border-indigo-300 rounded-lg shadow-lg max-h-48 overflow-y-auto divide-y divide-slate-100">
                                  {matches.length === 0 ? (
                                    <div className="px-3 py-2 text-xs text-slate-400 italic">No supplier matching &quot;{registerItemSupplierSearch}&quot;</div>
                                  ) : (
                                    matches.map(s => (
                                      <button
                                        key={s.id || s._id}
                                        type="button"
                                        onClick={() => {
                                          setItemForm({ ...itemForm, supplierName: s.supplierName });
                                          setRegisterItemSupplierSearch('');
                                        }}
                                        className={`w-full text-left px-3 py-2 text-xs hover:bg-indigo-50 flex items-center justify-between cursor-pointer ${itemForm.supplierName === s.supplierName ? 'bg-indigo-50 font-bold text-indigo-800' : 'text-slate-800'
                                          }`}
                                      >
                                        <span className="font-semibold">{s.supplierName}</span>
                                        {s.telephone && <span className="text-[10px] text-slate-400 font-mono">{s.telephone}</span>}
                                      </button>
                                    ))
                                  )}
                                </div>
                              );
                            })()}
                          </div>
                          <select
                            value={itemForm.supplierName}
                            onChange={(e) => setItemForm({ ...itemForm, supplierName: e.target.value })}
                            className="w-full bg-white border border-slate-300 rounded px-3 py-2 text-slate-900 font-semibold outline-none focus:ring-1 focus:ring-indigo-500"
                            required
                          >
                            <option value="">-- Select Vendor --</option>
                            {suppliers
                              .filter(s => {
                                if (s.supplierName === itemForm.supplierName) return true;
                                if (!registerItemSupplierSearch.trim()) return true;
                                const q = registerItemSupplierSearch.trim().toLowerCase();
                                return (
                                  (s.supplierName && s.supplierName.toLowerCase().includes(q)) ||
                                  (s.contactPerson && s.contactPerson.toLowerCase().includes(q)) ||
                                  (s.telephone && s.telephone.toLowerCase().includes(q))
                                );
                              })
                              .map(s => (
                                <option key={s.id || s._id} value={s.supplierName}>
                                  {s.supplierName}
                                </option>
                              ))}
                          </select>
                        </div>

                        <div>
                          <label className="block font-bold text-slate-700 mb-1">Item Code *</label>
                          <input
                            type="text"
                            value={itemForm.itemCode}
                            onChange={(e) => setItemForm({ ...itemForm, itemCode: e.target.value.toUpperCase() })}
                            placeholder="e.g. OIL-MOBIL-5W30"
                            className="w-full bg-white border border-slate-300 rounded px-3 py-2 text-slate-900 font-mono font-bold uppercase outline-none focus:ring-1 focus:ring-indigo-500"
                            required
                          />
                        </div>

                        <div>
                          <label className="block font-bold text-slate-700 mb-1">Barcode / Part Number</label>
                          <input
                            type="text"
                            value={itemForm.barcode}
                            onChange={(e) => setItemForm({ ...itemForm, barcode: e.target.value })}
                            placeholder="e.g. 890123456789"
                            className="w-full bg-white border border-slate-300 rounded px-3 py-2 text-slate-800 font-mono outline-none focus:ring-1 focus:ring-indigo-500"
                          />
                        </div>

                        <div>
                          <label className="block font-bold text-slate-700 mb-1">Category</label>
                          <select
                            value={itemForm.category}
                            onChange={(e) => setItemForm({ ...itemForm, category: e.target.value })}
                            className="w-full bg-white border border-slate-300 rounded px-3 py-2 text-slate-800 font-semibold outline-none"
                          >
                            {itemCategories.map(cat => (
                              <option key={cat} value={cat}>
                                {cat === 'General' ? 'General Consumables' : cat}
                              </option>
                            ))}
                          </select>
                          {itemForm.category === 'Other' && (
                            <input
                              type="text"
                              value={customItemCategory}
                              onChange={(e) => setCustomItemCategory(e.target.value)}
                              placeholder="Enter new category name..."
                              className="mt-1.5 w-full bg-white border border-indigo-400 rounded px-3 py-1.5 text-xs text-slate-900 font-semibold outline-none focus:ring-1 focus:ring-indigo-500"
                              required
                            />
                          )}
                        </div>

                        <div className="sm:col-span-2">
                          <label className="block font-bold text-slate-700 mb-1">Description / Product Name *</label>
                          <input
                            type="text"
                            value={itemForm.description}
                            onChange={(e) => setItemForm({ ...itemForm, description: e.target.value })}
                            placeholder="e.g. Mobil Super 3000 Fully Synthetic 5W-30 4L"
                            className="w-full bg-white border border-slate-300 rounded px-3 py-2 text-slate-900 font-semibold outline-none focus:ring-1 focus:ring-indigo-500"
                            required
                          />
                        </div>
                      </div>

                      <div className="pt-1">
                        <button
                          type="submit"
                          className="bg-indigo-600 hover:bg-indigo-700 text-white font-bold px-5 py-2 rounded-lg text-xs transition flex items-center gap-1.5 cursor-pointer shadow-xs"
                        >
                          <Save className="w-4 h-4" />
                          {isEditingItem ? 'Update Registered Item' : 'Register Item'}
                        </button>
                      </div>
                    </form>

                    {/* PART 2: Add Items (Stock, Cost, Selling Price, Date & Time) for Selected Item */}
                    <form onSubmit={handleAddItemStock} className="bg-blue-50/50 border border-blue-200 rounded-xl p-4 sm:p-5 space-y-4">
                      <div className="flex items-center justify-between border-b border-blue-200 pb-2">
                        <h4 className="font-bold text-sm text-slate-900 flex items-center gap-2">
                          <Package className="w-4 h-4 text-blue-600" />
                          2. Add Stock & Pricing for Selected Item
                        </h4>
                        {stockEntryForm.selectedItemId && (() => {
                          const sel = catalogItems.find((i) => (i.id || i._id) === stockEntryForm.selectedItemId);
                          if (!sel) return null;
                          const totalStock = catalogItems
                            .filter((i) => i.itemCode === sel.itemCode && (i.supplierName || '') === (sel.supplierName || ''))
                            .reduce((sum, i) => sum + (Number(i.qtyOnHand) || 0), 0);
                          return (
                            <span className="text-[11px] bg-blue-100 text-blue-800 font-bold px-2 py-0.5 rounded">
                              Total Stock: {totalStock}
                            </span>
                          );
                        })()}
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                        {/* Top-Left: Search & Select Supplier */}
                        <div className="relative">
                          <label className="block font-bold text-slate-700 mb-1">Filter by Vendor</label>
                          <div className="relative mb-1.5">
                            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                            <input
                              type="text"
                              value={stockEntrySupplierSearch}
                              onChange={(e) => setStockEntrySupplierSearch(e.target.value)}
                              placeholder="Search supplier..."
                              className="w-full bg-white border border-slate-300 rounded pl-8 pr-7 py-1.5 text-xs text-slate-800 outline-none focus:ring-1 focus:ring-blue-500"
                            />
                            {stockEntrySupplierSearch && (
                              <button
                                type="button"
                                onClick={() => setStockEntrySupplierSearch('')}
                                className="text-slate-400 hover:text-slate-600 absolute right-2 top-1/2 -translate-y-1/2 cursor-pointer"
                                title="Clear supplier search"
                              >
                                <X className="w-3.5 h-3.5" />
                              </button>
                            )}
                            {stockEntrySupplierSearch.trim() && (() => {
                              const q = stockEntrySupplierSearch.trim().toLowerCase();
                              const matches = suppliers.filter(s =>
                                (s.supplierName && s.supplierName.toLowerCase().includes(q)) ||
                                (s.contactPerson && s.contactPerson.toLowerCase().includes(q)) ||
                                (s.telephone && s.telephone.toLowerCase().includes(q))
                              );
                              return (
                                <div className="absolute left-0 right-0 top-full mt-1 z-30 bg-white border border-blue-300 rounded-lg shadow-lg max-h-48 overflow-y-auto divide-y divide-slate-100">
                                  {matches.length === 0 ? (
                                    <div className="px-3 py-2 text-xs text-slate-400 italic">No supplier matching &quot;{stockEntrySupplierSearch}&quot;</div>
                                  ) : (
                                    matches.map(s => (
                                      <button
                                        key={s.id || s._id}
                                        type="button"
                                        onClick={() => {
                                          setStockEntrySupplierFilter(s.supplierName);
                                          setStockEntrySupplierSearch('');
                                          setStockEntryItemSearch('');
                                          setStockEntryForm({
                                            ...stockEntryForm,
                                            selectedItemId: '',
                                            costPrice: '',
                                            sellingPrice: ''
                                          });
                                        }}
                                        className={`w-full text-left px-3 py-2 text-xs hover:bg-blue-50 flex items-center justify-between cursor-pointer ${stockEntrySupplierFilter === s.supplierName ? 'bg-blue-50 font-bold text-blue-800' : 'text-slate-800'
                                          }`}
                                      >
                                        <span className="font-semibold">{s.supplierName}</span>
                                        {s.telephone && <span className="text-[10px] text-slate-400 font-mono">{s.telephone}</span>}
                                      </button>
                                    ))
                                  )}
                                </div>
                              );
                            })()}
                          </div>
                          <select
                            value={stockEntrySupplierFilter}
                            onChange={(e) => {
                              const vendor = e.target.value;
                              setStockEntrySupplierFilter(vendor);
                              setStockEntryItemSearch('');
                              setStockEntryForm({
                                ...stockEntryForm,
                                selectedItemId: '',
                                costPrice: '',
                                sellingPrice: ''
                              });
                            }}
                            className="w-full bg-white border border-slate-300 rounded px-3 py-2 text-slate-900 font-semibold outline-none focus:ring-1 focus:ring-blue-500"
                          >
                            <option value="">-- All Vendors --</option>
                            {suppliers
                              .filter(s => {
                                if (s.supplierName === stockEntrySupplierFilter) return true;
                                if (!stockEntrySupplierSearch.trim()) return true;
                                const q = stockEntrySupplierSearch.trim().toLowerCase();
                                return (
                                  (s.supplierName && s.supplierName.toLowerCase().includes(q)) ||
                                  (s.contactPerson && s.contactPerson.toLowerCase().includes(q)) ||
                                  (s.telephone && s.telephone.toLowerCase().includes(q))
                                );
                              })
                              .map(s => (
                                <option key={s.id || s._id} value={s.supplierName}>
                                  {s.supplierName}
                                </option>
                              ))}
                          </select>
                        </div>

                        {/* Top-Right: Search & Select Item for Selected Vendor */}
                        <div className="relative">
                          <label className="block font-bold text-slate-700 mb-1">Select Registered Item *</label>
                          <div className="relative mb-1.5">
                            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                            <input
                              type="text"
                              value={stockEntryItemSearch}
                              onChange={(e) => setStockEntryItemSearch(e.target.value)}
                              placeholder="Search item code or name..."
                              className="w-full bg-white border border-slate-300 rounded pl-8 pr-7 py-1.5 text-xs text-slate-800 outline-none focus:ring-1 focus:ring-blue-500"
                            />
                            {stockEntryItemSearch && (
                              <button
                                type="button"
                                onClick={() => setStockEntryItemSearch('')}
                                className="text-slate-400 hover:text-slate-600 absolute right-2 top-1/2 -translate-y-1/2 cursor-pointer"
                                title="Clear item search"
                              >
                                <X className="w-3.5 h-3.5" />
                              </button>
                            )}
                            {stockEntryItemSearch.trim() && (() => {
                              const q = stockEntryItemSearch.trim().toLowerCase();
                              const uniqueItems = Array.from(
                                new Map(
                                  catalogItems.map((it) => [`${it.itemCode}__${it.supplierName || ''}`, it])
                                ).values()
                              );
                              const matches = uniqueItems.filter((it) => {
                                if (stockEntrySupplierFilter && (it.supplierName || '') !== stockEntrySupplierFilter) return false;
                                return (
                                  (it.itemCode && it.itemCode.toLowerCase().includes(q)) ||
                                  (it.description && it.description.toLowerCase().includes(q)) ||
                                  (it.barcode && it.barcode.toLowerCase().includes(q)) ||
                                  (it.supplierName && it.supplierName.toLowerCase().includes(q))
                                );
                              });
                              return (
                                <div className="absolute left-0 right-0 top-full mt-1 z-30 bg-white border border-blue-300 rounded-lg shadow-lg max-h-48 overflow-y-auto divide-y divide-slate-100">
                                  {matches.length === 0 ? (
                                    <div className="px-3 py-2 text-xs text-slate-400 italic">No item matching &quot;{stockEntryItemSearch}&quot;</div>
                                  ) : (
                                    matches.map((it) => (
                                      <button
                                        key={it.id || it._id || it.itemCode}
                                        type="button"
                                        onClick={() => {
                                          setStockEntryForm({
                                            ...stockEntryForm,
                                            selectedItemId: it.id || it._id || '',
                                            costPrice: it.costPrice ?? '',
                                            sellingPrice: it.sellingPrice ?? ''
                                          });
                                          setStockEntryItemSearch('');
                                        }}
                                        className={`w-full text-left px-3 py-2 text-xs hover:bg-blue-50 flex items-center justify-between gap-2 cursor-pointer ${stockEntryForm.selectedItemId === (it.id || it._id) ? 'bg-blue-50 font-bold text-blue-800' : 'text-slate-800'
                                          }`}
                                      >
                                        <span className="truncate">
                                          <span className="font-mono font-bold text-blue-700">{it.itemCode}</span> — {it.description}
                                        </span>
                                        <span className="text-[10px] text-slate-500 shrink-0">{it.supplierName || 'General'}</span>
                                      </button>
                                    ))
                                  )}
                                </div>
                              );
                            })()}
                          </div>
                          <select
                            value={stockEntryForm.selectedItemId}
                            onChange={(e) => {
                              const id = e.target.value;
                              const sel = catalogItems.find((i) => (i.id || i._id) === id);
                              setStockEntryForm({
                                ...stockEntryForm,
                                selectedItemId: id,
                                costPrice: sel ? (sel.costPrice ?? '') : '',
                                sellingPrice: sel ? (sel.sellingPrice ?? '') : ''
                              });
                            }}
                            className="w-full bg-white border border-slate-300 rounded px-3 py-2 text-slate-900 font-semibold outline-none focus:ring-1 focus:ring-blue-500"
                            required
                          >
                            <option value="">-- Choose Registered Item --</option>
                            {Array.from(
                              new Map(
                                catalogItems.map((it) => [`${it.itemCode}__${it.supplierName || ''}`, it])
                              ).values()
                            )
                              .filter((it) => {
                                if ((it.id || it._id) === stockEntryForm.selectedItemId) return true;
                                if (stockEntrySupplierFilter && (it.supplierName || '') !== stockEntrySupplierFilter) return false;
                                if (!stockEntryItemSearch.trim()) return true;
                                const q = stockEntryItemSearch.trim().toLowerCase();
                                return (
                                  (it.itemCode && it.itemCode.toLowerCase().includes(q)) ||
                                  (it.description && it.description.toLowerCase().includes(q)) ||
                                  (it.barcode && it.barcode.toLowerCase().includes(q)) ||
                                  (it.supplierName && it.supplierName.toLowerCase().includes(q))
                                );
                              })
                              .map((it) => (
                                <option key={it.id || it._id || it.itemCode} value={it.id || it._id}>
                                  {it.itemCode} — {it.description} ({it.supplierName || 'General'})
                                </option>
                              ))}
                          </select>
                        </div>

                        <div>
                          <label className="block font-bold text-slate-700 mb-1">Supplier Cost Price (LKR)</label>
                          <input
                            type="number"
                            min="0"
                            step="0.01"
                            value={stockEntryForm.costPrice}
                            onChange={(e) => setStockEntryForm({ ...stockEntryForm, costPrice: e.target.value })}
                            placeholder="0"
                            className="w-full bg-white border border-slate-300 rounded px-3 py-2 text-slate-900 font-mono outline-none"
                          />
                        </div>

                        <div>
                          <label className="block font-bold text-slate-700 mb-1">Customer Selling Price (LKR) *</label>
                          <input
                            type="number"
                            min="0"
                            step="0.01"
                            value={stockEntryForm.sellingPrice}
                            onChange={(e) => setStockEntryForm({ ...stockEntryForm, sellingPrice: e.target.value })}
                            placeholder="0.00"
                            className="w-full bg-white border border-slate-300 rounded px-3 py-2 text-slate-900 font-mono font-bold outline-none focus:ring-1 focus:ring-blue-500"
                            required
                          />
                        </div>

                        <div className="grid grid-cols-2 gap-2">
                          <div>
                            <label className="block font-bold text-slate-700 mb-1">Quantity in Stock *</label>
                            <input
                              type="number"
                              min="0"
                              value={stockEntryForm.qtyToAdd}
                              onChange={(e) => setStockEntryForm({ ...stockEntryForm, qtyToAdd: e.target.value })}
                              placeholder="0"
                              className="w-full bg-white border border-slate-300 rounded px-3 py-2 text-slate-900 font-mono font-bold outline-none"
                              required
                            />
                          </div>
                          <div>
                            <label className="block font-bold text-slate-700 mb-1">Unit / Measurement *</label>
                            <select
                              value={stockEntryForm.stockUnit}
                              onChange={(e) => setStockEntryForm({ ...stockEntryForm, stockUnit: e.target.value })}
                              className="w-full bg-white border border-slate-300 rounded px-2.5 py-2 text-slate-900 font-semibold outline-none focus:ring-1 focus:ring-blue-500"
                            >
                              <option value="Bottles">Bottles</option>
                              <option value="Barrels">Barrels</option>
                              <option value="Nipples">Nipples</option>
                              <option value="Liters (L)">Liters (L)</option>
                              <option value="Milliliters (ml)">Milliliters (ml)</option>
                              <option value="Pieces">Pieces</option>
                              <option value="Packs">Packs</option>
                              <option value="Cans">Cans</option>
                              <option value="Kg">Kg</option>
                              <option value="Meters">Meters</option>
                              <option value="Units">Units</option>
                              <option value="Other">Other</option>
                            </select>
                            {stockEntryForm.stockUnit === 'Other' && (
                              <input
                                type="text"
                                value={stockEntryForm.customStockUnit || ''}
                                onChange={(e) => setStockEntryForm({ ...stockEntryForm, customStockUnit: e.target.value })}
                                placeholder="Enter unit name (e.g. Boxes, Drums)..."
                                className="mt-1.5 w-full bg-white border border-blue-400 rounded px-2.5 py-1.5 text-xs text-slate-900 font-semibold outline-none focus:ring-1 focus:ring-blue-500"
                                required
                            />
                            )}
                          </div>
                        </div>

                        <div className="bg-slate-50 border border-slate-200 rounded-lg p-2.5 space-y-2">
                          <div>
                            <label className="block font-bold text-slate-700 text-[11px] mb-1">
                              Sub-Unit Measurement (Liters / ml / kg / Grams) — Optional
                            </label>
                            <select
                              value={stockEntryForm.volumeUnit ?? 'L'}
                              onChange={(e) => setStockEntryForm({ ...stockEntryForm, volumeUnit: e.target.value })}
                              className="w-full bg-white border border-slate-300 rounded px-2.5 py-1.5 text-xs text-slate-900 font-semibold outline-none focus:ring-1 focus:ring-blue-500"
                            >
                              <option value="L">Liters (L)</option>
                              <option value="ml">Milliliters (ml)</option>
                              <option value="kg">Kilograms (kg)</option>
                              <option value="g">Grams (g)</option>
                              <option value="">None (Standard Count)</option>
                            </select>
                          </div>

                          <div className="bg-blue-50/70 border border-blue-200 rounded-lg p-2.5">
                            <label className="block font-bold text-blue-900 text-[11px] mb-1">
                              {(stockEntryForm.volumeUnit === 'kg' || stockEntryForm.volumeUnit === 'g')
                                ? `Weight per Unit (${stockEntryForm.volumeUnit})`
                                : `Volume per Unit (${stockEntryForm.volumeUnit === 'ml' ? 'ml' : 'L'})`}
                            </label>
                            <input
                              type="number"
                              min="0"
                              step="any"
                              value={stockEntryForm.mlPerUnit}
                              onChange={(e) => setStockEntryForm({ ...stockEntryForm, mlPerUnit: e.target.value })}
                              placeholder={
                                stockEntryForm.volumeUnit === 'ml'
                                  ? 'e.g. 200000 for 200L Barrel, 500 for 500ml Bottle'
                                  : stockEntryForm.volumeUnit === 'g'
                                    ? 'e.g. 500 for 500g Grease Nipple/Tube (optional)'
                                    : stockEntryForm.volumeUnit === 'kg'
                                      ? 'e.g. 1 for 1kg Grease Nipple, 18 for 18kg Pail (optional)'
                                      : 'e.g. 200 for 200L Barrel, 4 for 4L Can (optional)'
                              }
                              className="w-full bg-white border border-blue-300 rounded px-3 py-1.5 text-xs text-slate-900 font-mono font-bold outline-none focus:ring-1 focus:ring-blue-500"
                            />
                            <p className="text-[10px] text-blue-700 mt-1">
                              {(stockEntryForm.volumeUnit === 'L' || stockEntryForm.volumeUnit === 'kg') && Number(stockEntryForm.mlPerUnit) > 0
                                ? `= ${(Number(stockEntryForm.mlPerUnit) * 1000).toLocaleString()} ${stockEntryForm.volumeUnit === 'kg' ? 'g' : 'ml'} per ${stockEntryForm.stockUnit === 'Other' ? (stockEntryForm.customStockUnit || 'Unit') : stockEntryForm.stockUnit}. `
                                : ''}
                              Services deduct in <strong>{(stockEntryForm.volumeUnit === 'kg' || stockEntryForm.volumeUnit === 'g') ? 'g (grams)' : 'ml'}</strong> and unit stock reduces only after a full unit&apos;s {(stockEntryForm.volumeUnit === 'kg' || stockEntryForm.volumeUnit === 'g') ? 'grams finish' : 'ml finishes'}.
                            </p>
                          </div>
                        </div>

                        <div className="grid grid-cols-2 gap-2">
                          <div>
                            <label className="block font-bold text-slate-700 mb-1">Date</label>
                            <input
                              type="date"
                              value={stockEntryForm.stockDate}
                              onChange={(e) => setStockEntryForm({ ...stockEntryForm, stockDate: e.target.value })}
                              className="w-full bg-white border border-slate-300 rounded px-2 py-2 text-slate-800 outline-none"
                            />
                          </div>
                          <div>
                            <label className="block font-bold text-slate-700 mb-1">Time</label>
                            <input
                              type="time"
                              value={stockEntryForm.stockTime}
                              onChange={(e) => setStockEntryForm({ ...stockEntryForm, stockTime: e.target.value })}
                              className="w-full bg-white border border-slate-300 rounded px-2 py-2 text-slate-800 outline-none"
                            />
                          </div>
                        </div>
                      </div>

                      <div className="pt-1">
                        <button
                          type="submit"
                          className="bg-blue-600 hover:bg-blue-700 text-white font-bold px-5 py-2 rounded-lg text-xs transition flex items-center gap-1.5 cursor-pointer shadow-xs"
                        >
                          <Plus className="w-4 h-4" />
                          Add Stock & Save Price
                        </button>
                      </div>
                    </form>
                  </div>

                  {/* Filter & Search Bar */}
                  <div className="flex flex-col sm:flex-row items-center justify-between gap-3">
                    <div className="flex items-center gap-2 w-full sm:w-auto">
                      <span className="text-xs font-bold text-slate-600 uppercase">Filter Supplier:</span>
                      <select
                        value={supplierItemFilter}
                        onChange={(e) => setSupplierItemFilter(e.target.value)}
                        className="bg-white border border-slate-300 rounded-lg px-3 py-1.5 text-xs font-semibold text-slate-800 outline-none"
                      >
                        <option value="ALL">All Suppliers ({catalogItems.length} items)</option>
                        {suppliers.map(s => (
                          <option key={s.id || s._id} value={s.supplierName}>
                            {s.supplierName} ({catalogItems.filter(i => i.supplierName === s.supplierName).length})
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="relative w-full sm:w-72">
                      <input
                        type="text"
                        value={supplierSearchQuery}
                        onChange={(e) => setSupplierSearchQuery(e.target.value)}
                        placeholder="Search item code, description..."
                        className="w-full bg-slate-50 border border-slate-300 rounded-lg pl-8 pr-3 py-1.5 text-xs text-slate-800 outline-none focus:ring-1 focus:ring-indigo-500"
                      />
                      <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-2.5" />
                    </div>
                  </div>

                  {/* Table of Supplied Items */}
                  <div className="overflow-x-auto border border-slate-200 rounded-lg">
                    <table className="w-full text-left text-xs border-collapse min-w-[800px]">
                      <thead>
                        <tr className="bg-slate-900 text-white font-mono text-[11px] uppercase tracking-wider">
                          <th className="py-2.5 px-3">Supplier Name</th>
                          <th className="py-2.5 px-3">Item Code</th>
                          <th className="py-2.5 px-3">Barcode</th>
                          <th className="py-2.5 px-3">Description</th>
                          <th className="py-2.5 px-3">Category</th>
                          <th className="py-2.5 px-3 text-center">Qty on Hand</th>
                          <th className="py-2.5 px-3 text-right">Cost Price (LKR)</th>
                          <th className="py-2.5 px-3 text-right">Selling Price (LKR)</th>
                          <th className="py-2.5 px-3 text-center">Date & Time</th>
                          <th className="py-2.5 px-3 text-center">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-200 bg-white">
                        {(() => {
                          const filtered = catalogItems
                            .filter(i => supplierItemFilter === 'ALL' || i.supplierName === supplierItemFilter)
                            .filter(i => {
                              if (!supplierSearchQuery) return true;
                              const q = supplierSearchQuery.toLowerCase();
                              return (
                                (i.itemCode && i.itemCode.toLowerCase().includes(q)) ||
                                (i.description && i.description.toLowerCase().includes(q)) ||
                                (i.supplierName && i.supplierName.toLowerCase().includes(q)) ||
                                (i.barcode && i.barcode.toLowerCase().includes(q))
                              );
                            });

                          if (filtered.length === 0) {
                            return (
                              <tr>
                                <td colSpan="10" className="py-8 text-center text-slate-400">
                                  No items found for the selected supplier. Use "1. Register Item" above to add items.
                                </td>
                              </tr>
                            );
                          }

                          return filtered.map((item) => {
                            const rowKey = item.id || item._id || item.itemCode;
                            const isRowEditing = editingItemRowId === rowKey;
                            if (isRowEditing) {
                              return (
                                <tr key={rowKey} className="bg-amber-50/70">
                                  <td className="p-1.5">
                                    <select
                                      value={editingItemRowData.supplierName}
                                      onChange={(e) => setEditingItemRowData({ ...editingItemRowData, supplierName: e.target.value })}
                                      className="w-full bg-white border border-slate-300 rounded px-1.5 py-1 text-[11px] font-semibold"
                                    >
                                      <option value="">General</option>
                                      {suppliers.map(s => (
                                        <option key={s.id || s._id} value={s.supplierName}>{s.supplierName}</option>
                                      ))}
                                    </select>
                                  </td>
                                  <td className="p-1.5">
                                    <input
                                      type="text"
                                      value={editingItemRowData.itemCode}
                                      onChange={(e) => setEditingItemRowData({ ...editingItemRowData, itemCode: e.target.value.toUpperCase() })}
                                      className="w-24 bg-white border border-slate-300 rounded px-1.5 py-1 font-mono text-[11px] font-bold"
                                    />
                                  </td>
                                  <td className="p-1.5">
                                    <input
                                      type="text"
                                      value={editingItemRowData.barcode}
                                      onChange={(e) => setEditingItemRowData({ ...editingItemRowData, barcode: e.target.value })}
                                      className="w-24 bg-white border border-slate-300 rounded px-1.5 py-1 font-mono text-[11px]"
                                    />
                                  </td>
                                  <td className="p-1.5">
                                    <input
                                      type="text"
                                      value={editingItemRowData.description}
                                      onChange={(e) => setEditingItemRowData({ ...editingItemRowData, description: e.target.value })}
                                      className="w-full min-w-[140px] bg-white border border-slate-300 rounded px-1.5 py-1 text-[11px] font-semibold"
                                    />
                                  </td>
                                  <td className="p-1.5">
                                    <select
                                      value={editingItemRowData.category}
                                      onChange={(e) => setEditingItemRowData({ ...editingItemRowData, category: e.target.value })}
                                      className="bg-white border border-slate-300 rounded px-1.5 py-1 text-[11px]"
                                    >
                                      <option value="Oils & Fluids">Oils & Fluids</option>
                                      <option value="Filters">Filters</option>
                                      <option value="Brake Components">Brake Components</option>
                                      <option value="Batteries">Batteries</option>
                                      <option value="Engine Parts">Engine Parts</option>
                                      <option value="Accessories">Accessories</option>
                                      <option value="General">General</option>
                                    </select>
                                  </td>
                                  <td className="p-1.5">
                                    <div className="flex items-center gap-1">
                                      <input
                                        type="number"
                                        min="0"
                                        value={editingItemRowData.qtyOnHand}
                                        onChange={(e) => setEditingItemRowData({ ...editingItemRowData, qtyOnHand: e.target.value })}
                                        className="w-16 bg-white border border-slate-300 rounded px-1.5 py-1 font-mono text-[11px] text-center font-bold"
                                      />
                                      <select
                                        value={editingItemRowData.stockUnit}
                                        onChange={(e) => setEditingItemRowData({ ...editingItemRowData, stockUnit: e.target.value })}
                                        className="bg-white border border-slate-300 rounded px-1 py-1 text-[10px]"
                                      >
                                        <option value="Bottles">Bottles</option>
                                        <option value="Barrels">Barrels</option>
                                        <option value="Liters (L)">Liters (L)</option>
                                        <option value="Milliliters (ml)">Milliliters (ml)</option>
                                        <option value="Pieces">Pieces</option>
                                        <option value="Packs">Packs</option>
                                        <option value="Cans">Cans</option>
                                        <option value="Kg">Kg</option>
                                        <option value="Meters">Meters</option>
                                        <option value="Units">Units</option>
                                      </select>
                                    </div>
                                  </td>
                                  <td className="p-1.5">
                                    <input
                                      type="number"
                                      min="0"
                                      step="0.01"
                                      value={editingItemRowData.costPrice}
                                      onChange={(e) => setEditingItemRowData({ ...editingItemRowData, costPrice: e.target.value })}
                                      className="w-20 bg-white border border-slate-300 rounded px-1.5 py-1 font-mono text-[11px] text-right"
                                    />
                                  </td>
                                  <td className="p-1.5">
                                    <input
                                      type="number"
                                      min="0"
                                      step="0.01"
                                      value={editingItemRowData.sellingPrice}
                                      onChange={(e) => setEditingItemRowData({ ...editingItemRowData, sellingPrice: e.target.value })}
                                      className="w-20 bg-white border border-slate-300 rounded px-1.5 py-1 font-mono text-[11px] text-right font-bold"
                                    />
                                  </td>
                                  <td className="p-1.5">
                                    <div className="flex flex-col gap-1">
                                      <input
                                        type="date"
                                        value={editingItemRowData.stockDate}
                                        onChange={(e) => setEditingItemRowData({ ...editingItemRowData, stockDate: e.target.value })}
                                        className="bg-white border border-slate-300 rounded px-1 py-0.5 text-[10px]"
                                      />
                                      <input
                                        type="time"
                                        value={editingItemRowData.stockTime}
                                        onChange={(e) => setEditingItemRowData({ ...editingItemRowData, stockTime: e.target.value })}
                                        className="bg-white border border-slate-300 rounded px-1 py-0.5 text-[10px]"
                                      />
                                    </div>
                                  </td>
                                  <td className="p-1.5 text-center">
                                    <div className="flex items-center justify-center gap-1">
                                      <button
                                        type="button"
                                        onClick={() => handleSaveInlineItemEdit(rowKey)}
                                        className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold px-2 py-1 rounded text-[11px] cursor-pointer"
                                      >
                                        Save
                                      </button>
                                      <button
                                        type="button"
                                        onClick={handleCancelInlineItemEdit}
                                        className="bg-slate-200 hover:bg-slate-300 text-slate-700 font-bold px-2 py-1 rounded text-[11px] cursor-pointer"
                                      >
                                        Cancel
                                      </button>
                                    </div>
                                  </td>
                                </tr>
                              );
                            }
                            return (
                              <tr key={rowKey} className="hover:bg-slate-50 transition">
                                <td className="py-2.5 px-3">
                                  <span className="bg-indigo-50 border border-indigo-200 text-indigo-700 font-bold px-2 py-0.5 rounded text-[11px]">
                                    {item.supplierName || 'General'}
                                  </span>
                                </td>
                                <td className="py-2.5 px-3 font-mono font-bold text-blue-700">{item.itemCode}</td>
                                <td className="py-2.5 px-3 font-mono text-slate-500">{item.barcode || '-'}</td>
                                <td className="py-2.5 px-3 font-bold text-slate-900">{item.description}</td>
                                <td className="py-2.5 px-3">
                                  <span className="bg-slate-100 text-slate-700 px-2 py-0.5 rounded text-[10px] font-semibold">
                                    {item.category}
                                  </span>
                                </td>
                                <td className="py-2.5 px-3 text-center font-mono font-bold text-slate-800">
                                  <div>{item.qtyOnHand} {item.stockUnit || ''}</div>
                                  {Number(item.mlPerUnit) > 0 && (
                                    <div className="text-[10px] font-semibold text-blue-700 mt-0.5">
                                      {Number(item.remainingMl || (item.qtyOnHand > 0 ? item.mlPerUnit : 0)).toLocaleString()} / {Number(item.mlPerUnit).toLocaleString()} {item.subUnitType === 'g' ? 'g' : 'ml'} left
                                    </div>
                                  )}
                                </td>
                                <td className="py-2.5 px-3 text-right font-mono text-slate-600">
                                  {Number(item.costPrice || 0).toLocaleString(undefined, { minimumFractionDigits: 2 })}
                                </td>
                                <td className="py-2.5 px-3 text-right font-mono font-bold text-slate-900">
                                  {Number(item.sellingPrice || 0).toLocaleString(undefined, { minimumFractionDigits: 2 })}
                                </td>
                                <td className="py-2.5 px-3 text-center font-mono text-[11px] text-slate-600">
                                  {item.stockDate || item.updatedAt?.slice(0, 10) || '-'}
                                  {item.stockTime ? ` ${item.stockTime}` : ''}
                                </td>
                                <td className="py-2.5 px-3 text-center">
                                  <div className="flex items-center justify-center gap-1.5">
                                    <button
                                      type="button"
                                      onClick={() => setStockLogItem(item)}
                                      className="bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold px-2 py-1 rounded text-xs transition flex items-center gap-1 cursor-pointer"
                                      title="View Stock Usage, Returns & Removal History"
                                    >
                                      <History className="w-3 h-3" />
                                      Log
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => handleStartInlineItemEdit(item)}
                                      className="bg-blue-50 hover:bg-blue-100 text-blue-700 font-bold px-2 py-1 rounded text-xs transition flex items-center gap-1 cursor-pointer"
                                      title="Edit Item"
                                    >
                                      <Edit3 className="w-3 h-3" />
                                      Edit
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => handleOpenItemReturn(item)}
                                      className="bg-amber-50 hover:bg-amber-100 text-amber-800 font-bold px-2 py-1 rounded text-xs transition flex items-center gap-1 cursor-pointer"
                                      title="Return old/damaged item to supplier"
                                    >
                                      <RotateCcw className="w-3 h-3" />
                                      Return
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => handleDeleteItem(item.id || item._id || item.itemCode, item.description, item)}
                                      className="bg-rose-50 hover:bg-rose-100 text-rose-700 font-bold px-2 py-1 rounded text-xs transition flex items-center gap-1 cursor-pointer"
                                      title="Remove / Return Item (with Reason)"
                                    >
                                      <Trash2 className="w-3 h-3" />
                                      Delete
                                    </button>
                                  </div>
                                </td>
                              </tr>
                            );
                          });
                        })()}
                      </tbody>
                    </table>
                  </div>

                  {/* Removed / Returned Catalog Items Log (With Date, Time & Editable Reason) */}
                  {removedCatalogItemsLog.length > 0 && (
                    <div className="pt-4 border-t border-slate-200 space-y-3">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <h4 className="font-bold text-sm text-slate-900 flex items-center gap-2">
                          <History className="w-4 h-4 text-rose-600" />
                          Removed / Returned Catalog Items ({removedCatalogItemsLog.length})
                        </h4>
                        <span className="text-[11px] text-slate-500">
                          Reason text is editable (e.g. Return, Damaged, Expired)
                        </span>
                      </div>
                      <div className="overflow-x-auto border border-slate-200 rounded-lg">
                        <table className="w-full text-left text-xs border-collapse min-w-[700px]">
                          <thead>
                            <tr className="bg-rose-950 text-white font-mono text-[11px] uppercase tracking-wider">
                              <th className="py-2 px-3">Date &amp; Time</th>
                              <th className="py-2 px-3">Supplier</th>
                              <th className="py-2 px-3">Item &amp; Code</th>
                              <th className="py-2 px-3 text-center">Qty at Removal</th>
                              <th className="py-2 px-3">Reason (Editable)</th>
                              <th className="py-2 px-3 text-center">Action</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-200 bg-white">
                            {removedCatalogItemsLog.map((rem) => (
                              <tr key={rem.logId} className="hover:bg-rose-50/40">
                                <td className="py-2 px-3 font-mono text-slate-600">
                                  {rem.removedDate} {rem.removedTime}
                                </td>
                                <td className="py-2 px-3 font-semibold text-slate-800">{rem.supplierName}</td>
                                <td className="py-2 px-3">
                                  <span className="font-bold text-slate-900">{rem.description}</span>
                                  {rem.itemCode && <span className="ml-1.5 font-mono text-[10px] text-blue-700">({rem.itemCode})</span>}
                                </td>
                                <td className="py-2 px-3 text-center font-mono font-bold text-rose-700">
                                  {rem.qtyOnHand} {rem.stockUnit || ''}
                                </td>
                                <td className="py-2 px-3">
                                  <input
                                    type="text"
                                    value={rem.reason}
                                    onChange={(e) => {
                                      const val = e.target.value;
                                      saveRemovedCatalogLog(
                                        removedCatalogItemsLog.map((r) =>
                                          r.logId === rem.logId ? { ...r, reason: val } : r
                                        )
                                      );
                                    }}
                                    placeholder="Write reason (e.g. Return)..."
                                    className="w-full bg-amber-50/60 border border-amber-300 rounded px-2.5 py-1 text-xs font-semibold text-slate-900 outline-none focus:ring-1 focus:ring-amber-500"
                                  />
                                </td>
                                <td className="py-2 px-3 text-center">
                                  <button
                                    type="button"
                                    onClick={() =>
                                      saveRemovedCatalogLog(
                                        removedCatalogItemsLog.filter((r) => r.logId !== rem.logId)
                                      )
                                    }
                                    className="text-slate-400 hover:text-rose-600 p-1 cursor-pointer"
                                    title="Remove from log"
                                  >
                                    <Trash2 className="w-3.5 h-3.5" />
                                  </button>
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* =========================================================================
                  SUB-VIEW 3: ADD / EDIT SUPPLIER INVOICE & GRN
                  ========================================================================= */}
              {supplierSubTab === 'add_invoice' && (
                <div className="p-6 max-w-3xl space-y-5">
                  {isEditingInvoice ? (
                    <div className="flex items-center justify-between bg-amber-50 border border-amber-300 p-4 rounded-xl">
                      <div className="flex items-center gap-2.5">
                        <Edit3 className="w-5 h-5 text-amber-600" />
                        <div>
                          <h4 className="font-bold text-sm text-amber-900">
                            Editing Invoice #{newInvoiceData.invoiceNo} ({newInvoiceData.supplierName})
                          </h4>
                          <p className="text-xs text-amber-700">
                            Update invoice amount, dates, or purchase reference and click "Update Supplier Invoice".
                          </p>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          setIsEditingInvoice(false);
                          setEditingInvoiceId(null);
                          setNewInvoiceData({
                            supplierName: '',
                            invoiceNo: '',
                            poGrnNo: '',
                            receivedDate: new Date().toISOString().split('T')[0],
                            invoiceDate: new Date().toISOString().split('T')[0],
                            creditDays: 30,
                            dueDate: '',
                            invoiceAmount: '',
                            items: [{ description: '', quantity: 1, unitPrice: 0, total: 0 }],
                            notes: ''
                          });
                        }}
                        className="bg-white hover:bg-slate-50 text-slate-700 border border-slate-300 font-bold text-xs px-3 py-1.5 rounded-lg transition"
                      >
                        Cancel Edit
                      </button>
                    </div>
                  ) : (
                    <div className="border-b border-slate-200 pb-3">
                      <h3 className="font-bold text-base text-slate-900 flex items-center gap-2">
                        <Plus className="w-5 h-5 text-blue-600" />
                        Add New Supplier Purchase Invoice / GRN
                      </h3>
                      <p className="text-xs text-slate-500">
                        Record supplier bill with credit days to track exact payment due date and prevent overdue interest.
                      </p>
                    </div>
                  )}

                  <form onSubmit={handleSaveSupplierInvoice} className="space-y-4">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-xs font-bold text-slate-700 uppercase mb-1">
                          Supplier Name *
                        </label>
                        <select
                          value={newInvoiceData.supplierName}
                          onChange={(e) => {
                            const sel = suppliers.find(s => s.supplierName === e.target.value);
                            const crDays = sel ? (sel.defaultCreditDays !== undefined && sel.defaultCreditDays !== null && sel.defaultCreditDays !== '' ? Number(sel.defaultCreditDays) : 30) : 30;
                            const invDate = new Date(newInvoiceData.invoiceDate);
                            invDate.setDate(invDate.getDate() + crDays);
                            setNewInvoiceData({
                              ...newInvoiceData,
                              supplierName: e.target.value,
                              creditDays: crDays,
                              dueDate: invDate.toISOString().split('T')[0]
                            });
                          }}
                          className="w-full bg-white border border-slate-300 rounded-lg px-3 py-2 text-sm font-semibold text-slate-900 outline-none focus:ring-2 focus:ring-blue-500"
                          required
                        >
                          <option value="">-- Choose Supplier --</option>
                          {suppliers.map(s => (
                            <option key={s.id || s._id} value={s.supplierName}>
                              {s.supplierName} ({s.defaultCreditDays !== undefined && s.defaultCreditDays !== null && s.defaultCreditDays !== '' ? s.defaultCreditDays : 30} Days Credit)
                            </option>
                          ))}
                        </select>
                      </div>

                      <div>
                        <label className="block text-xs font-bold text-slate-700 uppercase mb-1">
                          Invoice Number *
                        </label>
                        <input
                          type="text"
                          value={newInvoiceData.invoiceNo}
                          onChange={(e) => setNewInvoiceData({ ...newInvoiceData, invoiceNo: e.target.value })}
                          placeholder="e.g. 285 or PETG011541"
                          className="w-full bg-white border border-slate-300 rounded-lg px-3 py-2 text-sm font-bold text-slate-900 outline-none focus:ring-2 focus:ring-blue-500"
                          required
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-bold text-slate-700 uppercase mb-1">
                          PO / GRN Number
                        </label>
                        <input
                          type="text"
                          value={newInvoiceData.poGrnNo}
                          onChange={(e) => setNewInvoiceData({ ...newInvoiceData, poGrnNo: e.target.value })}
                          placeholder="e.g. ACSC200"
                          className="w-full bg-white border border-slate-300 rounded-lg px-3 py-2 text-sm font-mono text-slate-800 outline-none"
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-bold text-slate-700 uppercase mb-1">
                          Total Invoice Amount (LKR) *
                        </label>
                        <input
                          type="number"
                          value={newInvoiceData.invoiceAmount}
                          onChange={(e) => setNewInvoiceData({ ...newInvoiceData, invoiceAmount: e.target.value })}
                          placeholder="e.g. 14400.00"
                          className="w-full bg-white border border-slate-300 rounded-lg px-3 py-2 text-sm font-mono font-bold text-slate-900 outline-none focus:ring-2 focus:ring-blue-500"
                          required
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-bold text-slate-700 uppercase mb-1">
                          Received Date
                        </label>
                        <input
                          type="date"
                          value={newInvoiceData.receivedDate}
                          onChange={(e) => setNewInvoiceData({ ...newInvoiceData, receivedDate: e.target.value })}
                          className="w-full bg-white border border-slate-300 rounded-lg px-3 py-2 text-sm text-slate-800 outline-none"
                          required
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-bold text-slate-700 uppercase mb-1">
                          Invoice Date
                        </label>
                        <input
                          type="date"
                          value={newInvoiceData.invoiceDate}
                          onChange={(e) => {
                            const newInvDate = e.target.value;
                            const d = new Date(newInvDate);
                            d.setDate(d.getDate() + Number(newInvoiceData.creditDays || 30));
                            setNewInvoiceData({
                              ...newInvoiceData,
                              invoiceDate: newInvDate,
                              dueDate: d.toISOString().split('T')[0]
                            });
                          }}
                          className="w-full bg-white border border-slate-300 rounded-lg px-3 py-2 text-sm text-slate-800 outline-none"
                          required
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-bold text-slate-700 uppercase mb-1">
                          Credit Days (Effective)
                        </label>
                        <div className="relative">
                          <input
                            type="number"
                            min="0"
                            step="1"
                            value={newInvoiceData.creditDays !== undefined ? newInvoiceData.creditDays : ''}
                            onChange={(e) => {
                              const cr = e.target.value === '' ? 0 : Math.max(0, parseInt(e.target.value, 10) || 0);
                              const baseDate = newInvoiceData.invoiceDate ? new Date(newInvoiceData.invoiceDate) : new Date();
                              baseDate.setDate(baseDate.getDate() + cr);
                              setNewInvoiceData({
                                ...newInvoiceData,
                                creditDays: e.target.value === '' ? '' : cr,
                                dueDate: baseDate.toISOString().split('T')[0]
                              });
                            }}
                            placeholder="e.g. 30"
                            className="w-full bg-white border border-slate-300 rounded-lg pl-3 pr-16 py-2 text-sm font-bold text-slate-900 outline-none focus:ring-2 focus:ring-blue-500 font-mono shadow-xs"
                          />
                          <span className="absolute right-2.5 top-1/2 -translate-y-1/2 text-xs font-bold text-slate-500 bg-slate-100 px-2 py-0.5 rounded border border-slate-200 pointer-events-none">
                            Days
                          </span>
                        </div>
                      </div>

                      <div>
                        <label className="block text-xs font-bold text-slate-700 uppercase mb-1">
                          Calculated Due Date (Pay By)
                        </label>
                        <input
                          type="date"
                          value={newInvoiceData.dueDate}
                          onChange={(e) => setNewInvoiceData({ ...newInvoiceData, dueDate: e.target.value })}
                          className="w-full bg-blue-50 border border-blue-300 rounded-lg px-3 py-2 text-sm font-bold text-blue-900 outline-none"
                          required
                        />
                      </div>
                    </div>

                    {/* GRN Image Upload */}
                    <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-2">
                      <label className="block text-xs font-bold text-slate-700 uppercase flex items-center gap-1.5">
                        <Upload className="w-4 h-4 text-blue-600" />
                        Upload GRN Image (Optional)
                      </label>
                      <input
                        type="file"
                        accept="image/*"
                        onChange={(e) => {
                          const file = e.target.files?.[0];
                          if (!file) return;
                          const reader = new FileReader();
                          reader.onload = () => {
                            const rawDataUrl = reader.result;
                            const img = new window.Image();
                            img.onload = () => {
                              try {
                                const maxW = 900;
                                const scale = img.width > maxW ? maxW / img.width : 1;
                                const canvas = document.createElement('canvas');
                                canvas.width = Math.round(img.width * scale);
                                canvas.height = Math.round(img.height * scale);
                                const ctx = canvas.getContext('2d');
                                ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
                                const compressed = canvas.toDataURL('image/jpeg', 0.75);
                                setNewInvoiceData(prev => ({ ...prev, grnImage: compressed }));
                              } catch {
                                setNewInvoiceData(prev => ({ ...prev, grnImage: rawDataUrl }));
                              }
                            };
                            img.onerror = () => {
                              setNewInvoiceData(prev => ({ ...prev, grnImage: rawDataUrl }));
                            };
                            img.src = rawDataUrl;
                          };
                          reader.readAsDataURL(file);
                        }}
                        className="w-full bg-white border border-dashed border-slate-300 rounded-lg px-3 py-2 text-xs text-slate-700 file:mr-3 file:py-1 file:px-3 file:rounded file:border-0 file:text-xs file:font-bold file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100 cursor-pointer"
                      />
                      {newInvoiceData.grnImage && (
                        <div className="mt-2 border border-slate-200 rounded-lg bg-white p-2 flex items-center gap-3">
                          <img
                            src={newInvoiceData.grnImage}
                            alt="GRN Preview"
                            className="h-20 w-28 object-cover rounded border border-slate-200"
                          />
                          <div className="flex-1 text-xs text-slate-600">
                            <p className="font-bold text-slate-800">GRN image attached</p>
                            <button
                              type="button"
                              onClick={() => setNewInvoiceData(prev => ({ ...prev, grnImage: '' }))}
                              className="mt-1 text-rose-600 font-bold hover:underline cursor-pointer"
                            >
                              Remove GRN Image
                            </button>
                          </div>
                        </div>
                      )}
                    </div>

                    <div className="pt-2 flex items-center gap-3">
                      <button
                        type="submit"
                        className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold py-2.5 px-6 rounded-lg text-sm shadow transition flex items-center gap-2 cursor-pointer"
                      >
                        <Save className="w-4 h-4" />
                        {isEditingInvoice ? 'Update Supplier Invoice' : 'Save Supplier Invoice & Schedule Due Date'}
                      </button>

                      {isEditingInvoice && (
                        <button
                          type="button"
                          onClick={() => {
                            setIsEditingInvoice(false);
                            setEditingInvoiceId(null);
                            setNewInvoiceData({
                              supplierName: '',
                              invoiceNo: '',
                              poGrnNo: '',
                              receivedDate: new Date().toISOString().split('T')[0],
                              invoiceDate: new Date().toISOString().split('T')[0],
                              creditDays: 30,
                              dueDate: '',
                              invoiceAmount: '',
                              items: [{ description: '', quantity: 1, unitPrice: 0, total: 0 }],
                              grnImage: '',
                              notes: ''
                            });
                          }}
                          className="bg-slate-200 hover:bg-slate-300 text-slate-700 font-bold py-2.5 px-4 rounded-lg text-sm transition cursor-pointer"
                        >
                          Cancel
                        </button>
                      )}
                    </div>
                  </form>
                </div>
              )}

              {/* =========================================================================
                  SUB-VIEW 3: SUPPLIER PAYMENT TRACKER & DUE DATE/OVERDUE MONITOR
                  ========================================================================= */}
              {supplierSubTab === 'tracker' && (
                <div className="p-5 space-y-4">
                  {/* Overdue Warning Alert Box if any invoices are past due */}
                  {supplierMetrics.overdueCount > 0 && (
                    <div className="bg-gradient-to-r from-rose-500 via-rose-600 to-rose-700 text-white p-4 rounded-xl shadow-md flex items-center justify-between gap-4">
                      <div className="flex items-center gap-3">
                        <div className="bg-white/20 p-2 rounded-lg">
                          <AlertTriangle className="w-6 h-6 text-white" />
                        </div>
                        <div>
                          <h3 className="font-extrabold text-sm">Attention Required: Overdue Supplier Payments</h3>
                          <p className="text-xs text-rose-100">
                            You have {supplierMetrics.overdueCount} supplier invoices that have passed their payment due date (Total: LKR {supplierMetrics.overdueAmount.toLocaleString()}).
                          </p>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => setSupplierFilterStatus('OVERDUE')}
                        className="bg-white text-rose-700 hover:bg-rose-50 text-xs font-bold px-3.5 py-2 rounded-lg shadow-sm whitespace-nowrap transition cursor-pointer"
                      >
                        Filter Overdue Invoices
                      </button>
                    </div>
                  )}

                  {/* Search and Status Filters */}
                  <div className="flex flex-col sm:flex-row items-center justify-between gap-3">
                    <div className="flex items-center gap-2 w-full sm:w-auto">
                      <span className="text-xs font-bold text-slate-600 uppercase">Filter Status:</span>
                      <div className="flex bg-slate-100 p-1 rounded-lg border border-slate-200 text-xs">
                        {['ALL', 'OVERDUE', 'ONGOING', 'PAID'].map(st => (
                          <button
                            key={st}
                            onClick={() => setSupplierFilterStatus(st)}
                            className={`px-3 py-1 font-bold rounded-md transition cursor-pointer ${supplierFilterStatus === st
                              ? st === 'OVERDUE'
                                ? 'bg-rose-600 text-white shadow-xs'
                                : st === 'ONGOING'
                                  ? 'bg-teal-600 text-white shadow-xs'
                                  : 'bg-slate-900 text-white shadow-xs'
                              : 'text-slate-600 hover:text-slate-900'
                              }`}
                          >
                            {st}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="relative w-full sm:w-72">
                      <input
                        type="text"
                        value={supplierSearchQuery}
                        onChange={(e) => setSupplierSearchQuery(e.target.value)}
                        placeholder="Search supplier, invoice no, GRN..."
                        className="w-full bg-slate-50 border border-slate-300 rounded-lg pl-8 pr-3 py-1.5 text-xs text-slate-800 outline-none focus:ring-1 focus:ring-blue-500"
                      />
                      <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-2.5" />
                    </div>
                  </div>

                  {/* Excel Style Data Grid Matching Image 1 with Edit & Delete */}
                  <div className="overflow-x-auto border border-slate-200 rounded-lg">
                    <table className="w-full text-left text-xs border-collapse">
                      <thead>
                        <tr className="bg-slate-900 text-white font-mono text-[11px] uppercase tracking-wider">
                          <th className="py-2.5 px-3">Invoice_ID</th>
                          <th className="py-2.5 px-3">Supplier_Name</th>
                          <th className="py-2.5 px-3">Invoice_No</th>
                          <th className="py-2.5 px-3">PO/GRN_No</th>
                          <th className="py-2.5 px-3">Received_Date</th>
                          <th className="py-2.5 px-3">Invoice_Date</th>
                          <th className="py-2.5 px-3 text-right">Invoice_Amount</th>
                          <th className="py-2.5 px-3 text-center">Credit_Days</th>
                          <th className="py-2.5 px-3">Due_Date</th>
                          <th className="py-2.5 px-3 text-right">Amount_Paid</th>
                          <th className="py-2.5 px-3 text-right">Balance</th>
                          <th className="py-2.5 px-3 text-center">Status</th>
                          <th className="py-2.5 px-3 text-center">Days Due/Overdue</th>
                          <th className="py-2.5 px-3 text-center">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-200 bg-white">
                        {filteredSupplierInvoices.length === 0 ? (
                          <tr>
                            <td colSpan="14" className="py-8 text-center text-slate-400">
                              No supplier invoice records found matching your filters.
                            </td>
                          </tr>
                        ) : (
                          filteredSupplierInvoices.map((inv) => {
                            const isOverdue = inv.status === 'OVERDUE';
                            const isPaid = inv.status === 'PAID';

                            return (
                              <tr
                                key={inv.id || inv._id || inv.invoiceId}
                                className={`transition-colors ${isOverdue
                                  ? 'bg-rose-50/60 hover:bg-rose-100/50'
                                  : isPaid
                                    ? 'bg-emerald-50/30 hover:bg-emerald-50/60'
                                    : 'hover:bg-slate-50'
                                  }`}
                              >
                                <td className="py-2 px-3 font-mono font-bold text-slate-700">{inv.invoiceId}</td>
                                <td className="py-2 px-3 font-bold text-slate-900">{inv.supplierName}</td>
                                <td className="py-2 px-3 font-mono font-semibold text-slate-700">{inv.invoiceNo}</td>
                                <td className="py-2 px-3 font-mono text-slate-600">
                                  <div className="flex items-center gap-1.5">
                                    <span>{inv.poGrnNo || '-'}</span>
                                    {inv.grnImage && (
                                      <button
                                        type="button"
                                        onClick={() => setViewPhotoModal({
                                          title: `GRN Image — ${inv.supplierName} (Inv #${inv.invoiceNo})`,
                                          photo: inv.grnImage
                                        })}
                                        className="bg-blue-50 hover:bg-blue-100 text-blue-700 font-bold px-1.5 py-0.5 rounded text-[10px] inline-flex items-center gap-1 cursor-pointer"
                                        title="View Uploaded GRN Image"
                                      >
                                        <ImageIcon className="w-3 h-3" />
                                        GRN
                                      </button>
                                    )}
                                  </div>
                                </td>
                                <td className="py-2 px-3 font-mono text-slate-600">{inv.receivedDate}</td>
                                <td className="py-2 px-3 font-mono text-slate-600">{inv.invoiceDate}</td>
                                <td className="py-2 px-3 text-right font-mono font-bold text-slate-900">
                                  {Number(inv.invoiceAmount).toLocaleString(undefined, { minimumFractionDigits: 2 })}
                                </td>
                                <td className="py-2 px-3 text-center font-mono font-semibold text-slate-700">
                                  {inv.creditDays}
                                </td>
                                <td className="py-2 px-3 font-mono font-bold text-slate-800">
                                  <span className={isOverdue ? 'text-rose-700 font-extrabold underline' : ''}>
                                    {inv.dueDate}
                                  </span>
                                </td>
                                <td className="py-2 px-3 text-right font-mono text-slate-700">
                                  {Number(inv.amountPaid || 0).toLocaleString(undefined, { minimumFractionDigits: 2 })}
                                </td>
                                <td className="py-2 px-3 text-right font-mono font-bold text-slate-900">
                                  <span className={isOverdue ? 'text-rose-700 font-extrabold' : ''}>
                                    {Number(inv.balance || 0).toLocaleString(undefined, { minimumFractionDigits: 2 })}
                                  </span>
                                </td>
                                <td className="py-2 px-3 text-center">
                                  <span
                                    className={`inline-block text-[10px] font-extrabold px-2 py-0.5 rounded uppercase tracking-wider ${isOverdue
                                      ? 'bg-rose-600 text-white shadow-2xs'
                                      : isPaid
                                        ? 'bg-emerald-600 text-white shadow-2xs'
                                        : 'bg-teal-600 text-white shadow-2xs'
                                      }`}
                                  >
                                    {inv.status}
                                  </span>
                                </td>
                                <td className="py-2 px-3 text-center font-mono">
                                  {isPaid ? (
                                    <span className="text-emerald-700 font-bold">Settled</span>
                                  ) : isOverdue ? (
                                    <span className="text-rose-700 font-extrabold bg-rose-100 px-2 py-0.5 rounded">
                                      {inv.daysOverdue} Days Overdue
                                    </span>
                                  ) : (
                                    <span className="text-teal-700 font-bold bg-teal-50 px-2 py-0.5 rounded">
                                      {inv.daysToDue} Days Left
                                    </span>
                                  )}
                                </td>
                                <td className="py-2 px-3 text-center">
                                  <div className="flex items-center justify-center gap-1.5">
                                    {inv.balance > 0 ? (
                                      <button
                                        type="button"
                                        onClick={() => handleOpenPaymentModal(inv)}
                                        className="bg-blue-600 hover:bg-blue-700 text-white text-[10px] font-bold px-2 py-1 rounded shadow-2xs flex items-center gap-1 transition cursor-pointer"
                                        title="Record Payment"
                                      >
                                        <CreditCard className="w-3 h-3" />
                                        Pay
                                      </button>
                                    ) : (
                                      <span className="text-slate-400 text-[11px] font-semibold flex items-center gap-0.5">
                                        <Check className="w-3.5 h-3.5 text-emerald-600" />
                                        Paid
                                      </span>
                                    )}

                                    <button
                                      type="button"
                                      onClick={() => handleEditSupplierInvoice(inv)}
                                      className="bg-slate-100 hover:bg-slate-200 text-slate-700 p-1 rounded transition cursor-pointer"
                                      title="Edit Invoice"
                                    >
                                      <Edit3 className="w-3.5 h-3.5" />
                                    </button>

                                    <button
                                      type="button"
                                      onClick={() => handleDeleteSupplierInvoice(inv.id || inv._id || inv.invoiceId, inv.invoiceNo)}
                                      className="bg-rose-50 hover:bg-rose-100 text-rose-600 p-1 rounded transition cursor-pointer"
                                      title="Delete Invoice"
                                    >
                                      <Trash2 className="w-3.5 h-3.5" />
                                    </button>
                                  </div>
                                </td>
                              </tr>
                            );
                          })
                        )}
                      </tbody>
                    </table>
                  </div>

                  <div className="flex items-center justify-between text-xs text-slate-500 pt-1">
                    <span>Showing {filteredSupplierInvoices.length} invoices</span>
                    <span className="text-[11px]">Due dates calculated automatically based on invoice date + supplier credit days</span>
                  </div>
                </div>
              )}

              {/* =========================================================================
                  SUB-VIEW 4: PAYMENTS HISTORY & CHEQUE REGISTER (MATCHES IMAGE 3 & 4)
                  ========================================================================= */}
              {supplierSubTab === 'payments' && (
                <div className="p-5 space-y-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
                        <CreditCard className="w-5 h-5 text-blue-600" />
                        Supplier Payments & Cheque Register
                      </h3>
                    </div>
                  </div>

                  <div className="overflow-x-auto border border-slate-200 rounded-lg">
                    <table className="w-full text-left text-xs border-collapse">
                      <thead>
                        <tr className="bg-slate-900 text-white font-mono text-[11px] uppercase tracking-wider">
                          <th className="py-2.5 px-3">Payment_ID</th>
                          <th className="py-2.5 px-3">Invoice_ID</th>
                          <th className="py-2.5 px-3">Supplier_Name</th>
                          <th className="py-2.5 px-3">Payment_Date</th>
                          <th className="py-2.5 px-3 text-right">Amount (LKR)</th>
                          <th className="py-2.5 px-3 text-center">Method</th>
                          <th className="py-2.5 px-3">Cheque_No</th>
                          <th className="py-2.5 px-3">Cheque_Issue_Date</th>
                          <th className="py-2.5 px-3 text-center">Cheque_Status</th>
                          <th className="py-2.5 px-3">Cleared_Date</th>
                          <th className="py-2.5 px-3">Bank_Account</th>
                          <th className="py-2.5 px-3 text-center">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-200 bg-white font-mono">
                        {allRecordedPayments.length === 0 ? (
                          <tr>
                            <td colSpan="12" className="py-8 text-center text-slate-400 font-sans">
                              No payments recorded yet. Click "Pay" on any invoice in the tracker to log a payment.
                            </td>
                          </tr>
                        ) : (
                          allRecordedPayments.map((p, pIdx) => (
                            <tr key={pIdx} className="hover:bg-slate-50">
                              <td className="py-2 px-3 font-bold text-blue-700">{p.paymentId || `P${pIdx + 1}`}</td>
                              <td className="py-2 px-3 font-semibold text-slate-700">{p.invoiceId}</td>
                              <td className="py-2 px-3 font-sans font-bold text-slate-900">{p.supplierName}</td>
                              <td className="py-2 px-3 text-slate-700">{p.paymentDate}</td>
                              <td className="py-2 px-3 text-right font-bold text-slate-900">
                                {Number(p.amount).toLocaleString(undefined, { minimumFractionDigits: 2 })}
                              </td>
                              <td className="py-2 px-3 text-center font-sans">
                                <span className="bg-slate-100 text-slate-800 text-[10px] font-bold px-2 py-0.5 rounded border border-slate-300">
                                  {p.method}
                                </span>
                              </td>
                              <td className="py-2 px-3 font-semibold text-slate-800">{p.chequeNo || '-'}</td>
                              <td className="py-2 px-3 text-slate-600">{p.chequeIssueDate || '-'}</td>
                              <td className="py-2 px-3 text-center font-sans">
                                <span className={`text-[10px] font-bold px-2 py-0.5 rounded ${p.chequeStatus === 'Cleared'
                                  ? 'bg-emerald-100 text-emerald-800'
                                  : 'bg-amber-100 text-amber-800'
                                  }`}>
                                  {p.chequeStatus || 'Issued'}
                                </span>
                              </td>
                              <td className="py-2 px-3 text-slate-700">{p.clearedDate || '-'}</td>
                              <td className="py-2 px-3 font-sans text-slate-600">{p.bankAccount || 'Main Account'}</td>
                              <td className="py-2 px-3 text-center font-sans">
                                <div className="flex items-center justify-center gap-1.5">
                                  {p.method === 'Cheque' && (
                                    <button
                                      type="button"
                                      onClick={() => handleUpdatePaymentStatus(p.invoiceDbId, p.paymentId, p.chequeStatus === 'Cleared' ? 'Issued' : 'Cleared')}
                                      className="bg-slate-100 hover:bg-slate-200 text-slate-700 text-[10px] font-bold px-2 py-0.5 rounded transition cursor-pointer"
                                      title={p.chequeStatus === 'Cleared' ? 'Revert to Issued' : 'Mark Cheque as Cleared'}
                                    >
                                      {p.chequeStatus === 'Cleared' ? 'Mark Issued' : 'Mark Cleared'}
                                    </button>
                                  )}

                                  <button
                                    type="button"
                                    onClick={() => handleDeletePayment(p.invoiceDbId, p.paymentId)}
                                    className="text-slate-400 hover:text-rose-600 p-1 transition cursor-pointer"
                                    title="Delete Payment (Restores Invoice Balance)"
                                  >
                                    <Trash2 className="w-3.5 h-3.5" />
                                  </button>
                                </div>
                              </td>
                            </tr>
                          ))
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {/* =========================================================================
                  SUB-VIEW 6: SUPPLIER ITEM RETURNS (OLD / DAMAGED STOCK RETURN & EXPENSE ADJUSTMENT)
                  ========================================================================= */}
              {supplierSubTab === 'returns' && (() => {
                const vehicleItemReturns = allServices.flatMap((srv) =>
                  (Array.isArray(srv.returnedParts) ? srv.returnedParts : []).map((ret, rIdx) => ({
                    ...ret,
                    _key: `${srv._id || srv.id || srv.invoiceNo}-${rIdx}`,
                    _serviceRecord: srv,
                    _returnIndex: rIdx,
                    vehicleNo: srv.vehicleNo,
                    invoiceNo: srv.invoiceNo || srv.serviceNo || '-',
                    csName: srv.csName || 'Customer',
                    serviceType: srv.serviceType || 'Service',
                  }))
                );
                const totalVehicleRefunds = vehicleItemReturns.reduce(
                  (sum, r) => sum + (Number(r.refundAmount) || 0),
                  0
                );

                return (
                  <div className="p-4 sm:p-6 space-y-5">
                    {/* 2 Sub-Tabs under Returns: Supplier Item Returns & Vehicle Item Returns */}
                    <div className="flex flex-wrap items-center gap-2 border-b border-slate-200 pb-3">
                      <button
                        type="button"
                        onClick={() => setReturnsSubTab('supplier')}
                        className={`px-4 py-2 rounded-lg text-xs font-bold flex items-center gap-2 transition cursor-pointer ${returnsSubTab === 'supplier'
                          ? 'bg-amber-600 text-white shadow-xs'
                          : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                          }`}
                      >
                        <RotateCcw className="w-3.5 h-3.5" />
                        Supplier Item Returns ({supplierReturns.length})
                      </button>
                      <button
                        type="button"
                        onClick={() => setReturnsSubTab('vehicle')}
                        className={`px-4 py-2 rounded-lg text-xs font-bold flex items-center gap-2 transition cursor-pointer ${returnsSubTab === 'vehicle'
                          ? 'bg-blue-600 text-white shadow-xs'
                          : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                          }`}
                      >
                        <Car className="w-3.5 h-3.5" />
                        Vehicle Item Returns ({vehicleItemReturns.length})
                      </button>
                    </div>

                    {/* Tab 1: Supplier Item Returns (Old / Damaged Stock) */}
                    {returnsSubTab === 'supplier' && (
                      <div className="space-y-4">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <h3 className="font-bold text-base text-slate-900 flex items-center gap-2">
                            <RotateCcw className="w-5 h-5 text-amber-600" />
                            Supplier Item Returns (Old / Damaged Stock)
                          </h3>
                          <span className="text-xs font-mono font-bold text-amber-800 bg-amber-50 border border-amber-200 px-3 py-1 rounded-lg">
                            Total Returned Credit: LKR {supplierReturns.reduce((s, r) => s + (Number(r.refundAmount) || 0), 0).toLocaleString()}
                          </span>
                        </div>

                        <div className="overflow-x-auto border border-slate-200 rounded-lg">
                          <table className="w-full text-left text-xs border-collapse min-w-[750px]">
                            <thead>
                              <tr className="bg-slate-900 text-white font-mono text-[11px] uppercase tracking-wider">
                                <th className="py-2.5 px-3">Date &amp; Time</th>
                                <th className="py-2.5 px-3">Return No</th>
                                <th className="py-2.5 px-3">Supplier</th>
                                <th className="py-2.5 px-3">Item</th>
                                <th className="py-2.5 px-3 text-center">Returned Qty</th>
                                <th className="py-2.5 px-3">Reason</th>
                                <th className="py-2.5 px-3">Note</th>
                                <th className="py-2.5 px-3">Adjustment</th>
                                <th className="py-2.5 px-3 text-right">Credit (LKR)</th>
                                <th className="py-2.5 px-3 text-center">Image</th>
                                <th className="py-2.5 px-3 text-center">Action</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-200 bg-white">
                              {supplierReturns.length === 0 ? (
                                <tr>
                                  <td colSpan="11" className="py-8 text-center text-slate-400">
                                    No supplier item returns recorded yet. Click &quot;Return&quot; on any item in the Supplier Items catalog.
                                  </td>
                                </tr>
                              ) : (
                                supplierReturns.map((ret) => (
                                  <tr key={ret.id || ret._id || ret.returnNo} className="hover:bg-slate-50">
                                    <td className="py-2.5 px-3 font-mono text-slate-600">
                                      {ret.returnDate} {ret.returnTime || ''}
                                    </td>
                                    <td className="py-2.5 px-3 font-mono font-bold text-amber-700">{ret.returnNo}</td>
                                    <td className="py-2.5 px-3 font-semibold text-slate-800">{ret.supplierName}</td>
                                    <td className="py-2.5 px-3">
                                      <span className="font-bold text-slate-900">{ret.description}</span>
                                      {ret.itemCode && <span className="ml-1.5 font-mono text-[10px] text-blue-700">({ret.itemCode})</span>}
                                    </td>
                                    <td className="py-2.5 px-3 text-center font-mono font-bold text-slate-800">
                                      {ret.returnQty} {ret.stockUnit || ''}
                                    </td>
                                    <td className="py-2.5 px-3 text-slate-600">{ret.reason}</td>
                                    <td className="py-2.5 px-3 text-slate-600 max-w-[180px]">{ret.notes || '-'}</td>
                                    <td className="py-2.5 px-3">
                                      <span className="bg-amber-50 text-amber-800 border border-amber-200 px-2 py-0.5 rounded text-[10px] font-bold">
                                        {ret.refundMethod}
                                      </span>
                                    </td>
                                    <td className="py-2.5 px-3 text-right font-mono font-bold text-emerald-700">
                                      LKR {Number(ret.refundAmount || 0).toLocaleString(undefined, { minimumFractionDigits: 2 })}
                                    </td>
                                    <td className="py-2.5 px-3 text-center">
                                      <button
                                        type="button"
                                        onClick={() => setReturnImageModal({
                                          record: ret,
                                          image: ret.returnImage || '',
                                          saving: false
                                        })}
                                        className={`px-2 py-1 rounded text-[10px] font-bold inline-flex items-center gap-1 cursor-pointer transition ${ret.returnImage
                                          ? 'bg-blue-50 hover:bg-blue-100 text-blue-700 border border-blue-200'
                                          : 'bg-slate-100 hover:bg-slate-200 text-slate-600'
                                          }`}
                                        title={ret.returnImage ? 'View, Edit or Delete Return Image' : 'Upload Return Image'}
                                      >
                                        <ImageIcon className="w-3 h-3" />
                                        {ret.returnImage ? 'View / Edit' : '+ Image'}
                                      </button>
                                    </td>
                                    <td className="py-2.5 px-3 text-center">
                                      <button
                                        type="button"
                                        onClick={() => handleDeleteSupplierReturn(ret.id || ret._id)}
                                        className="text-slate-400 hover:text-rose-600 p-1 cursor-pointer"
                                        title="Delete Return Record"
                                      >
                                        <Trash2 className="w-3.5 h-3.5" />
                                      </button>
                                    </td>
                                  </tr>
                                ))
                              )}
                            </tbody>
                          </table>
                        </div>
                      </div>
                    )}

                    {/* Tab 2: Vehicle Item Returns (Customer Service Returns) */}
                    {returnsSubTab === 'vehicle' && (
                      <div className="space-y-4">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <h3 className="font-bold text-base text-slate-900 flex items-center gap-2">
                            <Car className="w-5 h-5 text-blue-600" />
                            Vehicle Item Returns (Customer Service Returns)
                          </h3>
                          <span className="text-xs font-mono font-bold text-blue-800 bg-blue-50 border border-blue-200 px-3 py-1 rounded-lg">
                            Total Vehicle Item Refunds: LKR {totalVehicleRefunds.toLocaleString()}
                          </span>
                        </div>

                        <div className="overflow-x-auto border border-slate-200 rounded-lg">
                          <table className="w-full text-left text-xs border-collapse min-w-[750px]">
                            <thead>
                              <tr className="bg-blue-950 text-white font-mono text-[11px] uppercase tracking-wider">
                                <th className="py-2.5 px-3">Return Date</th>
                                <th className="py-2.5 px-3">Bill / Invoice</th>
                                <th className="py-2.5 px-3">Vehicle &amp; Customer</th>
                                <th className="py-2.5 px-3">Returned Part / Item</th>
                                <th className="py-2.5 px-3 text-center">Returned Qty</th>
                                <th className="py-2.5 px-3">Reason</th>
                                <th className="py-2.5 px-3">Note</th>
                                <th className="py-2.5 px-3 text-right">Refund (LKR)</th>
                                <th className="py-2.5 px-3 text-center">Image</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-200 bg-white">
                              {vehicleItemReturns.length === 0 ? (
                                <tr>
                                  <td colSpan="9" className="py-8 text-center text-slate-400">
                                    No vehicle item returns recorded yet. Click &quot;Return Item&quot; on any part in Vehicle History.
                                  </td>
                                </tr>
                              ) : (
                                vehicleItemReturns.map((ret) => (
                                  <tr key={ret._key} className="hover:bg-blue-50/40">
                                    <td className="py-2.5 px-3 font-mono text-slate-600">{ret.returnDate || '-'}</td>
                                    <td className="py-2.5 px-3 font-mono font-bold text-blue-700">{ret.invoiceNo}</td>
                                    <td className="py-2.5 px-3">
                                      <span className="font-mono font-bold text-slate-900">{ret.vehicleNo}</span>
                                      <div className="text-[11px] text-slate-500">{ret.csName}</div>
                                    </td>
                                    <td className="py-2.5 px-3">
                                      <span className="font-bold text-slate-900">{ret.name || ret.description}</span>
                                      {ret.itemCode && <span className="ml-1.5 font-mono text-[10px] text-blue-700">({ret.itemCode})</span>}
                                    </td>
                                    <td className="py-2.5 px-3 text-center font-mono font-bold text-slate-800">
                                      {ret.returnQty}
                                    </td>
                                    <td className="py-2.5 px-3 font-semibold text-slate-800">
                                      {ret.reason}
                                    </td>
                                    <td className="py-2.5 px-3 text-slate-600 max-w-[200px]">
                                      {ret.notes || '-'}
                                    </td>
                                    <td className="py-2.5 px-3 text-right font-mono font-bold text-rose-700">
                                      LKR {Number(ret.refundAmount || 0).toLocaleString(undefined, { minimumFractionDigits: 2 })}
                                    </td>
                                    <td className="py-2.5 px-3 text-center">
                                      <button
                                        type="button"
                                        onClick={() => setReturnImageModal({
                                          type: 'vehicle',
                                          serviceRecord: ret._serviceRecord,
                                          returnIndex: ret._returnIndex,
                                          title: `${ret.vehicleNo} (${ret.invoiceNo}) — ${ret.name || ret.description || 'Item'}`,
                                          currentImage: ret.returnImage || '',
                                          image: ret.returnImage || '',
                                          saving: false
                                        })}
                                        className={`px-2 py-1 rounded text-[10px] font-bold inline-flex items-center gap-1 cursor-pointer transition ${ret.returnImage
                                          ? 'bg-blue-50 hover:bg-blue-100 text-blue-700 border border-blue-200'
                                          : 'bg-slate-100 hover:bg-slate-200 text-slate-600'
                                          }`}
                                        title={ret.returnImage ? 'View, Edit or Delete Return Image' : 'Upload Return Image'}
                                      >
                                        <ImageIcon className="w-3 h-3" />
                                        {ret.returnImage ? 'View / Edit' : '+ Image'}
                                      </button>
                                    </td>
                                  </tr>
                                ))
                              )}
                            </tbody>
                          </table>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })()}
            </div>
          </div>
        )}

        {/* =========================================================================
            TAB: Cs/Vehicle (VEHICLE REGISTRATION, SERVICE & BILL, AND VEHICLE HISTORY)
            ========================================================================= */}
        {activeTab === 'Cs/Vehicle' && (
          <div className="space-y-6">
            {/* Sub-Navigation Bar for Vehicle Module: 3 Navigation Tabs */}
            <div className="bg-slate-900 border border-slate-800 rounded-xl p-2 flex flex-wrap items-center gap-2 shadow-sm">
              <button
                type="button"
                onClick={() => setVehicleSubTab('registration')}
                className={`px-4 py-2 rounded-lg text-xs font-bold transition flex items-center gap-2 cursor-pointer ${vehicleSubTab === 'registration'
                  ? 'bg-blue-600 text-white shadow-sm'
                  : 'bg-slate-800/80 text-slate-300 hover:text-white hover:bg-slate-800'
                  }`}
              >
                <Car className="w-4 h-4" />
                Vehicle Registration
              </button>
              <button
                type="button"
                onClick={() => {
                  setVehicleSubTab('service');
                  setServiceSubTab('add');
                }}
                className={`px-4 py-2 rounded-lg text-xs font-bold transition flex items-center gap-2 cursor-pointer ${vehicleSubTab === 'service'
                  ? 'bg-blue-600 text-white shadow-sm'
                  : 'bg-slate-800/80 text-slate-300 hover:text-white hover:bg-slate-800'
                  }`}
              >
                <FileText className="w-4 h-4" />
                Vehicle Service & Bill
              </button>
              <button
                type="button"
                onClick={() => {
                  setSelectedServiceVehicleNo('');
                  setVehicleSubTab('all_services');
                }}
                className={`px-4 py-2 rounded-lg text-xs font-bold transition flex items-center gap-2 cursor-pointer ${vehicleSubTab === 'all_services'
                  ? 'bg-emerald-600 text-white shadow-sm'
                  : 'bg-slate-800/80 text-slate-300 hover:text-white hover:bg-slate-800'
                  }`}
              >
                <Layers className="w-4 h-4" />
                Service History
                <span className="ml-1 bg-slate-700 text-white px-2 py-0.5 rounded-full text-[10px] font-bold">
                  {allServices.length}
                </span>
              </button>
            </div>

            {/* Sub-View 1: VEHICLE REGISTRATION */}
            {vehicleSubTab === 'registration' && (
              <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
                {/* Title Bar with Integrated Search & New Registration */}
                <div className="bg-slate-100 border-b border-slate-200 px-5 py-2.5 flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center space-x-2">
                    <span className="font-bold text-xs tracking-wider uppercase text-slate-700 flex items-center gap-2">
                      <FileText className="w-4 h-4 text-blue-600" />
                      Vehicle Registration
                    </span>
                    {isEditingVehicle && (
                      <span className="text-[11px] bg-blue-100 text-blue-800 font-bold px-2.5 py-0.5 rounded-full flex items-center gap-1 border border-blue-300">
                        <Edit3 className="w-3 h-3 text-blue-600" />
                        Editing: <strong className="font-mono">{vehicleForm.vehicleNo}</strong>
                      </span>
                    )}
                  </div>

                  {/* Right: Search Input, Vehicle Select Dropdown, and New Registration Button */}
                  <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
                    {/* Live Search Input */}
                    <div className="relative w-full sm:w-64">
                      <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                      <input
                        type="text"
                        value={vehicleSearchQuery}
                        onChange={(e) => setVehicleSearchQuery(e.target.value)}
                        placeholder="Type Vehicle No to search & edit..."
                        className="w-full bg-white border border-slate-300 rounded-lg pl-8 pr-7 py-1.5 text-xs text-slate-900 placeholder-slate-400 outline-none focus:ring-2 focus:ring-blue-500 font-mono uppercase shadow-2xs"
                      />
                      {vehicleSearchQuery && (
                        <button
                          type="button"
                          onClick={() => setVehicleSearchQuery('')}
                          className="text-slate-400 hover:text-slate-600 absolute right-2 top-1/2 -translate-y-1/2 cursor-pointer"
                          title="Clear search"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>

                    {/* Dropdown Selector */}
                    <select
                      value={isEditingVehicle ? (vehicleForm.vehicleNo || '') : ''}
                      onChange={(e) => {
                        const sel = vehicles.find(v => v.vehicleNo === e.target.value);
                        if (sel) {
                          handleLoadVehicleIntoForm(sel);
                          setVehicleSearchQuery('');
                        }
                      }}
                      className="bg-white border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs text-slate-800 font-semibold outline-none focus:ring-2 focus:ring-blue-500 w-full sm:w-auto sm:max-w-[210px] cursor-pointer shadow-2xs"
                    >
                      <option value="">-- Select Vehicle ({vehicles.length}) --</option>
                      {vehicles.map(v => (
                        <option key={v._id || v.id || v.vehicleNo} value={v.vehicleNo}>
                          {v.vehicleNo} ({v.csName})
                        </option>
                      ))}
                    </select>

                    {/* New Registration Button */}
                    <button
                      type="button"
                      onClick={() => {
                        handleClearVehicleForm();
                        setVehicleSearchQuery('');
                      }}
                      className="text-xs bg-blue-600 hover:bg-blue-700 text-white font-bold px-3 py-1.5 rounded-lg transition flex items-center gap-1.5 cursor-pointer shadow-xs whitespace-nowrap"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      New Registration
                    </button>
                  </div>
                </div>

                {/* Instant Search Results Chips */}
                {vehicleSearchQuery.trim() && (
                  <div className="bg-blue-50/70 border-b border-blue-200 px-5 py-2 flex flex-wrap items-center gap-2">
                    <span className="text-[10px] text-blue-900 font-bold uppercase tracking-wider">Matching Vehicles:</span>
                    {(() => {
                      const q = vehicleSearchQuery.trim().toLowerCase();
                      const matches = vehicles.filter(v =>
                        (v.vehicleNo && v.vehicleNo.toLowerCase().includes(q)) ||
                        (v.csName && v.csName.toLowerCase().includes(q)) ||
                        (v.vModel && v.vModel.toLowerCase().includes(q))
                      );
                      if (matches.length === 0) {
                        return <span className="text-xs text-slate-400 italic">No registered vehicle matching &quot;{vehicleSearchQuery}&quot;</span>;
                      }
                      return matches.slice(0, 8).map(v => (
                        <button
                          key={v._id || v.id || v.vehicleNo}
                          type="button"
                          onClick={() => {
                            handleLoadVehicleIntoForm(v);
                            setVehicleSearchQuery('');
                          }}
                          className="bg-white hover:bg-blue-600 hover:text-white border border-blue-300 text-blue-900 text-xs font-bold px-2.5 py-1 rounded-md transition flex items-center gap-1.5 shadow-2xs cursor-pointer"
                        >
                          <Car className="w-3 h-3 text-blue-500" />
                          <span className="font-mono">{v.vehicleNo}</span>
                          <span className="text-[10px] font-normal opacity-80">({v.csName})</span>
                          <Edit3 className="w-2.5 h-2.5 text-amber-500" />
                        </button>
                      ));
                    })()}
                  </div>
                )}

                {/* Form Fields */}
                <div className="p-6 bg-slate-50/50">
                  <form onSubmit={handleSaveVehicle} className="space-y-4">
                    {/* Row 1: Vehicle No Input & Edit Indicator */}
                    <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-center bg-white p-3 rounded-lg border border-slate-200 shadow-xs">
                      <label className="md:col-span-2 text-xs font-black text-slate-800 uppercase tracking-wide flex items-center gap-1.5">
                        <Car className="w-4 h-4 text-blue-600" />
                        Vehicle No *
                      </label>
                      <div className="md:col-span-6">
                        <div className="relative">
                          <input
                            type="text"
                            value={vehicleForm.vehicleNo}
                            onChange={(e) => {
                              const val = e.target.value.toUpperCase();
                              setVehicleForm({
                                ...vehicleForm,
                                vehicleNo: val,
                                editVehicleNo: val
                              });
                            }}
                            placeholder="Enter Vehicle Number (e.g. CAB-1234, WP-CAB-1234)"
                            className="w-full bg-slate-50 border-2 border-slate-300 focus:border-blue-500 rounded-lg px-3 py-2 text-sm font-black tracking-wider text-slate-900 font-mono uppercase focus:bg-white focus:ring-2 focus:ring-blue-200 outline-none transition"
                            required
                          />
                          {/* Duplicate check & quick load button */}
                          {(() => {
                            const entered = vehicleForm.vehicleNo?.trim().toUpperCase();
                            if (!entered) return null;
                            const existing = vehicles.find(v => v.vehicleNo?.toUpperCase() === entered && (v._id || v.id) !== (vehicleForm.id || vehicleForm._id));
                            if (existing) {
                              return (
                                <div className="absolute right-2 top-1/2 -translate-y-1/2 flex items-center gap-1">
                                  <span className="text-[10px] bg-amber-100 text-amber-900 border border-amber-300 px-2 py-0.5 rounded font-bold">
                                    Already Registered
                                  </span>
                                  <button
                                    type="button"
                                    onClick={() => handleLoadVehicleIntoForm(existing)}
                                    className="bg-blue-600 hover:bg-blue-700 text-white text-[10px] font-bold px-2 py-0.5 rounded transition shadow-xs cursor-pointer flex items-center gap-1"
                                  >
                                    <Edit3 className="w-2.5 h-2.5" />
                                    Edit This
                                  </button>
                                </div>
                              );
                            }
                            return null;
                          })()}
                        </div>
                      </div>

                      <div className="md:col-span-4 flex items-center gap-2">
                        {isEditingVehicle ? (
                          <div className="flex items-center gap-2 w-full">
                            <span className="text-xs bg-blue-100 text-blue-800 font-bold px-2.5 py-1.5 rounded-lg border border-blue-200 flex items-center gap-1 flex-1 truncate">
                              <Edit3 className="w-3.5 h-3.5 text-blue-600" />
                              Editing: <strong className="font-mono">{vehicleForm.vehicleNo}</strong>
                            </span>
                            <button
                              type="button"
                              onClick={() => {
                                handleClearVehicleForm();
                                setVehicleSearchQuery('');
                              }}
                              className="bg-slate-200 hover:bg-slate-300 text-slate-700 text-xs font-bold px-2.5 py-1.5 rounded-lg transition whitespace-nowrap cursor-pointer"
                            >
                              Cancel
                            </button>
                          </div>
                        ) : null}
                      </div>
                    </div>

                    {/* Row 2: Cs Name */}
                    <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-center">
                      <label className="md:col-span-2 text-xs font-bold text-slate-700 uppercase tracking-wide flex items-center gap-1.5">
                        <User className="w-4 h-4 text-slate-500" />
                        Cs Name
                      </label>
                      <div className="md:col-span-10">
                        <input
                          type="text"
                          value={vehicleForm.csName}
                          onChange={(e) => setVehicleForm({ ...vehicleForm, csName: e.target.value })}
                          placeholder="Customer Full Name"
                          className="w-full bg-white border border-slate-300 rounded px-3 py-1.5 text-sm text-slate-900 focus:ring-2 focus:ring-blue-500 outline-none"
                          required
                        />
                      </div>
                    </div>

                    {/* Row 3: Address */}
                    <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-center">
                      <label className="md:col-span-2 text-xs font-bold text-slate-700 uppercase tracking-wide flex items-center gap-1.5">
                        <MapPin className="w-4 h-4 text-slate-500" />
                        Address
                      </label>
                      <div className="md:col-span-10">
                        <input
                          type="text"
                          value={vehicleForm.address}
                          onChange={(e) => setVehicleForm({ ...vehicleForm, address: e.target.value })}
                          placeholder="Customer Street / Residential Address"
                          className="w-full bg-white border border-slate-300 rounded px-3 py-1.5 text-sm text-slate-900 focus:ring-2 focus:ring-blue-500 outline-none"
                        />
                      </div>
                    </div>

                    {/* Row 4: Mobile/Tel & Owner Email */}
                    <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-center">
                      <label className="md:col-span-2 text-xs font-bold text-slate-700 uppercase tracking-wide flex items-center gap-1.5">
                        <Phone className="w-4 h-4 text-slate-500" />
                        Mobile/Tel
                      </label>
                      <div className="md:col-span-4">
                        <input
                          type="text"
                          value={vehicleForm.mobileTel}
                          onChange={(e) => setVehicleForm({ ...vehicleForm, mobileTel: e.target.value })}
                          placeholder="Primary Mobile Number (e.g. 077-1234567)"
                          className="w-full bg-white border border-slate-300 rounded px-3 py-1.5 text-sm text-slate-900 focus:ring-2 focus:ring-blue-500 outline-none"
                        />
                      </div>
                      <label className="md:col-span-2 text-xs font-bold text-slate-700 uppercase tracking-wide flex items-center gap-1.5 md:justify-end">
                        <Mail className="w-4 h-4 text-blue-600" />
                        Owner Email
                      </label>
                      <div className="md:col-span-4">
                        <input
                          type="email"
                          value={vehicleForm.email || ''}
                          onChange={(e) => setVehicleForm({ ...vehicleForm, email: e.target.value })}
                          placeholder="owner@example.com (for 1-week service reminder)"
                          className="w-full bg-white border border-slate-300 rounded px-3 py-1.5 text-sm text-slate-900 focus:ring-2 focus:ring-blue-500 outline-none"
                        />
                      </div>
                    </div>

                    {/* Row 5: Home & Office */}
                    <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-center">
                      <label className="md:col-span-2 text-xs font-bold text-slate-700 uppercase tracking-wide">
                        Home
                      </label>
                      <div className="md:col-span-4">
                        <input
                          type="text"
                          value={vehicleForm.homeTel}
                          onChange={(e) => setVehicleForm({ ...vehicleForm, homeTel: e.target.value })}
                          placeholder="Home Telephone"
                          className="w-full bg-white border border-slate-300 rounded px-3 py-1.5 text-sm text-slate-900 focus:ring-2 focus:ring-blue-500 outline-none"
                        />
                      </div>
                      <label className="md:col-span-2 text-xs font-bold text-slate-700 uppercase tracking-wide md:text-right">
                        Office
                      </label>
                      <div className="md:col-span-4">
                        <input
                          type="text"
                          value={vehicleForm.officeTel}
                          onChange={(e) => setVehicleForm({ ...vehicleForm, officeTel: e.target.value })}
                          placeholder="Office Telephone"
                          className="w-full bg-white border border-slate-300 rounded px-3 py-1.5 text-sm text-slate-900 focus:ring-2 focus:ring-blue-500 outline-none"
                        />
                      </div>
                    </div>

                    {/* Middle Section: Two Columns */}
                    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 pt-2">
                      {/* Left Column */}
                      <div className="lg:col-span-7 space-y-3">
                        {/* City */}
                        <div className="grid grid-cols-12 gap-2 items-center">
                          <label className="col-span-12 sm:col-span-3 text-xs font-bold text-slate-700 uppercase">City</label>
                          <div className="col-span-12 sm:col-span-5">
                            <select
                              value={vehicleForm.city}
                              onChange={(e) => setVehicleForm({ ...vehicleForm, city: e.target.value })}
                              className="w-full bg-white border border-slate-300 rounded px-2.5 py-1.5 text-sm text-slate-900 focus:ring-2 focus:ring-blue-500 outline-none"
                            >
                              {cities.map(c => <option key={c} value={c}>{c}</option>)}
                            </select>
                          </div>
                          <div className="col-span-6 sm:col-span-2">
                            <button
                              type="button"
                              onClick={() => { setModalType('city'); setModalNewItem(''); }}
                              className="w-full bg-slate-200 hover:bg-slate-300 text-slate-800 text-xs font-bold py-1.5 rounded border border-slate-300 transition"
                            >
                              Update
                            </button>
                          </div>
                          <div className="col-span-6 sm:col-span-2">
                            <button
                              type="button"
                              onClick={() => {
                                if (cities.length <= 1) return showNotification('At least one city required', 'error');
                                setCities(cities.filter(c => c !== vehicleForm.city));
                                setVehicleForm({ ...vehicleForm, city: cities[0] });
                              }}
                              className="w-full bg-slate-200 hover:bg-rose-100 text-slate-700 hover:text-rose-700 text-xs font-bold py-1.5 rounded border border-slate-300 transition"
                            >
                              Delete
                            </button>
                          </div>
                        </div>

                        {/* Cs status */}
                        <div className="grid grid-cols-12 gap-2 items-center">
                          <label className="col-span-12 sm:col-span-3 text-xs font-bold text-slate-700 uppercase">Cs status</label>
                          <div className="col-span-12 sm:col-span-5">
                            <select
                              value={vehicleForm.csStatus}
                              onChange={(e) => setVehicleForm({ ...vehicleForm, csStatus: e.target.value })}
                              className="w-full bg-white border border-slate-300 rounded px-2.5 py-1.5 text-sm text-slate-900 focus:ring-2 focus:ring-blue-500 outline-none"
                            >
                              {statuses.map(s => <option key={s} value={s}>{s}</option>)}
                            </select>
                          </div>
                          <div className="col-span-6 sm:col-span-2">
                            <button
                              type="button"
                              onClick={() => { setModalType('status'); setModalNewItem(''); }}
                              className="w-full bg-slate-200 hover:bg-slate-300 text-slate-800 text-xs font-bold py-1.5 rounded border border-slate-300 transition"
                            >
                              Update
                            </button>
                          </div>
                          <div className="col-span-6 sm:col-span-2">
                            <button
                              type="button"
                              onClick={() => {
                                if (statuses.length <= 1) return showNotification('At least one status required', 'error');
                                setStatuses(statuses.filter(s => s !== vehicleForm.csStatus));
                                setVehicleForm({ ...vehicleForm, csStatus: statuses[0] });
                              }}
                              className="w-full bg-slate-200 hover:bg-rose-100 text-slate-700 hover:text-rose-700 text-xs font-bold py-1.5 rounded border border-slate-300 transition"
                            >
                              Delete
                            </button>
                          </div>
                        </div>

                        {/* V/Type */}
                        <div className="grid grid-cols-12 gap-2 items-center">
                          <label className="col-span-12 sm:col-span-3 text-xs font-bold text-slate-700 uppercase">V/Type</label>
                          <div className="col-span-12 sm:col-span-9">
                            <select
                              value={vehicleForm.vType}
                              onChange={(e) => setVehicleForm({ ...vehicleForm, vType: e.target.value })}
                              className="w-full bg-white border border-slate-300 rounded px-2.5 py-1.5 text-sm text-slate-900 focus:ring-2 focus:ring-blue-500 outline-none"
                            >
                              {types.map(t => <option key={t} value={t}>{t}</option>)}
                            </select>
                          </div>
                        </div>

                        {/* V/Model */}
                        <div className="grid grid-cols-12 gap-2 items-center">
                          <label className="col-span-12 sm:col-span-3 text-xs font-bold text-slate-700 uppercase">V/Model</label>
                          <div className="col-span-12 sm:col-span-9">
                            <input
                              type="text"
                              value={vehicleForm.vModel}
                              onChange={(e) => setVehicleForm({ ...vehicleForm, vModel: e.target.value })}
                              placeholder="e.g. Toyota Prius, Honda Vezel"
                              className="w-full bg-white border border-slate-300 rounded px-2.5 py-1.5 text-sm text-slate-900 focus:ring-2 focus:ring-blue-500 outline-none"
                            />
                          </div>
                        </div>

                        {/* Colour */}
                        <div className="grid grid-cols-12 gap-2 items-center">
                          <label className="col-span-12 sm:col-span-3 text-xs font-bold text-slate-700 uppercase">Colour</label>
                          <div className="col-span-12 sm:col-span-5">
                            <select
                              value={vehicleForm.colour}
                              onChange={(e) => setVehicleForm({ ...vehicleForm, colour: e.target.value })}
                              className="w-full bg-white border border-slate-300 rounded px-2.5 py-1.5 text-sm text-slate-900 focus:ring-2 focus:ring-blue-500 outline-none"
                            >
                              {colours.map(c => <option key={c} value={c}>{c}</option>)}
                            </select>
                          </div>
                          <div className="col-span-6 sm:col-span-2">
                            <button
                              type="button"
                              onClick={() => { setModalType('colour'); setModalNewItem(''); }}
                              className="w-full bg-slate-200 hover:bg-slate-300 text-slate-800 text-xs font-bold py-1.5 rounded border border-slate-300 transition"
                            >
                              Update
                            </button>
                          </div>
                          <div className="col-span-6 sm:col-span-2">
                            <button
                              type="button"
                              onClick={() => {
                                if (colours.length <= 1) return showNotification('At least one colour required', 'error');
                                setColours(colours.filter(c => c !== vehicleForm.colour));
                                setVehicleForm({ ...vehicleForm, colour: colours[0] });
                              }}
                              className="w-full bg-slate-200 hover:bg-rose-100 text-slate-700 hover:text-rose-700 text-xs font-bold py-1.5 rounded border border-slate-300 transition"
                            >
                              Delete
                            </button>
                          </div>
                        </div>

                        {/* Extra Tag No / Delivery */}
                        <div className="grid grid-cols-12 gap-2 items-center pt-1">
                          <label className="col-span-12 sm:col-span-3 text-xs font-bold text-slate-500 uppercase">Tag No</label>
                          <div className="col-span-12 sm:col-span-4">
                            <input
                              type="text"
                              value={vehicleForm.tagNo}
                              onChange={(e) => setVehicleForm({ ...vehicleForm, tagNo: e.target.value })}
                              placeholder="TAG-..."
                              className="w-full bg-white border border-slate-300 rounded px-2.5 py-1 text-sm text-slate-700 outline-none font-mono"
                            />
                          </div>
                          <label className="col-span-12 sm:col-span-2 text-xs font-bold text-slate-500 uppercase sm:text-right">Delivery</label>
                          <div className="col-span-12 sm:col-span-3">
                            <input
                              type="date"
                              value={vehicleForm.deliveryDate}
                              onChange={(e) => setVehicleForm({ ...vehicleForm, deliveryDate: e.target.value })}
                              className="w-full bg-white border border-slate-300 rounded px-2 py-1 text-xs text-slate-700 outline-none"
                            />
                          </div>
                        </div>
                      </div>

                      {/* Right Column: Engine, Chassis, Birthday, Action buttons */}
                      <div className="lg:col-span-5 flex flex-col justify-between space-y-3">
                        <div className="space-y-3">
                          <div className="grid grid-cols-12 gap-2 items-center">
                            <label className="col-span-12 sm:col-span-5 text-xs font-bold text-slate-700 uppercase">Engine Number</label>
                            <div className="col-span-12 sm:col-span-7">
                              <input
                                type="text"
                                value={vehicleForm.engineNo}
                                onChange={(e) => setVehicleForm({ ...vehicleForm, engineNo: e.target.value })}
                                placeholder="e.g. 2ZR-FXE-892144"
                                className="w-full bg-white border border-slate-300 rounded px-3 py-1.5 text-sm font-mono text-slate-900 focus:ring-2 focus:ring-blue-500 outline-none"
                              />
                            </div>
                          </div>

                          <div className="grid grid-cols-12 gap-2 items-center">
                            <label className="col-span-12 sm:col-span-5 text-xs font-bold text-slate-700 uppercase">Chassis Number</label>
                            <div className="col-span-12 sm:col-span-7">
                              <input
                                type="text"
                                value={vehicleForm.chassisNo}
                                onChange={(e) => setVehicleForm({ ...vehicleForm, chassisNo: e.target.value })}
                                placeholder="e.g. ZVW50-0192842"
                                className="w-full bg-white border border-slate-300 rounded px-3 py-1.5 text-sm font-mono text-slate-900 focus:ring-2 focus:ring-blue-500 outline-none"
                              />
                            </div>
                          </div>

                          <div className="grid grid-cols-12 gap-2 items-center">
                            <label className="col-span-12 sm:col-span-5 text-xs font-bold text-slate-700 uppercase flex items-center gap-1">
                              <Calendar className="w-3.5 h-3.5 text-slate-500" />
                              BirthDay
                            </label>
                            <div className="col-span-12 sm:col-span-7">
                              <input
                                type="date"
                                value={vehicleForm.birthDay}
                                onChange={(e) => setVehicleForm({ ...vehicleForm, birthDay: e.target.value })}
                                className="w-full bg-white border border-slate-300 rounded px-3 py-1.5 text-sm text-slate-900 focus:ring-2 focus:ring-blue-500 outline-none"
                              />
                            </div>
                          </div>
                        </div>

                        {/* Action buttons */}
                        <div className="pt-4 border-t border-slate-200">
                          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                            {isEditingVehicle ? (
                              <button
                                type="button"
                                onClick={handleUpdateVehicle}
                                className="bg-blue-600 hover:bg-blue-700 text-white font-bold py-2.5 px-3 rounded text-xs shadow flex items-center justify-center gap-1.5 transition cursor-pointer"
                              >
                                <Save className="w-4 h-4" />
                                Update Vehicle
                              </button>
                            ) : (
                              <button
                                type="submit"
                                className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold py-2.5 px-3 rounded text-xs shadow flex items-center justify-center gap-1.5 transition cursor-pointer"
                              >
                                <Save className="w-4 h-4" />
                                Register Vehicle
                              </button>
                            )}

                            <button
                              type="button"
                              onClick={handleUpdateVehicle}
                              disabled={!isEditingVehicle}
                              className={`font-bold py-2.5 px-3 rounded text-xs shadow flex items-center justify-center gap-1.5 transition ${isEditingVehicle ? 'bg-blue-600 hover:bg-blue-700 text-white cursor-pointer' : 'bg-slate-200 text-slate-400 cursor-not-allowed'
                                }`}
                            >
                              <Edit3 className="w-4 h-4" />
                              Update
                            </button>

                            <button
                              type="button"
                              onClick={handleDeleteVehicle}
                              disabled={!isEditingVehicle}
                              className={`font-bold py-2.5 px-3 rounded text-xs shadow flex items-center justify-center gap-1.5 transition ${isEditingVehicle ? 'bg-rose-600 hover:bg-rose-700 text-white' : 'bg-slate-200 text-slate-400 cursor-not-allowed'
                                }`}
                            >
                              <Trash2 className="w-4 h-4" />
                              Delete
                            </button>

                            <button
                              type="button"
                              onClick={handleClearVehicleForm}
                              className="bg-slate-200 hover:bg-slate-300 text-slate-700 font-bold py-2.5 px-3 rounded text-xs border border-slate-300 flex items-center justify-center gap-1.5 transition"
                            >
                              <RefreshCw className="w-4 h-4" />
                              Clear
                            </button>
                          </div>
                        </div>
                      </div>
                    </div>
                  </form>
                </div>

                {/* Bottom Search & Filter Grid */}
                <div className="bg-slate-100 border-t border-slate-200 p-4">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-xs font-bold uppercase tracking-wider text-slate-600 flex items-center gap-1.5">
                      <Car className="w-3.5 h-3.5 text-blue-600" />
                      Registered Vehicles
                    </span>
                    <button
                      type="button"
                      onClick={() => setVehicleFilters({ vehicleNumber: '', tagNumber: '', csName: '', city: '', vehicleModel: '', deliveryDate: '' })}
                      className="text-[11px] font-semibold text-slate-500 hover:text-slate-800 underline transition"
                    >
                      Clear Filters
                    </button>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-2.5">
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-600 mb-0.5">Vehicle Number</label>
                      <input
                        type="text"
                        value={vehicleFilters.vehicleNumber}
                        onChange={(e) => setVehicleFilters({ ...vehicleFilters, vehicleNumber: e.target.value })}
                        placeholder="Search..."
                        className="w-full bg-white border border-slate-300 rounded px-2 py-1 text-xs text-slate-800 outline-none focus:ring-1 focus:ring-blue-500"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-600 mb-0.5">Tag Number</label>
                      <input
                        type="text"
                        value={vehicleFilters.tagNumber}
                        onChange={(e) => setVehicleFilters({ ...vehicleFilters, tagNumber: e.target.value })}
                        placeholder="Search..."
                        className="w-full bg-white border border-slate-300 rounded px-2 py-1 text-xs text-slate-800 outline-none focus:ring-1 focus:ring-blue-500"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-600 mb-0.5">Cs Name</label>
                      <input
                        type="text"
                        value={vehicleFilters.csName}
                        onChange={(e) => setVehicleFilters({ ...vehicleFilters, csName: e.target.value })}
                        placeholder="Search..."
                        className="w-full bg-white border border-slate-300 rounded px-2 py-1 text-xs text-slate-800 outline-none focus:ring-1 focus:ring-blue-500"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-600 mb-0.5">City</label>
                      <input
                        type="text"
                        value={vehicleFilters.city}
                        onChange={(e) => setVehicleFilters({ ...vehicleFilters, city: e.target.value })}
                        placeholder="Search..."
                        className="w-full bg-white border border-slate-300 rounded px-2 py-1 text-xs text-slate-800 outline-none focus:ring-1 focus:ring-blue-500"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-600 mb-0.5">Vehicle Model</label>
                      <input
                        type="text"
                        value={vehicleFilters.vehicleModel}
                        onChange={(e) => setVehicleFilters({ ...vehicleFilters, vehicleModel: e.target.value })}
                        placeholder="Search..."
                        className="w-full bg-white border border-slate-300 rounded px-2 py-1 text-xs text-slate-800 outline-none focus:ring-1 focus:ring-blue-500"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-600 mb-0.5">Delivery Date</label>
                      <input
                        type="date"
                        value={vehicleFilters.deliveryDate}
                        onChange={(e) => setVehicleFilters({ ...vehicleFilters, deliveryDate: e.target.value })}
                        className="w-full bg-white border border-slate-300 rounded px-2 py-1 text-xs text-slate-800 outline-none focus:ring-1 focus:ring-blue-500"
                      />
                    </div>
                  </div>
                </div>

                {/* Registered Vehicles Table */}
                <div className="overflow-x-auto border-t border-slate-200">
                  <table className="w-full text-left text-xs border-collapse min-w-[700px]">
                    <thead>
                      <tr className="bg-slate-900 text-white font-mono text-[11px] uppercase tracking-wider">
                        <th className="py-2.5 px-3">Vehicle No</th>
                        <th className="py-2.5 px-3">Tag No</th>
                        <th className="py-2.5 px-3">Customer Name</th>
                        <th className="py-2.5 px-3">Address</th>
                        <th className="py-2.5 px-3">Telephone</th>
                        <th className="py-2.5 px-3">Model</th>
                        <th className="py-2.5 px-3 text-center">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200 bg-white">
                      {filteredVehicles.length === 0 ? (
                        <tr>
                          <td colSpan="7" className="py-8 text-center text-slate-400">
                            No registered vehicles match your filter.
                          </td>
                        </tr>
                      ) : (
                        filteredVehicles.map((row, idx) => {
                          const isSelected = isEditingVehicle && vehicleForm.vehicleNo === row.vehicleNo;
                          return (
                            <tr
                              key={row._id || row.id || row.vehicleNo || idx}
                              onClick={() => handleLoadVehicleIntoForm(row)}
                              className={`cursor-pointer transition ${isSelected ? 'bg-blue-50/80 ring-1 ring-inset ring-blue-300' : 'hover:bg-slate-50'}`}
                            >
                              <td className="py-2.5 px-3">
                                <span className="font-mono font-bold text-blue-700 bg-blue-50 px-2 py-0.5 rounded border border-blue-200">
                                  {row.vehicleNo}
                                </span>
                              </td>
                              <td className="py-2.5 px-3 font-mono text-slate-600">{row.tagNo || '-'}</td>
                              <td className="py-2.5 px-3 font-semibold text-slate-900">{row.csName}</td>
                              <td className="py-2.5 px-3 text-slate-600 max-w-xs truncate" title={row.address}>{row.address || '-'}</td>
                              <td className="py-2.5 px-3 text-slate-700 font-mono">{row.mobileTel || row.homeTel || '-'}</td>
                              <td className="py-2.5 px-3 text-slate-800">{row.vModel || '-'}</td>
                              <td className="py-2.5 px-3 text-center" onClick={(e) => e.stopPropagation()}>
                                <div className="flex items-center justify-center gap-1.5">
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setSelectedServiceVehicleNo(row.vehicleNo);
                                      setVehicleSubTab('service');
                                      setServiceSubTab('add');
                                      showNotification(`Service & Bill for ${row.vehicleNo}`);
                                    }}
                                    className="bg-blue-600 hover:bg-blue-700 text-white text-[11px] font-bold px-2.5 py-1 rounded flex items-center gap-1 shadow-xs transition cursor-pointer"
                                  >
                                    <Plus className="w-3 h-3" />
                                    Add Service
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setSelectedServiceVehicleNo(row.vehicleNo);
                                      setVehicleSubTab('all_services');
                                      setServiceSubTab('history');
                                      showNotification(`Showing service history for ${row.vehicleNo}`);
                                    }}
                                    className="bg-slate-700 hover:bg-slate-800 text-white text-[11px] font-bold px-2.5 py-1 rounded flex items-center gap-1 shadow-xs transition cursor-pointer"
                                  >
                                    <History className="w-3 h-3" />
                                    History
                                  </button>
                                </div>
                              </td>
                            </tr>
                          );
                        })
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* Sub-Views 2 & 3: Vehicle Service & Bill / Vehicle History */}
            {(vehicleSubTab === 'service' || (vehicleSubTab === 'all_services' && currentServiceVehicle)) && (
              <div className="space-y-6">
                {/* Top Vehicle Selector Bar with Live Search */}
                {vehicleSubTab !== 'catalog' && (
                  <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
                    <div className="w-full">
                      <div className="grid grid-cols-1 md:grid-cols-12 gap-2 items-center">
                        {/* Live Search Input by Vehicle No */}
                        <div className="md:col-span-5 relative">
                          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                          <input
                            type="text"
                            value={serviceVehicleSearchQuery}
                            onChange={(e) => setServiceVehicleSearchQuery(e.target.value)}
                            placeholder="Type Vehicle No to search..."
                            className="w-full bg-slate-50 border-2 border-blue-400 focus:border-blue-600 rounded-lg pl-9 pr-7 py-2 text-sm font-bold font-mono uppercase text-slate-900 outline-none focus:bg-white shadow-xs"
                          />
                          {serviceVehicleSearchQuery && (
                            <button
                              type="button"
                              onClick={() => setServiceVehicleSearchQuery('')}
                              className="text-slate-400 hover:text-slate-700 absolute right-2.5 top-1/2 -translate-y-1/2 cursor-pointer"
                            >
                              <X className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>

                        {/* Dropdown Selector */}
                        <div className="md:col-span-7 flex flex-wrap sm:flex-nowrap items-center gap-2">
                          <select
                            value={selectedServiceVehicleNo}
                            onChange={(e) => {
                              setSelectedServiceVehicleNo(e.target.value);
                              setServiceVehicleSearchQuery('');
                            }}
                            className="w-full bg-slate-50 border-2 border-blue-500 text-slate-900 rounded-lg px-3 py-2 text-sm font-bold outline-none shadow-xs cursor-pointer"
                          >
                            <option value="">-- Or Choose from Registered Vehicles ({vehicles.length}) --</option>
                            {vehicles.map(v => (
                              <option key={v._id || v.id || v.vehicleNo} value={v.vehicleNo}>
                                🚗 {v.vehicleNo} — {v.csName} ({v.vModel} - {v.colour})
                              </option>
                            ))}
                          </select>
                          {vehicleSubTab === 'all_services' && (
                            <button
                              type="button"
                              onClick={() => setSelectedServiceVehicleNo('')}
                              className="bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold px-3.5 py-2.5 rounded-lg flex items-center gap-1.5 shadow-xs transition cursor-pointer whitespace-nowrap shrink-0"
                            >
                              ← Back to Service History ({allServices.length})
                            </button>
                          )}
                        </div>
                      </div>

                      {/* Instant Search Results Chips */}
                      {serviceVehicleSearchQuery.trim() && (
                        <div className="mt-2.5 flex flex-wrap items-center gap-1.5 pt-2 border-t border-slate-100">
                          <span className="text-[10px] text-blue-800 font-bold uppercase tracking-wider">Matching Vehicles:</span>
                          {(() => {
                            const q = serviceVehicleSearchQuery.trim().toLowerCase();
                            const matches = vehicles.filter(v =>
                              (v.vehicleNo && v.vehicleNo.toLowerCase().includes(q)) ||
                              (v.csName && v.csName.toLowerCase().includes(q)) ||
                              (v.vModel && v.vModel.toLowerCase().includes(q))
                            );
                            if (matches.length === 0) {
                              return <span className="text-xs text-slate-400 italic">No registered vehicle found matching &quot;{serviceVehicleSearchQuery}&quot;</span>;
                            }
                            return matches.slice(0, 6).map(v => (
                              <button
                                key={v._id || v.id || v.vehicleNo}
                                type="button"
                                onClick={() => {
                                  setSelectedServiceVehicleNo(v.vehicleNo);
                                  setServiceVehicleSearchQuery('');
                                }}
                                className={`text-xs font-bold px-2.5 py-1 rounded-md transition border flex items-center gap-1 cursor-pointer shadow-xs ${selectedServiceVehicleNo === v.vehicleNo
                                  ? 'bg-blue-600 text-white border-blue-600'
                                  : 'bg-blue-50 text-blue-900 border-blue-200 hover:bg-blue-100'
                                  }`}
                              >
                                <Car className="w-3 h-3 text-blue-500" />
                                <span className="font-mono">{v.vehicleNo}</span>
                                <span className="text-[10px] font-normal opacity-75">({v.csName})</span>
                              </button>
                            ));
                          })()}
                        </div>
                      )}
                    </div>
                  </div>
                )}

                {/* Selected Vehicle Profile Summary Card (Only shown when not in Job Master) */}
                {vehicleSubTab !== 'catalog' && (
                  currentServiceVehicle ? (
                    <div className="bg-gradient-to-r from-slate-900 via-slate-800 to-slate-900 text-white p-5 rounded-xl shadow-lg border border-slate-700">
                      <div className="flex flex-wrap items-center justify-between gap-4">
                        <div className="flex items-center space-x-4">
                          <div className="bg-blue-600/30 border border-blue-500/40 p-3 rounded-xl text-blue-300">
                            <Car className="w-8 h-8" />
                          </div>
                          <div>
                            <div className="flex items-center gap-2">
                              <span className="font-mono text-2xl font-black tracking-wide text-white">
                                {currentServiceVehicle.vehicleNo}
                              </span>
                              <span className="text-xs bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 font-semibold px-2 py-0.5 rounded">
                                {currentServiceVehicle.csStatus || 'Active Customer'}
                              </span>
                            </div>
                            <p className="text-sm text-slate-300 flex items-center gap-2 mt-0.5">
                              <User className="w-3.5 h-3.5 text-slate-400" />
                              <span className="font-semibold text-white">{currentServiceVehicle.csName}</span>
                              <span>•</span>
                              <Phone className="w-3.5 h-3.5 text-slate-400" />
                              <span>{currentServiceVehicle.mobileTel || currentServiceVehicle.homeTel || 'No phone'}</span>
                            </p>
                          </div>
                        </div>

                        <div className="flex flex-wrap items-center gap-3 text-xs">
                          <div className="bg-slate-800/80 border border-slate-700 px-3 py-1.5 rounded-lg">
                            <span className="text-slate-400 block text-[10px] uppercase font-bold">Model & Type</span>
                            <span className="font-bold text-slate-100">{currentServiceVehicle.vModel} ({currentServiceVehicle.vType})</span>
                          </div>
                          <div className="bg-slate-800/80 border border-slate-700 px-3 py-1.5 rounded-lg">
                            <span className="text-slate-400 block text-[10px] uppercase font-bold">Total Previous Visits</span>
                            <span className="font-bold text-blue-400 text-sm">{serviceHistory.length} Services Recorded</span>
                          </div>
                        </div>
                      </div>
                    </div>
                  ) : (
                    <div className="bg-blue-50 border border-blue-200 rounded-xl p-8 text-center text-blue-900">
                      <Car className="w-12 h-12 text-blue-500 mx-auto mb-2 opacity-80" />
                      <h3 className="text-base font-bold">Please Select a Vehicle Above</h3>
                      <p className="text-xs text-blue-700 max-w-md mx-auto mt-1">
                        Choose a vehicle from the dropdown above to record a new service done on that day, or to inspect the entire historical maintenance record of that vehicle.
                      </p>
                    </div>
                  ))}

                {/* Sub-View A: ADD SERVICE FORM (WITH AUTO-COUNTING TOTAL SERVICE CHARGES) */}
                {currentServiceVehicle && vehicleSubTab === 'service' && (
                  <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6 space-y-6">
                    <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 pb-3">
                      <div>
                        <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
                          <Wrench className="w-5 h-5 text-blue-600" />
                          Add Service Performed for {currentServiceVehicle.vehicleNo}
                        </h2>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-mono font-semibold bg-slate-100 text-slate-700 px-2.5 py-1 rounded border border-slate-200">
                          Service Date: {serviceForm.serviceDate}
                        </span>
                      </div>
                    </div>

                    <form onSubmit={handleSaveServiceRecord} noValidate className="space-y-6">
                      {/* Service Metadata Row */}
                      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4 bg-slate-50 p-4 rounded-xl border border-slate-200">
                        <div>
                          <label className="block text-xs font-bold text-slate-700 uppercase mb-1 flex items-center gap-1">
                            <Calendar className="w-3.5 h-3.5 text-slate-500" />
                            Service Date
                          </label>
                          <input
                            type="date"
                            value={serviceForm.serviceDate}
                            onChange={(e) => setServiceForm({ ...serviceForm, serviceDate: e.target.value })}
                            className="w-full bg-white border border-slate-300 rounded px-3 py-1.5 text-sm font-semibold text-slate-900 outline-none focus:ring-2 focus:ring-blue-500"
                            required
                          />
                        </div>

                        <div>
                          <label className="block text-xs font-bold text-slate-700 uppercase mb-1 flex items-center gap-1">
                            <Clock className="w-3.5 h-3.5 text-slate-500" />
                            Service Time
                          </label>
                          <input
                            type="text"
                            value={serviceForm.serviceTime}
                            onChange={(e) => setServiceForm({ ...serviceForm, serviceTime: e.target.value })}
                            placeholder="e.g. 10:30 AM"
                            className="w-full bg-white border border-slate-300 rounded px-3 py-1.5 text-sm text-slate-900 outline-none focus:ring-2 focus:ring-blue-500"
                          />
                        </div>

                        <div>
                          <label className="block text-xs font-bold text-slate-700 uppercase mb-1 flex items-center gap-1">
                            <Gauge className="w-3.5 h-3.5 text-blue-600" />
                            Current Odometer (KM) *
                          </label>
                          <input
                            type="number"
                            value={serviceForm.meterReading}
                            onChange={(e) => {
                              const odo = e.target.value;
                              setServiceForm({
                                ...serviceForm,
                                meterReading: odo,
                                nextServiceMeter: odo ? Number(odo) + 5000 : ''
                              });
                            }}
                            placeholder="e.g. 45000"
                            className="w-full bg-white border-2 border-blue-500 rounded px-3 py-1.5 text-sm font-bold text-slate-900 outline-none"
                            required
                          />
                        </div>

                        <div className="space-y-1.5 relative">
                          <div className="grid grid-cols-1 md:grid-cols-12 gap-2">
                            {/* Search Input */}
                            <div className="md:col-span-5 relative">
                              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                              <input
                                type="text"
                                value={serviceTypeSearchQuery}
                                onFocus={() => setShowServicePickerDropdown(true)}
                                onChange={(e) => {
                                  setServiceTypeSearchQuery(e.target.value);
                                  setShowServicePickerDropdown(true);
                                }}
                                placeholder="Search service by name or code..."
                                className="w-full bg-slate-50 border-2 border-indigo-400 focus:border-indigo-600 rounded-lg pl-9 pr-7 py-2 text-sm font-bold text-slate-900 outline-none focus:bg-white shadow-xs"
                              />
                              {serviceTypeSearchQuery && (
                                <button
                                  type="button"
                                  onClick={() => setServiceTypeSearchQuery('')}
                                  className="text-slate-400 hover:text-slate-700 absolute right-2.5 top-1/2 -translate-y-1/2 cursor-pointer"
                                  title="Clear search"
                                >
                                  <X className="w-3.5 h-3.5" />
                                </button>
                              )}
                            </div>

                            {/* Dropdown Trigger Button */}
                            <div className="md:col-span-7 relative">
                              <button
                                type="button"
                                onClick={() => setShowServicePickerDropdown((prev) => !prev)}
                                className="w-full bg-white border-2 border-slate-300 hover:border-indigo-400 rounded-lg px-3 py-2 text-sm font-bold text-slate-900 outline-none focus:ring-2 focus:ring-indigo-500 cursor-pointer shadow-xs flex items-center justify-between"
                              >
                                <span className="truncate">
                                  {serviceForm.selectedServices && serviceForm.selectedServices.length > 0
                                    ? `${serviceForm.selectedServices.length} Service${serviceForm.selectedServices.length > 1 ? 's' : ''} Selected`
                                    : `-- Choose Service Type (${jobs.length} in Job Master) --`}
                                </span>
                                <ChevronDown className={`w-4 h-4 text-slate-500 transition-transform ${showServicePickerDropdown ? 'rotate-180' : ''}`} />
                              </button>
                            </div>
                          </div>

                          {/* Mini Popup Window for Choosing Services & Editing Prices */}
                          {showServicePickerDropdown && jobs.length > 0 && (
                            <div
                              className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs z-50 flex items-center justify-center p-4"
                              onClick={() => {
                                setShowServicePickerDropdown(false);
                                setServiceTypeSearchQuery('');
                                setEditingPickerJobPrices({});
                              }}
                            >
                              <div
                                className="bg-white border border-slate-200 rounded-2xl shadow-2xl w-full max-w-2xl overflow-hidden flex flex-col max-h-[85vh]"
                                onClick={(e) => e.stopPropagation()}
                              >
                                <div className="bg-slate-900 text-white px-5 py-3.5 flex items-center justify-between shrink-0">
                                  <div>
                                    <h3 className="text-sm font-bold flex items-center gap-2">
                                      <Wrench className="w-4 h-4 text-indigo-400" />
                                      Choose Service &amp; Price
                                    </h3>
                                    <p className="text-[11px] text-slate-400">
                                      Tick services to select or edit &amp; save their standard price ({jobs.length} services)
                                    </p>
                                  </div>
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setShowServicePickerDropdown(false);
                                      setServiceTypeSearchQuery('');
                                      setEditingPickerJobPrices({});
                                    }}
                                    className="text-slate-400 hover:text-white p-1 rounded-lg hover:bg-slate-800 transition cursor-pointer"
                                    title="Close"
                                  >
                                    <X className="w-4 h-4" />
                                  </button>
                                </div>

                                <div className="p-3 border-b border-slate-100 bg-slate-50 shrink-0">
                                  <div className="relative">
                                    <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                                    <input
                                      type="text"
                                      value={serviceTypeSearchQuery}
                                      onChange={(e) => setServiceTypeSearchQuery(e.target.value)}
                                      placeholder="Search service name, code, or category..."
                                      className="w-full pl-9 pr-8 py-2 bg-white border border-slate-300 rounded-lg text-xs text-slate-900 focus:ring-2 focus:ring-indigo-500 outline-none"
                                      autoFocus
                                    />
                                    {serviceTypeSearchQuery && (
                                      <button
                                        type="button"
                                        onClick={() => setServiceTypeSearchQuery('')}
                                        className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
                                      >
                                        <X className="w-3.5 h-3.5" />
                                      </button>
                                    )}
                                  </div>
                                </div>

                                <div className="p-3 overflow-y-auto space-y-2 flex-1">
                                  {(() => {
                                    const q = serviceTypeSearchQuery.trim().toLowerCase();
                                    const matches = q
                                      ? jobs.filter(j =>
                                        (j.jobName && j.jobName.toLowerCase().includes(q)) ||
                                        (j.jobCode && j.jobCode.toLowerCase().includes(q)) ||
                                        (j.category && j.category.toLowerCase().includes(q))
                                      )
                                      : jobs;
                                    if (matches.length === 0) {
                                      return (
                                        <div className="text-center py-8 text-xs text-slate-400 italic">
                                          No services match &quot;{serviceTypeSearchQuery}&quot;
                                        </div>
                                      );
                                    }
                                    return matches.map((j, idx) => {
                                      const jobId = j.id || j._id;
                                      const jobKey = jobId || j.jobCode || j.jobName || idx;
                                      const selectedEntry = (serviceForm.selectedServices || []).find(s => s.jobName === j.jobName);
                                      const isSelected = Boolean(selectedEntry);
                                      const isEditingPrice = Object.prototype.hasOwnProperty.call(editingPickerJobPrices, jobKey);
                                      const displayPrice = isSelected ? (Number(selectedEntry.laborFee) || 0) : (Number(j.standardLaborFee) || 0);
                                      const isSaving = Boolean(savingPickerJobId && savingPickerJobId === jobKey);

                                      return (
                                        <div
                                          key={`${jobKey}-${idx}`}
                                          className={`px-3 py-2.5 rounded-xl text-xs transition flex flex-wrap sm:flex-nowrap items-center justify-between gap-2 border ${isSelected
                                            ? 'bg-indigo-50 text-indigo-950 border-indigo-400'
                                            : 'bg-white hover:bg-slate-50 text-slate-800 border-slate-200'
                                            }`}
                                        >
                                          <label className="flex items-center gap-2.5 cursor-pointer flex-1 min-w-0">
                                            <input
                                              type="checkbox"
                                              checked={isSelected}
                                              onChange={() => {
                                                if (isSelected) {
                                                  handleRemoveSelectedService(j.jobName);
                                                } else {
                                                  handleServiceTypeChange(j.jobName);
                                                }
                                              }}
                                              className="w-4 h-4 accent-indigo-600 cursor-pointer shrink-0"
                                            />
                                            <div className="min-w-0">
                                              <div className="font-bold truncate">{j.jobName}</div>
                                              {(j.jobCode || j.category) && (
                                                <div className="text-[10px] text-slate-500 truncate">
                                                  {[j.jobCode, j.category].filter(Boolean).join(' • ')}
                                                </div>
                                              )}
                                            </div>
                                          </label>

                                          <div className="flex items-center gap-1.5 shrink-0">
                                            {isEditingPrice ? (
                                              <>
                                                <span className="text-[11px] font-bold text-slate-500">LKR</span>
                                                <input
                                                  type="number"
                                                  min="0"
                                                  step="any"
                                                  value={editingPickerJobPrices[jobKey]}
                                                  onChange={(e) =>
                                                    setEditingPickerJobPrices(prev => ({ ...prev, [jobKey]: e.target.value }))
                                                  }
                                                  onKeyDown={(e) => {
                                                    if (e.key === 'Enter') {
                                                      e.preventDefault();
                                                      handleSavePickerJobPrice(j, editingPickerJobPrices[jobKey]);
                                                    } else if (e.key === 'Escape') {
                                                      setEditingPickerJobPrices(prev => {
                                                        const next = { ...prev };
                                                        delete next[jobKey];
                                                        return next;
                                                      });
                                                    }
                                                  }}
                                                  className="w-24 px-2 py-1 border border-indigo-400 rounded-md text-xs font-bold text-slate-900 bg-white focus:ring-2 focus:ring-indigo-500 outline-none"
                                                />
                                                <button
                                                  type="button"
                                                  disabled={isSaving}
                                                  onClick={() => handleSavePickerJobPrice(j, editingPickerJobPrices[jobKey])}
                                                  className="bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white px-2.5 py-1 rounded-md text-[11px] font-bold flex items-center gap-1 cursor-pointer"
                                                >
                                                  <Save className="w-3 h-3" />
                                                  {isSaving ? 'Saving...' : 'Save'}
                                                </button>
                                                <button
                                                  type="button"
                                                  onClick={() =>
                                                    setEditingPickerJobPrices(prev => {
                                                      const next = { ...prev };
                                                      delete next[jobKey];
                                                      return next;
                                                    })
                                                  }
                                                  className="bg-slate-200 hover:bg-slate-300 text-slate-700 p-1 rounded-md cursor-pointer"
                                                  title="Cancel edit"
                                                >
                                                  <X className="w-3.5 h-3.5" />
                                                </button>
                                              </>
                                            ) : (
                                              <>
                                                <span className="font-mono font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2.5 py-1 rounded-md">
                                                  LKR {displayPrice.toLocaleString()}
                                                </span>
                                                <button
                                                  type="button"
                                                  onClick={() =>
                                                    setEditingPickerJobPrices(prev => ({
                                                      ...prev,
                                                      [jobKey]: String(displayPrice)
                                                    }))
                                                  }
                                                  className="bg-slate-100 hover:bg-indigo-100 text-slate-700 hover:text-indigo-700 border border-slate-200 px-2 py-1 rounded-md text-[11px] font-bold flex items-center gap-1 cursor-pointer transition"
                                                  title="Edit Service Price"
                                                >
                                                  <Edit3 className="w-3 h-3" />
                                                  Edit
                                                </button>
                                              </>
                                            )}
                                          </div>
                                        </div>
                                      );
                                    });
                                  })()}
                                </div>

                                <div className="px-5 py-3 bg-slate-50 border-t border-slate-200 flex items-center justify-between gap-3 shrink-0">
                                  <div className="text-xs font-bold text-slate-700">
                                    {(serviceForm.selectedServices || []).length} selected
                                    <span className="mx-1.5 text-slate-400">•</span>
                                    <span className="text-emerald-700">
                                      Total Labor: LKR {Number(serviceForm.laborCharges || 0).toLocaleString()}
                                    </span>
                                  </div>
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setShowServicePickerDropdown(false);
                                      setServiceTypeSearchQuery('');
                                      setEditingPickerJobPrices({});
                                    }}
                                    className="bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold px-4 py-2 rounded-lg cursor-pointer"
                                  >
                                    Done
                                  </button>
                                </div>
                              </div>
                            </div>
                          )}

                          {/* Selected Services Display (1-2 clean rows after selecting) */}
                          {(serviceForm.selectedServices?.length > 0 || serviceForm.serviceType) && (
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 pt-1">
                              {serviceForm.selectedServices && serviceForm.selectedServices.length > 0 ? (
                                serviceForm.selectedServices.map((srv, idx) => (
                                  <div
                                    key={srv.jobName}
                                    className="bg-emerald-50 text-emerald-900 border border-emerald-200 px-2.5 py-1 rounded text-[11px] font-bold flex items-center justify-between gap-2"
                                  >
                                    <span className="truncate">
                                      {idx + 1}. {srv.jobName}
                                    </span>
                                    <div className="flex items-center gap-1.5 shrink-0">
                                      <span className="font-mono text-[10px] text-emerald-700">
                                        LKR {Number(srv.laborFee || 0).toLocaleString()}
                                      </span>
                                      <button
                                        type="button"
                                        onClick={() => handleRemoveSelectedService(srv.jobName)}
                                        className="text-emerald-700 hover:text-rose-600 cursor-pointer"
                                        title="Remove service"
                                      >
                                        <X className="w-3 h-3" />
                                      </button>
                                    </div>
                                  </div>
                                ))
                              ) : (
                                <div className="bg-emerald-50 text-emerald-800 border border-emerald-200 px-2.5 py-1 rounded text-[11px] font-bold">
                                  ✓ {serviceForm.serviceType} (LKR {Number(serviceForm.laborCharges).toLocaleString()})
                                </div>
                              )}
                            </div>
                          )}
                        </div>
                      </div>

                      {/* Payment Method Selector (Matches User Excel Image 2: Cash, Card, Bank Transfer, Cheque, Credit) */}
                      <div className="bg-slate-50 p-4 rounded-xl border border-slate-200">
                        <label className="block text-xs font-bold text-slate-700 uppercase mb-2 flex items-center gap-1.5">
                          <CreditCard className="w-4 h-4 text-blue-600" />
                          Payment Method (from Daily Sale Reference):
                        </label>
                        <div className="flex flex-wrap gap-2 text-xs">
                          {['Cash', 'Card', 'Bank Transfer', 'Cheque', 'Credit (Pay Later)'].map(m => (
                            <button
                              type="button"
                              key={m}
                              onClick={() => setServiceForm({ ...serviceForm, paymentMethod: m })}
                              className={`px-3 py-1.5 rounded-lg font-bold border transition ${serviceForm.paymentMethod === m
                                ? 'bg-blue-600 text-white border-blue-600 shadow-2xs'
                                : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-100'
                                }`}
                            >
                              {m}
                            </button>
                          ))}
                        </div>
                        {isDeferredPaymentMethod(serviceForm.paymentMethod) && (
                          <p className="mt-2 text-[11px] font-semibold text-amber-700 bg-amber-50 border border-amber-200 rounded-lg px-3 py-1.5 flex items-center gap-1.5">
                            <Clock className="w-3.5 h-3.5 shrink-0" />
                            <span>
                              <strong>{serviceForm.paymentMethod}</strong> does not collect payment immediately — this service will appear under <strong>Waiting Payment</strong> until payment &amp; photo are submitted.
                            </span>
                          </p>
                        )}
                      </div>

                      {/* USED ITEMS & CONSUMABLES SECTION */}
                      <div>
                        <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                          <div>
                            <label className="text-xs font-bold uppercase tracking-wider text-slate-800 flex items-center gap-1.5">
                              <Package className="w-4 h-4 text-blue-600" />
                              Used Items & Parts Consumed During Service
                            </label>
                          </div>
                        </div>

                        {/* Quick Select Supplier Item Dropdown Bar with Supplier Filter */}
                        <div className="bg-gradient-to-r from-blue-50 via-indigo-50 to-blue-50 border border-blue-200 rounded-xl p-4 mb-3 space-y-3 shadow-2xs">
                          <div className="flex flex-wrap items-center justify-end gap-2 border-b border-blue-200/70 pb-2">
                            <div className="flex items-center gap-3">
                              <span className="text-[11px] text-blue-700 font-semibold">
                                Filter by Vendor:
                              </span>
                              <select
                                value={quickPartSupplierFilter}
                                onChange={(e) => setQuickPartSupplierFilter(e.target.value)}
                                className="bg-white border border-blue-300 rounded px-2.5 py-1 text-xs font-bold text-blue-900 outline-none focus:ring-1 focus:ring-blue-500 shadow-2xs"
                              >
                                <option value="ALL">All Suppliers ({catalogItems.length} items)</option>
                                {suppliers.map(s => (
                                  <option key={s.id || s._id} value={s.supplierName}>
                                    {s.supplierName} ({catalogItems.filter(i => i.supplierName === s.supplierName).length} items)
                                  </option>
                                ))}
                              </select>
                            </div>
                          </div>

                          <div className="flex flex-col md:flex-row items-end gap-3">
                            <div className="w-full md:flex-1">
                              <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-700 mb-1">
                                Available Parts Catalog:
                              </label>
                              <select
                                value={quickSelectedPartCode}
                                onChange={(e) => setQuickSelectedPartCode(e.target.value)}
                                className="w-full bg-white border border-blue-300 rounded-lg px-3 py-2 text-xs font-semibold text-slate-900 outline-none focus:ring-2 focus:ring-blue-500 shadow-2xs"
                              >
                                <option value="">-- Choose Item / Part supplied by vendors to add to service bill --</option>
                                {catalogItems
                                  .filter(item => quickPartSupplierFilter === 'ALL' || item.supplierName === quickPartSupplierFilter)
                                  .map((item, itemIdx) => (
                                    <option key={item.id || item._id || `${item.itemCode}-${itemIdx}`} value={item.id || item._id || item.itemCode}>
                                      {item.supplierName ? `[${item.supplierName}] ` : '[General] '}
                                      {item.description} ({item.itemCode}) — LKR {Number(item.sellingPrice || 0).toLocaleString()} (
                                      {Number(item.mlPerUnit) > 0
                                        ? `Stock: ${item.qtyOnHand || 0} ${item.stockUnit || 'Barrels'} • ${Number(item.remainingMl || (item.qtyOnHand > 0 ? item.mlPerUnit : 0)).toLocaleString()} ${item.subUnitType === 'g' ? 'g' : 'ml'} left`
                                        : `Stock: ${item.qtyOnHand || 0}`}
                                      )
                                    </option>
                                  ))}
                              </select>
                            </div>

                            {(() => {
                              const selQuick = catalogItems.find(
                                i => i.id === quickSelectedPartCode || i._id === quickSelectedPartCode || i.itemCode === quickSelectedPartCode
                              );
                              const isMlMode = Number(selQuick?.mlPerUnit) > 0;
                              const subLabel = selQuick?.subUnitType === 'g' ? 'g' : 'ml';
                              const enteredQty = Number(quickPartQty) > 0 ? Number(quickPartQty) : 0;
                              const estPrice = isMlMode
                                ? Math.round((enteredQty * ((Number(selQuick.sellingPrice) || 0) / Number(selQuick.mlPerUnit))) * 100) / 100
                                : 0;
                              return (
                                <div className="w-full md:w-36">
                                  <label className="block text-[11px] font-bold uppercase tracking-wider text-blue-900 mb-1">
                                    {isMlMode ? `Usage (${subLabel}):` : 'Quantity:'}
                                  </label>
                                  <input
                                    type="number"
                                    min="1"
                                    value={quickPartQty}
                                    onChange={(e) => setQuickPartQty(e.target.value)}
                                    className="w-full bg-white border border-blue-300 rounded-lg px-3 py-2 text-xs font-black text-slate-900 text-center outline-none focus:ring-2 focus:ring-blue-500"
                                  />
                                  {isMlMode && (
                                    <div className="text-[10px] font-semibold text-blue-700 mt-0.5 text-center leading-tight">
                                      <div>{Number(selQuick.remainingMl || (selQuick.qtyOnHand > 0 ? selQuick.mlPerUnit : 0)).toLocaleString()} {subLabel} left</div>
                                      <div className="text-emerald-700 font-bold">Est: LKR {estPrice.toLocaleString()}</div>
                                    </div>
                                  )}
                                </div>
                              );
                            })()}

                            <div className="w-full md:w-auto">
                              <button
                                type="button"
                                onClick={handleQuickAddPartToService}
                                className="w-full md:w-auto bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs px-4 py-2.5 rounded-lg transition shadow-xs flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap"
                              >
                                <Plus className="w-4 h-4" />
                                Add to Vehicle Bill
                              </button>
                            </div>
                          </div>
                        </div>

                        <div className="border border-slate-200 rounded-xl overflow-x-auto shadow-xs">
                          <table className="w-full text-xs text-left">
                            <thead className="bg-slate-100 border-b border-slate-200 text-slate-700 font-bold uppercase">
                              <tr>
                                <th className="py-2.5 px-3 w-10 text-center">#</th>
                                <th className="py-2.5 px-3">Item / Part Description & Code</th>
                                <th className="py-2.5 px-3 w-32 text-right">Unit Price (LKR)</th>
                                <th className="py-2.5 px-3 w-28 text-right">Discount (LKR)</th>
                                <th className="py-2.5 px-3 w-36 text-right">Total Price (LKR)</th>
                                <th className="py-2.5 px-3 w-10 text-center"></th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-200 bg-white">
                              {serviceForm.parts.length === 0 ? (
                                <tr>
                                  <td colSpan="6" className="py-6 text-center text-slate-400">
                                    No items added yet. Choose an item from Available Parts Catalog above and click &quot;Add to Vehicle Bill&quot;.
                                  </td>
                                </tr>
                              ) : (
                                serviceForm.parts.map((p, idx) => (
                                  <tr key={idx} className="hover:bg-slate-50/50">
                                    <td className="p-2 text-center font-mono text-slate-400">{idx + 1}</td>
                                    <td className="p-2">
                                      <div className="font-semibold text-slate-900">
                                        {p.name || '-'}
                                        {p.code ? <span className="ml-1.5 font-mono text-[11px] text-blue-700">({p.code})</span> : null}
                                      </div>
                                      {(p.isMlUsage || p.unit === 'ml' || p.unit === 'g') ? (
                                        <div className="flex items-center gap-1.5 mt-1">
                                          <span className="text-[10px] font-semibold text-blue-700">Usage:</span>
                                          <input
                                            type="number"
                                            min="1"
                                            value={p.quantity}
                                            onChange={(e) => handlePartFieldChange(idx, 'quantity', e.target.value)}
                                            className="w-20 bg-blue-50 border border-blue-200 rounded px-1.5 py-0.5 text-[11px] font-mono font-bold text-blue-900 text-right outline-none"
                                          />
                                          <span className="text-[10px] font-semibold text-blue-700">{p.unit === 'g' ? 'g' : 'ml'}</span>
                                        </div>
                                      ) : (
                                        <div className="flex items-center gap-1.5 mt-1">
                                          <span className="text-[10px] text-slate-500">Qty:</span>
                                          <input
                                            type="number"
                                            min="1"
                                            value={p.quantity}
                                            onChange={(e) => handlePartFieldChange(idx, 'quantity', e.target.value)}
                                            className="w-16 bg-slate-50 border border-slate-200 rounded px-1.5 py-0.5 text-[11px] font-mono font-bold text-slate-800 text-right outline-none"
                                          />
                                        </div>
                                      )}
                                    </td>
                                    <td className="p-2">
                                      <input
                                        type="number"
                                        step="any"
                                        value={p.unitPrice}
                                        onChange={(e) => handlePartFieldChange(idx, 'unitPrice', e.target.value)}
                                        min="0"
                                        className="w-full bg-slate-50 border border-slate-300 rounded px-2 py-1 text-xs text-right text-slate-900 outline-none font-mono"
                                      />
                                    </td>
                                    <td className="p-2">
                                      <input
                                        type="number"
                                        value={p.discount ?? 0}
                                        onChange={(e) => handlePartFieldChange(idx, 'discount', e.target.value)}
                                        min="0"
                                        placeholder="0"
                                        className="w-full bg-rose-50/50 border border-rose-200 rounded px-2 py-1 text-xs text-right text-rose-700 outline-none font-mono"
                                      />
                                    </td>
                                    <td className="p-2 text-right font-mono font-bold text-slate-800 text-sm">
                                      {(p.total || 0).toLocaleString()}
                                    </td>
                                    <td className="p-2 text-center">
                                      <button
                                        type="button"
                                        onClick={() => handleRemovePart(idx)}
                                        className="text-slate-400 hover:text-rose-600 transition p-1 cursor-pointer"
                                        title="Remove item"
                                      >
                                        <Trash2 className="w-3.5 h-3.5" />
                                      </button>
                                    </td>
                                  </tr>
                                ))
                              )}
                            </tbody>
                            <tfoot className="bg-slate-50 border-t border-slate-200">
                              <tr>
                                <td colSpan="4" className="py-2.5 px-4 font-bold text-right text-slate-700">
                                  Total Used Supplier Items Subtotal:
                                </td>
                                <td className="py-2.5 px-3 text-right font-mono font-black text-blue-700 text-sm">
                                  LKR {usedItemsSubtotal.toLocaleString()}
                                </td>
                                <td></td>
                              </tr>
                            </tfoot>
                          </table>
                        </div>
                      </div>

                      {/* TOTAL SERVICE CHARGERS COUNT & BREAKDOWN */}
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-2">
                        {/* Notes & Recommendations */}
                        <div className="space-y-3">
                          <div>
                            <label className="block text-xs font-bold text-slate-700 uppercase mb-1">
                              Technician Name / Staff Assigned
                            </label>
                            <input
                              type="text"
                              value={serviceForm.technician}
                              onChange={(e) => setServiceForm({ ...serviceForm, technician: e.target.value })}
                              placeholder="e.g. Senior Tech Ruwan"
                              className="w-full bg-white border border-slate-300 rounded px-3 py-1.5 text-xs text-slate-900 outline-none"
                            />
                          </div>

                          <div>
                            <label className="block text-xs font-bold text-slate-700 uppercase mb-1">
                              Technician Inspection Notes & Diagnostics
                            </label>
                            <textarea
                              rows="2"
                              value={serviceForm.technicianNotes}
                              onChange={(e) => setServiceForm({ ...serviceForm, technicianNotes: e.target.value })}
                              placeholder="Condition of battery, brakes, suspension, tire tread depth, etc."
                              className="w-full bg-white border border-slate-300 rounded p-2.5 text-xs text-slate-900 outline-none"
                            />
                          </div>

                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                            <div>
                              <label className="block text-xs font-bold text-slate-700 uppercase mb-1">
                                Next Recommended Date
                              </label>
                              <input
                                type="date"
                                value={serviceForm.nextServiceDate}
                                onChange={(e) => setServiceForm({ ...serviceForm, nextServiceDate: e.target.value })}
                                className="w-full bg-white border border-slate-300 rounded px-2.5 py-1.5 text-xs text-slate-800 outline-none"
                              />
                            </div>
                            <div>
                              <label className="block text-xs font-bold text-slate-700 uppercase mb-1">
                                Next Service Odometer (KM)
                              </label>
                              <input
                                type="number"
                                value={serviceForm.nextServiceMeter}
                                onChange={(e) => setServiceForm({ ...serviceForm, nextServiceMeter: e.target.value })}
                                placeholder="e.g. 50000"
                                className="w-full bg-white border border-slate-300 rounded px-2.5 py-1.5 text-xs text-slate-800 outline-none font-mono"
                              />
                            </div>
                          </div>
                        </div>

                        {/* LIVE BILLING & CALCULATION SUMMARY CARD */}
                        <div className="bg-gradient-to-br from-slate-50 to-blue-50/40 border-2 border-blue-200 rounded-xl p-5 flex flex-col justify-between space-y-4 shadow-sm">
                          <div>
                            <div className="flex items-center justify-between border-b border-blue-200/80 pb-2 mb-3">
                              <h4 className="text-xs font-black uppercase tracking-wider text-slate-800 flex items-center gap-1.5">
                                <Calculator className="w-4 h-4 text-blue-600" />
                                Total Service Charges Breakdown
                              </h4>
                              <span className="text-[11px] bg-blue-100 text-blue-800 font-bold px-2 py-0.5 rounded">
                                {serviceForm.serviceType}
                              </span>
                            </div>

                            {/* Line-by-line calculation */}
                            <div className="space-y-3 text-xs">
                              {/* Topic 1: Service (numbered 1, 2, 3...) */}
                              <div className="space-y-1.5">
                                <div className="flex items-center justify-between">
                                  <span className="font-black uppercase tracking-wider text-slate-700 text-[11px]">
                                    Service
                                  </span>
                                  <div className="flex items-center gap-2">
                                    <span className="text-[11px] text-slate-500 font-semibold">Total Service Fee:</span>
                                    <div className="w-28">
                                      <input
                                        type="number"
                                        value={serviceForm.laborCharges}
                                        onChange={(e) => setServiceForm({ ...serviceForm, laborCharges: e.target.value })}
                                        min="0"
                                        className="w-full bg-white border border-slate-300 rounded px-2 py-1 text-right text-xs font-mono font-bold text-slate-900 outline-none focus:ring-1 focus:ring-blue-500"
                                      />
                                    </div>
                                  </div>
                                </div>

                                <div className="bg-white/90 border border-slate-200 rounded-lg p-2.5 space-y-1 shadow-2xs">
                                  {serviceForm.selectedServices && serviceForm.selectedServices.length > 0 ? (
                                    serviceForm.selectedServices.map((srv, idx) => (
                                      <div key={srv.jobName} className="flex justify-between items-center text-xs text-slate-800">
                                        <span className="font-bold">
                                          {idx + 1}. {srv.jobName}
                                        </span>
                                        <span className="font-mono font-bold text-slate-900">
                                          LKR {Number(srv.laborFee || 0).toLocaleString()}
                                        </span>
                                      </div>
                                    ))
                                  ) : (
                                    <div className="flex justify-between items-center text-xs text-slate-800">
                                      <span className="font-bold">1. {serviceForm.serviceType || 'Service'}</span>
                                      <span className="font-mono font-bold text-slate-900">
                                        LKR {Number(serviceForm.laborCharges || 0).toLocaleString()}
                                      </span>
                                    </div>
                                  )}
                                </div>
                              </div>

                              {/* Topic 2: Item (numbered 1, 2, 3...) */}
                              <div className="pt-2 border-t border-slate-200 space-y-1.5">
                                <div className="flex items-center justify-between">
                                  <span className="font-black uppercase tracking-wider text-slate-700 text-[11px]">
                                    Item
                                  </span>
                                  <span className="font-mono font-black text-blue-800 text-sm">
                                    LKR {usedItemsSubtotal.toLocaleString()}
                                  </span>
                                </div>

                                {serviceForm.parts.length > 0 ? (
                                  <div className="bg-white/90 border border-slate-200 rounded-lg p-2.5 space-y-1.5 shadow-2xs">
                                    {serviceForm.parts.map((p, idx) => (
                                      <div key={idx} className="flex justify-between items-center text-xs text-slate-700">
                                        <div className="truncate max-w-[240px]">
                                          <span className="font-bold text-slate-900">{idx + 1}. {p.name || 'Custom Part'}</span>
                                          <span className="text-slate-500 font-mono text-[11px] ml-1">
                                            (Qty: {p.quantity || 1} × LKR {Number(p.unitPrice || 0).toLocaleString()})
                                          </span>
                                        </div>
                                        <span className="font-mono font-bold text-slate-900 text-xs">
                                          LKR {Number(p.total || ((p.quantity || 1) * (p.unitPrice || 0))).toLocaleString()}
                                        </span>
                                      </div>
                                    ))}
                                  </div>
                                ) : (
                                  <div className="bg-slate-50 border border-dashed border-slate-200 rounded p-2 text-center text-[11px] text-slate-400 italic">
                                    No used items or supplier parts added to this bill yet.
                                  </div>
                                )}
                              </div>

                              {/* 3. Discount */}
                              <div className="flex items-center justify-between pt-1 border-t border-slate-200">
                                <div>
                                  <span className="font-semibold text-slate-700 block">3. Less Discount (LKR):</span>
                                </div>
                                <div className="w-32">
                                  <input
                                    type="number"
                                    value={serviceForm.discount}
                                    onChange={(e) => setServiceForm({ ...serviceForm, discount: e.target.value })}
                                    min="0"
                                    className="w-full bg-white border border-slate-300 rounded px-2 py-1 text-right text-xs font-mono font-bold text-rose-600 outline-none"
                                  />
                                </div>
                              </div>

                              {/* Grand Total */}
                              <div className="border-t-2 border-blue-300 pt-3 flex justify-between items-center">
                                <div>
                                  <span className="text-sm font-black text-slate-900 uppercase block">
                                    Total Service Charges:
                                  </span>
                                </div>
                                <span className="font-mono text-2xl font-black text-blue-700">
                                  LKR {totalServiceCharges.toLocaleString()}
                                </span>
                              </div>
                            </div>
                          </div>

                          <div className="pt-2">
                            <button
                              type="submit"
                              disabled={savingService}
                              className="w-full bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 text-white font-bold py-3.5 px-4 rounded-xl text-sm shadow-md flex items-center justify-center gap-2 transition cursor-pointer"
                            >
                              <Save className="w-5 h-5" />
                              {savingService
                                ? 'Saving Service...'
                                : `Save Service & Generate Customer Bill (LKR ${totalServiceCharges.toLocaleString()})`}
                            </button>
                          </div>
                        </div>
                      </div>
                    </form>
                  </div>
                )}

                {/* Sub-View B: COMPLETE SERVICE HISTORY TIMELINE (Shown inside Service History when a vehicle is selected) */}
                {currentServiceVehicle && vehicleSubTab === 'all_services' && (
                  <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6 space-y-6">
                    {loadingHistory ? (
                      <div className="py-12 text-center text-slate-400">Loading service history from MongoDB...</div>
                    ) : serviceHistory.length === 0 ? (
                      <div className="py-12 text-center text-slate-400 space-y-3">
                        <History className="w-12 h-12 mx-auto opacity-30 text-slate-400" />
                        <p className="text-sm font-semibold text-slate-600">No past services recorded yet for this vehicle.</p>
                        <button
                          onClick={() => {
                            setVehicleSubTab('service');
                            setServiceSubTab('add');
                          }}
                          className="text-xs font-bold bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition"
                        >
                          Log First Service Done Today
                        </button>
                      </div>
                    ) : (
                      <div className="space-y-4">
                        {serviceHistory.map((srv, idx) => {
                          const odo = srv.meterReading || srv.odometer || 0;
                          const partsAmount = srv.partsTotal || (srv.parts ? srv.parts.reduce((s, p) => s + (p.total || 0), 0) : 0);
                          const laborFee = srv.jobTotal || srv.laborCharges || 0;
                          const finalTotal = srv.billTotal || srv.grandTotal || srv.totalAmount || 0;
                          const usedParts = srv.parts && srv.parts.length > 0
                            ? srv.parts
                            : (srv.items ? srv.items.filter(i => i.itemType === 'item') : []);
                          const jobLines = srv.items ? srv.items.filter(i => i.itemType === 'job') : [];

                          return (
                            <div
                              key={srv._id || srv.invoiceNo || idx}
                              className="border border-slate-200 rounded-xl overflow-hidden bg-white shadow-xs"
                            >
                              {/* Row 1: Date & Time */}
                              <div className="bg-slate-900 text-white px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs">
                                <div className="flex flex-wrap items-center gap-2 sm:gap-3">
                                  <span className="font-mono font-bold flex items-center gap-1.5">
                                    <Calendar className="w-3.5 h-3.5 text-blue-400" />
                                    {srv.serviceDate || '-'} {srv.serviceTime ? `• ${srv.serviceTime}` : ''}
                                  </span>
                                  <span className="bg-blue-600 text-white font-mono font-bold text-[10px] px-2 py-0.5 rounded">
                                    {srv.invoiceNo || srv.serviceNo || `SRV-${idx + 1}`}
                                  </span>
                                  {odo ? (
                                    <span className="bg-slate-800 text-slate-200 font-mono text-[11px] px-2 py-0.5 rounded border border-slate-700">
                                      {odo.toLocaleString()} KM
                                    </span>
                                  ) : null}
                                  <span className={`font-bold text-[10px] px-2 py-0.5 rounded ${isServiceWaitingPayment(srv)
                                    ? 'bg-amber-500 text-slate-950'
                                    : 'bg-emerald-600 text-white'
                                    }`}>
                                    {srv.paymentType || srv.paymentMethod || 'Cash'} • {isServiceWaitingPayment(srv) ? 'Waiting Payment' : 'Paid'}
                                  </span>
                                </div>
                                <div className="font-mono font-black text-sm text-emerald-300">
                                  Total: LKR {Number(finalTotal).toLocaleString()}
                                </div>
                              </div>

                              {/* Row 2: Service / Item & Price List */}
                              <div className="overflow-x-auto">
                                <table className="w-full text-left text-xs border-collapse">
                                  <thead>
                                    <tr className="bg-slate-100 text-slate-700 font-bold uppercase text-[10px] border-b border-slate-200">
                                      <th className="py-2 px-4">Service / Item</th>
                                      <th className="py-2 px-4 text-right w-36">Price (LKR)</th>
                                    </tr>
                                  </thead>
                                  <tbody className="divide-y divide-slate-100">
                                    {jobLines.length > 0 ? (
                                      jobLines.map((j, jIdx) => (
                                        <tr key={`job-${jIdx}`} className="hover:bg-slate-50">
                                          <td className="py-2 px-4 font-bold text-slate-900">
                                            {jIdx + 1}. {j.description}
                                          </td>
                                          <td className="py-2 px-4 text-right font-mono font-bold text-slate-800">
                                            {Number(j.amount ?? j.rate ?? 0).toLocaleString()}
                                          </td>
                                        </tr>
                                      ))
                                    ) : (
                                      <tr className="hover:bg-slate-50">
                                        <td className="py-2 px-4 font-bold text-slate-900">
                                          {srv.serviceType || 'Service Visit'}
                                        </td>
                                        <td className="py-2 px-4 text-right font-mono font-bold text-slate-800">
                                          {Number(laborFee).toLocaleString()}
                                        </td>
                                      </tr>
                                    )}

                                    {usedParts.map((p, pIdx) => (
                                      <tr key={`part-${pIdx}`} className="hover:bg-slate-50">
                                        <td className="py-2 px-4 text-slate-700">
                                          <div className="flex flex-wrap items-center justify-between gap-2">
                                            <div>
                                              <span className="font-semibold text-slate-900">{p.name || p.description}</span>
                                              <span className="text-slate-400 ml-1.5 font-mono text-[11px]">
                                                ({p.quantity || p.qty || 1}x @ LKR {Number(p.unitPrice || p.rate || 0).toLocaleString()})
                                              </span>
                                            </div>
                                            <button
                                              type="button"
                                              onClick={() => handleOpenCustomerPartReturn(srv, pIdx, p)}
                                              className="bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200 px-2 py-0.5 rounded text-[10px] font-bold flex items-center gap-1 cursor-pointer"
                                              title="Customer returning this item — update service bill, log expense & restore stock"
                                            >
                                              <RotateCcw className="w-2.5 h-2.5" />
                                              Return Item
                                            </button>
                                          </div>
                                        </td>
                                        <td className="py-2 px-4 text-right font-mono font-bold text-slate-800">
                                          {Number(p.total || p.amount || 0).toLocaleString()}
                                        </td>
                                      </tr>
                                    ))}
                                  </tbody>
                                  <tfoot className="bg-slate-50 border-t border-slate-200 font-bold">
                                    <tr>
                                      <td className="py-2 px-4 text-right text-slate-600 text-[11px]">
                                        Service: LKR {Number(laborFee).toLocaleString()} | Items: LKR {Number(partsAmount).toLocaleString()}
                                      </td>
                                      <td className="py-2 px-4 text-right font-mono font-black text-blue-700 text-sm">
                                        LKR {Number(finalTotal).toLocaleString()}
                                      </td>
                                    </tr>
                                  </tfoot>
                                </table>
                              </div>

                              {/* Returned Items History */}
                              {Array.isArray(srv.returnedParts) && srv.returnedParts.length > 0 && (
                                <div className="bg-amber-50/70 border-t border-amber-200 px-4 py-2 space-y-1 text-xs">
                                  <div className="text-[10px] font-black uppercase tracking-wider text-amber-800 flex items-center gap-1">
                                    <RotateCcw className="w-3 h-3" />
                                    Returned Items ({srv.returnedParts.length})
                                  </div>
                                  {srv.returnedParts.map((ret, rIdx) => (
                                    <div key={rIdx} className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-amber-950">
                                      <span>
                                        <strong>{ret.returnQty}x {ret.name}</strong>
                                        <span className="text-amber-700 ml-1.5">
                                          ({ret.returnDate} • {ret.reason}{ret.notes ? ` — ${ret.notes}` : ''})
                                        </span>
                                      </span>
                                      <span className="font-mono font-bold text-rose-700">
                                        - LKR {Number(ret.refundAmount || 0).toLocaleString()}
                                      </span>
                                    </div>
                                  ))}
                                </div>
                              )}

                              {/* Row 3: Handled By & Payment, Next Recommended, Actions */}
                              <div className="bg-slate-50 border-t border-slate-200 px-4 py-2.5 flex flex-wrap items-center justify-between gap-3 text-xs">
                                <div className="flex flex-wrap items-center gap-3 text-slate-700">
                                  <span>
                                    <span className="text-slate-500">Handled by:</span>{' '}
                                    <strong>{srv.technician || 'Staff'}</strong>
                                  </span>
                                  <span className="text-slate-300">|</span>
                                  <span>
                                    <span className="text-slate-500">Payment:</span>{' '}
                                    <strong>{srv.paymentType || 'CASH'}</strong>
                                  </span>
                                  {(() => {
                                    const cleanNotes = String(srv.technicianNotes || '')
                                      .replace(/\[Customer Return:[^\]]*\]/gi, '')
                                      .replace(/\s*\|\s*(?=\||$)/g, '')
                                      .replace(/^\s*\|\s*|\s*\|\s*$/g, '')
                                      .trim();
                                    if (!cleanNotes) return null;
                                    return (
                                      <span className="text-[11px] italic text-slate-500">
                                        — &quot;{cleanNotes}&quot;
                                      </span>
                                    );
                                  })()}
                                </div>

                                <div className="flex flex-wrap items-center gap-2">
                                  {(srv.nextServiceMeter || srv.nextServiceMileage || srv.nextServiceDate) && (
                                    <div className="bg-amber-50 border border-amber-200 text-amber-900 px-2.5 py-1 rounded text-[11px] font-semibold">
                                      Next Recommended: {(srv.nextServiceMeter || srv.nextServiceMileage)
                                        ? `${(srv.nextServiceMeter || srv.nextServiceMileage).toLocaleString()} KM`
                                        : ''}
                                      {srv.nextServiceDate ? ` on or before ${srv.nextServiceDate}` : ''}
                                    </div>
                                  )}

                                  {srv.nextServiceDate && (
                                    <button
                                      type="button"
                                      onClick={() => handleSendServiceReminder(srv)}
                                      className={`px-2.5 py-1 rounded text-[11px] font-bold flex items-center gap-1 border transition cursor-pointer whitespace-nowrap ${srv.reminderSent
                                        ? 'bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-100'
                                        : 'bg-blue-50 text-blue-700 border-blue-200 hover:bg-blue-100'
                                        }`}
                                      title={srv.reminderSent ? `Reminder sent (${srv.reminderSentAt?.slice(0, 10) || 'Done'}) - Click to resend` : 'Send Next Service Reminder Email via SMTP'}
                                    >
                                      <Mail className="w-3 h-3" />
                                      {srv.reminderSent ? 'Reminder Sent' : 'Send Reminder Email'}
                                    </button>
                                  )}

                                  <a
                                    href={`/bill/${encodeURIComponent(srv._id || srv.id || srv.invoiceNo)}`}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="bg-blue-600 hover:bg-blue-700 text-white text-[11px] font-bold px-2.5 py-1 rounded flex items-center gap-1 shadow-xs transition cursor-pointer whitespace-nowrap"
                                    title="Open Bill in Another Page to Print"
                                  >
                                    <Printer className="w-3 h-3 text-white" />
                                    Print Bill
                                  </a>

                                  <a
                                    href={`/bill/${encodeURIComponent(srv._id || srv.id || srv.invoiceNo)}?demo=1`}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="bg-amber-500 hover:bg-amber-600 text-white text-[11px] font-bold px-2.5 py-1 rounded flex items-center gap-1 shadow-xs transition cursor-pointer whitespace-nowrap"
                                    title="Open Editable Demo Bill in Another Page to Print (Not Saved to Revenue/Expenses)"
                                  >
                                    <Printer className="w-3 h-3 text-white" />
                                    Demo Bill
                                  </a>

                                  {usedParts.length > 0 && (
                                    <button
                                      type="button"
                                      onClick={() => handleOpenCustomerPartReturn(srv, 0, usedParts[0])}
                                      className="bg-rose-50 hover:bg-rose-100 text-rose-800 border border-rose-200 text-[11px] font-bold px-2.5 py-1 rounded flex items-center gap-1 shadow-xs transition cursor-pointer whitespace-nowrap"
                                      title="Return an item from this service bill"
                                    >
                                      <RotateCcw className="w-3 h-3" />
                                      Return Item
                                    </button>
                                  )}
                                </div>
                              </div>

                              {/* Demo Bills Created Under This Service (Print Only — Not Saved to Revenue/Expenses) */}
                              {(() => {
                                const srvKey = String(srv._id || srv.id || srv.invoiceNo || 'general');
                                const demos = demoBillsByService[srvKey]
                                  || demoBillsByService[String(srv.invoiceNo || '')]
                                  || demoBillsByService[String(srv.id || '')]
                                  || [];
                                if (demos.length === 0) return null;
                                return (
                                  <div className="bg-amber-50/70 border-t border-amber-200 px-4 py-2.5 space-y-1.5 text-xs">
                                    <div className="text-[10px] font-black uppercase tracking-wider text-amber-900 flex items-center gap-1.5">
                                      <FileText className="w-3 h-3 text-amber-600" />
                                      Modified Demo Bill(s) — Print Only (Not in Revenue / Expenses)
                                    </div>
                                    {demos.map((d) => (
                                      <div key={d.demoId} className="flex flex-wrap items-center justify-between gap-2 bg-white border border-amber-200 rounded-lg px-3 py-1.5">
                                        <div className="flex flex-wrap items-center gap-2">
                                          <span className="font-mono font-bold text-amber-800">{d.demoInvoiceNo}</span>
                                          <span className="text-[11px] text-slate-500 font-mono">{d.serviceDate}</span>
                                          <span className="text-[11px] font-mono font-black text-slate-900">
                                            LKR {Number(d.grandTotal || 0).toLocaleString(undefined, { minimumFractionDigits: 2 })}
                                          </span>
                                        </div>
                                        <div className="flex items-center gap-1.5">
                                          <a
                                            href={`/bill/${encodeURIComponent(srv._id || srv.id || srv.invoiceNo)}?demo=1&view=1`}
                                            target="_blank"
                                            rel="noopener noreferrer"
                                            className="text-[11px] font-bold text-amber-800 bg-amber-100 hover:bg-amber-200 px-2 py-0.5 rounded flex items-center gap-1 cursor-pointer"
                                          >
                                            <Eye className="w-3 h-3" />
                                            View Demo Bill
                                          </a>
                                          <a
                                            href={`/bill/${encodeURIComponent(srv._id || srv.id || srv.invoiceNo)}?demo=1`}
                                            target="_blank"
                                            rel="noopener noreferrer"
                                            className="text-[11px] font-bold text-blue-700 bg-blue-50 hover:bg-blue-100 px-2 py-0.5 rounded cursor-pointer"
                                          >
                                            Edit / Print
                                          </a>
                                          <button
                                            type="button"
                                            onClick={() => {
                                              setDemoBillsByService((prev) => {
                                                const next = { ...prev };
                                                delete next[srvKey];
                                                if (srv.invoiceNo) delete next[String(srv.invoiceNo)];
                                                if (srv.id) delete next[String(srv.id)];
                                                try {
                                                  window.localStorage.setItem('autocare_demo_bills_by_service', JSON.stringify(next));
                                                } catch {
                                                  // ignore
                                                }
                                                return next;
                                              });
                                            }}
                                            className="text-slate-400 hover:text-rose-600 p-0.5 cursor-pointer"
                                            title="Remove Demo Bill"
                                          >
                                            <Trash2 className="w-3 h-3" />
                                          </button>
                                        </div>
                                      </div>
                                    ))}
                                  </div>
                                );
                              })()}
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                )}

                {/* If no vehicle selected while on Add Service */}
                {!currentServiceVehicle && vehicleSubTab === 'service' && (
                  <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-10 text-center space-y-4">
                    <Car className="w-12 h-12 text-blue-500 mx-auto opacity-50" />
                    <div>
                      <h3 className="text-base font-bold text-slate-800">Select a Vehicle to Record a Service & Bill</h3>
                      <p className="text-xs text-slate-500 mt-1 max-w-md mx-auto">
                        Please choose a vehicle from the selector above to log work done, apply replacement parts, and print the customer invoice.
                      </p>
                    </div>
                    <div className="flex flex-wrap justify-center gap-3 pt-2">
                      <button
                        onClick={() => setVehicleSubTab('registration')}
                        className="bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs px-4 py-2 rounded-lg transition"
                      >
                        Register New Vehicle
                      </button>
                      <button
                        onClick={() => setActiveTab('Job')}
                        className="bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs px-4 py-2 rounded-lg transition flex items-center gap-1.5 cursor-pointer"
                      >
                        <Wrench className="w-4 h-4" />
                        Manage Services / Job Master
                      </button>
                    </div>
                  </div>
                )}

              </div>
            )}

            {/* Sub-View 3: SERVICE HISTORY (Search All Services & View Vehicle History) */}
            {vehicleSubTab === 'all_services' && !currentServiceVehicle && (
              <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
                <div className="bg-slate-50 border-b border-slate-200 px-5 py-4 flex flex-col lg:flex-row lg:items-start lg:justify-between gap-4">
                  <div className="flex-1 min-w-0">
                    <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
                      <Layers className="w-5 h-5 text-emerald-600" />
                      Service History ({allServices.length})
                    </h2>

                    <div className="flex flex-wrap items-center gap-2 mt-3">
                      <select
                        value={fullServiceStatusFilter}
                        onChange={(e) => setFullServiceStatusFilter(e.target.value)}
                        className="bg-white border border-slate-300 rounded-lg px-3 py-2 text-xs font-bold text-slate-800 outline-none focus:ring-2 focus:ring-emerald-500 cursor-pointer"
                      >
                        <option value="ALL">All Statuses ({allServices.length})</option>
                        <option value="Waiting Payment">Waiting Payment ({waitingPaymentServices.length})</option>
                        <option value="Paid">Paid ({allServices.length - waitingPaymentServices.length})</option>
                      </select>

                      <div className="relative w-full sm:w-64">
                        <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                        <input
                          type="text"
                          value={fullServiceSearch}
                          onChange={(e) => setFullServiceSearch(e.target.value)}
                          placeholder="Search vehicle, invoice, method..."
                          className="w-full bg-white border border-slate-300 rounded-lg pl-9 pr-3 py-2 text-xs text-slate-900 outline-none focus:ring-2 focus:ring-emerald-500"
                        />
                      </div>
                    </div>
                  </div>

                  <div className="bg-blue-50/70 border border-blue-200 rounded-xl p-3 flex flex-col gap-2 shrink-0">
                    <span className="text-xs font-bold text-blue-900 flex items-center gap-1.5">
                      <History className="w-3.5 h-3.5 text-blue-600" />
                      Vehicle Service
                    </span>
                    <div className="flex flex-wrap items-center gap-2">
                      <div className="relative w-full sm:w-52">
                        <Search className="w-3.5 h-3.5 text-blue-500 absolute left-2.5 top-1/2 -translate-y-1/2" />
                        <input
                          type="text"
                          value={historyVehicleSearch}
                          onChange={(e) => setHistoryVehicleSearch(e.target.value)}
                          placeholder="Search vehicle for history..."
                          className="w-full bg-white border border-blue-300 rounded-lg pl-8 pr-3 py-2 text-xs text-slate-900 outline-none focus:ring-2 focus:ring-blue-500"
                        />
                      </div>

                      <select
                        value={selectedServiceVehicleNo}
                        onChange={(e) => {
                          setSelectedServiceVehicleNo(e.target.value);
                          setHistoryVehicleSearch('');
                        }}
                        className="bg-white border border-blue-300 rounded-lg px-3 py-2 text-xs font-bold text-blue-900 outline-none focus:ring-2 focus:ring-blue-500 cursor-pointer"
                      >
                        <option value="">View Vehicle History (Pick Vehicle)...</option>
                        {vehicles
                          .filter(v => {
                            const hq = historyVehicleSearch.trim().toLowerCase();
                            if (!hq) return true;
                            return (
                              (v.vehicleNo || '').toLowerCase().includes(hq) ||
                              (v.csName || '').toLowerCase().includes(hq) ||
                              (v.vModel || '').toLowerCase().includes(hq)
                            );
                          })
                          .map(v => (
                            <option key={v._id || v.id || v.vehicleNo} value={v.vehicleNo}>
                              {v.vehicleNo} — {v.csName}
                            </option>
                          ))}
                      </select>
                    </div>
                  </div>

                  {historyVehicleSearch.trim() && (
                    <div className="w-full pt-2 mt-2 border-t border-slate-200 flex flex-wrap items-center gap-1.5">
                      <span className="text-[10px] font-bold uppercase tracking-wider text-blue-800">Matching Vehicles:</span>
                      {(() => {
                        const hq = historyVehicleSearch.trim().toLowerCase();
                        const matched = vehicles.filter(v =>
                          (v.vehicleNo || '').toLowerCase().includes(hq) ||
                          (v.csName || '').toLowerCase().includes(hq) ||
                          (v.vModel || '').toLowerCase().includes(hq)
                        );
                        if (matched.length === 0) {
                          return <span className="text-[11px] text-slate-400 italic">No matching vehicle found</span>;
                        }
                        return matched.slice(0, 8).map(v => (
                          <button
                            key={v._id || v.id || v.vehicleNo}
                            type="button"
                            onClick={() => {
                              setSelectedServiceVehicleNo(v.vehicleNo);
                              setHistoryVehicleSearch('');
                            }}
                            className="bg-blue-50 hover:bg-blue-600 text-blue-900 hover:text-white border border-blue-200 px-2.5 py-1 rounded-md text-[11px] font-bold transition cursor-pointer"
                          >
                            {v.vehicleNo} — {v.csName}
                          </button>
                        ));
                      })()}
                    </div>
                  )}
                </div>

                {(() => {
                  const q = fullServiceSearch.trim().toLowerCase();
                  const filtered = (allServices || []).filter(srv => {
                    const waiting = isServiceWaitingPayment(srv);
                    if (fullServiceStatusFilter === 'Waiting Payment' && !waiting) return false;
                    if (fullServiceStatusFilter === 'Paid' && waiting) return false;
                    if (!q) return true;
                    return (
                      (srv.vehicleNo || '').toLowerCase().includes(q) ||
                      (srv.invoiceNo || srv.serviceNo || '').toLowerCase().includes(q) ||
                      (srv.csName || '').toLowerCase().includes(q) ||
                      (srv.serviceType || '').toLowerCase().includes(q) ||
                      (srv.paymentType || srv.paymentMethod || '').toLowerCase().includes(q)
                    );
                  });

                  if (filtered.length === 0) {
                    return (
                      <div className="p-12 text-center text-slate-400 text-xs">
                        No service records match your filter.
                      </div>
                    );
                  }

                  return (
                    <div className="overflow-x-auto">
                      <table className="w-full text-xs text-left border-collapse">
                        <thead className="bg-slate-100 border-b border-slate-200 text-slate-700 font-bold uppercase text-[10px]">
                          <tr>
                            <th className="py-3 px-4">#</th>
                            <th className="py-3 px-4">Date &amp; Invoice</th>
                            <th className="py-3 px-4">Vehicle No</th>
                            <th className="py-3 px-4">Customer</th>
                            <th className="py-3 px-4">Service / Package</th>
                            <th className="py-3 px-4">Payment Method</th>
                            <th className="py-3 px-4 text-right">Total (LKR)</th>
                            <th className="py-3 px-4 text-center">Payment Status</th>
                            <th className="py-3 px-4 text-right">Actions</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-200 bg-white">
                          {filtered.map((srv, idx) => {
                            const waiting = isServiceWaitingPayment(srv);
                            const totalAmt = Number(srv.billTotal || srv.grandTotal || srv.totalAmount || 0);
                            const billKey = srv._id || srv.id || srv.invoiceNo;
                            return (
                              <tr key={billKey || idx} className={waiting ? 'bg-amber-50/30 hover:bg-amber-50/60' : 'hover:bg-slate-50'}>
                                <td className="py-2.5 px-4 font-mono text-slate-400">{idx + 1}</td>
                                <td className="py-2.5 px-4">
                                  <div className="font-mono font-bold text-slate-900">
                                    {srv.serviceDate || '-'} {srv.serviceTime ? <span className="text-[10px] text-slate-400">• {srv.serviceTime}</span> : null}
                                  </div>
                                  <div className="font-mono text-[11px] text-blue-700 font-semibold">{srv.invoiceNo || srv.serviceNo || '-'}</div>
                                </td>
                                <td className="py-2.5 px-4">
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setSelectedServiceVehicleNo(srv.vehicleNo || '');
                                      setVehicleSubTab('all_services');
                                      setServiceSubTab('history');
                                    }}
                                    className="font-mono font-black text-blue-800 bg-blue-50 hover:bg-blue-100 px-2 py-0.5 rounded border border-blue-200 cursor-pointer"
                                    title="Open Vehicle Service History"
                                  >
                                    {srv.vehicleNo}
                                  </button>
                                </td>
                                <td className="py-2.5 px-4 text-slate-800 font-medium">{srv.csName || '-'}</td>
                                <td className="py-2.5 px-4 text-slate-700 max-w-xs">{srv.serviceType || '-'}</td>
                                <td className="py-2.5 px-4">
                                  <span className={`inline-flex items-center px-2 py-0.5 rounded font-bold text-[11px] border ${waiting
                                    ? 'bg-amber-100 text-amber-900 border-amber-300'
                                    : 'bg-slate-100 text-slate-800 border-slate-300'
                                    }`}>
                                    {srv.paymentType || srv.paymentMethod || 'Cash'}
                                  </span>
                                  {!waiting && srv.settledPaymentMethod && (
                                    <div className="text-[10px] text-emerald-700 font-semibold mt-0.5">
                                      Settled: {srv.settledPaymentMethod}
                                    </div>
                                  )}
                                </td>
                                <td className="py-2.5 px-4 text-right font-mono font-black text-slate-900">
                                  LKR {totalAmt.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                                </td>
                                <td className="py-2.5 px-4 text-center">
                                  {waiting ? (
                                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-black bg-rose-100 text-rose-800 border border-rose-200">
                                      <Clock className="w-3 h-3" />
                                      Waiting Payment
                                    </span>
                                  ) : (
                                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-black bg-emerald-100 text-emerald-800 border border-emerald-200">
                                      <CheckCircle2 className="w-3 h-3" />
                                      Paid
                                    </span>
                                  )}
                                </td>
                                <td className="py-2.5 px-4 text-right">
                                  <div className="flex items-center justify-end gap-1.5">
                                    {waiting && (
                                      <button
                                        type="button"
                                        onClick={() => setSettlePaymentModal({
                                          service: srv,
                                          settledPaymentMethod: 'Cash',
                                          paidDate: todayStr,
                                          paymentNotes: '',
                                          paymentProofPhoto: '',
                                          submitting: false
                                        })}
                                        className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold px-2.5 py-1 rounded text-[11px] transition flex items-center gap-1 cursor-pointer"
                                      >
                                        <Upload className="w-3 h-3" />
                                        Pay
                                      </button>
                                    )}
                                    {srv.paymentProofPhoto && (
                                      <button
                                        type="button"
                                        onClick={() => setViewPhotoModal({
                                          title: `Payment Proof — ${srv.vehicleNo} (${srv.invoiceNo || srv.serviceNo || ''})`,
                                          photo: srv.paymentProofPhoto
                                        })}
                                        className="bg-blue-50 hover:bg-blue-100 text-blue-700 font-bold px-2.5 py-1 rounded text-[11px] transition flex items-center gap-1 cursor-pointer"
                                        title="View Uploaded Payment Photo"
                                      >
                                        <ImageIcon className="w-3 h-3" />
                                        Photo
                                      </button>
                                    )}
                                    <button
                                      type="button"
                                      onClick={() => {
                                        setSelectedServiceVehicleNo(srv.vehicleNo || '');
                                        setVehicleSubTab('all_services');
                                        setServiceSubTab('history');
                                      }}
                                      className="bg-blue-50 hover:bg-blue-600 text-blue-700 hover:text-white border border-blue-200 font-bold px-2.5 py-1 rounded text-[11px] transition flex items-center gap-1 cursor-pointer whitespace-nowrap"
                                      title={`View Vehicle History for ${srv.vehicleNo}`}
                                    >
                                      <History className="w-3 h-3" />
                                      History
                                    </button>
                                    {billKey && (
                                      <>
                                        <a
                                          href={`/bill/${encodeURIComponent(billKey)}`}
                                          target="_blank"
                                          rel="noreferrer"
                                          className="bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold px-2.5 py-1 rounded text-[11px] transition flex items-center gap-1 whitespace-nowrap"
                                          title="Open Bill in Another Page to Print"
                                        >
                                          <Printer className="w-3 h-3" />
                                          Bill
                                        </a>
                                        <a
                                          href={`/bill/${encodeURIComponent(billKey)}?demo=1`}
                                          target="_blank"
                                          rel="noreferrer"
                                          className="bg-amber-500 hover:bg-amber-600 text-white font-bold px-2.5 py-1 rounded text-[11px] transition flex items-center gap-1 whitespace-nowrap"
                                          title="Open Editable Demo Bill in Another Page to Print (Not Saved to Revenue/Expenses)"
                                        >
                                          <Printer className="w-3 h-3" />
                                          Demo Bill
                                        </a>
                                      </>
                                    )}
                                  </div>
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  );
                })()}
              </div>
            )}

          </div>
        )}

        {/* =========================================================================
            TAB: Job (SERVICE PAGE - ONLY ADD AND DISPLAY SERVICES, LIKE BEFORE)
            ========================================================================= */}
        {activeTab === 'Job' && (
          <div className="space-y-6">
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              {/* Left Column: Form to Add/Edit Job Definition */}
              <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-5 space-y-4">
                <div className="border-b pb-2 flex items-center justify-between">
                  <h3 className="font-bold text-sm text-slate-800 flex items-center gap-1.5">
                    {isEditingJob ? <Edit3 className="w-4 h-4 text-indigo-600" /> : <Plus className="w-4 h-4 text-blue-600" />}
                    {isEditingJob ? 'Edit Service Definition' : 'Add New Service / Job to Master'}
                  </h3>
                  {isEditingJob && (
                    <button
                      onClick={() => {
                        setIsEditingJob(false);
                        setEditingJobId(null);
                        setJobForm(emptyJobForm);
                      }}
                      className="text-xs text-slate-400 hover:text-slate-700 underline cursor-pointer"
                    >
                      Cancel
                    </button>
                  )}
                </div>

                <form onSubmit={handleSaveJob} className="space-y-3 text-xs">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    <div>
                      <label className="block font-bold text-slate-700 mb-1">Job Code *</label>
                      <input
                        type="text"
                        value={jobForm.jobCode}
                        onChange={(e) => setJobForm({ ...jobForm, jobCode: e.target.value })}
                        placeholder="e.g. JOB-WSH-01"
                        className="w-full bg-white border border-slate-300 rounded px-2.5 py-1.5 font-mono uppercase font-bold text-slate-800 outline-none focus:ring-1 focus:ring-blue-500"
                      />
                    </div>
                    <div>
                      <label className="block font-bold text-slate-700 mb-1">Category *</label>
                      <select
                        value={jobForm.category}
                        onChange={(e) => setJobForm({ ...jobForm, category: e.target.value })}
                        className="w-full bg-white border border-slate-300 rounded px-2 py-1.5 font-semibold text-slate-800 outline-none"
                      >
                        <option value="Vehicle Service">Vehicle Service</option>
                        <option value="Car Wash">Car Wash</option>
                        <option value="Mechanical">Mechanical</option>
                        <option value="Diagnostics">Diagnostics</option>
                        <option value="Other">Other</option>
                      </select>
                    </div>
                  </div>

                  <div>
                    <label className="block font-bold text-slate-700 mb-1">Service / Job Name *</label>
                    <input
                      type="text"
                      value={jobForm.jobName}
                      onChange={(e) => setJobForm({ ...jobForm, jobName: e.target.value })}
                      placeholder="e.g. Body Wash / Under Wash / Full Service"
                      className="w-full bg-white border border-slate-300 rounded px-2.5 py-1.5 font-bold text-slate-900 outline-none focus:ring-1 focus:ring-blue-500"
                      required
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    <div>
                      <label className="block font-bold text-slate-700 mb-1">Standard Labor Fee (LKR) *</label>
                      <input
                        type="number"
                        value={jobForm.standardLaborFee}
                        onChange={(e) => setJobForm({ ...jobForm, standardLaborFee: e.target.value })}
                        placeholder="0.00"
                        className="w-full bg-white border border-slate-300 rounded px-2.5 py-1.5 font-mono font-bold text-slate-900 outline-none focus:ring-1 focus:ring-blue-500"
                        required
                      />
                    </div>
                    <div>
                      <label className="block font-bold text-slate-700 mb-1">Next Service Odometer (KM)</label>
                      <input
                        type="number"
                        min="0"
                        value={jobForm.nextServiceOdometer}
                        onChange={(e) => setJobForm({ ...jobForm, nextServiceOdometer: e.target.value })}
                        placeholder="e.g. 50000"
                        className="w-full bg-white border border-slate-300 rounded px-2.5 py-1.5 font-mono text-slate-800 outline-none focus:ring-1 focus:ring-blue-500"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block font-bold text-slate-700 mb-1">Scope / Description</label>
                    <textarea
                      rows={2}
                      value={jobForm.description}
                      onChange={(e) => setJobForm({ ...jobForm, description: e.target.value })}
                      placeholder="Brief description of service work performed"
                      className="w-full bg-white border border-slate-300 rounded px-2.5 py-1.5 text-slate-800 outline-none resize-none"
                    />
                  </div>

                  <div>
                    <div className="flex items-center justify-between mb-1">
                      <label className="block font-bold text-slate-700">Checklist Tasks (1 per line)</label>
                      <span className="text-[10px] text-slate-400">Optional</span>
                    </div>
                    <textarea
                      rows={3}
                      value={jobForm.checklistText}
                      onChange={(e) => setJobForm({ ...jobForm, checklistText: e.target.value })}
                      placeholder="e.g.&#10;Engine Oil Replaced&#10;Filter Replaced&#10;Tire Pressure Checked"
                      className="w-full bg-white border border-slate-300 rounded px-2.5 py-1.5 text-slate-800 outline-none resize-none font-mono text-[11px]"
                    />
                  </div>

                  <button
                    type="submit"
                    className="w-full bg-indigo-600 hover:bg-indigo-700 text-white font-bold py-2.5 rounded-lg text-xs shadow transition flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <Save className="w-3.5 h-3.5" />
                    {isEditingJob ? 'Update Service in Catalog' : 'Save Service to Catalog'}
                  </button>
                </form>
              </div>

              {/* Right 2 Columns: Table of Registered Jobs */}
              <div className="lg:col-span-2 bg-white rounded-xl shadow-sm border border-slate-200 p-5 space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b pb-3">
                  <div>
                    <h3 className="font-bold text-sm text-slate-800 flex items-center gap-2">
                      <Wrench className="w-4 h-4 text-indigo-600" />
                      Services & Jobs List ({jobs.length})
                    </h3>
                  </div>

                  {/* Filter by Category & Search */}
                  <div className="flex items-center gap-2 text-xs">
                    <select
                      value={jobFilterCategory}
                      onChange={(e) => setJobFilterCategory(e.target.value)}
                      className="bg-slate-50 border border-slate-300 rounded px-2.5 py-1.5 text-slate-700 font-semibold outline-none"
                    >
                      <option value="ALL">All Categories</option>
                      <option value="Vehicle Service">Vehicle Service</option>
                      <option value="Car Wash">Car Wash</option>
                      <option value="Mechanical">Mechanical</option>
                      <option value="Diagnostics">Diagnostics</option>
                      <option value="Other">Other</option>
                    </select>

                    <div className="relative">
                      <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2 top-2" />
                      <input
                        type="text"
                        value={jobSearchQuery}
                        onChange={(e) => setJobSearchQuery(e.target.value)}
                        placeholder="Search job..."
                        className="bg-slate-50 border border-slate-300 rounded pl-7 pr-2.5 py-1.5 text-slate-700 outline-none w-32 focus:w-40 transition-all text-xs"
                      />
                    </div>
                  </div>
                </div>

                <div className="overflow-x-auto overflow-y-auto max-h-[325px] border border-slate-200 rounded-lg">
                  <table className="w-full text-left text-xs border-collapse">
                    <thead className="sticky top-0 z-10">
                      <tr className="bg-slate-900 text-white font-mono text-[11px] uppercase tracking-wider">
                        <th className="py-2.5 px-3">Job Code</th>
                        <th className="py-2.5 px-3">Service Name</th>
                        <th className="py-2.5 px-3">Category</th>
                        <th className="py-2.5 px-3 text-right">Labor Fee (LKR)</th>
                        <th className="py-2.5 px-3 text-center">Next Odometer (KM)</th>
                        <th className="py-2.5 px-3 text-center">Checklist</th>
                        <th className="py-2.5 px-3 text-center">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200 bg-white">
                      {(() => {
                        const filteredJobs = jobs.filter(j => {
                          const matchCat = jobFilterCategory === 'ALL' || j.category === jobFilterCategory;
                          const q = jobSearchQuery.toLowerCase();
                          const matchQ = !q || j.jobName?.toLowerCase().includes(q) || j.jobCode?.toLowerCase().includes(q);
                          return matchCat && matchQ;
                        });

                        if (filteredJobs.length === 0) {
                          return (
                            <tr>
                              <td colSpan="7" className="py-8 text-center text-slate-400 space-y-2">
                                <p className="font-semibold text-slate-600">No services found in catalog.</p>
                                <p className="text-[11px] text-slate-400">
                                  Use the form on the left to add your first service.
                                </p>
                              </td>
                            </tr>
                          );
                        }

                        return filteredJobs.map((j, idx) => (
                          <tr key={`${j.id || j._id || j.jobCode || 'job'}-${idx}`} className="hover:bg-indigo-50/40 transition">
                            <td className="py-2.5 px-3 font-mono font-bold text-indigo-700">{j.jobCode}</td>
                            <td className="py-2.5 px-3">
                              <div className="font-bold text-slate-900">{j.jobName}</div>
                              {j.description && <div className="text-[10px] text-slate-500 truncate max-w-xs">{j.description}</div>}
                            </td>
                            <td className="py-2.5 px-3">
                              <span className="bg-slate-100 text-slate-700 px-2 py-0.5 rounded text-[10px] font-bold">
                                {j.category}
                              </span>
                            </td>
                            <td className="py-2.5 px-3 text-right font-mono font-bold text-slate-900">
                              {Number(j.standardLaborFee).toLocaleString(undefined, { minimumFractionDigits: 2 })}
                            </td>
                            <td className="py-2.5 px-3 text-center font-mono text-slate-600">
                              {j.nextServiceOdometer ? `${Number(j.nextServiceOdometer).toLocaleString()} KM` : '-'}
                            </td>
                            <td className="py-2.5 px-3 text-center">
                              <span className="bg-emerald-50 text-emerald-800 border border-emerald-200 px-2 py-0.5 rounded text-[10px] font-bold">
                                {j.defaultChecklist?.length || 0} tasks
                              </span>
                            </td>
                            <td className="py-2.5 px-3 text-center">
                              <div className="flex items-center justify-center gap-1.5">
                                <button
                                  onClick={() => handleEditJob(j)}
                                  className="p-1 text-slate-500 hover:text-blue-600 transition cursor-pointer"
                                  title="Edit Job"
                                >
                                  <Edit3 className="w-3.5 h-3.5" />
                                </button>
                                <button
                                  onClick={() => handleDeleteJob(j.id || j._id)}
                                  className="p-1 text-slate-400 hover:text-rose-600 transition cursor-pointer"
                                  title="Delete Job"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                                <button
                                  onClick={() => {
                                    setServiceForm(prev => ({
                                      ...prev,
                                      serviceType: j.jobName,
                                      laborCharges: j.standardLaborFee || 0,
                                      checklist: j.defaultChecklist && j.defaultChecklist.length > 0 ? [...j.defaultChecklist] : prev.checklist,
                                      jobDetails: j.description || `${j.jobName} service`
                                    }));
                                    setActiveTab('Cs/Vehicle');
                                    setVehicleSubTab('service');
                                    setServiceSubTab('add');
                                    showNotification(`Selected "${j.jobName}"! Pick a vehicle to complete billing.`);
                                  }}
                                  className="bg-blue-50 text-blue-700 hover:bg-blue-100 px-2 py-0.5 rounded text-[10px] font-bold transition flex items-center gap-1 cursor-pointer"
                                  title="Use this service for vehicle"
                                >
                                  Select
                                </button>
                              </div>
                            </td>
                          </tr>
                        ));
                      })()}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* =========================================================================
            TAB: Expenses (INCLUDES: EXPENSES & REVENUE, PAY TODAY, EXPEN/GROUP ANALYSIS)
            ========================================================================= */}
        {(activeTab === 'Expenses' || activeTab === 'Pay Today' || activeTab === 'Expen/Group') && (
          <div className="space-y-6">
            {/* Expenses Sub-Navigation Bar */}
            <div className="bg-slate-900 border border-slate-800 rounded-xl p-2 flex flex-wrap items-center justify-between gap-2 shadow-sm">
              <div className="flex flex-wrap items-center gap-1.5 text-xs">
                <button
                  type="button"
                  onClick={() => {
                    setActiveTab('Expenses');
                    setExpenseSubTab('expenses');
                  }}
                  className={`px-4 py-2 rounded-lg font-bold flex items-center gap-2 transition cursor-pointer ${(expenseSubTab === 'expenses' && activeTab === 'Expenses')
                    ? 'bg-blue-600 text-white shadow-xs'
                    : 'text-slate-300 hover:text-white hover:bg-slate-800'
                    }`}
                >
                  <TrendingUp className="w-4 h-4" />
                  Daily Operating Expenses
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setActiveTab('Expenses');
                    setExpenseSubTab('pay_today');
                  }}
                  className={`px-4 py-2 rounded-lg font-bold flex items-center gap-2 transition cursor-pointer ${(expenseSubTab === 'pay_today' || activeTab === 'Pay Today')
                    ? 'bg-rose-600 text-white shadow-xs'
                    : 'text-rose-300 hover:text-white hover:bg-rose-950/50'
                    }`}
                >
                  <AlertTriangle className={`w-4 h-4 ${(financials.expensesShouldPayToday || 0) > 0 ? 'text-amber-300 animate-pulse' : ''}`} />
                  Pay Today
                  {(financials.paymentsRequiringAttentionToday?.length || 0) > 0 && (
                    <span className="bg-rose-500 text-white text-[10px] font-black px-1.5 py-0.2 rounded-full">
                      {financials.paymentsRequiringAttentionToday.length}
                    </span>
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setActiveTab('Expenses');
                    setExpenseSubTab('analysis');
                  }}
                  className={`px-4 py-2 rounded-lg font-bold flex items-center gap-2 transition cursor-pointer ${(expenseSubTab === 'analysis' || activeTab === 'Expen/Group')
                    ? 'bg-indigo-600 text-white shadow-xs'
                    : 'text-slate-300 hover:text-white hover:bg-slate-800'
                    }`}
                >
                  <Layers className="w-4 h-4" />
                  Expense/Revenue Summary
                </button>
              </div>

              <div className="flex items-center gap-3 pr-2 text-xs">
                <span className="text-slate-400 text-[11px]">Today:</span>
                <span className="font-mono text-slate-200 font-bold">{financials.todayStr}</span>
                <span className="text-slate-600">•</span>
                <span className="text-slate-400 text-[11px]">Due Today:</span>
                <span className="font-mono text-rose-300 font-black">
                  LKR {Number(financials.expensesShouldPayToday || 0).toLocaleString()}
                </span>
              </div>
            </div>

            {/* Sub-View 1: Expenses (Revenue & Due Today - Operating Expenses Tracker) */}
            {expenseSubTab === 'expenses' && (
              <div className="space-y-6">

                {/* Prompt Alert Banner if bills need payment today */}
                {(financials.expensesShouldPayToday || 0) > 0 && (
                  <div className="bg-gradient-to-r from-red-900 via-rose-900 to-red-950 text-white rounded-xl p-4 flex flex-col sm:flex-row items-center justify-between gap-3 shadow-md border border-rose-600">
                    <div className="flex items-center gap-3">
                      <div className="p-2.5 bg-rose-800/80 rounded-lg text-amber-300">
                        <AlertTriangle className="w-6 h-6 animate-pulse" />
                      </div>
                      <div>
                        <h4 className="font-bold text-sm flex items-center gap-2">
                          <span>Payments Requiring Attention Today</span>
                          <span className="bg-red-600 text-white text-[10px] uppercase font-black px-2 py-0.2 rounded-full">
                            {financials.paymentsRequiringAttentionToday?.length || 0} Invoices Due
                          </span>
                        </h4>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setActiveTab('Expenses');
                        setExpenseSubTab('pay_today');
                      }}
                      className="bg-white hover:bg-rose-50 text-rose-900 font-bold text-xs px-4 py-2.5 rounded-lg transition shadow flex items-center gap-2 cursor-pointer whitespace-nowrap"
                    >
                      Open Pay Today View
                      <ArrowRight className="w-4 h-4 text-rose-800" />
                    </button>
                  </div>
                )}

                {/* =========================================================================
                OPERATING EXPENSES (MATCHING USER'S EXCEL "Daily Sale.xlsx" LISTS TAB)
                Categories: Electricity, Telephone, Salary, Maintenance, Tea & Sugar, etc.
                ========================================================================= */}
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                  {/* Form: Record Operating Expense */}
                  <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-5 space-y-4">
                    <div className="border-b pb-2 flex items-center justify-between">
                      <h3 className="font-bold text-sm text-slate-800 flex items-center gap-2">
                        <DollarSign className="w-4 h-4 text-rose-600" />
                        {isEditingExpense ? 'Edit Operating Expense' : 'Record Daily Operating Expense'}
                      </h3>
                      {isEditingExpense ? (
                        <span className="text-[10px] bg-amber-100 text-amber-800 px-2 py-0.5 rounded font-mono font-bold">
                          Editing
                        </span>
                      ) : (
                        <span className="text-[10px] bg-slate-100 text-slate-600 px-2 py-0.5 rounded font-mono">
                          Daily Sale Lists
                        </span>
                      )}
                    </div>

                    <form onSubmit={handleSaveExpense} className="space-y-3 text-xs">
                      <div>
                        <label className="block font-bold text-slate-700 mb-1">Txn Type *</label>
                        <select
                          value={newExpenseData.txnType || 'Staff - Advance'}
                          onChange={(e) => setNewExpenseData({ ...newExpenseData, txnType: e.target.value })}
                          className="w-full bg-white border border-slate-300 rounded px-2.5 py-1.5 text-slate-800 outline-none focus:ring-1 focus:ring-blue-500 font-semibold"
                        >
                          {['Staff - Advance', 'Staff - Commission', 'Auto Care - Maintenance', 'Bank Deposit', 'Other'].map(t => (
                            <option key={t} value={t}>{t}</option>
                          ))}
                        </select>
                      </div>

                      <div>
                        <label className="block font-bold text-slate-700 mb-1">Expense Category *</label>
                        <select
                          value={newExpenseData.category}
                          onChange={(e) => setNewExpenseData({ ...newExpenseData, category: e.target.value })}
                          className="w-full bg-white border border-slate-300 rounded px-2.5 py-1.5 text-slate-800 outline-none focus:ring-1 focus:ring-blue-500 font-semibold"
                        >
                          {expenseCategories.map((c) => (
                            <option key={c} value={c}>{c}</option>
                          ))}
                        </select>

                        {newExpenseData.category === 'Other' && (
                          <div className="mt-2 flex gap-1.5">
                            <input
                              type="text"
                              value={customExpenseCategory}
                              onChange={(e) => setCustomExpenseCategory(e.target.value)}
                              placeholder="Enter new category name..."
                              className="flex-1 bg-white border border-blue-400 rounded px-2.5 py-1 text-slate-900 outline-none focus:ring-1 focus:ring-blue-500"
                            />
                            <button
                              type="button"
                              onClick={handleAddCustomExpenseCategory}
                              className="bg-blue-600 hover:bg-blue-700 text-white font-bold px-3 py-1 rounded text-xs transition cursor-pointer"
                            >
                              Add
                            </button>
                          </div>
                        )}
                      </div>

                      <div>
                        <label className="block font-bold text-slate-700 mb-1">Payee Type (Other / Worker) *</label>
                        <div className="grid grid-cols-2 gap-1.5 mb-2">
                          {['Other', 'Worker'].map((type) => (
                            <button
                              key={type}
                              type="button"
                              onClick={() => setNewExpenseData({ ...newExpenseData, payeeType: type })}
                              className={`py-1.5 rounded text-xs font-bold border transition cursor-pointer ${(newExpenseData.payeeType || 'Other') === type
                                ? 'bg-slate-900 text-white border-slate-900'
                                : 'bg-slate-50 text-slate-700 border-slate-300 hover:bg-slate-100'
                                }`}
                            >
                              {type}
                            </button>
                          ))}
                        </div>
                        <label className="block font-bold text-slate-700 mb-1">
                          {(newExpenseData.payeeType || 'Other') === 'Worker' ? 'Worker Name *' : 'Other / Payee Name *'}
                        </label>
                        <input
                          type="text"
                          list={(newExpenseData.payeeType || 'Other') === 'Worker' ? 'worker-names-list' : 'expense-other-names-list'}
                          value={newExpenseData.payee}
                          onChange={(e) => setNewExpenseData({ ...newExpenseData, payee: e.target.value })}
                          placeholder={(newExpenseData.payeeType || 'Other') === 'Worker' ? 'Enter worker name...' : 'e.g. Ceylon Electricity Board / Payee name'}
                          className="w-full bg-white border border-slate-300 rounded px-2.5 py-1.5 text-slate-800 outline-none focus:ring-1 focus:ring-blue-500"
                          required
                        />
                        <datalist id="expense-other-names-list">
                          {suppliers.map(s => (
                            <option key={s.id || s._id} value={s.supplierName} />
                          ))}
                        </datalist>
                        <datalist id="worker-names-list">
                          {Array.from(new Set(expenses.filter(e => e.payeeType === 'Worker' && e.payee).map(e => e.payee))).map(name => (
                            <option key={name} value={name} />
                          ))}
                        </datalist>
                      </div>

                      <div>
                        <label className="block font-bold text-slate-700 mb-1">Description / Purpose *</label>
                        <input
                          type="text"
                          value={newExpenseData.description}
                          onChange={(e) => setNewExpenseData({ ...newExpenseData, description: e.target.value })}
                          placeholder="e.g. Compressor power bill / Staff refreshments"
                          className="w-full bg-white border border-slate-300 rounded px-2.5 py-1.5 text-slate-800 outline-none focus:ring-1 focus:ring-blue-500"
                          required
                        />
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        <div>
                          <label className="block font-bold text-slate-700 mb-1">Amount (LKR) *</label>
                          <input
                            type="number"
                            value={newExpenseData.amount}
                            onChange={(e) => setNewExpenseData({ ...newExpenseData, amount: e.target.value })}
                            placeholder="0.00"
                            className="w-full bg-white border border-slate-300 rounded px-2.5 py-1.5 font-mono font-bold text-slate-900 outline-none focus:ring-1 focus:ring-blue-500"
                            required
                          />
                        </div>
                        <div>
                          <label className="block font-bold text-slate-700 mb-1">Expense Date</label>
                          <input
                            type="date"
                            value={newExpenseData.expenseDate}
                            onChange={(e) => setNewExpenseData({ ...newExpenseData, expenseDate: e.target.value })}
                            className="w-full bg-white border border-slate-300 rounded px-2.5 py-1.5 text-slate-800 outline-none"
                          />
                        </div>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        <div>
                          <label className="block font-bold text-slate-700 mb-1">Payment Method</label>
                          <select
                            value={newExpenseData.paymentMethod}
                            onChange={(e) => setNewExpenseData({ ...newExpenseData, paymentMethod: e.target.value })}
                            className="w-full bg-white border border-slate-300 rounded px-2 py-1.5 text-slate-800 outline-none"
                          >
                            {['Cash', 'Card', 'Bank Transfer', 'Cheque', 'Credit (Pay Later)'].map(m => (
                              <option key={m} value={m}>{m}</option>
                            ))}
                          </select>
                        </div>
                        <div>
                          <label className="block font-bold text-slate-700 mb-1">Payment Status</label>
                          <select
                            value={newExpenseData.status}
                            onChange={(e) => setNewExpenseData({ ...newExpenseData, status: e.target.value })}
                            className="w-full bg-white border border-slate-300 rounded px-2 py-1.5 text-slate-800 outline-none font-semibold"
                          >
                            <option value="Paid">Paid</option>
                            <option value="Should Pay Today">Should Pay Today</option>
                            <option value="Pending">Pending</option>
                          </select>
                        </div>
                      </div>

                      <div>
                        <label className="block font-bold text-slate-700 mb-1">Notes / Voucher Reference</label>
                        <input
                          type="text"
                          value={newExpenseData.notes}
                          onChange={(e) => setNewExpenseData({ ...newExpenseData, notes: e.target.value })}
                          placeholder="Optional notes or receipt no."
                          className="w-full bg-white border border-slate-300 rounded px-2.5 py-1.5 text-slate-800 outline-none"
                        />
                      </div>

                      <div className="flex flex-col gap-2 pt-1">
                        <button
                          type="submit"
                          className="w-full bg-slate-900 hover:bg-slate-800 text-white font-bold py-2 rounded text-xs transition shadow flex items-center justify-center gap-1.5 cursor-pointer"
                        >
                          <Save className="w-3.5 h-3.5" />
                          {isEditingExpense ? 'Update Operating Expense' : 'Save Operating Expense'}
                        </button>

                        {isEditingExpense && (
                          <button
                            type="button"
                            onClick={() => {
                              setIsEditingExpense(false);
                              setEditingExpenseId(null);
                              setNewExpenseData({
                                category: 'Electricity',
                                description: '',
                                payeeType: 'Other',
                                payee: '',
                                amount: '',
                                expenseDate: new Date().toISOString().split('T')[0],
                                dueDate: new Date().toISOString().split('T')[0],
                                txnType: 'Staff - Advance',
                                paymentMethod: 'Cash',
                                status: 'Should Pay Today',
                                notes: ''
                              });
                            }}
                            className="w-full bg-slate-200 hover:bg-slate-300 text-slate-700 font-bold py-1.5 rounded text-xs transition cursor-pointer"
                          >
                            Cancel Edit
                          </button>
                        )}
                      </div>
                    </form>
                  </div>

                  {/* Table: Operating Expenses Log */}
                  <div className="lg:col-span-2 bg-white rounded-xl shadow-sm border border-slate-200 p-5 space-y-4">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b pb-2">
                      <div>
                        <h3 className="font-bold text-sm text-slate-800 flex items-center gap-2">
                          <FileText className="w-4 h-4 text-blue-600" />
                          Operating Expenses Log
                        </h3>
                        <p className="text-[11px] text-slate-500">Utilities, salaries, refreshments, and facility maintenance</p>
                      </div>

                      {/* Filter by Category */}
                      <div className="flex flex-wrap items-center gap-2 text-xs">
                        <select
                          value={expenseFilterCategory}
                          onChange={(e) => setExpenseFilterCategory(e.target.value)}
                          className="bg-slate-50 border border-slate-300 rounded px-2 py-1 text-slate-700 outline-none"
                        >
                          <option value="ALL">All Categories</option>
                          {expenseCategories.map(c => (
                            <option key={c} value={c}>{c}</option>
                          ))}
                        </select>

                        <select
                          value={expenseFilterStatus}
                          onChange={(e) => setExpenseFilterStatus(e.target.value)}
                          className="bg-slate-50 border border-slate-300 rounded px-2 py-1 text-slate-700 outline-none"
                        >
                          <option value="ALL">All Status</option>
                          <option value="Paid">Paid</option>
                          <option value="Should Pay Today">Should Pay Today</option>
                          <option value="Pending">Pending</option>
                        </select>
                      </div>
                    </div>

                    <div className="overflow-x-auto border border-slate-200 rounded-lg">
                      <table className="w-full text-left text-xs border-collapse">
                        <thead>
                          <tr className="bg-slate-100 text-slate-700 font-bold uppercase text-[10px]">
                            <th className="py-2 px-3">Date</th>
                            <th className="py-2 px-3">Txn Type</th>
                            <th className="py-2 px-3">Category</th>
                            <th className="py-2 px-3">Description</th>
                            <th className="py-2 px-3">Other / Payee</th>
                            <th className="py-2 px-3">Method</th>
                            <th className="py-2 px-3 text-right">Amount (LKR)</th>
                            <th className="py-2 px-3 text-center">Status</th>
                            <th className="py-2 px-3 text-center">Action</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-200">
                          {expenses
                            .filter(e => e.payeeType !== 'Worker')
                            .filter(e => expenseFilterCategory === 'ALL' || e.category === expenseFilterCategory)
                            .filter(e => expenseFilterStatus === 'ALL' || e.status === expenseFilterStatus)
                            .map((exp) => (
                              <tr key={exp.id || exp._id} className="hover:bg-slate-50">
                                <td className="py-2 px-3 font-mono text-slate-600">{exp.expenseDate}</td>
                                <td className="py-2 px-3">
                                  <span className="bg-blue-50 text-blue-700 px-2 py-0.5 rounded text-[10px] font-bold">
                                    {exp.txnType || 'Expense'}
                                  </span>
                                </td>
                                <td className="py-2 px-3">
                                  <span className="bg-slate-100 text-slate-700 px-2 py-0.5 rounded text-[10px] font-bold">
                                    {exp.category}
                                  </span>
                                </td>
                                <td className="py-2 px-3 font-semibold text-slate-800">{exp.description}</td>
                                <td className="py-2 px-3 text-slate-600">{exp.payee || '-'}</td>
                                <td className="py-2 px-3 font-mono text-slate-600">{exp.paymentMethod || 'Cash'}</td>
                                <td className="py-2 px-3 text-right font-mono font-bold text-slate-900">
                                  {Number(exp.amount).toLocaleString(undefined, { minimumFractionDigits: 2 })}
                                </td>
                                <td className="py-2 px-3 text-center">
                                  <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${exp.status === 'Paid'
                                    ? 'bg-emerald-100 text-emerald-800'
                                    : exp.status === 'Should Pay Today'
                                      ? 'bg-rose-100 text-rose-800 animate-pulse'
                                      : 'bg-amber-100 text-amber-800'
                                    }`}>
                                    {exp.status}
                                  </span>
                                </td>
                                <td className="py-2 px-3 text-center">
                                  <div className="flex items-center justify-center gap-1">
                                    <button
                                      type="button"
                                      onClick={() => handleEditExpense(exp)}
                                      className="text-slate-400 hover:text-blue-600 p-1 transition cursor-pointer"
                                      title="Edit Expense"
                                    >
                                      <Edit3 className="w-3.5 h-3.5" />
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => handleDeleteExpense(exp.id || exp._id)}
                                      className="text-slate-400 hover:text-rose-600 p-1 transition cursor-pointer"
                                      title="Delete Expense"
                                    >
                                      <Trash2 className="w-3.5 h-3.5" />
                                    </button>
                                  </div>
                                </td>
                              </tr>
                            ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </div>

                {/* Separate Worker Expenses List with Dates & Worker Name Search */}
                <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-5 space-y-4">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b pb-3">
                    <div>
                      <h3 className="font-bold text-sm text-slate-900 flex items-center gap-2">
                        <User className="w-4 h-4 text-indigo-600" />
                        Worker Expenses Log
                      </h3>
                    </div>

                    <div className="relative w-full sm:w-72">
                      <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-2.5" />
                      <input
                        type="text"
                        value={workerSearchQuery}
                        onChange={(e) => setWorkerSearchQuery(e.target.value)}
                        placeholder="Search worker by name..."
                        className="w-full bg-slate-50 border border-slate-300 rounded-lg pl-8 pr-3 py-1.5 text-xs text-slate-800 outline-none focus:ring-1 focus:ring-indigo-500"
                      />
                    </div>
                  </div>

                  <div className="overflow-x-auto border border-slate-200 rounded-lg">
                    <table className="w-full text-left text-xs border-collapse">
                      <thead>
                        <tr className="bg-slate-900 text-white font-bold uppercase text-[10px] tracking-wider">
                          <th className="py-2.5 px-3">Date</th>
                          <th className="py-2.5 px-3">Txn Type</th>
                          <th className="py-2.5 px-3">Worker Name</th>
                          <th className="py-2.5 px-3">Category</th>
                          <th className="py-2.5 px-3">Description</th>
                          <th className="py-2.5 px-3">Method</th>
                          <th className="py-2.5 px-3 text-right">Amount (LKR)</th>
                          <th className="py-2.5 px-3 text-center">Status</th>
                          <th className="py-2.5 px-3 text-center">Action</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-200 bg-white">
                        {(() => {
                          const workerExpenses = expenses
                            .filter(e => e.payeeType === 'Worker')
                            .filter(e => {
                              if (!workerSearchQuery.trim()) return true;
                              return (e.payee || '').toLowerCase().includes(workerSearchQuery.trim().toLowerCase());
                            });

                          if (workerExpenses.length === 0) {
                            return (
                              <tr>
                                <td colSpan="8" className="py-8 text-center text-slate-400">
                                  No worker expenses recorded{workerSearchQuery ? ` matching "${workerSearchQuery}"` : ''}.
                                </td>
                              </tr>
                            );
                          }

                          return workerExpenses.map((exp) => (
                            <tr key={exp.id || exp._id} className="hover:bg-slate-50">
                              <td className="py-2.5 px-3 font-mono text-slate-600">{exp.expenseDate}</td>
                              <td className="py-2.5 px-3">
                                <span className="bg-blue-50 text-blue-700 px-2 py-0.5 rounded text-[10px] font-bold">
                                  {exp.txnType || 'Expense'}
                                </span>
                              </td>
                              <td className="py-2.5 px-3 font-bold text-indigo-700">{exp.payee || '-'}</td>
                              <td className="py-2.5 px-3">
                                <span className="bg-slate-100 text-slate-700 px-2 py-0.5 rounded text-[10px] font-bold">
                                  {exp.category}
                                </span>
                              </td>
                              <td className="py-2.5 px-3 font-semibold text-slate-800">{exp.description}</td>
                              <td className="py-2.5 px-3 font-mono text-slate-600">{exp.paymentMethod || 'Cash'}</td>
                              <td className="py-2.5 px-3 text-right font-mono font-bold text-slate-900">
                                {Number(exp.amount).toLocaleString(undefined, { minimumFractionDigits: 2 })}
                              </td>
                              <td className="py-2.5 px-3 text-center">
                                <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${exp.status === 'Paid'
                                  ? 'bg-emerald-100 text-emerald-800'
                                  : exp.status === 'Should Pay Today'
                                    ? 'bg-rose-100 text-rose-800 animate-pulse'
                                    : 'bg-amber-100 text-amber-800'
                                  }`}>
                                  {exp.status}
                                </span>
                              </td>
                              <td className="py-2.5 px-3 text-center">
                                <div className="flex items-center justify-center gap-1">
                                  <button
                                    type="button"
                                    onClick={() => handleEditExpense(exp)}
                                    className="text-slate-400 hover:text-blue-600 p-1 transition cursor-pointer"
                                    title="Edit Expense"
                                  >
                                    <Edit3 className="w-3.5 h-3.5" />
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => handleDeleteExpense(exp.id || exp._id)}
                                    className="text-slate-400 hover:text-rose-600 p-1 transition cursor-pointer"
                                    title="Delete Expense"
                                  >
                                    <Trash2 className="w-3.5 h-3.5" />
                                  </button>
                                </div>
                              </td>
                            </tr>
                          ));
                        })()}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            )}

            {/* =========================================================================
            Sub-View 2: Pay Today (PAYMENTS REQUIRING ATTENTION - TODAY)
            Exact Replica of User's Excel "TODAY_REMINDERS" from Reference Screenshots
            ========================================================================= */}
            {expenseSubTab === 'pay_today' && (
              <div className="space-y-6">
                {/* Pay Today Metric Highlight Cards */}
                <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                  <div className="bg-gradient-to-br from-rose-950 to-slate-900 text-white rounded-xl p-5 border border-rose-600/70 shadow-sm">
                    <span className="text-xs font-bold text-rose-400 uppercase tracking-wider block mb-1">
                      Total Should Pay Today
                    </span>
                    <div className="text-2xl font-black font-mono tracking-tight text-white">
                      LKR {Number(financials.expensesShouldPayToday || 0).toLocaleString(undefined, { minimumFractionDigits: 2 })}
                    </div>
                    <p className="text-[11px] text-rose-300/80 mt-1">Due Today + Overdue Invoices</p>
                  </div>

                  <div className="bg-white rounded-xl p-5 border border-slate-200 shadow-sm">
                    <span className="text-xs font-bold text-rose-700 uppercase tracking-wider block mb-1">
                      Overdue Invoices
                    </span>
                    <div className="text-2xl font-black font-mono text-rose-600">
                      {(financials.paymentsRequiringAttentionToday || []).filter(i => i.status === 'OVERDUE' || (i.dueDate && i.dueDate < financials.todayStr)).length} Bills
                    </div>
                    <p className="text-[11px] text-slate-500 mt-1">Past designated credit terms</p>
                  </div>

                  <div className="bg-white rounded-xl p-5 border border-slate-200 shadow-sm">
                    <span className="text-xs font-bold text-blue-700 uppercase tracking-wider block mb-1">
                      Invoices Due Today
                    </span>
                    <div className="text-2xl font-black font-mono text-blue-600">
                      {(financials.paymentsRequiringAttentionToday || []).filter(i => i.dueDate === financials.todayStr).length} Bills
                    </div>
                    <p className="text-[11px] text-slate-500 mt-1">Due for payment today ({financials.todayStr})</p>
                  </div>

                  <div className="bg-white rounded-xl p-5 border border-slate-200 shadow-sm">
                    <span className="text-xs font-bold text-emerald-700 uppercase tracking-wider block mb-1">
                      Settled Expenses Today
                    </span>
                    <div className="text-2xl font-black font-mono text-emerald-600">
                      LKR {Number(financials.expensesPaidToday || 0).toLocaleString()}
                    </div>
                    <p className="text-[11px] text-slate-500 mt-1">Payments recorded today</p>
                  </div>
                </div>

                {/* BANNER: "PAYMENTS REQUIRING ATTENTION - TODAY" TABLE */}
                <div className="bg-white rounded-xl shadow-md border border-rose-200 overflow-hidden">
                  <div className="bg-gradient-to-r from-red-800 via-rose-900 to-red-950 text-white p-4">
                    <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
                      <div>
                        <h2 className="text-base font-black uppercase tracking-wider flex items-center gap-2">
                          <AlertTriangle className="w-5 h-5 text-amber-300 animate-pulse" />
                          PAYMENTS REQUIRING ATTENTION - TODAY
                        </h2>
                      </div>

                      {/* Filter chips */}
                      <div className="flex items-center gap-2 text-xs">
                        <span className="text-rose-300 font-semibold text-[11px]">Filter:</span>
                        {['ALL', 'OVERDUE', 'DUE TODAY'].map((filterMode) => (
                          <button
                            key={filterMode}
                            onClick={() => setAttentionFilter(filterMode)}
                            className={`px-3 py-1 rounded font-bold transition text-xs cursor-pointer ${attentionFilter === filterMode
                              ? 'bg-white text-rose-900 shadow'
                              : 'bg-rose-950/60 text-rose-200 hover:bg-rose-900/60'
                              }`}
                          >
                            {filterMode}
                          </button>
                        ))}
                        <button
                          onClick={loadFinancials}
                          className="p-1.5 bg-rose-900/80 hover:bg-rose-800 text-white rounded transition ml-1 cursor-pointer"
                          title="Refresh Live Financials"
                        >
                          <RefreshCw className={`w-3.5 h-3.5 ${loadingFinancials ? 'animate-spin' : ''}`} />
                        </button>
                      </div>
                    </div>
                  </div>

                  {/* Table of Attention Invoices */}
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs border-collapse">
                      <thead>
                        <tr className="bg-slate-900 text-white font-mono text-[11px] uppercase tracking-wider">
                          <th className="py-2.5 px-3">Invoice_ID</th>
                          <th className="py-2.5 px-3">Supplier_Name</th>
                          <th className="py-2.5 px-3">Invoice_No</th>
                          <th className="py-2.5 px-3">PO/GRN_No</th>
                          <th className="py-2.5 px-3">Invoice_Date</th>
                          <th className="py-2.5 px-3 text-center">Credit_Days</th>
                          <th className="py-2.5 px-3">Due_Date</th>
                          <th className="py-2.5 px-3 text-right">Invoice_Amount</th>
                          <th className="py-2.5 px-3 text-right">Amount_Paid</th>
                          <th className="py-2.5 px-3 text-right">Balance</th>
                          <th className="py-2.5 px-3 text-center">Status</th>
                          <th className="py-2.5 px-3 text-center">Days_Overdue</th>
                          <th className="py-2.5 px-3 text-center">Reminder</th>
                          <th className="py-2.5 px-3 text-center">Action</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-200 bg-white">
                        {(() => {
                          const list = (financials.paymentsRequiringAttentionToday || []).filter((inv) => {
                            if (attentionFilter === 'OVERDUE') return inv.attentionReason === 'OVERDUE' || inv.status === 'OVERDUE';
                            if (attentionFilter === 'DUE TODAY') return inv.attentionReason === 'DUE TODAY' || inv.dueDate === financials.todayStr;
                            return true;
                          });

                          if (list.length === 0) {
                            return (
                              <tr>
                                <td colSpan="14" className="py-8 text-center text-slate-500">
                                  <CheckCircle2 className="w-8 h-8 text-emerald-500 mx-auto mb-2" />
                                  <p className="font-bold text-sm text-slate-700">No Pending Payments Requiring Attention Today!</p>
                                  <p className="text-xs text-slate-400">All supplier invoices are within credit limits or fully settled.</p>
                                </td>
                              </tr>
                            );
                          }

                          return list.map((inv) => {
                            const isOverdue = inv.status === 'OVERDUE' || (inv.dueDate && inv.dueDate < financials.todayStr);
                            return (
                              <tr key={inv.id || inv._id} className="hover:bg-rose-50/50 transition">
                                <td className="py-2.5 px-3 font-mono font-bold text-slate-700">{inv.invoiceId}</td>
                                <td className="py-2.5 px-3 font-bold text-slate-900">{inv.supplierName}</td>
                                <td className="py-2.5 px-3 font-mono font-semibold text-blue-700">{inv.invoiceNo}</td>
                                <td className="py-2.5 px-3 font-mono text-slate-500">{inv.poGrnNo || '-'}</td>
                                <td className="py-2.5 px-3 font-mono text-slate-600">{inv.invoiceDate}</td>
                                <td className="py-2.5 px-3 text-center font-mono font-bold text-slate-700">{inv.creditDays}d</td>
                                <td className="py-2.5 px-3 font-mono font-bold text-slate-800">{inv.dueDate}</td>
                                <td className="py-2.5 px-3 text-right font-mono text-slate-800">
                                  {Number(inv.invoiceAmount).toLocaleString(undefined, { minimumFractionDigits: 2 })}
                                </td>
                                <td className="py-2.5 px-3 text-right font-mono text-emerald-700 font-bold">
                                  {Number(inv.amountPaid || 0).toLocaleString(undefined, { minimumFractionDigits: 2 })}
                                </td>
                                <td className="py-2.5 px-3 text-right font-mono font-black text-rose-700 bg-rose-50/70">
                                  {Number(inv.balance).toLocaleString(undefined, { minimumFractionDigits: 2 })}
                                </td>
                                <td className="py-2.5 px-3 text-center">
                                  <span className={`px-2 py-0.5 rounded text-[10px] font-black uppercase ${isOverdue ? 'bg-red-100 text-red-800 border border-red-300' : 'bg-blue-100 text-blue-800'
                                    }`}>
                                    {isOverdue ? 'OVERDUE' : 'DUE TODAY'}
                                  </span>
                                </td>
                                <td className="py-2.5 px-3 text-center font-mono font-bold text-rose-700">
                                  {inv.daysOverdue > 0 ? `+${inv.daysOverdue}` : 'Today'}
                                </td>
                                <td className="py-2.5 px-3 text-center">
                                  <span className="bg-red-700 text-white font-black text-[10px] px-2 py-0.5 rounded uppercase tracking-wider animate-pulse shadow-xs">
                                    URGENT
                                  </span>
                                </td>
                                <td className="py-2.5 px-3 text-center">
                                  <button
                                    onClick={() => {
                                      setPayingInvoice(inv);
                                      setPaymentFormData({
                                        amount: inv.balance,
                                        paymentDate: financials.todayStr,
                                        method: 'Cheque',
                                        chequeNo: '',
                                        chequeIssueDate: financials.todayStr,
                                        chequeStatus: 'Issued',
                                        clearedDate: '',
                                        bankAccount: 'Commercial Bank - Main',
                                        notes: `Settlement for Invoice ${inv.invoiceNo} (${inv.supplierName})`
                                      });
                                    }}
                                    className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold px-3 py-1 rounded text-xs transition shadow flex items-center gap-1 mx-auto cursor-pointer"
                                  >
                                    <CreditCard className="w-3 h-3" />
                                    Pay Now
                                  </button>
                                </td>
                              </tr>
                            );
                          });
                        })()}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            )}

            {/* =========================================================================
            Sub-View 3: Expen/Group (FINANCIAL BREAKDOWN & CATEGORY GROUPING)
            ========================================================================= */}
            {expenseSubTab === 'analysis' && (
              <div className="space-y-6">
                <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6 space-y-6">
                  <div className="border-b pb-3 flex items-center justify-between">
                    <div>
                      <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
                        <Layers className="w-5 h-5 text-indigo-600" />
                        Expense & Revenue Group Analysis
                      </h2>
                    </div>
                  </div>

                  {/* Grouping Cards */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    {/* 1. Expense Breakdown by Category */}
                    {/* 1. Dynamic Expense Category Breakdown from Real Database */}
                    <div className="border border-slate-200 rounded-xl p-4 bg-slate-50/50 space-y-3">
                      <h3 className="font-bold text-xs uppercase tracking-wider text-slate-700 flex items-center justify-between">
                        <span className="flex items-center gap-1.5">
                          <TrendingDown className="w-4 h-4 text-rose-600" />
                          Expense Category Breakdown
                        </span>
                        <span className="font-mono text-rose-700 font-bold">
                          Total: LKR {Number(financials.totalExpensesPaid || 0).toLocaleString(undefined, { minimumFractionDigits: 2 })}
                        </span>
                      </h3>

                      <div className="space-y-2">
                        {(() => {
                          // Aggregate expenses by category
                          const categoryMap = {};
                          expenses.forEach(e => {
                            const cat = e.category || 'Other Operating Expense';
                            categoryMap[cat] = (categoryMap[cat] || 0) + Number(e.amount || 0);
                          });

                          // Also include supplier payables
                          if (financials.supplierPayablesTotal > 0) {
                            categoryMap['Supplier Invoices'] = financials.supplierPayablesTotal;
                          }

                          const entries = Object.entries(categoryMap).sort((a, b) => b[1] - a[1]);
                          const totalExp = (financials.totalExpensesPaid + (financials.supplierPayablesTotal || 0)) || 1;
                          const maxVal = Math.max(...entries.map(e => e[1]), 1);

                          if (entries.length === 0) {
                            return (
                              <div className="bg-white p-6 rounded-lg border border-slate-200 text-center space-y-1 text-slate-400">
                                <p className="text-xs font-semibold text-slate-600">No expenses recorded yet.</p>
                                <p className="text-[11px] text-slate-400">
                                  Operating expenses and supplier settlements will dynamically calculate here.
                                </p>
                              </div>
                            );
                          }

                          return entries.map(([category, amount]) => {
                            const pct = Math.round((amount / totalExp) * 100);
                            return (
                              <div key={category} className="bg-white p-2.5 rounded-lg border border-slate-200 text-xs space-y-1">
                                <div className="flex justify-between font-bold text-slate-800">
                                  <span>{category}</span>
                                  <span className="font-mono text-rose-800 font-bold">
                                    LKR {Number(amount).toLocaleString(undefined, { minimumFractionDigits: 2 })} ({pct}%)
                                  </span>
                                </div>
                                <div className="w-full bg-slate-100 h-2 rounded-full overflow-hidden">
                                  <div
                                    className="bg-rose-500 h-full rounded-full transition-all duration-500"
                                    style={{ width: `${Math.min(100, Math.round((amount / maxVal) * 100))}%` }}
                                  ></div>
                                </div>
                              </div>
                            );
                          });
                        })()}
                      </div>
                    </div>

                    {/* 2. Dynamic Revenue Streams by Service Package from Real Database */}
                    <div className="border border-slate-200 rounded-xl p-4 bg-slate-50/50 space-y-3">
                      <h3 className="font-bold text-xs uppercase tracking-wider text-slate-700 flex items-center justify-between">
                        <span className="flex items-center gap-1.5">
                          <TrendingUp className="w-4 h-4 text-emerald-600" />
                          Revenue Streams by Service Package
                        </span>
                        <span className="font-mono text-emerald-700 font-bold">
                          Total: LKR {Number(financials.totalRevenue || 0).toLocaleString(undefined, { minimumFractionDigits: 2 })}
                        </span>
                      </h3>

                      <div className="space-y-2">
                        {(() => {
                          // Aggregate real revenue from completed services
                          const serviceRevenueMap = {};
                          const serviceCountMap = {};

                          allServices.forEach(s => {
                            const type = s.serviceType || 'Standard Service';
                            const amt = Number(s.billTotal || s.grandTotal || s.totalAmount || (Number(s.laborCharges || 0) + Number(s.partsTotal || 0))) || 0;
                            serviceRevenueMap[type] = (serviceRevenueMap[type] || 0) + amt;
                            serviceCountMap[type] = (serviceCountMap[type] || 0) + 1;
                          });

                          const entries = Object.entries(serviceRevenueMap).sort((a, b) => b[1] - a[1]);
                          const totalRev = Number(financials.totalRevenue) || entries.reduce((sum, e) => sum + e[1], 0) || 0;
                          const maxVal = Math.max(...entries.map(e => e[1]), 1);

                          if (entries.length === 0) {
                            return (
                              <div className="bg-white p-6 rounded-lg border border-slate-200 text-center space-y-1 text-slate-400">
                                <p className="text-xs font-semibold text-slate-600">No service revenue recorded yet.</p>
                                <p className="text-[11px] text-slate-400">
                                  Completed vehicle services will dynamically display their aggregated revenue and job count here.
                                </p>
                              </div>
                            );
                          }

                          return entries.map(([serviceType, amount]) => {
                            const pct = totalRev > 0 ? Math.round((amount / totalRev) * 100) : 0;
                            const jobCount = serviceCountMap[serviceType] || 0;
                            return (
                              <div key={serviceType} className="bg-white p-2.5 rounded-lg border border-slate-200 text-xs space-y-1">
                                <div className="flex justify-between font-bold text-slate-800">
                                  <span className="flex items-center gap-1.5">
                                    <span className="w-2 h-2 rounded-full bg-emerald-500"></span>
                                    {serviceType}
                                    <span className="text-[10px] text-slate-400 font-normal">
                                      ({jobCount} {jobCount === 1 ? 'job' : 'jobs'})
                                    </span>
                                  </span>
                                  <span className="font-mono text-emerald-800 font-bold">
                                    LKR {Number(amount).toLocaleString(undefined, { minimumFractionDigits: 2 })} ({pct}%)
                                  </span>
                                </div>
                                <div className="w-full bg-slate-100 h-2 rounded-full overflow-hidden mt-1">
                                  <div
                                    className="bg-emerald-500 h-full rounded-full transition-all duration-500"
                                    style={{ width: `${Math.min(100, Math.round((amount / maxVal) * 100))}%` }}
                                  ></div>
                                </div>
                              </div>
                            );
                          });
                        })()}
                      </div>
                    </div>
                  </div>

                  {/* =========================================================================
                      PERIOD FINANCIAL STATEMENT: TOTAL REVENUE & EXPENSES BY DATE / MONTH
                      ========================================================================= */}
                  <div className="border-t-2 border-slate-200 pt-6 space-y-5">
                    <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 bg-slate-900 text-white p-5 rounded-xl shadow-sm">
                      <div>
                        <h3 className="text-base font-black uppercase tracking-wide flex items-center gap-2">
                          <Calculator className="w-5 h-5 text-indigo-400" />
                          Period Financial Report (Revenue & Expenses by Date / Month)
                        </h3>
                      </div>

                      {/* Filter Controls */}
                      <div className="flex flex-wrap items-center gap-2">
                        {/* Filter Type Pills */}
                        <div className="bg-slate-800 p-1 rounded-lg border border-slate-700 flex gap-1 text-xs">
                          <button
                            type="button"
                            onClick={() => setReportFilterType('month')}
                            className={`px-3 py-1.5 rounded-md font-bold transition cursor-pointer flex items-center gap-1 ${reportFilterType === 'month' ? 'bg-indigo-600 text-white shadow' : 'text-slate-300 hover:text-white'
                              }`}
                          >
                            <Calendar className="w-3.5 h-3.5" />
                            By Month
                          </button>
                          <button
                            type="button"
                            onClick={() => setReportFilterType('date')}
                            className={`px-3 py-1.5 rounded-md font-bold transition cursor-pointer flex items-center gap-1 ${reportFilterType === 'date' ? 'bg-indigo-600 text-white shadow' : 'text-slate-300 hover:text-white'
                              }`}
                          >
                            <CalendarCheck className="w-3.5 h-3.5" />
                            Single Date
                          </button>
                          <button
                            type="button"
                            onClick={() => setReportFilterType('range')}
                            className={`px-3 py-1.5 rounded-md font-bold transition cursor-pointer flex items-center gap-1 ${reportFilterType === 'range' ? 'bg-indigo-600 text-white shadow' : 'text-slate-300 hover:text-white'
                              }`}
                          >
                            <Clock className="w-3.5 h-3.5" />
                            Date Range
                          </button>
                          <button
                            type="button"
                            onClick={() => setReportFilterType('all')}
                            className={`px-3 py-1.5 rounded-md font-bold transition cursor-pointer flex items-center gap-1 ${reportFilterType === 'all' ? 'bg-indigo-600 text-white shadow' : 'text-slate-300 hover:text-white'
                              }`}
                          >
                            <Layers className="w-3.5 h-3.5" />
                            All Time
                          </button>
                        </div>
                      </div>
                    </div>

                    {/* Date Selector Inputs Bar */}
                    <div className="bg-indigo-50/70 border border-indigo-200 rounded-xl p-4 flex flex-wrap items-center justify-between gap-4">
                      <div className="flex flex-wrap items-center gap-3 text-xs">
                        {reportFilterType === 'month' && (
                          <div className="flex items-center gap-2">
                            <label className="font-bold text-slate-700 uppercase">Select Month:</label>
                            <input
                              type="month"
                              value={reportMonth}
                              onChange={(e) => setReportMonth(e.target.value)}
                              className="bg-white border-2 border-indigo-400 rounded-lg px-3 py-1.5 font-bold font-mono text-slate-900 outline-none shadow-2xs cursor-pointer"
                            />
                          </div>
                        )}

                        {reportFilterType === 'date' && (
                          <div className="flex items-center gap-2">
                            <label className="font-bold text-slate-700 uppercase">Select Date:</label>
                            <input
                              type="date"
                              value={reportDate}
                              onChange={(e) => setReportDate(e.target.value)}
                              className="bg-white border-2 border-indigo-400 rounded-lg px-3 py-1.5 font-bold font-mono text-slate-900 outline-none shadow-2xs cursor-pointer"
                            />
                            <button
                              type="button"
                              onClick={() => setReportDate(new Date().toISOString().split('T')[0])}
                              className="bg-white hover:bg-slate-100 text-slate-700 border border-slate-300 px-2.5 py-1.5 rounded-lg font-bold cursor-pointer"
                            >
                              Today
                            </button>
                          </div>
                        )}

                        {reportFilterType === 'range' && (
                          <div className="flex flex-wrap items-center gap-2">
                            <label className="font-bold text-slate-700 uppercase">From:</label>
                            <input
                              type="date"
                              value={reportStartDate}
                              onChange={(e) => setReportStartDate(e.target.value)}
                              className="bg-white border-2 border-indigo-400 rounded-lg px-2.5 py-1.5 font-bold font-mono text-slate-900 outline-none shadow-2xs cursor-pointer"
                            />
                            <label className="font-bold text-slate-700 uppercase">To:</label>
                            <input
                              type="date"
                              value={reportEndDate}
                              onChange={(e) => setReportEndDate(e.target.value)}
                              className="bg-white border-2 border-indigo-400 rounded-lg px-2.5 py-1.5 font-bold font-mono text-slate-900 outline-none shadow-2xs cursor-pointer"
                            />
                          </div>
                        )}

                        {reportFilterType === 'all' && (
                          <span className="font-bold text-indigo-900 bg-white px-3 py-1.5 rounded-lg border border-indigo-200">
                            Showing All Recorded Historical Transactions
                          </span>
                        )}
                      </div>

                      <div className="text-xs text-slate-600 font-medium">
                        Showing results for: <strong className="text-indigo-900 font-mono font-bold">
                          {reportFilterType === 'month' ? reportMonth : reportFilterType === 'date' ? reportDate : reportFilterType === 'range' ? `${reportStartDate} to ${reportEndDate}` : 'All Time'}
                        </strong>
                      </div>
                    </div>

                    {/* Detailed Itemized Ledger for Selected Period */}
                    <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
                      {/* Tabs for Ledger */}
                      <div className="bg-slate-100 border-b border-slate-200 px-4 py-2 flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2 text-xs">
                          <span className="font-bold text-slate-700 uppercase mr-1">Period Records:</span>
                          <button
                            type="button"
                            onClick={() => setReportViewTab('all')}
                            className={`px-3 py-1 rounded-md font-bold transition cursor-pointer ${reportViewTab === 'all' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
                              }`}
                          >
                            All ({periodFilteredServices.length + periodFilteredExpenses.length + periodFilteredSupplierPayments.length})
                          </button>
                          <button
                            type="button"
                            onClick={() => setReportViewTab('revenue')}
                            className={`px-3 py-1 rounded-md font-bold transition cursor-pointer flex items-center gap-1 ${reportViewTab === 'revenue' ? 'bg-emerald-600 text-white shadow-xs' : 'text-emerald-800 hover:bg-emerald-50'
                              }`}
                          >
                            <TrendingUp className="w-3.5 h-3.5" />
                            Revenue Services ({periodFilteredServices.length})
                          </button>
                          <button
                            type="button"
                            onClick={() => setReportViewTab('expenses')}
                            className={`px-3 py-1 rounded-md font-bold transition cursor-pointer flex items-center gap-1 ${reportViewTab === 'expenses' ? 'bg-rose-600 text-white shadow-xs' : 'text-rose-800 hover:bg-rose-50'
                              }`}
                          >
                            <TrendingDown className="w-3.5 h-3.5" />
                            Expenses ({periodFilteredExpenses.length + periodFilteredSupplierPayments.length})
                          </button>
                        </div>

                        <span className="text-[11px] text-slate-500 font-mono">
                          Period Balance: LKR {Number(periodNetProfit).toLocaleString()}
                        </span>
                      </div>

                      {/* Tables */}
                      <div className="p-4 space-y-4">
                        {/* 1. Services Revenue Table */}
                        {(reportViewTab === 'all' || reportViewTab === 'revenue') && (
                          <div className="space-y-2">
                            <h4 className="font-bold text-xs uppercase tracking-wider text-emerald-800 flex items-center justify-between">
                              <span className="flex items-center gap-1.5">
                                <TrendingUp className="w-4 h-4 text-emerald-600" />
                                Revenue from Customer Vehicle Services ({periodFilteredServices.length})
                              </span>
                              <span className="font-mono text-sm text-emerald-700">
                                Subtotal: LKR {Number(periodRevenueTotal).toLocaleString()}
                              </span>
                            </h4>

                            {periodFilteredServices.length === 0 ? (
                              <div className="p-4 text-center text-xs text-slate-400 bg-slate-50 rounded-lg">
                                No vehicle services recorded on the selected date / period.
                              </div>
                            ) : (
                              <div className="overflow-x-auto border border-slate-200 rounded-lg">
                                <table className="w-full text-xs text-left">
                                  <thead className="bg-slate-50 text-slate-700 uppercase font-bold text-[10px]">
                                    <tr>
                                      <th className="py-2 px-3">Date</th>
                                      <th className="py-2 px-3">Bill / Inv No</th>
                                      <th className="py-2 px-3">Vehicle No</th>
                                      <th className="py-2 px-3">Customer</th>
                                      <th className="py-2 px-3">Service Package / Job</th>
                                      <th className="py-2 px-3">Method</th>
                                      <th className="py-2 px-3 text-right">Amount (LKR)</th>
                                      <th className="py-2 px-3 text-center">Action</th>
                                    </tr>
                                  </thead>
                                  <tbody className="divide-y divide-slate-200">
                                    {periodFilteredServices.map((srv, idx) => (
                                      <tr key={srv._id || srv.id || idx} className="hover:bg-emerald-50/40">
                                        <td className="py-2 px-3 font-mono text-slate-600">{srv.serviceDate}</td>
                                        <td className="py-2 px-3 font-mono font-bold text-blue-700">{srv.invoiceNo || srv.serviceNo}</td>
                                        <td className="py-2 px-3 font-mono font-bold text-slate-900">{srv.vehicleNo}</td>
                                        <td className="py-2 px-3 text-slate-800 font-semibold">{srv.csName || 'Valued Customer'}</td>
                                        <td className="py-2 px-3 text-slate-700">{srv.serviceType}</td>
                                        <td className="py-2 px-3 font-mono text-slate-600">{srv.paymentType || srv.paymentMethod || 'Cash'}</td>
                                        <td className="py-2 px-3 text-right font-mono font-bold text-emerald-700">
                                          {Number(srv.billTotal || srv.grandTotal || srv.totalAmount || 0).toLocaleString(undefined, { minimumFractionDigits: 2 })}
                                        </td>
                                        <td className="py-2 px-3 text-center">
                                          <div className="inline-flex items-center gap-1.5">
                                            <a
                                              href={`/bill/${encodeURIComponent(srv._id || srv.id || srv.invoiceNo)}`}
                                              target="_blank"
                                              rel="noopener noreferrer"
                                              className="text-xs bg-blue-50 text-blue-700 hover:bg-blue-600 hover:text-white px-2.5 py-1 rounded transition font-bold cursor-pointer inline-flex items-center gap-1"
                                              title="Open and Print Bill in Another Page"
                                            >
                                              <Printer className="w-3 h-3" />
                                              Print Bill
                                            </a>
                                            <a
                                              href={`/bill/${encodeURIComponent(srv._id || srv.id || srv.invoiceNo)}?demo=1`}
                                              target="_blank"
                                              rel="noopener noreferrer"
                                              className="text-xs bg-amber-50 text-amber-700 hover:bg-amber-600 hover:text-white px-2.5 py-1 rounded transition font-bold cursor-pointer inline-flex items-center gap-1"
                                              title="Open Editable Demo Bill in Another Page to Print (Not Saved to Revenue/Expenses)"
                                            >
                                              <Printer className="w-3 h-3" />
                                              Demo Bill
                                            </a>
                                            {(() => {
                                              const srvParts = srv.parts || (srv.items ? srv.items.filter(i => i.itemType === 'item') : []);
                                              if (srvParts.length === 0) return null;
                                              return (
                                                <button
                                                  type="button"
                                                  onClick={() => handleOpenCustomerPartReturn(srv, 0, srvParts[0])}
                                                  className="text-xs bg-rose-50 text-rose-700 hover:bg-rose-600 hover:text-white px-2.5 py-1 rounded transition font-bold cursor-pointer inline-flex items-center gap-1"
                                                  title="Return an item from this service bill"
                                                >
                                                  <RotateCcw className="w-3 h-3" />
                                                  Return Item
                                                </button>
                                              );
                                            })()}
                                          </div>
                                        </td>
                                      </tr>
                                    ))}
                                  </tbody>
                                </table>
                              </div>
                            )}
                          </div>
                        )}

                        {/* 2. Operating Expenses Table */}
                        {(reportViewTab === 'all' || reportViewTab === 'expenses') && (
                          <div className="space-y-2 pt-2">
                            <h4 className="font-bold text-xs uppercase tracking-wider text-rose-800 flex items-center justify-between">
                              <span className="flex items-center gap-1.5">
                                <TrendingDown className="w-4 h-4 text-rose-600" />
                                Operating Expenses Paid ({periodFilteredExpenses.length})
                              </span>
                              <span className="font-mono text-sm text-rose-700">
                                Subtotal: LKR {Number(periodOperatingExpensesTotal).toLocaleString()}
                              </span>
                            </h4>

                            {periodFilteredExpenses.length === 0 ? (
                              <div className="p-4 text-center text-xs text-slate-400 bg-slate-50 rounded-lg">
                                No operating expenses recorded on the selected date / period.
                              </div>
                            ) : (
                              <div className="overflow-x-auto border border-slate-200 rounded-lg">
                                <table className="w-full text-xs text-left">
                                  <thead className="bg-slate-50 text-slate-700 uppercase font-bold text-[10px]">
                                    <tr>
                                      <th className="py-2 px-3">Date</th>
                                      <th className="py-2 px-3">Category</th>
                                      <th className="py-2 px-3">Description</th>
                                      <th className="py-2 px-3">Payee / Vendor</th>
                                      <th className="py-2 px-3">Method</th>
                                      <th className="py-2 px-3 text-right">Amount (LKR)</th>
                                      <th className="py-2 px-3 text-center">Status</th>
                                    </tr>
                                  </thead>
                                  <tbody className="divide-y divide-slate-200">
                                    {periodFilteredExpenses.map((exp, idx) => (
                                      <tr key={exp._id || exp.id || idx} className="hover:bg-rose-50/40">
                                        <td className="py-2 px-3 font-mono text-slate-600">{exp.expenseDate}</td>
                                        <td className="py-2 px-3 font-bold text-slate-800">
                                          <span className="bg-slate-100 px-2 py-0.5 rounded text-[10px]">{exp.category}</span>
                                        </td>
                                        <td className="py-2 px-3 text-slate-800">{exp.description}</td>
                                        <td className="py-2 px-3 text-slate-600">{exp.payee || '-'}</td>
                                        <td className="py-2 px-3 font-mono text-slate-600">{exp.paymentMethod || 'Cash'}</td>
                                        <td className="py-2 px-3 text-right font-mono font-bold text-rose-700">
                                          {Number(exp.amount).toLocaleString(undefined, { minimumFractionDigits: 2 })}
                                        </td>
                                        <td className="py-2 px-3 text-center">
                                          <span className="bg-emerald-100 text-emerald-800 text-[10px] font-bold px-2 py-0.5 rounded">
                                            {exp.status || 'Paid'}
                                          </span>
                                        </td>
                                      </tr>
                                    ))}
                                  </tbody>
                                </table>
                              </div>
                            )}
                          </div>
                        )}

                        {/* 3. Supplier Payments Table */}
                        {(reportViewTab === 'all' || reportViewTab === 'expenses') && (
                          <div className="space-y-2 pt-2">
                            <h4 className="font-bold text-xs uppercase tracking-wider text-blue-900 flex items-center justify-between">
                              <span className="flex items-center gap-1.5">
                                <Truck className="w-4 h-4 text-blue-600" />
                                Supplier Invoice Settlements ({periodFilteredSupplierPayments.length})
                              </span>
                              <span className="font-mono text-sm text-blue-800">
                                Subtotal: LKR {Number(periodSupplierPaymentsTotal).toLocaleString()}
                              </span>
                            </h4>

                            {periodFilteredSupplierPayments.length === 0 ? (
                              <div className="p-4 text-center text-xs text-slate-400 bg-slate-50 rounded-lg">
                                No supplier payments settled on the selected date / period.
                              </div>
                            ) : (
                              <div className="overflow-x-auto border border-slate-200 rounded-lg">
                                <table className="w-full text-xs text-left">
                                  <thead className="bg-slate-50 text-slate-700 uppercase font-bold text-[10px]">
                                    <tr>
                                      <th className="py-2 px-3">Payment Date</th>
                                      <th className="py-2 px-3">Supplier Name</th>
                                      <th className="py-2 px-3">Invoice No</th>
                                      <th className="py-2 px-3">Method</th>
                                      <th className="py-2 px-3">Cheque / Ref No</th>
                                      <th className="py-2 px-3 text-right">Amount Paid (LKR)</th>
                                      <th className="py-2 px-3 text-center">Cheque Status</th>
                                    </tr>
                                  </thead>
                                  <tbody className="divide-y divide-slate-200">
                                    {periodFilteredSupplierPayments.map((p, idx) => (
                                      <tr key={p.id || idx} className="hover:bg-blue-50/40">
                                        <td className="py-2 px-3 font-mono text-slate-600">{p.paymentDate}</td>
                                        <td className="py-2 px-3 font-bold text-slate-900">{p.supplierName}</td>
                                        <td className="py-2 px-3 font-mono text-blue-700">{p.invoiceNo}</td>
                                        <td className="py-2 px-3 font-mono">{p.method}</td>
                                        <td className="py-2 px-3 font-mono text-slate-600">{p.chequeNo || p.bankRef || '-'}</td>
                                        <td className="py-2 px-3 text-right font-mono font-bold text-blue-800">
                                          {Number(p.amount).toLocaleString(undefined, { minimumFractionDigits: 2 })}
                                        </td>
                                        <td className="py-2 px-3 text-center">
                                          <span className="bg-blue-100 text-blue-800 text-[10px] font-bold px-2 py-0.5 rounded">
                                            {p.chequeStatus || 'Cleared'}
                                          </span>
                                        </td>
                                      </tr>
                                    ))}
                                  </tbody>
                                </table>
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        {activeTab === 'Item' && (
          <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6 space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b pb-3">
              <div>
                <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
                  <Package className="w-5 h-5 text-blue-600" />
                  Parts, Lubricants & Consumables Catalog ({catalogItems.length})
                </h2>
                <p className="text-xs text-slate-500">
                  Stock on hand, cost & selling prices, barcode scanning, and category mapping. Supports Add, Edit & Delete.
                </p>
              </div>

              <button
                type="button"
                onClick={() => {
                  if (showItemForm && isEditingItem) {
                    setIsEditingItem(false);
                    setEditingItemId(null);
                    setItemForm(emptyItemForm);
                  }
                  setShowItemForm(!showItemForm);
                }}
                className={`font-bold text-xs px-3.5 py-2 rounded-lg transition flex items-center gap-1.5 cursor-pointer shadow-xs ${showItemForm
                  ? 'bg-slate-200 hover:bg-slate-300 text-slate-800'
                  : 'bg-blue-600 hover:bg-blue-700 text-white'
                  }`}
              >
                {showItemForm ? <X className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
                {showItemForm ? 'Close Form' : 'Add New Item / Part'}
              </button>
            </div>

            {/* Collapsible / Expandable Item Add / Edit Form */}
            {showItemForm && (
              <form onSubmit={handleSaveItem} className="bg-slate-50 border border-slate-200 rounded-xl p-5 space-y-4">
                <div className="flex items-center justify-between border-b border-slate-200 pb-2">
                  <h4 className="font-bold text-sm text-slate-900 flex items-center gap-2">
                    {isEditingItem ? <Edit3 className="w-4 h-4 text-amber-600" /> : <Plus className="w-4 h-4 text-blue-600" />}
                    {isEditingItem ? `Edit Item: ${itemForm.itemCode}` : 'Register New Item in Inventory'}
                  </h4>
                  {isEditingItem && (
                    <span className="text-[10px] bg-amber-100 text-amber-800 font-bold px-2 py-0.5 rounded">
                      Editing Mode
                    </span>
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 text-xs">
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">Item Code *</label>
                    <input
                      type="text"
                      value={itemForm.itemCode}
                      onChange={(e) => setItemForm({ ...itemForm, itemCode: e.target.value.toUpperCase() })}
                      placeholder="e.g. OIL-MOBIL-5W30"
                      className="w-full bg-white border border-slate-300 rounded px-3 py-2 text-slate-900 font-mono font-bold uppercase outline-none focus:ring-1 focus:ring-blue-500"
                      required
                    />
                  </div>

                  <div>
                    <label className="block font-bold text-slate-700 mb-1">Barcode / Part No</label>
                    <input
                      type="text"
                      value={itemForm.barcode}
                      onChange={(e) => setItemForm({ ...itemForm, barcode: e.target.value })}
                      placeholder="e.g. 890123456789"
                      className="w-full bg-white border border-slate-300 rounded px-3 py-2 text-slate-800 font-mono outline-none focus:ring-1 focus:ring-blue-500"
                    />
                  </div>

                  <div className="sm:col-span-2">
                    <label className="block font-bold text-slate-700 mb-1">Description / Name *</label>
                    <input
                      type="text"
                      value={itemForm.description}
                      onChange={(e) => setItemForm({ ...itemForm, description: e.target.value })}
                      placeholder="e.g. Mobil Super 3000 Fully Synthetic 5W-30 4L"
                      className="w-full bg-white border border-slate-300 rounded px-3 py-2 text-slate-900 font-semibold outline-none focus:ring-1 focus:ring-blue-500"
                      required
                    />
                  </div>

                  <div>
                    <label className="block font-bold text-slate-700 mb-1">Category</label>
                    <select
                      value={itemForm.category}
                      onChange={(e) => setItemForm({ ...itemForm, category: e.target.value })}
                      className="w-full bg-white border border-slate-300 rounded px-3 py-2 text-slate-800 font-semibold outline-none"
                    >
                      <option value="Oils & Fluids">Oils & Fluids</option>
                      <option value="Filters">Filters</option>
                      <option value="Brake Components">Brake Components</option>
                      <option value="Batteries">Batteries</option>
                      <option value="Engine Parts">Engine Parts</option>
                      <option value="Accessories">Accessories</option>
                      <option value="General">General Consumables</option>
                    </select>
                  </div>

                  <div>
                    <label className="block font-bold text-slate-700 mb-1">Quantity on Hand</label>
                    <input
                      type="number"
                      value={itemForm.qtyOnHand}
                      onChange={(e) => setItemForm({ ...itemForm, qtyOnHand: e.target.value })}
                      placeholder="0"
                      className="w-full bg-white border border-slate-300 rounded px-3 py-2 text-slate-900 font-mono font-bold outline-none"
                    />
                  </div>

                  <div>
                    <label className="block font-bold text-slate-700 mb-1">Cost Price (LKR)</label>
                    <input
                      type="number"
                      value={itemForm.costPrice}
                      onChange={(e) => setItemForm({ ...itemForm, costPrice: e.target.value })}
                      placeholder="0.00"
                      className="w-full bg-white border border-slate-300 rounded px-3 py-2 text-slate-900 font-mono outline-none"
                    />
                  </div>

                  <div>
                    <label className="block font-bold text-slate-700 mb-1">Selling Price (LKR) *</label>
                    <input
                      type="number"
                      value={itemForm.sellingPrice}
                      onChange={(e) => setItemForm({ ...itemForm, sellingPrice: e.target.value })}
                      placeholder="0.00"
                      className="w-full bg-white border border-slate-300 rounded px-3 py-2 text-slate-900 font-mono font-bold outline-none focus:ring-1 focus:ring-blue-500"
                      required
                    />
                  </div>
                </div>

                <div className="flex items-center gap-3 pt-2">
                  <button
                    type="submit"
                    className="bg-blue-600 hover:bg-blue-700 text-white font-bold px-5 py-2 rounded-lg text-xs transition flex items-center gap-1.5 cursor-pointer shadow-xs"
                  >
                    <Save className="w-4 h-4" />
                    {isEditingItem ? 'Update Item in Catalog' : 'Save Item to Inventory'}
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setItemForm(emptyItemForm);
                      setIsEditingItem(false);
                      setEditingItemId(null);
                      setShowItemForm(false);
                    }}
                    className="bg-slate-200 hover:bg-slate-300 text-slate-700 font-bold px-4 py-2 rounded-lg text-xs transition cursor-pointer"
                  >
                    Cancel
                  </button>
                </div>
              </form>
            )}

            {/* Inventory Table with Edit & Delete Actions */}
            <div className="overflow-x-auto border border-slate-200 rounded-lg">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="bg-slate-900 text-white font-mono text-[11px] uppercase tracking-wider">
                    <th className="py-2.5 px-3">Item Code</th>
                    <th className="py-2.5 px-3">Barcode</th>
                    <th className="py-2.5 px-3">Description</th>
                    <th className="py-2.5 px-3">Category</th>
                    <th className="py-2.5 px-3 text-center">Qty on Hand</th>
                    <th className="py-2.5 px-3 text-right">Cost Price (LKR)</th>
                    <th className="py-2.5 px-3 text-right">Selling Price (LKR)</th>
                    <th className="py-2.5 px-3 text-center">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 bg-white">
                  {catalogItems.length === 0 ? (
                    <tr>
                      <td colSpan="8" className="py-8 text-center text-slate-400">
                        No parts or catalog items registered yet. Click "Add New Item / Part" above to register stock.
                      </td>
                    </tr>
                  ) : (
                    catalogItems.map((item, itemIdx) => {
                      const rowKey = item.id || item._id || item.itemCode;
                      const isRowEditing = editingItemRowId === rowKey;
                      if (isRowEditing) {
                        return (
                          <tr key={`${rowKey}-${itemIdx}`} className="bg-amber-50/70">
                            <td className="p-1.5">
                              <input
                                type="text"
                                value={editingItemRowData.itemCode}
                                onChange={(e) => setEditingItemRowData({ ...editingItemRowData, itemCode: e.target.value.toUpperCase() })}
                                className="w-24 bg-white border border-slate-300 rounded px-1.5 py-1 font-mono text-[11px] font-bold"
                              />
                            </td>
                            <td className="p-1.5">
                              <input
                                type="text"
                                value={editingItemRowData.barcode}
                                onChange={(e) => setEditingItemRowData({ ...editingItemRowData, barcode: e.target.value })}
                                className="w-24 bg-white border border-slate-300 rounded px-1.5 py-1 font-mono text-[11px]"
                              />
                            </td>
                            <td className="p-1.5">
                              <input
                                type="text"
                                value={editingItemRowData.description}
                                onChange={(e) => setEditingItemRowData({ ...editingItemRowData, description: e.target.value })}
                                className="w-full min-w-[140px] bg-white border border-slate-300 rounded px-1.5 py-1 text-[11px] font-semibold"
                              />
                            </td>
                            <td className="p-1.5">
                              <select
                                value={editingItemRowData.category}
                                onChange={(e) => setEditingItemRowData({ ...editingItemRowData, category: e.target.value })}
                                className="bg-white border border-slate-300 rounded px-1.5 py-1 text-[11px]"
                              >
                                <option value="Oils & Fluids">Oils & Fluids</option>
                                <option value="Filters">Filters</option>
                                <option value="Brake Components">Brake Components</option>
                                <option value="Batteries">Batteries</option>
                                <option value="Engine Parts">Engine Parts</option>
                                <option value="Accessories">Accessories</option>
                                <option value="General">General</option>
                              </select>
                            </td>
                            <td className="p-1.5">
                              <div className="flex items-center gap-1">
                                <input
                                  type="number"
                                  min="0"
                                  value={editingItemRowData.qtyOnHand}
                                  onChange={(e) => setEditingItemRowData({ ...editingItemRowData, qtyOnHand: e.target.value })}
                                  className="w-16 bg-white border border-slate-300 rounded px-1.5 py-1 font-mono text-[11px] text-center font-bold"
                                />
                                <select
                                  value={editingItemRowData.stockUnit}
                                  onChange={(e) => setEditingItemRowData({ ...editingItemRowData, stockUnit: e.target.value })}
                                  className="bg-white border border-slate-300 rounded px-1 py-1 text-[10px]"
                                >
                                  <option value="Bottles">Bottles</option>
                                  <option value="Barrels">Barrels</option>
                                  <option value="Nipples">Nipples</option>
                                  <option value="Liters (L)">Liters (L)</option>
                                  <option value="Milliliters (ml)">Milliliters (ml)</option>
                                  <option value="Pieces">Pieces</option>
                                  <option value="Packs">Packs</option>
                                  <option value="Cans">Cans</option>
                                  <option value="Kg">Kg</option>
                                  <option value="Meters">Meters</option>
                                  <option value="Units">Units</option>
                                </select>
                              </div>
                              <div className="flex items-center gap-1 mt-1">
                                <input
                                  type="number"
                                  min="0"
                                  value={editingItemRowData.mlPerUnit ?? 0}
                                  onChange={(e) => setEditingItemRowData({ ...editingItemRowData, mlPerUnit: e.target.value })}
                                  placeholder="ml/unit"
                                  title="Volume per barrel/unit in ml"
                                  className="w-20 bg-white border border-blue-300 rounded px-1.5 py-0.5 font-mono text-[10px] text-center"
                                />
                                <span className="text-[10px] text-slate-500">{editingItemRowData.subUnitType === 'g' ? 'g/unit' : 'ml/unit'}</span>
                              </div>
                            </td>
                            <td className="p-1.5">
                              <input
                                type="number"
                                min="0"
                                step="0.01"
                                value={editingItemRowData.costPrice}
                                onChange={(e) => setEditingItemRowData({ ...editingItemRowData, costPrice: e.target.value })}
                                className="w-20 bg-white border border-slate-300 rounded px-1.5 py-1 font-mono text-[11px] text-right"
                              />
                            </td>
                            <td className="p-1.5">
                              <input
                                type="number"
                                min="0"
                                step="0.01"
                                value={editingItemRowData.sellingPrice}
                                onChange={(e) => setEditingItemRowData({ ...editingItemRowData, sellingPrice: e.target.value })}
                                className="w-20 bg-white border border-slate-300 rounded px-1.5 py-1 font-mono text-[11px] text-right font-bold"
                              />
                            </td>
                            <td className="p-1.5 text-center">
                              <div className="flex items-center justify-center gap-1">
                                <button
                                  type="button"
                                  onClick={() => handleSaveInlineItemEdit(rowKey)}
                                  className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold px-2 py-1 rounded text-[11px] cursor-pointer"
                                >
                                  Save
                                </button>
                                <button
                                                                    type="button"
                                  onClick={handleCancelInlineItemEdit}
                                  className="bg-slate-200 hover:bg-slate-300 text-slate-700 font-bold px-2 py-1 rounded text-[11px] cursor-pointer"
                                >
                                  Cancel
                                </button>
                              </div>
                            </td>
                          </tr>
                        );
                      }
                      return (
                        <tr key={`${rowKey}-${itemIdx}`} className="hover:bg-slate-50 transition">
                          <td className="py-2.5 px-3 font-mono font-bold text-blue-700">{item.itemCode}</td>
                          <td className="py-2.5 px-3 font-mono text-slate-500">{item.barcode || '-'}</td>
                          <td className="py-2.5 px-3 font-bold text-slate-900">{item.description}</td>
                          <td className="py-2.5 px-3">
                            <span className="bg-slate-100 text-slate-700 px-2 py-0.5 rounded text-[10px] font-semibold">
                              {item.category}
                            </span>
                          </td>
                          <td className="py-2.5 px-3 text-center font-mono font-bold text-slate-800">
                            <div>{item.qtyOnHand} {item.stockUnit || ''}</div>
                            {Number(item.mlPerUnit) > 0 && (
                              <div className="text-[10px] font-semibold text-blue-700 mt-0.5">
                                {Number(item.remainingMl || (item.qtyOnHand > 0 ? item.mlPerUnit : 0)).toLocaleString()} / {Number(item.mlPerUnit).toLocaleString()} {item.subUnitType === 'g' ? 'g' : 'ml'} left
                              </div>
                            )}
                          </td>
                          <td className="py-2.5 px-3 text-right font-mono text-slate-600">
                            {Number(item.costPrice || 0).toLocaleString(undefined, { minimumFractionDigits: 2 })}
                          </td>
                          <td className="py-2.5 px-3 text-right font-mono font-bold text-slate-900">
                            {Number(item.sellingPrice || 0).toLocaleString(undefined, { minimumFractionDigits: 2 })}
                          </td>
                          <td className="py-2.5 px-3 text-center">
                            <div className="flex items-center justify-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => handleStartInlineItemEdit(item)}
                                className="bg-blue-50 hover:bg-blue-100 text-blue-700 font-bold px-2 py-1 rounded text-xs transition flex items-center gap-1 cursor-pointer"
                                title="Edit Item"
                              >
                                <Edit3 className="w-3 h-3" />
                                Edit
                              </button>
                              <button
                                type="button"
                                onClick={() => handleDeleteItem(item.id || item._id || item.itemCode, item.description, item)}
                                className="bg-rose-50 hover:bg-rose-100 text-rose-700 font-bold px-2 py-1 rounded text-xs transition flex items-center gap-1 cursor-pointer"
                                title="Delete Item"
                              >
                                <Trash2 className="w-3 h-3" />
                                Delete
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

      </main>

      {/* =========================================================================
          PRINTABLE CUSTOMER SERVICE BILL / INVOICE MODAL
          ========================================================================= */}
      {invoiceRecord && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-2xl overflow-hidden my-8">
            <div className="bg-slate-900 text-white p-5 flex items-center justify-between no-print">
              <div className="flex items-center gap-2">
                <Receipt className="w-5 h-5 text-blue-400" />
                <h3 className="font-bold text-base">Customer Service Bill & Receipt</h3>
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => window.print()}
                  className="bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold px-4 py-2 rounded-lg flex items-center gap-1.5 shadow-md transition"
                >
                  <Printer className="w-4 h-4" />
                  Print Customer Bill
                </button>
                <button onClick={() => setInvoiceRecord(null)} className="text-slate-400 hover:text-white p-1">
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            {/* Printable Receipt Paper */}
            <div className="p-4 sm:p-8 space-y-5 sm:space-y-6 text-slate-800 bg-white">
              {/* Header */}
              <div className="text-center border-b-2 border-slate-900 pb-4">
                <h2 className="text-xl sm:text-2xl font-black tracking-tight text-slate-900 uppercase">
                  AUTO CARE SERVICE CENTER
                </h2>
                <p className="text-xs font-bold text-slate-700 tracking-wide mt-0.5">
                  Business Registration No: <span className="font-mono font-black text-slate-900">7/3594</span>
                </p>
                <p className="text-xs font-medium text-slate-600 mt-1">
                  No 146, Deniyaya Road, Akuressa, Sri Lanka
                </p>
                <p className="text-xs text-slate-600 font-mono mt-0.5">
                  Tel: +94 412283131 / +94 704909320 | Email: lakshanwasindu@gmail.com
                </p>
              </div>

              {/* Invoice Meta Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs bg-slate-50 p-3.5 sm:p-4 rounded-xl border border-slate-200">
                <div>
                  <p className="mb-1"><strong className="text-slate-600">Invoice / Job No:</strong> <span className="font-mono font-bold text-slate-900">{invoiceRecord.invoiceNo || invoiceRecord.serviceNo}</span></p>
                  <p className="mb-1"><strong className="text-slate-600">Vehicle Number:</strong> <span className="font-mono font-black text-blue-800 text-sm">{invoiceRecord.vehicleNo}</span></p>
                  <p className="mb-1"><strong className="text-slate-600">Customer Name:</strong> <span className="font-bold">{invoiceRecord.csName || 'Valued Customer'}</span></p>
                  <p><strong className="text-slate-600">Odometer Reading:</strong> <span className="font-mono font-bold">{(invoiceRecord.meterReading || invoiceRecord.odometer)?.toLocaleString()} KM</span></p>
                </div>
                <div className="sm:text-right border-t sm:border-t-0 border-slate-200 pt-2 sm:pt-0">
                  <p className="mb-1"><strong className="text-slate-600">Date:</strong> <span className="font-mono">{invoiceRecord.serviceDate}</span></p>
                  <p className="mb-1"><strong className="text-slate-600">Service Category:</strong> <span className="font-bold text-slate-900">{invoiceRecord.serviceType}</span></p>
                  <p className="mb-1"><strong className="text-slate-600">Payment Method:</strong> <span className="font-bold uppercase text-emerald-700">{invoiceRecord.paymentType || 'CASH'}</span></p>
                  <p><strong className="text-slate-600">Lead Technician:</strong> {invoiceRecord.technician || 'Staff'}</p>
                </div>
              </div>

              {/* Work Checklist Performed */}
              {invoiceRecord.checklist && invoiceRecord.checklist.length > 0 && (
                <div>
                  <h4 className="text-xs font-bold uppercase tracking-wider text-slate-700 mb-2 border-b border-slate-200 pb-1">
                    Inspection & Maintenance Performed:
                  </h4>
                  <ul className="grid grid-cols-1 sm:grid-cols-2 gap-1 text-xs text-slate-700">
                    {invoiceRecord.checklist.map((c, i) => (
                      <li key={i} className="flex items-center gap-1.5">
                        <span className="text-emerald-600 font-bold">âœ“</span> {c}
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {/* Replaced Parts & Supplies Table */}
              {((invoiceRecord.parts && invoiceRecord.parts.length > 0) || (invoiceRecord.items && invoiceRecord.items.length > 0)) && (
                <div>
                  <h4 className="text-xs font-bold uppercase tracking-wider text-slate-700 mb-2 border-b border-slate-200 pb-1">
                    Parts & Consumables Replaced:
                  </h4>
                  <div className="overflow-x-auto">
                    <table className="w-full text-xs text-left border border-slate-300">
                      <thead className="bg-slate-100 border-b border-slate-300">
                        <tr>
                          <th className="p-2 font-bold text-slate-800">Description & Part Code</th>
                          <th className="p-2 text-center font-bold text-slate-800">Qty</th>
                          <th className="p-2 text-right font-bold text-slate-800">Unit Price (LKR)</th>
                          <th className="p-2 text-right font-bold text-slate-800">Amount (LKR)</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-200">
                        {(invoiceRecord.parts || invoiceRecord.items.filter(i => i.itemType === 'item')).map((p, idx) => (
                          <tr key={idx}>
                            <td className="p-2 font-medium">
                              {p.name || p.description}
                              {p.code && <span className="block text-[10px] text-slate-400 font-mono">{p.code}</span>}
                            </td>
                            <td className="p-2 text-center font-mono font-bold">{p.quantity || p.qty}</td>
                            <td className="p-2 text-right font-mono">{Number(p.unitPrice || p.rate || 0).toLocaleString(undefined, { minimumFractionDigits: 2 })}</td>
                            <td className="p-2 text-right font-mono font-bold">{Number(p.total || p.amount || 0).toLocaleString(undefined, { minimumFractionDigits: 2 })}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {/* Bill Totals Summary */}
              <div className="border-t-2 border-slate-900 pt-3 space-y-1.5 text-xs">
                <div className="flex justify-between">
                  <span className="font-semibold text-slate-700">{invoiceRecord.serviceType} Base Labor Fee:</span>
                  <span className="font-mono font-bold">LKR {Number(invoiceRecord.jobTotal || invoiceRecord.laborCharges || 0).toLocaleString(undefined, { minimumFractionDigits: 2 })}</span>
                </div>
                <div className="flex justify-between">
                  <span className="font-semibold text-slate-700">Used Items & Consumables Subtotal:</span>
                  <span className="font-mono font-bold">
                    LKR {Number(invoiceRecord.partsTotal || (invoiceRecord.parts ? invoiceRecord.parts.reduce((s, p) => s + (p.total || 0), 0) : 0)).toLocaleString(undefined, { minimumFractionDigits: 2 })}
                  </span>
                </div>
                {Number(invoiceRecord.totalDis || invoiceRecord.discount || 0) > 0 && (
                  <div className="flex justify-between text-rose-600">
                    <span className="font-semibold">Discount:</span>
                    <span className="font-mono font-bold">- LKR {Number(invoiceRecord.totalDis || invoiceRecord.discount).toLocaleString(undefined, { minimumFractionDigits: 2 })}</span>
                  </div>
                )}
                <div className="flex justify-between text-base font-black border-t-2 border-slate-900 pt-2 text-slate-900">
                  <span className="uppercase">Grand Total Bill Amount:</span>
                  <span className="font-mono text-xl text-blue-800">
                    LKR {Number(invoiceRecord.billTotal || invoiceRecord.grandTotal || invoiceRecord.totalAmount || 0).toLocaleString(undefined, { minimumFractionDigits: 2 })}
                  </span>
                </div>
              </div>

              {/* Next Service Due Box */}
              {(invoiceRecord.nextServiceMeter || invoiceRecord.nextServiceMileage || invoiceRecord.nextServiceDate) && (
                <div className="bg-blue-50 border border-blue-200 rounded-lg p-3 text-xs text-blue-900 flex justify-between items-center">
                  <span><strong>Next Service Due Recommendation:</strong></span>
                  <span className="font-bold text-sm">
                    {(invoiceRecord.nextServiceMeter || invoiceRecord.nextServiceMileage) ? `${(invoiceRecord.nextServiceMeter || invoiceRecord.nextServiceMileage).toLocaleString()} KM` : ''}
                    {invoiceRecord.nextServiceDate ? ` (on or before ${invoiceRecord.nextServiceDate})` : ''}
                  </span>
                </div>
              )}

              {/* Signature Lines */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 sm:gap-8 pt-6 sm:pt-8 text-center text-xs text-slate-600">
                <div>
                  <div className="border-t border-slate-400 w-44 mx-auto mb-1"></div>
                  <span>Customer Signature</span>
                </div>
                <div>
                  <div className="border-t border-slate-400 w-44 mx-auto mb-1"></div>
                  <span>Authorized Signature & Seal</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* =========================================================================
          SUPPLIER PAYMENT RECORDING MODAL
          ========================================================================= */}
      {payingInvoice && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-lg overflow-hidden">
            <div className="bg-slate-900 text-white p-4 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <CreditCard className="w-5 h-5 text-blue-400" />
                <h3 className="font-bold text-sm">
                  Record Payment for {payingInvoice.supplierName}
                </h3>
              </div>
              <button onClick={() => setPayingInvoice(null)} className="text-slate-400 hover:text-white">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmitSupplierPayment} className="p-5 space-y-4 text-xs">
              <div className="bg-slate-50 p-3 rounded-lg border border-slate-200 space-y-1">
                <div className="flex justify-between">
                  <span className="text-slate-500">Invoice No:</span>
                  <span className="font-mono font-bold text-slate-800">{payingInvoice.invoiceNo} (ID: {payingInvoice.invoiceId})</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Invoice Amount:</span>
                  <span className="font-mono font-semibold">LKR {Number(payingInvoice.invoiceAmount).toLocaleString()}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Current Balance Due:</span>
                  <span className="font-mono font-black text-rose-700">LKR {Number(payingInvoice.balance).toLocaleString()}</span>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Payment Amount (LKR) *</label>
                  <input
                    type="number"
                    value={paymentFormData.amount}
                    onChange={(e) => setPaymentFormData({ ...paymentFormData, amount: e.target.value })}
                    className="w-full bg-white border border-slate-300 rounded px-2.5 py-1.5 font-mono font-bold text-slate-900 outline-none focus:ring-1 focus:ring-blue-500"
                    required
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Payment Date *</label>
                  <input
                    type="date"
                    value={paymentFormData.paymentDate}
                    onChange={(e) => setPaymentFormData({ ...paymentFormData, paymentDate: e.target.value })}
                    className="w-full bg-white border border-slate-300 rounded px-2.5 py-1.5 text-slate-800 outline-none"
                    required
                  />
                </div>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Payment Method</label>
                <div className="flex flex-wrap gap-2">
                  {['Cheque', 'Cash', 'Bank Transfer'].map(m => (
                    <button
                      type="button"
                      key={m}
                      onClick={() => setPaymentFormData({ ...paymentFormData, method: m })}
                      className={`flex-1 py-1.5 rounded font-bold border transition ${paymentFormData.method === m
                        ? 'bg-blue-600 text-white border-blue-600'
                        : 'bg-white text-slate-700 border-slate-300'
                        }`}
                    >
                      {m}
                    </button>
                  ))}
                </div>
              </div>

              {paymentFormData.method === 'Cheque' && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 bg-blue-50/50 p-3 rounded-lg border border-blue-100">
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">Cheque Number</label>
                    <input
                      type="text"
                      value={paymentFormData.chequeNo}
                      onChange={(e) => setPaymentFormData({ ...paymentFormData, chequeNo: e.target.value })}
                      placeholder="e.g. CHQ-209841"
                      className="w-full bg-white border border-slate-300 rounded px-2.5 py-1 font-mono text-slate-800 outline-none"
                    />
                  </div>
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">Cheque Issue Date</label>
                    <input
                      type="date"
                      value={paymentFormData.chequeIssueDate}
                      onChange={(e) => setPaymentFormData({ ...paymentFormData, chequeIssueDate: e.target.value })}
                      className="w-full bg-white border border-slate-300 rounded px-2.5 py-1 text-slate-800 outline-none"
                    />
                  </div>
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">Cheque Status</label>
                    <select
                      value={paymentFormData.chequeStatus}
                      onChange={(e) => setPaymentFormData({ ...paymentFormData, chequeStatus: e.target.value })}
                      className="w-full bg-white border border-slate-300 rounded px-2 py-1 text-slate-800 outline-none"
                    >
                      <option value="Issued">Issued</option>
                      <option value="Cleared">Cleared</option>
                      <option value="Bounced">Bounced</option>
                    </select>
                  </div>
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">Bank Account</label>
                    <input
                      type="text"
                      value={paymentFormData.bankAccount}
                      onChange={(e) => setPaymentFormData({ ...paymentFormData, bankAccount: e.target.value })}
                      className="w-full bg-white border border-slate-300 rounded px-2.5 py-1 text-slate-800 outline-none"
                    />
                  </div>
                </div>
              )}

              <div className="flex justify-end gap-2 pt-2 border-t">
                <button
                  type="button"
                  onClick={() => setPayingInvoice(null)}
                  className="bg-slate-200 hover:bg-slate-300 text-slate-700 font-bold px-4 py-2 rounded text-xs transition"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold px-5 py-2 rounded text-xs shadow transition flex items-center gap-1.5"
                >
                  <Save className="w-3.5 h-3.5" />
                  Confirm Payment
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* =========================================================================
          MODAL: CONFIRM SUPPLIER ITEM RETURN (OLD / DAMAGED STOCK)
          ========================================================================= */}
      {showSupplierReturnModal && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <form onSubmit={handleSubmitSupplierReturn} className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-lg overflow-hidden">
            <div className="bg-slate-900 text-white p-4 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <RotateCcw className="w-5 h-5 text-amber-400" />
                <h3 className="font-bold text-sm">
                  Confirm Supplier Item Return
                </h3>
              </div>
              <button
                type="button"
                onClick={() => {
                  setShowSupplierReturnModal(false);
                  setReturnItemForm(emptyReturnForm);
                }}
                className="text-slate-400 hover:text-white cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-5 space-y-3 text-xs">
              <div className="bg-amber-50 border border-amber-200 rounded-lg p-3 space-y-1">
                <div className="font-bold text-slate-900 text-sm">
                  {returnItemForm.description}
                </div>
                <div className="text-slate-600 font-mono text-[11px]">
                  Supplier: {returnItemForm.supplierName} • Code: {returnItemForm.itemCode || '-'} • Available: {returnItemForm.availableQty} {returnItemForm.stockUnit}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    Return Qty ({returnItemForm.stockUnit || 'Units'}) *
                  </label>
                  <input
                    type="number"
                    min="1"
                    value={returnItemForm.returnQty}
                    onChange={(e) => {
                      const q = e.target.value;
                      const autoRefund = (Number(q) || 0) * (Number(returnItemForm.costPrice) || 0);
                      setReturnItemForm({ ...returnItemForm, returnQty: q, refundAmount: String(autoRefund) });
                    }}
                    className="w-full bg-white border border-slate-300 rounded px-3 py-1.5 font-mono font-bold text-slate-900 outline-none"
                    required
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">Refund / Credit Amount (LKR) *</label>
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    value={returnItemForm.refundAmount}
                    onChange={(e) => setReturnItemForm({ ...returnItemForm, refundAmount: e.target.value })}
                    className="w-full bg-white border border-amber-400 rounded px-3 py-1.5 font-mono font-black text-amber-900 outline-none"
                    required
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">Return Reason</label>
                  <select
                    value={returnItemForm.reason}
                    onChange={(e) => setReturnItemForm({ ...returnItemForm, reason: e.target.value })}
                    className="w-full bg-white border border-slate-300 rounded px-2.5 py-1.5 font-semibold text-slate-900 outline-none"
                  >
                    <option value="Old / Expired Stock">Old / Expired Stock</option>
                    <option value="Damaged / Defective">Damaged / Defective</option>
                    <option value="Slow Moving">Slow Moving</option>
                    <option value="Wrong Item Delivered">Wrong Item Delivered</option>
                    <option value="Other">Other</option>
                  </select>
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">Expense / Balance Adjustment</label>
                  <select
                    value={returnItemForm.refundMethod}
                    onChange={(e) => setReturnItemForm({ ...returnItemForm, refundMethod: e.target.value })}
                    className="w-full bg-white border border-slate-300 rounded px-2.5 py-1.5 font-semibold text-slate-900 outline-none"
                  >
                    <option value="Deduct from Supplier Balance">Deduct from Supplier Balance</option>
                    <option value="Cash Refund">Cash Refund (Reduce Expenses)</option>
                    <option value="Credit Note">Credit Note (Reduce Expenses)</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Notes</label>
                <input
                  type="text"
                  value={returnItemForm.notes}
                  onChange={(e) => setReturnItemForm({ ...returnItemForm, notes: e.target.value })}
                  placeholder="Optional return note..."
                  className="w-full bg-white border border-slate-300 rounded px-3 py-1.5 text-slate-800 outline-none"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Upload Return Image (Optional)</label>
                <input
                  type="file"
                  accept="image/*"
                  onChange={(e) => compressImageFile(e.target.files?.[0], (compressed) => {
                    setReturnItemForm(prev => ({ ...prev, returnImage: compressed }));
                  })}
                  className="w-full bg-slate-50 border border-dashed border-slate-300 rounded-lg px-3 py-2 text-xs text-slate-700 file:mr-3 file:py-1 file:px-3 file:rounded file:border-0 file:text-xs file:font-bold file:bg-amber-50 file:text-amber-700 hover:file:bg-amber-100 cursor-pointer"
                />
                {returnItemForm.returnImage && (
                  <div className="mt-2 border border-slate-200 rounded-lg bg-slate-50 p-2 flex items-center gap-3">
                    <img src={returnItemForm.returnImage} alt="Return preview" className="h-16 w-24 object-cover rounded border border-slate-200" />
                    <button type="button" onClick={() => setReturnItemForm(prev => ({ ...prev, returnImage: '' }))} className="text-xs font-bold text-rose-600 hover:underline cursor-pointer">Remove Image</button>
                  </div>
                )}
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => {
                    setShowSupplierReturnModal(false);
                    setReturnItemForm(emptyReturnForm);
                  }}
                  className="bg-slate-200 hover:bg-slate-300 text-slate-700 font-bold px-4 py-2 rounded-lg cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="bg-amber-600 hover:bg-amber-700 text-white font-bold px-4 py-2 rounded-lg flex items-center gap-1.5 cursor-pointer shadow-xs"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  Confirm Return
                </button>
              </div>
            </div>
          </form>
        </div>
      )}

      {/* =========================================================================
          MODAL: CUSTOMER VEHICLE ITEM RETURN (UPDATE SERVICE BILL & RESTORE STOCK)
          ========================================================================= */}
      {customerReturnModal && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <form onSubmit={handleSubmitCustomerPartReturn} className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-md overflow-hidden">
            <div className="bg-slate-900 text-white p-4 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <RotateCcw className="w-5 h-5 text-amber-400" />
                <h3 className="font-bold text-sm">
                  Customer Item Return — {customerReturnModal.serviceRecord.vehicleNo}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setCustomerReturnModal(null)}
                className="text-slate-400 hover:text-white cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-5 space-y-3 text-xs">
              {(() => {
                const srvParts = customerReturnModal.serviceRecord.parts ||
                  (customerReturnModal.serviceRecord.items ? customerReturnModal.serviceRecord.items.filter(i => i.itemType === 'item') : []);
                if (srvParts.length <= 1) return null;
                return (
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">Select Item to Return *</label>
                    <select
                      value={customerReturnModal.partIndex}
                      onChange={(e) => {
                        const idx = Number(e.target.value);
                        const chosen = srvParts[idx];
                        if (chosen) handleOpenCustomerPartReturn(customerReturnModal.serviceRecord, idx, chosen);
                      }}
                      className="w-full bg-white border border-amber-400 rounded px-2.5 py-1.5 font-bold text-slate-900 outline-none"
                    >
                      {srvParts.map((sp, idx) => (
                        <option key={idx} value={idx}>
                          {sp.name || sp.description} ({sp.quantity || sp.qty || 1}x @ LKR {Number(sp.unitPrice || sp.rate || 0).toLocaleString()})
                        </option>
                      ))}
                    </select>
                  </div>
                );
              })()}

              <div className="bg-amber-50 border border-amber-200 rounded-lg p-3 space-y-1">
                <div className="font-bold text-slate-900">
                  {customerReturnModal.part.name || customerReturnModal.part.description}
                </div>
                <div className="text-slate-600 font-mono text-[11px]">
                  Bill #{customerReturnModal.serviceRecord.invoiceNo} • Qty on Bill: {customerReturnModal.maxQty} × LKR {Number(customerReturnModal.part.unitPrice || customerReturnModal.part.rate || 0).toLocaleString()}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Return Quantity (Max {customerReturnModal.maxQty}) *</label>
                  <input
                    type="number"
                    min="1"
                    max={customerReturnModal.maxQty}
                    value={customerReturnModal.returnQty}
                    onChange={(e) => {
                      const q = e.target.value;
                      const clamped = Math.min(customerReturnModal.maxQty, Math.max(1, Number(q) || 1));
                      const autoRefund = clamped * Number(customerReturnModal.part.unitPrice || customerReturnModal.part.rate || 0);
                      setCustomerReturnModal({
                        ...customerReturnModal,
                        returnQty: q,
                        refundAmount: String(autoRefund),
                      });
                    }}
                    className="w-full bg-white border border-slate-300 rounded px-3 py-1.5 font-mono font-bold text-slate-900 outline-none"
                    required
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Return / Refund Price (LKR) *</label>
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    value={customerReturnModal.refundAmount ?? ''}
                    onChange={(e) => setCustomerReturnModal({ ...customerReturnModal, refundAmount: e.target.value })}
                    className="w-full bg-white border border-amber-400 rounded px-3 py-1.5 font-mono font-black text-amber-900 outline-none focus:ring-2 focus:ring-amber-400"
                    required
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block font-bold text-slate-700 mb-1">Reason</label>
                  <select
                    value={customerReturnModal.reason}
                    onChange={(e) => setCustomerReturnModal({ ...customerReturnModal, reason: e.target.value })}
                    className="w-full bg-white border border-slate-300 rounded px-2.5 py-1.5 font-semibold text-slate-800 outline-none"
                  >
                    <option value="Customer Returned">Customer Returned</option>
                    <option value="Wrong Part">Wrong Part</option>
                    <option value="Defective / Damaged">Defective / Damaged</option>
                    <option value="Not Required">Not Required</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Return Note / Remarks</label>
                <textarea
                  rows={2}
                  value={customerReturnModal.notes}
                  onChange={(e) => setCustomerReturnModal({ ...customerReturnModal, notes: e.target.value })}
                  placeholder="Add return note / remarks (shown in Vehicle History & Returns)..."
                  className="w-full bg-white border border-slate-300 rounded-lg px-3 py-2 text-slate-800 outline-none focus:ring-2 focus:ring-amber-400 resize-none"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Upload Return Image (Optional)</label>
                <input
                  type="file"
                  accept="image/*"
                  onChange={(e) => compressImageFile(e.target.files?.[0], (compressed) => {
                    setCustomerReturnModal(prev => prev ? { ...prev, returnImage: compressed } : prev);
                  })}
                  className="w-full bg-slate-50 border border-dashed border-slate-300 rounded-lg px-3 py-2 text-xs text-slate-700 file:mr-3 file:py-1 file:px-3 file:rounded file:border-0 file:text-xs file:font-bold file:bg-amber-50 file:text-amber-700 hover:file:bg-amber-100 cursor-pointer"
                />
                {customerReturnModal.returnImage && (
                  <div className="mt-2 border border-slate-200 rounded-lg bg-slate-50 p-2 flex items-center gap-3">
                    <img src={customerReturnModal.returnImage} alt="Return preview" className="h-16 w-24 object-cover rounded border border-slate-200" />
                    <button type="button" onClick={() => setCustomerReturnModal(prev => prev ? { ...prev, returnImage: '' } : prev)} className="text-xs font-bold text-rose-600 hover:underline cursor-pointer">Remove Image</button>
                  </div>
                )}
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Upload Return Image (Optional)</label>
                <input
                  type="file"
                  accept="image/*"
                  onChange={(e) => compressImageFile(e.target.files?.[0], (compressed) => {
                    setCustomerReturnModal(prev => prev ? { ...prev, returnImage: compressed } : prev);
                  })}
                  className="w-full bg-slate-50 border border-dashed border-slate-300 rounded-lg px-3 py-2 text-xs text-slate-700 file:mr-3 file:py-1 file:px-3 file:rounded file:border-0 file:text-xs file:font-bold file:bg-amber-50 file:text-amber-700 hover:file:bg-amber-100 cursor-pointer"
                />
                {customerReturnModal.returnImage && (
                  <div className="mt-2 border border-slate-200 rounded-lg bg-slate-50 p-2 flex items-center gap-3">
                    <img
                      src={customerReturnModal.returnImage}
                      alt="Return preview"
                      className="h-16 w-24 object-cover rounded border border-slate-200"
                    />
                    <button
                      type="button"
                      onClick={() => setCustomerReturnModal(prev => prev ? { ...prev, returnImage: '' } : prev)}
                      className="text-xs font-bold text-rose-600 hover:underline cursor-pointer"
                    >
                      Remove Image
                    </button>
                  </div>
                )}
              </div>

              <label className="flex items-center gap-2 bg-slate-50 border border-slate-200 rounded-lg p-2.5 cursor-pointer font-semibold text-slate-800">
                <input
                  type="checkbox"
                  checked={customerReturnModal.restoreStock}
                  onChange={(e) => setCustomerReturnModal({ ...customerReturnModal, restoreStock: e.target.checked })}
                  className="w-4 h-4 accent-blue-600"
                />
                <span>Add returned quantity back to catalog stock</span>
              </label>

              <div className="bg-blue-50 border border-blue-200 rounded-lg p-2.5 flex justify-between items-center">
                <span className="font-bold text-blue-900">Bill Deduction &amp; Refund Expense:</span>
                <span className="font-mono font-black text-blue-800 text-sm">
                  - LKR {Number(customerReturnModal.refundAmount || 0).toLocaleString()}
                </span>
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => setCustomerReturnModal(null)}
                  className="bg-slate-200 hover:bg-slate-300 text-slate-700 font-bold px-4 py-2 rounded-lg cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="bg-amber-600 hover:bg-amber-700 text-white font-bold px-4 py-2 rounded-lg flex items-center gap-1.5 cursor-pointer shadow-xs"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  Confirm Return &amp; Update Bill
                </button>
              </div>
            </div>
          </form>
        </div>
      )}

      {/* =========================================================================
          MODAL: ADD SUPPLIER PARTS TO AN ALREADY-LOGGED SERVICE VISIT IN HISTORY
          ========================================================================= */}
      {serviceToAppendParts && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-lg overflow-hidden">
            <div className="bg-slate-900 text-white p-4 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Wrench className="w-5 h-5 text-blue-400" />
                <h3 className="font-bold text-sm">
                  Add Parts to Service #{serviceToAppendParts.invoiceNo} ({serviceToAppendParts.vehicleNo})
                </h3>
              </div>
              <button
                onClick={() => setServiceToAppendParts(null)}
                className="text-slate-400 hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-5 space-y-4 text-xs">
              <div className="bg-slate-50 border border-slate-200 rounded-lg p-3 space-y-1">
                <div className="flex justify-between">
                  <span className="text-slate-500">Vehicle:</span>
                  <span className="font-bold text-slate-900">{serviceToAppendParts.vehicleNo} ({serviceToAppendParts.csName})</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Service Date:</span>
                  <span className="font-mono">{serviceToAppendParts.serviceDate}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Current Grand Total:</span>
                  <span className="font-mono font-bold text-blue-700">LKR {Number(serviceToAppendParts.grandTotal || serviceToAppendParts.billTotal || 0).toLocaleString()}</span>
                </div>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Filter by Supplier:</label>
                <select
                  value={appendPartSupplierFilter}
                  onChange={(e) => setAppendPartSupplierFilter(e.target.value)}
                  className="w-full bg-white border border-slate-300 rounded px-2.5 py-1.5 font-bold text-slate-800 outline-none"
                >
                  <option value="ALL">All Suppliers ({catalogItems.length} items)</option>
                  {suppliers.map(s => (
                    <option key={s.id || s._id} value={s.supplierName}>
                      {s.supplierName} ({catalogItems.filter(i => i.supplierName === s.supplierName).length} items)
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Select Supplier Item / Part *</label>
                <select
                  value={appendPartSelectedCode}
                  onChange={(e) => setAppendPartSelectedCode(e.target.value)}
                  className="w-full bg-white border border-blue-400 rounded-lg px-3 py-2 font-semibold text-slate-900 outline-none focus:ring-2 focus:ring-blue-500"
                >
                  <option value="">-- Choose part to add to this service --</option>
                  {catalogItems
                    .filter(item => appendPartSupplierFilter === 'ALL' || item.supplierName === appendPartSupplierFilter)
                    .map((item, itemIdx) => (
                      <option key={item.id || item._id || `${item.itemCode}-${itemIdx}`} value={item.id || item._id || item.itemCode}>
                        {item.supplierName ? `[${item.supplierName}] ` : '[General] '}
                        {item.description} ({item.itemCode}) — LKR {Number(item.sellingPrice || 0).toLocaleString()} (Stock: {item.qtyOnHand || 0})
                      </option>
                    ))}
                </select>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Quantity *</label>
                <input
                  type="number"
                  min="1"
                  value={appendPartQty}
                  onChange={(e) => setAppendPartQty(e.target.value)}
                  className="w-full bg-white border border-slate-300 rounded px-3 py-1.5 font-bold text-slate-900 text-center outline-none"
                />
              </div>

              {appendPartSelectedCode && (() => {
                const sel = catalogItems.find(
                  i => i.id === appendPartSelectedCode || i._id === appendPartSelectedCode || i.itemCode === appendPartSelectedCode
                );
                if (!sel) return null;
                const cost = (Number(appendPartQty) || 1) * (Number(sel.sellingPrice) || 0);
                return (
                  <div className="bg-blue-50 border border-blue-200 rounded-lg p-2.5 flex justify-between items-center text-xs">
                    <span className="text-blue-900 font-bold">Added to Bill:</span>
                    <span className="font-mono font-black text-blue-800 text-sm">
                      + LKR {cost.toLocaleString()}
                    </span>
                  </div>
                );
              })()}

              <div className="flex justify-end gap-2 pt-3 border-t">
                <button
                  type="button"
                  onClick={() => setServiceToAppendParts(null)}
                  className="bg-slate-200 hover:bg-slate-300 text-slate-700 font-bold px-4 py-2 rounded text-xs transition cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={() => handleAddPartToExistingService(serviceToAppendParts)}
                  className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold px-5 py-2 rounded text-xs shadow transition flex items-center gap-1.5 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  Confirm & Update Bill
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Lookup Manager Modal (City / Status / Colour) */}
      {modalType && (
        <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-xl shadow-2xl border border-slate-200 w-full max-w-md p-5 space-y-4">
            <div className="flex items-center justify-between border-b pb-2">
              <h3 className="font-bold text-sm capitalize">Manage {modalType}</h3>
              <button onClick={() => setModalType(null)} className="text-slate-400 hover:text-slate-700">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="flex gap-2">
              <input
                type="text"
                value={modalNewItem}
                onChange={(e) => setModalNewItem(e.target.value)}
                placeholder={`New ${modalType}...`}
                className="flex-1 bg-white border border-slate-300 rounded px-3 py-1.5 text-xs text-slate-800 outline-none"
              />
              <button
                onClick={() => {
                  if (!modalNewItem.trim()) return;
                  if (modalType === 'city') setCities([...cities, modalNewItem.trim()]);
                  if (modalType === 'status') setStatuses([...statuses, modalNewItem.trim()]);
                  if (modalType === 'colour') setColours([...colours, modalNewItem.trim()]);
                  setModalType(null);
                  showNotification(`Added ${modalNewItem}`);
                }}
                className="bg-blue-600 text-white text-xs font-bold px-3 py-1.5 rounded"
              >
                Add
              </button>
            </div>
          </div>
        </div>
      )}

      {/* =========================================================================
          MODAL: STOCK USAGE, RETURNS & REMOVAL HISTORY LOG FOR SELECTED ITEM
          ========================================================================= */}
      {stockLogItem && (() => {
        const targetId = String(stockLogItem.id || stockLogItem._id || '');
        const targetCode = String(stockLogItem.itemCode || '').trim().toUpperCase();
        const targetDesc = String(stockLogItem.description || '').trim().toLowerCase();

        const matchesPart = (p) => {
          const pId = String(p.itemId || '');
          const pCode = String(p.code || p.itemCode || '').trim().toUpperCase();
          const pName = String(p.name || p.description || '').trim().toLowerCase();
          return (targetId && pId === targetId) ||
            (targetCode && pCode === targetCode) ||
            (targetDesc && pName === targetDesc);
        };

        const serviceUsageLogs = [];
        const customerReturnLogs = [];
        allServices.forEach((srv) => {
          const usedParts = Array.isArray(srv.parts)
            ? srv.parts
            : Array.isArray(srv.items)
              ? srv.items.filter((i) => i.itemType !== 'job')
              : [];
          usedParts.forEach((p) => {
            if (matchesPart(p)) {
              serviceUsageLogs.push({
                date: srv.serviceDate || '-',
                time: srv.serviceTime || '',
                vehicleNo: srv.vehicleNo,
                invoiceNo: srv.invoiceNo || srv.serviceNo || '-',
                csName: srv.csName || 'Customer',
                qty: Number(p.quantity || p.qty || 1),
              });
            }
          });
          (Array.isArray(srv.returnedParts) ? srv.returnedParts : []).forEach((ret) => {
            if (matchesPart(ret)) {
              customerReturnLogs.push({
                date: ret.returnDate || '-',
                vehicleNo: srv.vehicleNo,
                invoiceNo: srv.invoiceNo || srv.serviceNo || '-',
                qty: Number(ret.returnQty || 0),
                reason: ret.reason || 'Returned',
                notes: ret.notes || '',
              });
            }
          });
        });

        const supReturnLogs = supplierReturns.filter((r) => matchesPart(r));
        const stockAddLogs = (() => {
          const seen = new Set();
          return stockAdditionsLog.filter((a) => {
            const aId = String(a.itemId || '');
            const isMatch = (targetId && aId) ? aId === targetId : matchesPart(a);
            if (!isMatch) return false;
            const sig = `${aId}|${a.date}|${a.time}|${a.addedQty}|${a.note || ''}`;
            if (seen.has(sig)) return false;
            seen.add(sig);
            return true;
          });
        })();
        const adminRemovedLogs = removedCatalogItemsLog.filter(
          (r) =>
            (targetCode && String(r.itemCode || '').trim().toUpperCase() === targetCode) ||
            (targetDesc && String(r.description || '').trim().toLowerCase() === targetDesc)
        );

        return (
          <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
            <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-3xl max-h-[90vh] flex flex-col overflow-hidden">
              <div className="bg-slate-900 text-white p-4 flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <History className="w-5 h-5 text-blue-400" />
                  <div>
                    <h3 className="font-bold text-sm">
                      Stock Activity Log — {stockLogItem.description}
                    </h3>
                    <p className="text-[11px] text-slate-400 font-mono">
                      Code: {stockLogItem.itemCode} • Supplier: {stockLogItem.supplierName || 'General'} • Current Qty on Hand: {stockLogItem.qtyOnHand} {stockLogItem.stockUnit || ''}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setStockLogItem(null)}
                  className="text-slate-400 hover:text-white cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="p-5 overflow-y-auto space-y-5 text-xs">
                {/* Stock Added / Restocked */}
                <div className="space-y-2">
                  <h4 className="font-bold text-slate-800 uppercase text-[11px] tracking-wider flex items-center gap-1.5">
                    <Plus className="w-3.5 h-3.5 text-emerald-600" />
                    Stock Added / Restocked ({stockAddLogs.length})
                  </h4>
                  <div className="border border-slate-200 rounded-lg overflow-x-auto">
                    <table className="w-full text-left text-xs border-collapse">
                      <thead>
                        <tr className="bg-emerald-50 text-emerald-900 font-mono text-[10px] uppercase">
                          <th className="py-2 px-3">Date &amp; Time</th>
                          <th className="py-2 px-3">Note</th>
                          <th className="py-2 px-3 text-right">Cost / Selling (LKR)</th>
                          <th className="py-2 px-3 text-right">Qty Added</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-200">
                        {stockAddLogs.length === 0 ? (
                          <tr>
                            <td colSpan="4" className="py-3 px-3 text-slate-500">
                              {stockLogItem.stockDate
                                ? `Initial entry recorded on ${stockLogItem.stockDate}${stockLogItem.stockTime ? ` ${stockLogItem.stockTime}` : ''}`
                                : 'No stock addition entries recorded yet.'}
                            </td>
                          </tr>
                        ) : (
                          stockAddLogs.map((a) => (
                            <tr key={a.addId} className="hover:bg-slate-50">
                              <td className="py-2 px-3 font-mono text-slate-600">{a.date} {a.time}</td>
                              <td className="py-2 px-3 text-slate-800 font-semibold">{a.note || 'Stock Added'}</td>
                              <td className="py-2 px-3 text-right font-mono text-slate-700">
                                {Number(a.costPrice || 0).toLocaleString()} / {Number(a.sellingPrice || 0).toLocaleString()}
                              </td>
                              <td className="py-2 px-3 text-right font-mono font-bold text-emerald-700">
                                + {a.addedQty} {a.stockUnit || stockLogItem.stockUnit || ''}
                              </td>
                            </tr>
                          ))
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>

                <div className="space-y-2">
                  <h4 className="font-bold text-slate-800 uppercase text-[11px] tracking-wider flex items-center gap-1.5">
                    <Wrench className="w-3.5 h-3.5 text-blue-600" />
                    Used in Vehicle Services ({serviceUsageLogs.length})
                  </h4>
                  <div className="border border-slate-200 rounded-lg overflow-x-auto">
                    <table className="w-full text-left text-xs border-collapse">
                      <thead>
                        <tr className="bg-slate-100 text-slate-700 font-mono text-[10px] uppercase">
                          <th className="py-2 px-3">Date &amp; Time</th>
                          <th className="py-2 px-3">Vehicle</th>
                          <th className="py-2 px-3">Invoice</th>
                          <th className="py-2 px-3">Customer</th>
                          <th className="py-2 px-3 text-right">Qty Reduced</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-200">
                        {serviceUsageLogs.length === 0 ? (
                          <tr>
                            <td colSpan="5" className="py-4 text-center text-slate-400">
                              Not used in any recorded vehicle service yet.
                            </td>
                          </tr>
                        ) : (
                          serviceUsageLogs.map((u, idx) => (
                            <tr key={idx} className="hover:bg-slate-50">
                              <td className="py-2 px-3 font-mono text-slate-600">{u.date} {u.time}</td>
                              <td className="py-2 px-3 font-mono font-bold text-blue-700">{u.vehicleNo}</td>
                              <td className="py-2 px-3 font-mono text-slate-700">{u.invoiceNo}</td>
                              <td className="py-2 px-3 text-slate-800">{u.csName}</td>
                              <td className="py-2 px-3 text-right font-mono font-bold text-rose-700">- {u.qty} {stockLogItem.stockUnit || ''}</td>
                            </tr>
                          ))
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <h4 className="font-bold text-slate-800 uppercase text-[11px] tracking-wider flex items-center gap-1.5">
                      <RotateCcw className="w-3.5 h-3.5 text-amber-600" />
                      Supplier Returns ({supReturnLogs.length})
                    </h4>
                    <div className="border border-slate-200 rounded-lg p-3 space-y-2 bg-slate-50">
                      {supReturnLogs.length === 0 ? (
                        <div className="text-slate-400 text-center py-2">No supplier returns.</div>
                      ) : (
                        supReturnLogs.map((sr, i) => (
                          <div key={i} className="bg-white border border-amber-200 rounded p-2 flex justify-between items-start gap-2">
                            <div>
                              <div className="font-mono text-[10px] text-slate-500">{sr.returnDate} {sr.returnTime || ''}</div>
                              <div className="font-bold text-slate-900">{sr.reason}</div>
                              {sr.notes && <div className="text-[11px] text-slate-600">{sr.notes}</div>}
                            </div>
                            <span className="font-mono font-bold text-rose-700 shrink-0">- {sr.returnQty}</span>
                          </div>
                        ))
                      )}
                    </div>
                  </div>

                  <div className="space-y-2">
                    <h4 className="font-bold text-slate-800 uppercase text-[11px] tracking-wider flex items-center gap-1.5">
                      <Car className="w-3.5 h-3.5 text-emerald-600" />
                      Customer Returns ({customerReturnLogs.length})
                    </h4>
                    <div className="border border-slate-200 rounded-lg p-3 space-y-2 bg-slate-50">
                      {customerReturnLogs.length === 0 ? (
                        <div className="text-slate-400 text-center py-2">No customer returns.</div>
                      ) : (
                        customerReturnLogs.map((cr, i) => (
                          <div key={i} className="bg-white border border-emerald-200 rounded p-2 flex justify-between items-start gap-2">
                            <div>
                              <div className="font-mono text-[10px] text-slate-500">{cr.date} • {cr.vehicleNo}</div>
                              <div className="font-bold text-slate-900">{cr.reason}</div>
                              {cr.notes && <div className="text-[11px] text-slate-600">{cr.notes}</div>}
                            </div>
                            <span className="font-mono font-bold text-emerald-700 shrink-0">+ {cr.qty}</span>
                          </div>
                        ))
                      )}
                    </div>
                  </div>
                </div>

                {adminRemovedLogs.length > 0 && (
                  <div className="space-y-2">
                    <h4 className="font-bold text-slate-800 uppercase text-[11px] tracking-wider flex items-center gap-1.5">
                      <Trash2 className="w-3.5 h-3.5 text-rose-600" />
                      Admin Removals / Return Notes ({adminRemovedLogs.length})
                    </h4>
                    <div className="border border-rose-200 rounded-lg p-3 space-y-2 bg-rose-50/50">
                      {adminRemovedLogs.map((al) => (
                        <div key={al.logId} className="bg-white border border-rose-200 rounded p-2 flex flex-wrap items-center justify-between gap-2">
                          <span className="font-mono text-[11px] text-slate-600">{al.removedDate} {al.removedTime}</span>
                          <span className="font-bold text-rose-800">{al.reason}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        );
      })()}

      {/* =========================================================================
          MODAL: REMOVE / RETURN CATALOG ITEM WITH EDITABLE REASON
          ========================================================================= */}
      {deleteItemModal && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <form onSubmit={handleConfirmDeleteItem} className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-md overflow-hidden">
            <div className="bg-slate-900 text-white p-4 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Trash2 className="w-5 h-5 text-rose-400" />
                <h3 className="font-bold text-sm">Remove Item from Catalog</h3>
              </div>
              <button
                type="button"
                onClick={() => setDeleteItemModal(null)}
                className="text-slate-400 hover:text-white cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-5 space-y-3 text-xs">
              <div className="bg-rose-50 border border-rose-200 rounded-lg p-3 space-y-1">
                <div className="font-bold text-slate-900 text-sm">
                  {deleteItemModal.item?.description}
                </div>
                <div className="text-slate-600 font-mono text-[11px]">
                  Code: {deleteItemModal.item?.itemCode || '-'} • Qty on Hand: {deleteItemModal.item?.qtyOnHand || 0} {deleteItemModal.item?.stockUnit || ''}
                </div>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  Reason for Removal (Editable) *
                </label>
                <input
                  type="text"
                  value={deleteItemModal.reason}
                  onChange={(e) => setDeleteItemModal({ ...deleteItemModal, reason: e.target.value })}
                  placeholder="e.g. Return to Supplier, Damaged, Expired..."
                  className="w-full bg-white border border-amber-400 rounded-lg px-3 py-2 text-slate-900 font-semibold outline-none focus:ring-2 focus:ring-amber-400"
                  required
                />
                <p className="text-[11px] text-slate-500 mt-1">
                  This will be recorded with the current date &amp; time in the Removed / Returned Catalog Items log.
                </p>
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => setDeleteItemModal(null)}
                  className="bg-slate-200 hover:bg-slate-300 text-slate-700 font-bold px-4 py-2 rounded-lg cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="bg-rose-600 hover:bg-rose-700 text-white font-bold px-4 py-2 rounded-lg flex items-center gap-1.5 cursor-pointer shadow-xs"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  Confirm Remove &amp; Save Log
                </button>
              </div>
            </div>
          </form>
        </div>
      )}
      {/* MODAL: SETTLE WAITING PAYMENT & UPLOAD PHOTO */}
      {settlePaymentModal && (
        <div className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <form
            onSubmit={handleConfirmServicePayment}
            className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-md overflow-hidden"
          >
            <div className="bg-emerald-700 text-white px-5 py-3.5 flex items-center justify-between">
              <h3 className="font-bold text-sm flex items-center gap-2">
                <Upload className="w-4 h-4" />
                Submit Payment &amp; Upload Proof Photo
              </h3>
              <button
                type="button"
                onClick={() => setSettlePaymentModal(null)}
                className="text-emerald-100 hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 space-y-4 text-xs">
              <div className="bg-slate-50 border border-slate-200 rounded-xl p-3 space-y-1">
                <div className="flex justify-between font-bold text-slate-900">
                  <span>Vehicle: {settlePaymentModal.service.vehicleNo}</span>
                  <span className="font-mono text-emerald-700">
                    LKR {Number(settlePaymentModal.service.billTotal || settlePaymentModal.service.grandTotal || settlePaymentModal.service.totalAmount || 0).toLocaleString(undefined, { minimumFractionDigits: 2 })}
                  </span>
                </div>
                <div className="text-[11px] text-slate-600">
                  Invoice: <span className="font-mono font-semibold">{settlePaymentModal.service.invoiceNo || settlePaymentModal.service.serviceNo || '-'}</span> • Original Method: <strong>{settlePaymentModal.service.paymentType || settlePaymentModal.service.paymentMethod}</strong>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Settled Via</label>
                  <select
                    value={settlePaymentModal.settledPaymentMethod}
                    onChange={(e) => setSettlePaymentModal(prev => prev ? { ...prev, settledPaymentMethod: e.target.value } : prev)}
                    className="w-full bg-white border border-slate-300 rounded-lg px-2.5 py-2 text-slate-900 font-semibold outline-none"
                  >
                    <option value="Cash">Cash</option>
                    <option value="Card">Card</option>
                    <option value="Bank Transfer">Bank Transfer</option>
                    <option value="Cheque Cleared">Cheque Cleared</option>
                  </select>
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Paid Date</label>
                  <input
                    type="date"
                    value={settlePaymentModal.paidDate}
                    onChange={(e) => setSettlePaymentModal(prev => prev ? { ...prev, paidDate: e.target.value } : prev)}
                    className="w-full bg-white border border-slate-300 rounded-lg px-2.5 py-2 text-slate-900 font-mono outline-none"
                    required
                  />
                </div>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Upload Payment Photo / Receipt / Cheque Image</label>
                <input
                  type="file"
                  accept="image/*"
                  onChange={handlePaymentPhotoChange}
                  className="w-full bg-slate-50 border border-dashed border-slate-300 rounded-lg px-3 py-2 text-xs text-slate-700 file:mr-3 file:py-1 file:px-3 file:rounded file:border-0 file:text-xs file:font-bold file:bg-emerald-50 file:text-emerald-700 hover:file:bg-emerald-100 cursor-pointer"
                />
                {settlePaymentModal.paymentProofPhoto && (
                  <div className="mt-2 relative border border-slate-200 rounded-lg overflow-hidden bg-slate-50 p-1.5">
                    <img
                      src={settlePaymentModal.paymentProofPhoto}
                      alt="Payment proof preview"
                      className="max-h-40 mx-auto rounded object-contain"
                    />
                    <button
                      type="button"
                      onClick={() => setSettlePaymentModal(prev => prev ? { ...prev, paymentProofPhoto: '' } : prev)}
                      className="mt-1.5 w-full text-center text-[11px] font-bold text-rose-600 hover:underline cursor-pointer"
                    >
                      Remove Photo
                    </button>
                  </div>
                )}
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Notes (Optional)</label>
                <input
                  type="text"
                  value={settlePaymentModal.paymentNotes}
                  onChange={(e) => setSettlePaymentModal(prev => prev ? { ...prev, paymentNotes: e.target.value } : prev)}
                  placeholder="e.g. Cheque #12345 cleared, slip verified..."
                  className="w-full bg-white border border-slate-300 rounded-lg px-3 py-2 text-slate-900 outline-none"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => setSettlePaymentModal(null)}
                  className="bg-slate-200 hover:bg-slate-300 text-slate-700 font-bold px-4 py-2 rounded-lg cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={settlePaymentModal.submitting}
                  className="bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white font-bold px-4 py-2 rounded-lg flex items-center gap-1.5 cursor-pointer shadow-xs"
                >
                  <CheckCircle2 className="w-4 h-4" />
                  {settlePaymentModal.submitting ? 'Submitting...' : 'Submit as Paid'}
                </button>
              </div>
            </div>
          </form>
        </div>
      )}

      {/* MODAL: VIEW PAYMENT PHOTO */}
      {viewPhotoModal && (
        <div className="fixed inset-0 bg-slate-950/70 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-lg overflow-hidden">
            <div className="bg-slate-900 text-white px-5 py-3 flex items-center justify-between">
              <h3 className="font-bold text-xs flex items-center gap-2">
                <ImageIcon className="w-4 h-4 text-blue-400" />
                {viewPhotoModal.title}
              </h3>
              <button
                type="button"
                onClick={() => setViewPhotoModal(null)}
                className="text-slate-300 hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-4 bg-slate-50 flex justify-center">
              <img src={viewPhotoModal.photo} alt="Payment proof" className="max-h-[70vh] rounded-lg object-contain" />
            </div>
          </div>
        </div>
      )}

      {/* MODAL: VIEW / EDIT / DELETE RETURN IMAGE */}
      {returnImageModal && (
        <div className="fixed inset-0 bg-slate-950/70 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-lg overflow-hidden">
            <div className="bg-slate-900 text-white px-5 py-3 flex items-center justify-between">
              <h3 className="font-bold text-xs flex items-center gap-2">
                <ImageIcon className="w-4 h-4 text-amber-400" />
                Return Image — {returnImageModal.title || `${returnImageModal.record?.returnNo || ''} (${returnImageModal.record?.description || ''})`}
              </h3>
              <button
                type="button"
                onClick={() => setReturnImageModal(null)}
                className="text-slate-300 hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 space-y-4 text-xs">
              {returnImageModal.image ? (
                <div className="bg-slate-50 border border-slate-200 rounded-xl p-3 flex justify-center">
                  <img
                    src={returnImageModal.image}
                    alt="Return item"
                    className="max-h-[55vh] rounded-lg object-contain"
                  />
                </div>
              ) : (
                <div className="bg-slate-50 border border-dashed border-slate-300 rounded-xl p-8 text-center text-slate-400">
                  No return image uploaded yet. Choose an image below to upload.
                </div>
              )}

              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  {returnImageModal.image ? 'Replace / Edit Return Image' : 'Upload Return Image'}
                </label>
                <input
                  type="file"
                  accept="image/*"
                  onChange={(e) => compressImageFile(e.target.files?.[0], (compressed) => {
                    setReturnImageModal(prev => prev ? { ...prev, image: compressed } : prev);
                  })}
                  className="w-full bg-slate-50 border border-dashed border-slate-300 rounded-lg px-3 py-2 text-xs text-slate-700 file:mr-3 file:py-1 file:px-3 file:rounded file:border-0 file:text-xs file:font-bold file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100 cursor-pointer"
                />
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-200">
                <div>
                  {(returnImageModal.currentImage || returnImageModal.record?.returnImage || returnImageModal.image) && (
                    <button
                      type="button"
                      disabled={returnImageModal.saving}
                      onClick={() => handleSaveReturnImageModal('')}
                      className="bg-rose-50 hover:bg-rose-100 text-rose-700 font-bold px-3 py-2 rounded-lg flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      Delete Image
                    </button>
                  )}
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setReturnImageModal(null)}
                    className="bg-slate-200 hover:bg-slate-300 text-slate-700 font-bold px-4 py-2 rounded-lg cursor-pointer"
                  >
                    Close
                  </button>
                  {returnImageModal.image && returnImageModal.image !== (returnImageModal.currentImage ?? returnImageModal.record?.returnImage ?? '') && (
                    <button
                      type="button"
                      disabled={returnImageModal.saving}
                      onClick={() => handleSaveReturnImageModal(returnImageModal.image)}
                      className="bg-blue-600 hover:bg-blue-700 text-white font-bold px-4 py-2 rounded-lg flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                    >
                      <Save className="w-3.5 h-3.5" />
                      {returnImageModal.saving ? 'Saving...' : 'Save Image'}
                    </button>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
      {/* MODAL: SETTLE WAITING PAYMENT & UPLOAD PHOTO */}
      {settlePaymentModal && (
        <div className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <form onSubmit={handleConfirmServicePayment} className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-md overflow-hidden">
            <div className="bg-emerald-700 text-white px-5 py-3.5 flex items-center justify-between">
              <h3 className="font-bold text-sm flex items-center gap-2"><Upload className="w-4 h-4" /> Submit Payment &amp; Upload Proof Photo</h3>
              <button type="button" onClick={() => setSettlePaymentModal(null)} className="text-emerald-100 hover:text-white cursor-pointer"><X className="w-4 h-4" /></button>
            </div>
            <div className="p-5 space-y-4 text-xs">
              <div className="bg-slate-50 border border-slate-200 rounded-xl p-3 space-y-1">
                <div className="flex justify-between font-bold text-slate-900">
                  <span>Vehicle: {settlePaymentModal.service.vehicleNo}</span>
                  <span className="font-mono text-emerald-700">LKR {Number(settlePaymentModal.service.billTotal || settlePaymentModal.service.grandTotal || settlePaymentModal.service.totalAmount || 0).toLocaleString(undefined, { minimumFractionDigits: 2 })}</span>
                </div>
                <div className="text-[11px] text-slate-600">Invoice: <span className="font-mono font-semibold">{settlePaymentModal.service.invoiceNo || settlePaymentModal.service.serviceNo || '-'}</span> • Original Method: <strong>{settlePaymentModal.service.paymentType || settlePaymentModal.service.paymentMethod}</strong></div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Settled Via</label>
                  <select value={settlePaymentModal.settledPaymentMethod} onChange={(e) => setSettlePaymentModal(prev => prev ? { ...prev, settledPaymentMethod: e.target.value } : prev)} className="w-full bg-white border border-slate-300 rounded-lg px-2.5 py-2 text-slate-900 font-semibold outline-none">
                    <option value="Cash">Cash</option><option value="Card">Card</option><option value="Bank Transfer">Bank Transfer</option><option value="Cheque Cleared">Cheque Cleared</option>
                  </select>
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Paid Date</label>
                  <input type="date" value={settlePaymentModal.paidDate} onChange={(e) => setSettlePaymentModal(prev => prev ? { ...prev, paidDate: e.target.value } : prev)} className="w-full bg-white border border-slate-300 rounded-lg px-2.5 py-2 text-slate-900 font-mono outline-none" required />
                </div>
              </div>
              <div>
                <label className="block font-bold text-slate-700 mb-1">Upload Payment Photo / Receipt / Cheque Image</label>
                <input type="file" accept="image/*" onChange={handlePaymentPhotoChange} className="w-full bg-slate-50 border border-dashed border-slate-300 rounded-lg px-3 py-2 text-xs text-slate-700 file:mr-3 file:py-1 file:px-3 file:rounded file:border-0 file:text-xs file:font-bold file:bg-emerald-50 file:text-emerald-700 hover:file:bg-emerald-100 cursor-pointer" />
                {settlePaymentModal.paymentProofPhoto && (
                  <div className="mt-2 relative border border-slate-200 rounded-lg overflow-hidden bg-slate-50 p-1.5">
                    <img src={settlePaymentModal.paymentProofPhoto} alt="Payment proof preview" className="max-h-40 mx-auto rounded object-contain" />
                    <button type="button" onClick={() => setSettlePaymentModal(prev => prev ? { ...prev, paymentProofPhoto: '' } : prev)} className="mt-1.5 w-full text-center text-[11px] font-bold text-rose-600 hover:underline cursor-pointer">Remove Photo</button>
                  </div>
                )}
              </div>
              <div>
                <label className="block font-bold text-slate-700 mb-1">Notes (Optional)</label>
                <input type="text" value={settlePaymentModal.paymentNotes} onChange={(e) => setSettlePaymentModal(prev => prev ? { ...prev, paymentNotes: e.target.value } : prev)} placeholder="e.g. Cheque #12345 cleared, slip verified..." className="w-full bg-white border border-slate-300 rounded-lg px-3 py-2 text-slate-900 outline-none" />
              </div>
              <div className="flex justify-end gap-2 pt-2 border-t border-slate-200">
                <button type="button" onClick={() => setSettlePaymentModal(null)} className="bg-slate-200 hover:bg-slate-300 text-slate-700 font-bold px-4 py-2 rounded-lg cursor-pointer">Cancel</button>
                <button type="submit" disabled={settlePaymentModal.submitting} className="bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white font-bold px-4 py-2 rounded-lg flex items-center gap-1.5 cursor-pointer shadow-xs">
                  <CheckCircle2 className="w-4 h-4" />{settlePaymentModal.submitting ? 'Submitting...' : 'Submit as Paid'}
                </button>
              </div>
            </div>
          </form>
        </div>
      )}

      {/* MODAL: VIEW PAYMENT PHOTO */}
      {viewPhotoModal && (
        <div className="fixed inset-0 bg-slate-950/70 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-lg overflow-hidden">
            <div className="bg-slate-900 text-white px-5 py-3 flex items-center justify-between">
              <h3 className="font-bold text-xs flex items-center gap-2"><ImageIcon className="w-4 h-4 text-blue-400" /> {viewPhotoModal.title}</h3>
              <button type="button" onClick={() => setViewPhotoModal(null)} className="text-slate-300 hover:text-white cursor-pointer"><X className="w-4 h-4" /></button>
            </div>
            <div className="p-4 bg-slate-50 flex justify-center">
              <img src={viewPhotoModal.photo} alt="Payment proof" className="max-h-[70vh] rounded-lg object-contain" />
            </div>
          </div>
        </div>
      )}

      {/* MODAL: VIEW / EDIT / DELETE RETURN IMAGE */}
      {returnImageModal && (
        <div className="fixed inset-0 bg-slate-950/70 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-lg overflow-hidden">
            <div className="bg-slate-900 text-white px-5 py-3 flex items-center justify-between">
              <h3 className="font-bold text-xs flex items-center gap-2"><ImageIcon className="w-4 h-4 text-amber-400" /> Return Image — {returnImageModal.title || (returnImageModal.record ? (returnImageModal.record.returnNo + ' (' + returnImageModal.record.description + ')') : '')}</h3>
              <button type="button" onClick={() => setReturnImageModal(null)} className="text-slate-300 hover:text-white cursor-pointer"><X className="w-4 h-4" /></button>
            </div>
            <div className="p-5 space-y-4 text-xs">
              {returnImageModal.image ? (
                <div className="bg-slate-50 border border-slate-200 rounded-xl p-3 flex justify-center"><img src={returnImageModal.image} alt="Return item" className="max-h-[55vh] rounded-lg object-contain" /></div>
              ) : (
                <div className="bg-slate-50 border border-dashed border-slate-300 rounded-xl p-8 text-center text-slate-400">No return image uploaded yet. Choose an image below to upload.</div>
              )}
              <div>
                <label className="block font-bold text-slate-700 mb-1">{returnImageModal.image ? 'Replace / Edit Return Image' : 'Upload Return Image'}</label>
                <input type="file" accept="image/*" onChange={(e) => compressImageFile(e.target.files?.[0], (compressed) => { setReturnImageModal(prev => prev ? { ...prev, image: compressed } : prev); })} className="w-full bg-slate-50 border border-dashed border-slate-300 rounded-lg px-3 py-2 text-xs text-slate-700 file:mr-3 file:py-1 file:px-3 file:rounded file:border-0 file:text-xs file:font-bold file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100 cursor-pointer" />
              </div>
              <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-200">
                <div>
                  {(returnImageModal.currentImage || returnImageModal.record?.returnImage || returnImageModal.image) && (
                    <button type="button" disabled={returnImageModal.saving} onClick={() => handleSaveReturnImageModal('')} className="bg-rose-50 hover:bg-rose-100 text-rose-700 font-bold px-3 py-2 rounded-lg flex items-center gap-1.5 cursor-pointer disabled:opacity-50"><Trash2 className="w-3.5 h-3.5" /> Delete Image</button>
                  )}
                </div>
                <div className="flex items-center gap-2">
                  <button type="button" onClick={() => setReturnImageModal(null)} className="bg-slate-200 hover:bg-slate-300 text-slate-700 font-bold px-4 py-2 rounded-lg cursor-pointer">Close</button>
                  {returnImageModal.image && returnImageModal.image !== (returnImageModal.currentImage ?? returnImageModal.record?.returnImage ?? '') && (
                    <button type="button" disabled={returnImageModal.saving} onClick={() => handleSaveReturnImageModal(returnImageModal.image)} className="bg-blue-600 hover:bg-blue-700 text-white font-bold px-4 py-2 rounded-lg flex items-center gap-1.5 cursor-pointer disabled:opacity-50"><Save className="w-3.5 h-3.5" /> {returnImageModal.saving ? 'Saving...' : 'Save Image'}</button>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}