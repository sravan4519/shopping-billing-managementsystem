import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import { formatINR } from '../data/initialData';
import { COMMERCE_I18N } from '../i18n/commerceTranslations';
import {
  AppLanguage,
  SaleDoc,
  SaleItemDoc,
  ShopDoc,
  ShopProductDoc,
  UdhaarDoc,
} from '../types/shop';

// ---------------------------------------------------------------------------
// Phone & WhatsApp Invoice Sharing Helpers
// ---------------------------------------------------------------------------

export function normalizeIndianPhoneForWhatsApp(raw: string | undefined): string {
  const trimmed = (raw ?? '').trim();
  if (!trimmed) return '';
  const hasPlus = trimmed.startsWith('+');
  const digits = trimmed.replace(/\D/g, '');
  if (digits.length < 7 || digits.length > 15) return '';

  if (digits.length === 10 && !hasPlus) return `91${digits}`;
  if (digits.length === 11 && digits.startsWith('0') && !hasPlus) return `91${digits.slice(1)}`;
  if (digits.length === 12 && digits.startsWith('91')) return digits;
  return digits;
}

export function formatInvoiceDateTime(sale: SaleDoc): string {
  const dt = sale.createdAt?.toDate?.() ?? new Date();
  return dt.toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  });
}

export function buildWhatsAppBillMessage(params: {
  sale: SaleDoc;
  items: SaleItemDoc[];
  shop: ShopDoc;
  language: AppLanguage;
}): string {
  const { sale, items, shop, language } = params;
  const c = COMMERCE_I18N[language];
  const dateStr = formatInvoiceDateTime(sale);

  const lines: string[] = [];
  lines.push(`*${shop.name}*`);
  if (shop.address?.trim()) lines.push(shop.address.trim());
  if (shop.phone?.trim()) lines.push(`${c.phoneLabel}: ${shop.phone.trim()}`);
  if (shop.gstNumber?.trim()) lines.push(`${c.gstinLabel}: ${shop.gstNumber.trim()}`);

  lines.push('------------------------');
  lines.push(`*${c.invoiceLabel}:* ${sale.invoiceNo}`);
  lines.push(`${c.dateLabel}: ${dateStr}`);
  lines.push(
    `${c.customerLabel}: ${sale.customerName}${
      sale.customerPhone?.trim() ? ` (${sale.customerPhone.trim()})` : ''
    }`
  );
  lines.push(`${c.paymentModeLabel}: ${sale.paymentMethod}`);
  lines.push('------------------------');

  for (const item of items) {
    lines.push(
      `• ${item.productName}\n  ${item.quantity} × ${formatINR(item.unitPrice)} = *${formatINR(item.lineTotal)}*`
    );
  }

  lines.push('------------------------');
  lines.push(`${c.subtotalLabel}: ${formatINR(sale.subtotal)}`);
  if (sale.discountAmount > 0) {
    lines.push(
      `${c.discountLabel} (${sale.discountPercent}%): −${formatINR(sale.discountAmount)}`
    );
  }
  if (sale.totalGst > 0) {
    lines.push(`${c.taxLabel}: ${formatINR(sale.totalGst)}`);
  }
  lines.push(`*${c.grandTotalLabel}: ${formatINR(sale.grandTotal)}*`);
  lines.push('------------------------');
  lines.push(c.thankYouFooter);

  return lines.join('\n');
}

export function buildWhatsAppBillUrl(params: {
  sale: SaleDoc;
  items: SaleItemDoc[];
  shop: ShopDoc;
  language: AppLanguage;
}): string {
  const text = buildWhatsAppBillMessage(params);
  const waPhone = normalizeIndianPhoneForWhatsApp(params.sale.customerPhone);
  const encoded = encodeURIComponent(text);
  return waPhone ? `https://wa.me/${waPhone}?text=${encoded}` : `https://wa.me/?text=${encoded}`;
}

