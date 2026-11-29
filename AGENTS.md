# ShopLedger

ShopLedger handles retail and wholesale checkout, inventory, GST invoices, and customer credit (khata). It runs as one Node.js CommonJS application. Express 4 serves the browser UI and API, and `body-parser` parses JSON requests. The UI uses plain HTML, CSS, and JavaScript. The application persists its records in a single JSON file.

## Commands

Run these from the repository root.

| Command | Purpose |
| --- | --- |
| `npm install` | Install the existing dependencies. |
| `npm start` | Run `server.js`. Open `http://localhost:3000` unless `PORT` is set. |
| `node --test` | Run the workshop tests using Node’s built-in test runner. The current `npm test` script is a placeholder that exits with an error. |

## Module map

| Location | Responsibility |
| --- | --- |
| `public/` | `index.html` defines the four tabs, `css/style.css` styles them, and `js/app.js` handles interactions and API calls. |
| `server.js`, `config.js` | The server mounts the routers under `/api` and serves printable invoices at `/orders/:id/invoice`. Configuration holds the port, shop details, GST slabs, coupons, and inventory settings. |
| `routes/products.js`, `routes/orders.js` | The products router lists the catalog and coupons. The orders router handles checkout, history, lookup, and cancellation. |
| `routes/customers.js`, `routes/reports.js` | The customers router handles balances and settlements. The reports router handles cart previews, dashboard figures, GST reconciliation, and data export. |
| `lib/pricing.js`, `lib/coupons.js`, `lib/tax.js` | Calculate checkout totals, validate discounts, and resolve GST rates. |
| `lib/orders.js`, `lib/inventory.js`, `lib/ledger.js`, `lib/dates.js` | Manage order records, stock, customer credit, and date handling. |
| `lib/invoice.js`, `lib/reports.js` | The invoice module calculates and renders printable bills. The reports module compares invoice figures with saved orders and builds dashboard summaries. |
| `lib/store.js`, `data/db.json` | The store reads and writes the JSON file containing products, orders, customers, settlements, and the audit log. |

## Workshop rules

1. Write characterization tests with `node:test` before changing behavior. Capture what the ticket’s module does today, including known incorrect results. Run those tests and confirm they pass before starting the fix.
2. Limit production code changes to the module named by the ticket. Keep the accompanying tests focused on that behavior.
3. Use in-memory fixtures for tests. Tests must never read or write `data/db.json`, including indirectly through `lib/store.js` or a running app pointed at that file.
4. Add no runtime or development dependencies. Use existing project code and Node’s built-in modules.
