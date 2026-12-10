# inventory-web

Front end for the inventory and stock management system in
[inventory-api](https://github.com/Mohamed-A-Awara/inventory-api).

React, TypeScript, Vite, Tailwind, React Router. Arabic and English with full
right-to-left layout.

## Screens

- **Dashboard**: stock value, units, low-stock count, today's in and out, the
  latest movements and what needs reordering.
- **Products**: searchable list with cost and sale price, stock and a low badge,
  plus create and edit forms.
- **Stock**: quantity per product per warehouse, valued at cost, filterable to
  low stock only.
- **Movements**: the append-only ledger with a form to record in, out and
  adjustment. Cashiers do not get the adjustment option.
- **Purchase orders**: draft → ordered → received, with receiving adding the
  lines to stock.
- **Suppliers** and **warehouses**: the reference data behind the products.
- **Reports**: stock value by category or warehouse, daily movement bars and the
  reorder list.
- **Users**: admin only. Create accounts, change roles, deactivate, reset a
  password.

The navigation hides what a role cannot do, and the API enforces the same rules
again, so a hidden button is never the only protection.

## Running it

```bash
cp .env.example .env      # VITE_API_URL points at the API
npm install
npm run dev               # http://localhost:5173
```

The API has to be running. For demo data:

```bash
# in the API repo
npm run seed
# then sign in as admin@makhzan.local / admin12345
```

## Build

```bash
npm run build             # typecheck then bundle to dist/
npm run preview
```

## Languages

`src/lib/i18n/en.ts` is the source of truth for every string and `ar.ts` is
typed against it, so a missing Arabic key fails the build instead of showing an
English word in an Arabic page. Switching language sets `dir="rtl"` on `<html>`
and the layout uses logical properties (`ms-`, `me-`, `text-start`) so it flips
without a second stylesheet.

## Deploying

`vercel.json` rewrites every path to `index.html` so client-side routes survive a
refresh. For GitHub Pages the workflow in `.github/workflows/deploy.yml` builds
with `VITE_BASE=/inventory-web/` and adds the `404.html` fallback; set the
repository variable `VITE_API_URL` to your API URL first.
