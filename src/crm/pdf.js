import { jsPDF } from 'jspdf';
import { invoiceTotals, money } from './calc.js';

// Client-facing document: uses the public website branding (orange), not the dark CRM theme.
const ORANGE = [252, 100, 4];
const INK = [19, 17, 16];
const L = 15, R = 195;

// Standard PDF fonts can't draw the narrow no-break spaces Intl uses in "R 1 000,00"
const txt = (s) => String(s ?? '').replace(/[\u00a0\u202f]/g, ' ');
const amt = (n) => txt(money(n));
const lines = (s) => (s ? String(s).split('\n') : []);

/**
 * @param inv      invoice (camelCase, as in the CRM)
 * @param snap     { business, client } — frozen copy for issued invoices
 * @param logo     PNG bytes (Uint8Array) or null
 * @param draft    true = watermarked preview, editable; false = issued copy, edit-restricted
 */
export function buildInvoicePdf(inv, snap, { logo, draft }) {
  const doc = new jsPDF({
    unit: 'mm',
    format: 'a4',
    compress: true,
    // Issued copies: viewers may print but not edit. The archived file in storage is the record of truth.
    ...(draft ? {} : { encryption: { userPassword: '', ownerPassword: crypto.randomUUID(), userPermissions: ['print'] } }),
  });
  const b = snap.business || {};
  const c = snap.client || {};
  const font = (style, size, color = INK) => { doc.setFont('helvetica', style); doc.setFontSize(size); doc.setTextColor(...color); };

  doc.setFillColor(...ORANGE);
  doc.rect(0, 0, 210, 5, 'F');

  if (logo) doc.addImage(logo, 'PNG', L, 13, 18, 18);
  font('bold', 15);
  doc.text(txt(b.name || 'Vision Sprint'), L + 22, 19);
  font('normal', 9, [95, 95, 95]);
  let y = 24;
  for (const line of [...lines(b.address), b.email, b.phone, b.vatNo && `VAT no: ${b.vatNo}`].filter(Boolean)) {
    doc.text(txt(line), L + 22, y);
    y += 4.2;
  }

  font('bold', 20, ORANGE);
  doc.text(inv.vatRate > 0 ? 'TAX INVOICE' : 'INVOICE', R, 19, { align: 'right' });
  font('bold', 10);
  doc.text(txt(inv.number), R, 26, { align: 'right' });
  font('normal', 9, [95, 95, 95]);
  doc.text(`Date: ${inv.date}`, R, 31, { align: 'right' });
  if (inv.dueDate) doc.text(`Due: ${inv.dueDate}`, R, 35.5, { align: 'right' });

  y = Math.max(y, 40) + 8;
  font('bold', 8, [130, 130, 130]);
  doc.text('BILL TO', L, y);
  y += 5;
  font('bold', 11);
  doc.text(txt(c.company), L, y);
  y += 5;
  font('normal', 9, [95, 95, 95]);
  for (const line of [c.contact && `Attn: ${c.contact}`, ...lines(c.address), c.email, c.vatNo && `VAT no: ${c.vatNo}`].filter(Boolean)) {
    doc.text(txt(line), L, y);
    y += 4.2;
  }

  y += 7;
  const header = () => {
    font('bold', 9);
    doc.text('Description', L, y);
    doc.text('Qty', 128, y, { align: 'right' });
    doc.text('Price', 160, y, { align: 'right' });
    doc.text('Amount', R, y, { align: 'right' });
    doc.setDrawColor(...ORANGE);
    doc.setLineWidth(0.6);
    doc.line(L, y + 2, R, y + 2);
    y += 7.5;
  };
  header();
  for (const it of inv.items) {
    const desc = doc.splitTextToSize(txt(it.desc), 100);
    if (y + desc.length * 4.2 > 262) { doc.addPage(); y = 20; header(); }
    font('normal', 9);
    doc.text(desc, L, y);
    doc.text(String(it.qty), 128, y, { align: 'right' });
    doc.text(amt(it.price), 160, y, { align: 'right' });
    doc.text(amt((Number(it.qty) || 0) * (Number(it.price) || 0)), R, y, { align: 'right' });
    y += desc.length * 4.2 + 1.5;
    doc.setDrawColor(228, 228, 228);
    doc.setLineWidth(0.2);
    doc.line(L, y, R, y);
    y += 5;
  }

  if (y > 240) { doc.addPage(); y = 20; }
  const t = invoiceTotals(inv);
  const total = (label, value, big) => {
    font(big ? 'bold' : 'normal', big ? 12 : 9.5);
    doc.text(label, 135, y);
    doc.text(value, R, y, { align: 'right' });
    y += big ? 8 : 5.5;
  };
  y += 1;
  total('Subtotal', amt(t.subtotal));
  total(`VAT (${Math.round(inv.vatRate * 100)}%)`, amt(t.vat));
  doc.setDrawColor(...ORANGE);
  doc.line(135, y - 3, R, y - 3);
  y += 2.5;
  total('Total due', amt(t.total), true);

  y += 4;
  for (const [title, body] of [['Banking details', b.bank], ['Notes', inv.notes]]) {
    if (!body) continue;
    const text = doc.splitTextToSize(txt(body), R - L);
    if (y + 6 + text.length * 4.2 > 280) { doc.addPage(); y = 20; }
    font('bold', 9.5);
    doc.text(title, L, y);
    font('normal', 9, [95, 95, 95]);
    doc.text(text, L, y + 5);
    y += 10 + text.length * 4.2;
  }

  const pages = doc.getNumberOfPages();
  for (let p = 1; p <= pages; p++) {
    doc.setPage(p);
    doc.setFillColor(...ORANGE);
    doc.rect(0, 292, 210, 5, 'F');
    font('normal', 8, [130, 130, 130]);
    doc.text(txt(`${b.name || 'Vision Sprint'} · Thank you for your business`), L, 287);
    doc.text(`Page ${p} of ${pages}`, R, 287, { align: 'right' });
    if (draft) {
      doc.saveGraphicsState();
      doc.setGState(new doc.GState({ opacity: 0.08 }));
      font('bold', 110, INK);
      doc.text('DRAFT', 105, 175, { align: 'center', angle: 35 });
      doc.restoreGraphicsState();
    }
  }
  return doc;
}

export async function invoicePdfBlob(inv, snap, draft) {
  const logo = await fetch('/vision_sprint_logo123.png')
    .then((r) => (r.ok ? r.arrayBuffer() : null))
    .then((buf) => buf && new Uint8Array(buf))
    .catch(() => null);
  return buildInvoicePdf(inv, snap, { logo, draft }).output('blob');
}
