// Run: node src/crm/calc.check.js
import assert from 'node:assert/strict';
import { fromRow, invoiceTotals, monthGrid, summary, toRow, waLink } from './calc.js';

const row = { id: 'x', client_id: 'c', next_follow_up: null, has_whatsapp: 'Yes', deal_value: 5000, items: [{ desc: 'a' }], created_by: 'u' };
const ui = fromRow(row);
assert.deepEqual(ui, { id: 'x', clientId: 'c', nextFollowUp: '', hasWhatsapp: 'Yes', dealValue: 5000, items: [{ desc: 'a' }], createdBy: 'u' });
// '' goes back as null and stamped columns are dropped
const { created_by, ...writable } = row; // eslint-disable-line no-unused-vars
assert.deepEqual(toRow(ui), writable);

// Dec 2026 starts on a Tuesday: 1 blank (Mon), 31 days, padded to 35 cells
const dec = monthGrid(2026, 11);
assert.equal(dec.length, 35);
assert.equal(dec[0], null);
assert.equal(dec[1], '2026-12-01');
assert.equal(dec[31], '2026-12-31');

assert.equal(waLink('083 378 0499'), 'https://wa.me/27833780499');
assert.equal(waLink('+27 72 424 8347'), 'https://wa.me/27724248347');
assert.equal(waLink(''), '');

const inv = (status, items, date = '2026-05-01') => ({ status, date, paidDate: date, items });

assert.deepEqual(invoiceTotals(inv('paid', [{ qty: 2, price: 500 }, { qty: 1, price: 0.1 }])), {
  subtotal: 1000.1, vat: 150.02, total: 1150.12,
});

const invoices = [
  inv('paid', [{ qty: 1, price: 10000 }]),
  inv('paid', [{ qty: 1, price: 5000 }], '2025-01-01'),
  inv('sent', [{ qty: 1, price: 2000 }]),
  inv('draft', [{ qty: 1, price: 9999 }]),
];
const expenses = [{ date: '2026-06-01', amount: 4000 }];

assert.deepEqual(summary(invoices, expenses, '2026-01-01', '2026-12-31'), {
  revenue: 10000, vat: 1500, expenses: 4000, profit: 6000,
  incomeTax: 1620, taxOwed: 3120, outstanding: 2300,
});

// a loss means no income tax
assert.equal(summary([], expenses).incomeTax, 0);
console.log('calc ok');
