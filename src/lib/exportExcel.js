'use client';

import * as XLSX from 'xlsx';

function autoFitColumns(rows) {
  if (!Array.isArray(rows) || rows.length === 0) return [];
  const keys = Object.keys(rows[0]);
  return keys.map((k) => {
    let maxLen = k.length;
    for (const row of rows) {
      const val = String(row[k] ?? '');
      if (val.length > maxLen) maxLen = val.length;
    }
    return { wch: Math.min(45, Math.max(12, maxLen + 2)) };
  });
}

function appendSheet(wb, sheetName, rows) {
  const safeRows = rows.length > 0 ? rows : [{ Info: 'No records' }];
  const ws = XLSX.utils.json_to_sheet(safeRows);
  ws['!cols'] = autoFitColumns(safeRows);
  XLSX.utils.book_append_sheet(wb, ws, sheetName.slice(0, 31));
}

export function exportAllDataToExcel({
  allServices = [],
  vehicles = [],
  catalogItems = [],
  suppliers = [],
  supplierInvoices = [],
  supplierReturns = [],
  expenses = []
}) {
  const wb = XLSX.utils.book_new();

  // 1. Service Bills
  const serviceRows = allServices.map((s, idx) => ({
    '#': idx + 1,
    'Service Date': s.serviceDate || '',
    'Time': s.serviceTime || '',
    'Invoice No': s.invoiceNo || s.serviceNo || '',
    'Vehicle No': s.vehicleNo || '',
    'Customer Name': s.csName || '',
    'Phone': s.telephone || '',
    'Service Package': s.serviceType || '',
    'Odometer (KM)': Number(s.meterReading || s.odometer || 0),
    'Payment Method': s.paymentType || s.paymentMethod || 'Cash',
    'Payment Status': s.paymentStatus || (['cheque', 'credit (pay later)', 'credit'].includes(String(s.paymentType || s.paymentMethod || '').toLowerCase()) ? 'Waiting Payment' : 'Paid'),
    'Settled Via': s.settledPaymentMethod || '',
    'Paid Date': s.paidDate || '',
    'Parts Total (LKR)': Number(s.partsTotal || 0),
    'Labor Charge (LKR)': Number(s.jobTotal || s.laborCharges || 0),
    'Discount (LKR)': Number(s.totalDis || s.discount || 0),
    'Grand Total (LKR)': Number(s.billTotal || s.grandTotal || s.totalAmount || 0),
    'Technician': s.technician || ''
  }));
  appendSheet(wb, 'Service Bills', serviceRows);

  // 2. Vehicles
  const vehicleRows = vehicles.map((v, idx) => ({
    '#': idx + 1,
    'Reg No': v.rNo || '',
    'Vehicle No': v.vehicleNo || '',
    'Customer Name': v.csName || '',
    'Mobile': v.mobileTel || '',
    'City': v.city || '',
    'Vehicle Type': v.vType || '',
    'Model': v.vModel || '',
    'Colour': v.colour || '',
    'Delivery Date': v.deliveryDate || ''
  }));
  appendSheet(wb, 'Vehicles', vehicleRows);

  // 3. Spare Parts Stock
  const itemRows = catalogItems.map((it, idx) => ({
    '#': idx + 1,
    'Item Code': it.itemCode || '',
    'Barcode': it.barcode || '',
    'Description': it.description || '',
    'Supplier': it.supplierName || '',
    'Category': it.category || '',
    'Qty On Hand': Number(it.qtyOnHand || 0),
    'Unit': it.stockUnit || 'Units',
    'Cost Price (LKR)': Number(it.costPrice || 0),
    'Selling Price (LKR)': Number(it.sellingPrice || 0)
  }));
  appendSheet(wb, 'Spare Parts Stock', itemRows);

  // 4. Suppliers
  const supplierRows = suppliers.map((sup, idx) => ({
    '#': idx + 1,
    'Supplier Name': sup.supplierName || '',
    'Contact Person': sup.contactPerson || '',
    'Telephone': sup.telephone || '',
    'Email': sup.email || '',
    'Address': sup.address || '',
    'Credit Days': Number(sup.defaultCreditDays || 30)
  }));
  appendSheet(wb, 'Suppliers', supplierRows);

  // 5. Supplier Invoices
  const invoiceRows = supplierInvoices.map((inv, idx) => ({
    '#': idx + 1,
    'Invoice ID': inv.invoiceId || '',
    'Supplier': inv.supplierName || '',
    'Invoice No': inv.invoiceNo || '',
    'PO / GRN No': inv.poGrnNo || '',
    'Invoice Date': inv.invoiceDate || '',
    'Due Date': inv.dueDate || '',
    'Amount (LKR)': Number(inv.invoiceAmount || 0),
    'Paid (LKR)': Number(inv.amountPaid || 0),
    'Balance (LKR)': Number(inv.balance || 0),
    'Status': inv.status || ''
  }));
  appendSheet(wb, 'Supplier Invoices', invoiceRows);

  // 6. Supplier Returns
  const supReturnRows = supplierReturns.map((ret, idx) => ({
    '#': idx + 1,
    'Return No': ret.returnNo || '',
    'Return Date': ret.returnDate || '',
    'Supplier': ret.supplierName || '',
    'Item': ret.description || '',
    'Item Code': ret.itemCode || '',
    'Returned Qty': Number(ret.returnQty || 0),
    'Reason': ret.reason || '',
    'Adjustment': ret.refundMethod || '',
    'Credit (LKR)': Number(ret.refundAmount || 0),
    'Notes': ret.notes || ''
  }));
  appendSheet(wb, 'Supplier Returns', supReturnRows);

  // 7. Expenses
  const expenseRows = expenses.map((exp, idx) => ({
    '#': idx + 1,
    'Date': exp.expenseDate || '',
    'Category': exp.category || '',
    'Payee': exp.payee || '',
    'Description': exp.description || '',
    'Payment Method': exp.paymentMethod || 'Cash',
    'Amount (LKR)': Number(exp.amount || 0),
    'Status': exp.status || 'Paid'
  }));
  appendSheet(wb, 'Expenses', expenseRows);

  const fileName = `AutoCare-Data-${new Date().toISOString().split('T')[0]}.xlsx`;
  XLSX.writeFile(wb, fileName);
  return fileName;
}
