export const VAT_RATE = 0.15;
export const COMPANY_TAX_RATE = 0.27;

// toPrecision strips float noise so 150.015 rounds up to 150.02, not down
const r2 = (n) => Math.round(Number((n * 100).toPrecision(12))) / 100;

export const money = (n) =>
  new Intl.NumberFormat('en-ZA', { style: 'currency', currency: 'ZAR' }).format(n || 0);

// Local YYYY-MM-DD (toISOString would give the UTC date, a day off near midnight in SA)
export const ymd = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
export const today = () => ymd(new Date());

// Mon-first grid of YYYY-MM-DD for a month, padded with null to whole weeks
export function monthGrid(year, month) {
  const lead = (new Date(year, month, 1).getDay() + 6) % 7;
  const days = new Date(year, month + 1, 0).getDate();
  const cells = [...Array(lead).fill(null), ...Array.from({ length: days }, (_, i) => ymd(new Date(year, month, i + 1)))];
  return [...cells, ...Array((7 - (cells.length % 7)) % 7).fill(null)];
}

export function invoiceTotals(inv) {
  const subtotal = r2(inv.items.reduce((s, i) => s + (Number(i.qty) || 0) * (Number(i.price) || 0), 0));
  const vat = r2(subtotal * (inv.vatRate ?? VAT_RATE));
  return { subtotal, vat, total: r2(subtotal + vat) };
}

// wa.me needs international format: SA local 083... -> 2783...
export function waLink(phone) {
  const d = String(phone || '').replace(/\D/g, '');
  return d ? 'https://wa.me/' + (d.startsWith('0') ? '27' + d.slice(1) : d) : '';
}

export const CLOSED = ['Won', 'Not Interested'];

// DB rows are snake_case with nulls; the UI uses camelCase with '' so inputs stay controlled.
// Columns the database stamps itself are never sent back.
const READ_ONLY = new Set(['createdBy', 'createdAt', 'issuedAt', 'issuedBy']);
const camel = (s) => s.replace(/_([a-z])/g, (_, c) => c.toUpperCase());
const snake = (s) => s.replace(/[A-Z]/g, (c) => '_' + c.toLowerCase());
export const fromRow = (r) => Object.fromEntries(Object.entries(r).map(([k, v]) => [camel(k), v ?? '']));
export const toRow = (o) =>
  Object.fromEntries(Object.entries(o).filter(([k]) => !READ_ONLY.has(k)).map(([k, v]) => [snake(k), v === '' ? null : v]));

export const isOverdue =(inv) => inv.status === 'sent' && inv.dueDate && inv.dueDate < today();

const inRange = (d, from, to) => (!from || d >= from) && (!to || d <= to);

// Revenue is recognised when an invoice is paid. Figures exclude VAT.
// ponytail: expenses carry no input VAT, so VAT owed = output VAT only; add an "incl. VAT" flag on expenses if you claim input VAT.
export function summary(invoices, expenses, from, to) {
  const paid = invoices.filter((i) => i.status === 'paid' && inRange(i.paidDate || i.date, from, to));
  const revenue = r2(paid.reduce((s, i) => s + invoiceTotals(i).subtotal, 0));
  const vat = r2(paid.reduce((s, i) => s + invoiceTotals(i).vat, 0));
  const spent = r2(expenses.filter((e) => inRange(e.date, from, to)).reduce((s, e) => s + (Number(e.amount) || 0), 0));
  const profit = r2(revenue - spent);
  const incomeTax = r2(Math.max(0, profit) * COMPANY_TAX_RATE);
  const outstanding = r2(invoices.filter((i) => i.status === 'sent').reduce((s, i) => s + invoiceTotals(i).total, 0));
  return { revenue, vat, expenses: spent, profit, incomeTax, taxOwed: r2(vat + incomeTax), outstanding };
}