// ---------------------------------------------------------------------------
// UPI Validation & Official NPCI URI Builder
// ---------------------------------------------------------------------------

export function isValidUpiId(raw: string): boolean {
  const trimmed = raw.trim();
  if (!trimmed) return true; // optional field
  return /^[^@\s]+@[^@\s]+$/.test(trimmed) && trimmed.length <= 100;
}

export function buildUpiUri(params: {
  upiId: string;
  payeeName: string;
  amount: number;
  note: string;
}): string {
  const cleanId = params.upiId.trim();
  const cleanName = params.payeeName.trim() || 'Shop';
  const safeAmount = Math.max(0, Number.isFinite(params.amount) ? params.amount : 0).toFixed(2);
  const cleanNote = params.note.trim().slice(0, 60) || 'Bill Payment';

  return (
    `upi://pay?pa=${encodeURIComponent(cleanId)}` +
    `&pn=${encodeURIComponent(cleanName)}` +
    `&am=${encodeURIComponent(safeAmount)}` +
    `&cu=INR` +
    `&tn=${encodeURIComponent(cleanNote)}`
  );
}

// ---------------------------------------------------------------------------
// PDF Invoice Generator (jsPDF + jspdf-autotable + Unicode Canvas Fallback)
// ---------------------------------------------------------------------------

