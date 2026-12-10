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
- **Employees**: the team list with codes, job titles and departments, plus the
  departments themselves and who manages each one.
- **Attendance**: today's sheet with check-in and check-out per person, marking a
  day absent or on leave, and a per-person summary for any date range.
- **Leave**: requests with approve and reject; approving fills the attendance
  sheet for those days.
- **Custody**: what each person holds, returning units, recording a shortage, the
  full history of one record, and a "who holds what" balance per person.
- **Transfers**: stock moving between warehouses, with send, receive and cancel on
  the row, so a draft is visibly not stock yet.
- **Stock counts**: the sheet per warehouse with expected, counted and the
  difference worked out as you type; closing it writes the differences into the
  ledger.
- **Returns and damage**: supplier returns on one tab, write-offs (damaged,
  expired, lost) on the other, with the month's written-off value at the top.
- **Expenses**: rent, wages, bills and the rest, with the period total, the biggest
  category and the entry count.
- **Profit and margin**: four tabs. Profit (sales, cost of goods, expenses, net
  profit), margin per product, what was bought, and one row per department.
- **My day**: for anyone whose login is linked to an employee record. Clock in,
  clock out, this month's days, hours worked, and asking for leave.
- **Users**: admin only. Create accounts, change roles, deactivate, reset a
  password, and give one person an extra permission without changing their role.

Roles are `admin`, `manager`, `hr`, `accountant`, `warehouse` and `cashier`. HR
gets the people screens; the accountant gets expenses and the money reports; the
warehouse role gets the stock screens (transfers, counts, write-offs, returns);
managers get everything except logins; cashiers get the day to day stock screens.

Screens are gated on permissions, not on role names: the API sends the list of
abilities an account has (role defaults plus any extras), and the navigation and
the route guards read that list. The API enforces the same rules again, so a
hidden button is never the only protection.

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
