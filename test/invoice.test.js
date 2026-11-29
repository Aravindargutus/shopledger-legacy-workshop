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

test('invoice rows use the 5% rice and 12% ghee GST rates', () => {
  const order = billedOrder([
    { name: 'Rice', hsn: '1006', price: 100, qty: 1 },
    { name: 'Ghee', hsn: '0405', price: 200, qty: 1 },
  ]);
  const figures = invoice.computeInvoiceFigures(order);

  assert.equal(order.tax, 29);
  assert.deepEqual(figures.rows.map(row => row.gstPercent), [5, 12]);
  assert.deepEqual(figures.rows.map(row => row.lineTax), [5, 24]);
  assert.equal(figures.tax, 29);
  assert.equal(figures.total, 329);
});

test('SAVE10 on ₹1,020 prints ₹45.90 GST and a ₹963.90 invoice total', () => {
  const order = billedOrder([{ name: 'Rice', hsn: '1006', price: 510, qty: 2 }], 'SAVE10');
  const figures = invoice.computeInvoiceFigures(order);

  assert.equal(order.discount, 102);
  assert.equal(order.tax, 45.90);
  assert.equal(order.total, 963.90);
  assert.deepEqual({ tax: figures.tax, total: figures.total }, { tax: 45.90, total: 963.90 });
  assert.equal(figures.discount, 102);
  assert.equal(figures.cgst, 22.95);
  assert.equal(figures.sgst, 22.95);
  const html = invoice.render(order);
  assert.match(html, /Invoice Total<\/td><td class="r">₹963\.90</);
  assert.doesNotMatch(html, /Accountant Reconciliation Notice/);
});

test('invoice caps SAVE10 at ₹150 on ₹2,240 before calculating GST', () => {
  const order = billedOrder([{ name: 'Oil', hsn: '1508', price: 1120, qty: 2 }], 'SAVE10');
  const figures = invoice.computeInvoiceFigures(order);

  assert.equal(order.discount, 150);
  assert.equal(order.tax, 104.50);
  assert.equal(order.total, 2194.50);
  assert.equal(figures.discount, 150);
  assert.equal(figures.tax, 104.50);
  assert.equal(figures.total, 2194.50);
});

test('historical invoice keeps the discount saved when its coupon is now inactive', () => {
  const order = {
    id: 1009,
    items: [{ name: 'Tea', hsn: '0902', price: 1500, qty: 1 }],
    coupon: 'DIWALI20',
    subtotal: 1500,
    discount: 250,
    tax: 225,
    total: 1475,
  };
  const figures = invoice.computeInvoiceFigures(order);

  assert.equal(figures.discount, 250);
  assert.equal(figures.rows[0].lineTax, 225);
  assert.equal(figures.tax, order.tax);
  assert.equal(figures.total, order.total);
  assert.doesNotMatch(invoice.render(order), /Accountant Reconciliation Notice/);
});