function formatRsAscii(num: number): string {
  const safe = Number(num);
  return `Rs. ${(Number.isFinite(safe) ? safe : 0).toLocaleString('en-IN', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

function hasNonLatin1(text: string): boolean {
  return /[^\x20-\x7E\xA0-\xFF]/.test(text);
}

function sanitizeFileSegment(raw: string): string {
  return (raw || 'invoice').replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 48);
}

function renderUnicodeInvoiceCanvas(params: {
  sale: SaleDoc;
  items: SaleItemDoc[];
  shop: ShopDoc;
  language: AppLanguage;
}): HTMLCanvasElement {
  const { sale, items, shop, language } = params;
  const c = COMMERCE_I18N[language];
  const dateStr = formatInvoiceDateTime(sale);

  const width = 1240; // ~A4 ratio @ 150dpi crisp scaling
  const pad = 64;
  const rowHeight = 46;
  const headerBlockHeight = 270;
  const metaHeight = 140;
  const tableHeaderHeight = 46;
  const totalsHeight = 210;
  const footerHeight = 90;
  const height =
    pad * 2 +
    headerBlockHeight +
    metaHeight +
    tableHeaderHeight +
    Math.max(1, items.length) * rowHeight +
    totalsHeight +
    footerHeight;

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return canvas;

  const fontStack = `'Noto Sans Telugu', 'Noto Sans Devanagari', 'Segoe UI', Arial, sans-serif`;

  // Crisp white sheet
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, width, height);

  // Header band
  ctx.fillStyle = '#0F766E';
  ctx.fillRect(0, 0, width, 160);

  ctx.fillStyle = '#FFFFFF';
  ctx.font = `bold 38px ${fontStack}`;
  ctx.fillText(shop.name, pad, 72);

  ctx.font = `20px ${fontStack}`;
  let subY = 110;
  const contactLine = [
    shop.phone ? `${c.phoneLabel}: ${shop.phone}` : '',
    shop.gstNumber ? `${c.gstinLabel}: ${shop.gstNumber}` : '',
  ]
    .filter(Boolean)
    .join('  |  ');
  if (contactLine) {
    ctx.fillText(contactLine, pad, subY);
    subY += 28;
  }
  if (shop.address) {
    ctx.fillText(shop.address.slice(0, 95), pad, subY);
  }

  ctx.textAlign = 'right';
  ctx.font = `bold 28px ${fontStack}`;
  ctx.fillText('TAX INVOICE', width - pad, 72);
  ctx.font = `22px ${fontStack}`;
  ctx.fillText(sale.invoiceNo, width - pad, 108);
  ctx.textAlign = 'left';

  // Meta box
  let y = 200;
  ctx.fillStyle = '#F4F6F8';
  ctx.strokeStyle = '#D1D5DB';
  ctx.lineWidth = 2;
  ctx.fillRect(pad, y, width - pad * 2, 118);
  ctx.strokeRect(pad, y, width - pad * 2, 118);

  ctx.fillStyle = '#111827';
  ctx.font = `bold 20px ${fontStack}`;
  ctx.fillText(`${c.customerLabel}: ${sale.customerName}`, pad + 22, y + 40);
  ctx.font = `19px ${fontStack}`;
  ctx.fillStyle = '#374151';
  if (sale.customerPhone) {
    ctx.fillText(`${c.phoneLabel}: ${sale.customerPhone}`, pad + 22, y + 76);
  }
  ctx.textAlign = 'right';
  ctx.fillStyle = '#111827';
  ctx.font = `bold 19px ${fontStack}`;
  ctx.fillText(`${c.dateLabel}: ${dateStr}`, width - pad - 22, y + 40);
  ctx.fillText(`${c.paymentModeLabel}: ${sale.paymentMethod}`, width - pad - 22, y + 76);
  ctx.textAlign = 'left';

  // Table header
  y += 160;
  const colX = {
    idx: pad + 14,
    name: pad + 72,
    qty: width - pad - 390,
    rate: width - pad - 230,
    total: width - pad - 18,
  };

  ctx.fillStyle = '#0F766E';
  ctx.fillRect(pad, y, width - pad * 2, tableHeaderHeight);
  ctx.fillStyle = '#FFFFFF';
  ctx.font = `bold 19px ${fontStack}`;
  ctx.fillText('#', colX.idx, y + 30);
  ctx.fillText(c.itemsLabel, colX.name, y + 30);
  ctx.textAlign = 'right';
  ctx.fillText(c.qtyLabel, colX.qty, y + 30);
  ctx.fillText(c.unitPriceLabel, colX.rate, y + 30);
  ctx.fillText(c.lineTotalLabel, colX.total, y + 30);
  ctx.textAlign = 'left';

  y += tableHeaderHeight;
  ctx.strokeStyle = '#D1D5DB';
  ctx.lineWidth = 1.5;

  items.forEach((item, idx) => {
    if (idx % 2 === 1) {
      ctx.fillStyle = '#F9FAFB';
      ctx.fillRect(pad, y, width - pad * 2, rowHeight);
    }
    ctx.strokeRect(pad, y, width - pad * 2, rowHeight);

    ctx.fillStyle = '#111827';
    ctx.font = `19px ${fontStack}`;
    ctx.fillText(String(idx + 1), colX.idx, y + 30);
    ctx.fillText(item.productName.slice(0, 42), colX.name, y + 30);
    ctx.textAlign = 'right';
    ctx.fillText(String(item.quantity), colX.qty, y + 30);
    ctx.fillText(formatINR(item.unitPrice), colX.rate, y + 30);
    ctx.font = `bold 19px ${fontStack}`;
    ctx.fillText(formatINR(item.lineTotal), colX.total, y + 30);
    ctx.textAlign = 'left';
    y += rowHeight;
  });

  // Totals box
  y += 30;
  const boxW = 460;
  const boxX = width - pad - boxW;
  const drawTotalRow = (label: string, val: string, bold = false, color = '#111827') => {
    ctx.fillStyle = color;
    ctx.font = `${bold ? 'bold 24px' : '19px'} ${fontStack}`;
    ctx.fillText(label, boxX + 16, y + 28);
    ctx.textAlign = 'right';
    ctx.fillText(val, width - pad - 16, y + 28);
    ctx.textAlign = 'left';
    y += bold ? 46 : 36;
  };

  drawTotalRow(c.subtotalLabel, formatINR(sale.subtotal));
  if (sale.discountAmount > 0) {
    drawTotalRow(`${c.discountLabel} (${sale.discountPercent}%)`, `- ${formatINR(sale.discountAmount)}`, false, '#15803D');
  }
  if (sale.totalGst > 0) {
    drawTotalRow('CGST (50%)', formatINR(sale.totalGst / 2));
    drawTotalRow('SGST (50%)', formatINR(sale.totalGst / 2));
  }
  ctx.strokeStyle = '#0F766E';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(boxX, y + 4);
  ctx.lineTo(width - pad, y + 4);
  ctx.stroke();
  y += 10;
  drawTotalRow(c.grandTotalLabel, formatINR(sale.grandTotal), true, '#0F766E');

  // Footer
  y = height - 64;
  ctx.strokeStyle = '#E5E7EB';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(pad, y - 22);
  ctx.lineTo(width - pad, y - 22);
  ctx.stroke();

  ctx.textAlign = 'center';
  ctx.fillStyle = '#4B5563';
  ctx.font = `18px ${fontStack}`;
  ctx.fillText(c.thankYouFooter, width / 2, y + 8);
  ctx.fillStyle = '#9CA3AF';
  ctx.font = `15px ${fontStack}`;
  ctx.fillText('Generated by DukanSmart', width / 2, y + 36);

  return canvas;
}

export function downloadInvoicePdf(params: {
  sale: SaleDoc;
  items: SaleItemDoc[];
  shop: ShopDoc;
  language: AppLanguage;
}): void {
  const { sale, items, shop, language } = params;
  const filename = `DukanSmart_Invoice_${sanitizeFileSegment(sale.invoiceNo)}.pdf`;

  // Detect whether any user-entered content uses Telugu / Hindi / non-Latin-1 scripts.
  // If so, render via high-DPI HTML canvas so complex Indic shaping & ₹ glyphs are crisp.
  const allStrings = [
    shop.name,
    shop.address || '',
    sale.customerName,
    ...items.map((i) => i.productName),
  ];
  const needsUnicodeCanvas =
    language !== 'en' || allStrings.some((str) => hasNonLatin1(str));

  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });

  if (needsUnicodeCanvas) {
    const canvas = renderUnicodeInvoiceCanvas(params);
    const imgData = canvas.toDataURL('image/png');
    const pageW = doc.internal.pageSize.getWidth();
    const pageH = doc.internal.pageSize.getHeight();
    const ratio = canvas.height / canvas.width;
    let drawW = pageW - 12;
    let drawH = drawW * ratio;
    if (drawH > pageH - 12) {
      drawH = pageH - 12;
      drawW = drawH / ratio;
    }
    const x = (pageW - drawW) / 2;
    doc.addImage(imgData, 'PNG', x, 6, drawW, drawH);
    doc.save(filename);
    return;
  }

  // Pure ASCII / English vector invoice (razor-sharp, searchable, tiny file size, uses Rs.)
  const pageW = doc.internal.pageSize.getWidth();
  const margin = 14;
  const dateStr = formatInvoiceDateTime(sale);

  // Header band
  doc.setFillColor(15, 118, 110); // #0F766E
  doc.rect(0, 0, pageW, 34, 'F');

  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(17);
  doc.text(shop.name || 'DukanSmart Store', margin, 14);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  const subParts = [
    shop.phone ? `Phone: ${shop.phone}` : '',
    shop.gstNumber ? `GSTIN: ${shop.gstNumber}` : '',
  ].filter(Boolean);
  if (subParts.length > 0) doc.text(subParts.join('  |  '), margin, 21);
  if (shop.address) doc.text(shop.address.slice(0, 85), margin, 27);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(13);
  doc.text('TAX INVOICE', pageW - margin, 14, { align: 'right' });
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  doc.text(sale.invoiceNo, pageW - margin, 21, { align: 'right' });

  // Meta details box
  doc.setFillColor(244, 246, 248);
  doc.setDrawColor(209, 213, 219);
  doc.roundedRect(margin, 42, pageW - margin * 2, 22, 2, 2, 'FD');

  doc.setTextColor(17, 24, 39);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.5);
  doc.text(`Customer: ${sale.customerName}`, margin + 4, 50);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(55, 65, 81);
  if (sale.customerPhone) {
    doc.text(`Phone: ${sale.customerPhone}`, margin + 4, 57);
  }

  doc.setTextColor(17, 24, 39);
  doc.setFont('helvetica', 'bold');
  doc.text(`Date: ${dateStr}`, pageW - margin - 4, 50, { align: 'right' });
  doc.setFont('helvetica', 'normal');
  doc.text(`Payment Mode: ${sale.paymentMethod}`, pageW - margin - 4, 57, { align: 'right' });

  // Bordered Itemized Table
  autoTable(doc, {
    startY: 70,
    margin: { left: margin, right: margin },
    head: [['#', 'Item Name', 'Qty', 'Unit Price', 'GST', 'Total']],
    body: items.map((item, idx) => [
      String(idx + 1),
      item.productName,
      `${item.quantity}${item.unit ? ` ${item.unit}` : ''}`,
      formatRsAscii(item.unitPrice),
      item.gstRate > 0 ? `${item.gstRate}%` : '-',
      formatRsAscii(item.lineTotal),
    ]),
    theme: 'grid',
    headStyles: {
      fillColor: [15, 118, 110],
      textColor: 255,
      fontStyle: 'bold',
      fontSize: 9,
      halign: 'left',
    },
    styles: {
      font: 'helvetica',
      fontSize: 8.8,
      cellPadding: 3,
      lineColor: [209, 213, 219],
      lineWidth: 0.25,
      textColor: [17, 24, 39],
    },
    columnStyles: {
      0: { cellWidth: 10, halign: 'center' },
      2: { halign: 'right', cellWidth: 20 },
      3: { halign: 'right', cellWidth: 28 },
      4: { halign: 'center', cellWidth: 15 },
      5: { halign: 'right', cellWidth: 30, fontStyle: 'bold' },
    },
  });

  const lastY =
    ((doc as unknown as { lastAutoTable?: { finalY?: number } }).lastAutoTable?.finalY ?? 110) + 8;

  // Totals block
  const totalsX = pageW - margin - 78;
  let y = Math.min(lastY, doc.internal.pageSize.getHeight() - 55);

  const printLine = (label: string, val: string, opts?: { bold?: boolean; color?: [number, number, number] }) => {
    doc.setFont('helvetica', opts?.bold ? 'bold' : 'normal');
    doc.setFontSize(opts?.bold ? 11.5 : 9.2);
    const col = opts?.color ?? [17, 24, 39];
    doc.setTextColor(col[0], col[1], col[2]);
    doc.text(label, totalsX, y);
    doc.text(val, pageW - margin, y, { align: 'right' });
    y += opts?.bold ? 7 : 5.5;
  };

  printLine('Subtotal', formatRsAscii(sale.subtotal));
  if (sale.discountAmount > 0) {
    printLine(`Discount (${sale.discountPercent}%)`, `- ${formatRsAscii(sale.discountAmount)}`, {
      color: [21, 128, 61],
    });
  }
  if (sale.totalGst > 0) {
    printLine('CGST (50%)', formatRsAscii(sale.totalGst / 2));
    printLine('SGST (50%)', formatRsAscii(sale.totalGst / 2));
  }
  doc.setDrawColor(15, 118, 110);
  doc.setLineWidth(0.5);
  doc.line(totalsX, y - 2, pageW - margin, y - 2);
  y += 3;
  printLine('Grand Total', formatRsAscii(sale.grandTotal), {
    bold: true,
    color: [15, 118, 110],
  });

  // Polite Footer
  const footerY = doc.internal.pageSize.getHeight() - 18;
  doc.setDrawColor(229, 231, 235);
  doc.setLineWidth(0.3);
  doc.line(margin, footerY - 6, pageW - margin, footerY - 6);
  doc.setTextColor(75, 85, 99);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.text('Thank you for shopping with us! Visit again.', pageW / 2, footerY, { align: 'center' });
  doc.setTextColor(156, 163, 175);
  doc.setFontSize(7.5);
  doc.text('Generated by DukanSmart', pageW / 2, footerY + 5, { align: 'center' });

  doc.save(filename);
}

// ---------------------------------------------------------------------------
// UTF-8 BOM CSV Exporters (Excel-safe for Telugu, Hindi & ₹)
// ---------------------------------------------------------------------------

export function escapeCsvCell(value: string | number | null | undefined): string {
  const str = String(value ?? '');
  if (/[",\r\n]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

function getTodayIso(): string {
  return new Date().toISOString().slice(0, 10);
}

export function downloadUtf8Csv(
  filename: string,
  headers: string[],
  rows: (string | number | null | undefined)[][]
): void {
  const bom = '\uFEFF';
  const csvLines = [
    headers.map(escapeCsvCell).join(','),
    ...rows.map((row) => row.map(escapeCsvCell).join(',')),
  ];
  const blob = new Blob([bom + csvLines.join('\r\n')], {
    type: 'text/csv;charset=utf-8;',
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function exportSalesCsvFile(
  sales: SaleDoc[],
  language: AppLanguage,
  itemsSummaryBySaleId?: Record<string, string>
): boolean {
  if (sales.length === 0) return false;
  const c = COMMERCE_I18N[language];
  const rows = sales.map((s) => [
    s.invoiceNo,
    formatInvoiceDateTime(s),
    s.customerName,
    s.customerPhone || '',
    s.paymentMethod,
    itemsSummaryBySaleId?.[s.id] || `${s.itemCount} item(s)`,
    s.subtotal.toFixed(2),
    s.discountAmount.toFixed(2),
    s.totalGst.toFixed(2),
    s.grandTotal.toFixed(2),
  ]);
  downloadUtf8Csv(`DukanSmart_Sales_${getTodayIso()}.csv`, c.salesCsvHeaders, rows);
  return true;
}

export function exportInventoryCsvFile(
  products: ShopProductDoc[],
  language: AppLanguage
): boolean {
  if (products.length === 0) return false;
  const c = COMMERCE_I18N[language];
  const rows = products.map((p) => [
    p.name,
    [p.barcode, p.sku].filter(Boolean).join(' / '),
    p.category,
    p.purchasePrice.toFixed(2),
    p.sellingPrice.toFixed(2),
    p.quantity,
    p.minStockLevel,
    p.expiryDate || '',
  ]);
  downloadUtf8Csv(`DukanSmart_Inventory_${getTodayIso()}.csv`, c.inventoryCsvHeaders, rows);
  return true;
}

export function exportUdhaarCsvFile(
  entries: UdhaarDoc[],
  language: AppLanguage
): boolean {
  if (entries.length === 0) return false;
  const c = COMMERCE_I18N[language];
  const rows = entries.map((u) => {
    const updated =
      u.updatedAt?.toDate?.()?.toISOString?.().slice(0, 10) ||
      u.paidDate ||
      u.createdAt?.toDate?.()?.toISOString?.().slice(0, 10) ||
      '';
    return [
      u.customerName,
      u.phone || '',
      u.status === 'pending' ? u.amount.toFixed(2) : '0.00',
      u.status === 'pending' ? 'Pending' : 'Paid',
      updated,
      u.note || '',
    ];
  });
  downloadUtf8Csv(`DukanSmart_Udhaar_${getTodayIso()}.csv`, c.udhaarCsvHeaders, rows);
  return true;
}
