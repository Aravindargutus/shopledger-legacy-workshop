const test = require('node:test');
const assert = require('node:assert/strict');
const invoice = require('../lib/invoice');
const pricing = require('../lib/pricing');

// Build the saved billing figures through checkout using only the supplied items.
function billedOrder(items, coupon = '') {
  const { subtotal, discount, tax, total } = pricing.computeTotals(items, coupon);
  return { id: 1, items, coupon, subtotal, discount, tax, total };
}

test('an 18% item without a coupon matches checkout and prints without a warning', () => {
  const order = billedOrder([{ name: 'Tea', hsn: '0902', price: 125, qty: 2 }]);
  const figures = invoice.computeInvoiceFigures(order);

  assert.equal(order.total, 295);
  assert.equal(figures.total, order.total);
  assert.equal(figures.tax, 45);
  assert.equal(figures.cgst, 22.50);
  assert.equal(figures.sgst, 22.50);
  assert.equal(figures.discount, 0);
  assert.doesNotMatch(invoice.render(order), /Accountant Reconciliation Notice/);
});

test('CURRENT BEHAVIOUR: invoice rows for 5% rice and 12% ghee both show 18%', () => {
  const order = billedOrder([
    { name: 'Rice', hsn: '1006', price: 100, qty: 1 },
    { name: 'Ghee', hsn: '0405', price: 200, qty: 1 },
  ]);
  const figures = invoice.computeInvoiceFigures(order);

  assert.equal(order.tax, 29);
  assert.deepEqual(figures.rows.map(row => row.gstPercent), [18, 18]);
  assert.deepEqual(figures.rows.map(row => row.lineTax), [18, 36]);
  assert.equal(figures.tax, 54);
  assert.equal(figures.total, 354);
});

test('CURRENT BEHAVIOUR: SAVE10 on ₹1,020 prints ₹1,083.24 for a ₹963.90 sale', () => {
  const order = billedOrder([{ name: 'Rice', hsn: '1006', price: 510, qty: 2 }], 'SAVE10');
  const figures = invoice.computeInvoiceFigures(order);

  assert.equal(order.discount, 102);
  assert.equal(order.tax, 45.90);
  assert.equal(order.total, 963.90);
  assert.equal(figures.discount, 120.36);
  assert.equal(figures.tax, 183.60);
  assert.equal(figures.cgst, 91.80);
  assert.equal(figures.sgst, 91.80);
  assert.equal(figures.total, 1083.24);
  assert.match(invoice.render(order), /Invoice computed total \(₹1083\.24\) differs from Order Ledger recorded total \(₹963\.90\) by \+₹119\.34/);
});

test('CURRENT BEHAVIOUR: invoice discount exceeds the ₹150 SAVE10 cap on ₹2,240', () => {
  const order = billedOrder([{ name: 'Oil', hsn: '1508', price: 1120, qty: 2 }], 'SAVE10');
  const figures = invoice.computeInvoiceFigures(order);

  assert.equal(order.discount, 150);
  assert.equal(order.tax, 104.50);
  assert.equal(order.total, 2194.50);
  assert.equal(figures.discount, 264.32);
  assert.equal(figures.tax, 403.20);
  assert.equal(figures.total, 2378.88);
});
