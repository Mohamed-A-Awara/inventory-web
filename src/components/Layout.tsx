import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { useAuth } from '../lib/auth';
import { useI18n, type TranslationKey } from '../lib/i18n';
import { LanguageSwitch } from './LanguageSwitch';
import { Badge } from './ui/Badge';
import { can } from '../lib/access';
import type { Permission, Role } from '../lib/types';

interface NavItem {
  to: string;
  key: TranslationKey;
  icon: JSX.Element;
  roles?: Role[];
  /** Any one of these is enough to see the link. */
  permissions?: Permission[];
}

const icon = (path: string) => (
  <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.7">
    <path d={path} strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

const groups: { title: TranslationKey; items: NavItem[] }[] = [
  {
    title: 'nav.section.operations',
    items: [
      { to: '/', key: 'nav.dashboard', icon: icon('M4 13h6V4H4v9zm10 7h6v-9h-6v9zM4 20h6v-4H4v4zm10-11h6V4h-6v5z') },
      { to: '/movements', key: 'nav.movements', icon: icon('M4 8h13l-3-3m3 3-3 3M20 16H7l3-3m-3 3 3 3') },
      { to: '/purchase-orders', key: 'nav.purchaseOrders', icon: icon('M7 4h10l2 4v12H5V8l2-4zm0 4h10M9 12h6M9 16h6'), roles: ['admin', 'manager'] },
      { to: '/stock', key: 'nav.stock', icon: icon('M4 7l8-3 8 3v10l-8 3-8-3V7zm8 3 8-3m-8 3L4 7m8 3v10') },
      { to: '/transfers', key: 'nav.transfers', icon: icon('M4 8h13l-3-3m3 3-3 3M20 16H7l3-3m-3 3 3 3'), permissions: ['stock.transfer'] },
      { to: '/stock-counts', key: 'nav.stockCounts', icon: icon('M8 6h8M8 12h8M8 18h5M5 4h14a1 1 0 0 1 1 1v14a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1z'), permissions: ['stock.count'] },
      { to: '/returns', key: 'nav.returns', icon: icon('M9 14l-4-4 4-4M5 10h9a4 4 0 0 1 0 8H9'), permissions: ['purchase.manage', 'stock.writeoff'] },
    ],
  },
  {
    title: 'nav.section.people',
    items: [
      { to: '/employees', key: 'nav.employees', icon: icon('M16 19v-1a4 4 0 0 0-8 0v1M12 11a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM20 8h2m-1-1v2'), roles: ['admin', 'manager', 'hr'] },
      { to: '/my-day', key: 'nav.myDay', icon: icon('M9 11a3 3 0 1 0 0-6 3 3 0 0 0 0 6zm-6 8a6 6 0 0 1 12 0M16 11l2 2 3-3') },
      { to: '/attendance', key: 'nav.attendance', icon: icon('M12 8v4l3 2M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18z') },
      { to: '/leaves', key: 'nav.leaves', icon: icon('M8 3v4m8-4v4M4 9h16M5 5h14a1 1 0 0 1 1 1v13a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1z'), roles: ['admin', 'manager', 'hr'] },
      { to: '/custody', key: 'nav.custody', icon: icon('M9 7V5a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2v2M4 7h16v12H4V7zm8 4v4'), roles: ['admin', 'manager', 'hr'] },
    ],
  },
  {
    title: 'nav.section.catalog',
    items: [
      { to: '/products', key: 'nav.products', icon: icon('M4 6h16M4 12h16M4 18h10') },
      { to: '/suppliers', key: 'nav.suppliers', icon: icon('M3 20V9l6-4 6 4v11M9 20v-5h4v5M15 20h6V12l-3-2-3 2') },
      { to: '/warehouses', key: 'nav.warehouses', icon: icon('M3 10l9-6 9 6v10H3V10zm5 10v-6h8v6') },
    ],
  },
  {
    title: 'nav.section.admin',
    items: [
      { to: '/reports', key: 'nav.reports', icon: icon('M5 19V5m0 14h14M9 15V9m4 6V6m4 9v-4'), permissions: ['finance.reports'] },
      { to: '/expenses', key: 'nav.expenses', icon: icon('M4 6h16v12H4V6zm4 6h8'), permissions: ['finance.expenses'] },
      { to: '/finance', key: 'nav.finance', icon: icon('M12 3v18M8 7h6a3 3 0 0 1 0 6H8m0 0h7'), permissions: ['finance.reports'] },
      { to: '/users', key: 'nav.users', icon: icon('M16 19v-1a4 4 0 0 0-8 0v1M12 11a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM19 19v-1a3 3 0 0 0-2-2.8'), roles: ['admin'] },
    ],
  },
];

export function Layout() {
  const { t } = useI18n();
  const { user, signOut } = useAuth();
  const navigate = useNavigate();

  const role = user?.role ?? 'cashier';

  return (
    <div className="flex min-h-screen bg-slate-100">
      <aside className="hidden w-64 shrink-0 flex-col bg-ink-900 p-4 text-slate-300 lg:flex">
        <div className="mb-8 flex items-center gap-3 px-2">
          <span className="grid h-10 w-10 place-items-center rounded-xl bg-emerald-500 text-lg font-bold text-ink-900">
            M
          </span>
          <div>
            <p className="text-sm font-semibold text-white">{t('app.name')}</p>
            <p className="text-xs text-slate-400">{t('app.tagline')}</p>
          </div>
        </div>

        <nav className="flex-1 space-y-6">
          {groups.map((group) => {
            const items = group.items.filter((item) => {
              if (item.permissions) {
                return item.permissions.some((permission) => can(user, permission));
              }
              return !item.roles || item.roles.includes(role);
            });
            if (items.length === 0) return null;
            return (
              <div key={group.title}>
                <p className="mb-2 px-2 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                  {t(group.title)}
                </p>
                <ul className="space-y-1">
                  {items.map((item) => (
                    <li key={item.to}>
                      <NavLink
                        to={item.to}
                        end={item.to === '/'}
                        className={({ isActive }) =>
                          `flex items-center gap-3 rounded-xl px-3 py-2 text-sm transition ${
                            isActive
                              ? 'bg-emerald-500/15 font-semibold text-emerald-300'
                              : 'hover:bg-white/5 hover:text-white'
                          }`
                        }
                      >
                        {item.icon}
                        {t(item.key)}
                      </NavLink>
                    </li>
                  ))}
                </ul>
              </div>
            );
          })}
        </nav>

        <div className="mt-6 rounded-xl bg-white/5 p-3 text-xs text-slate-400">
          {t('movements.ledgerNote')}
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 bg-white px-4 py-3 sm:px-6">
          <div className="flex items-center gap-2 lg:hidden">
            <span className="grid h-8 w-8 place-items-center rounded-lg bg-emerald-500 text-sm font-bold text-ink-900">
              M
            </span>
            <span className="text-sm font-semibold text-slate-900">{t('app.name')}</span>
          </div>

          <div className="ms-auto flex items-center gap-3">
            <LanguageSwitch />
            <div className="hidden items-center gap-2 sm:flex">
              <p className="text-sm font-semibold text-slate-800">{user?.name}</p>
              <Badge
                tone={
                  role === 'admin' ? 'violet' : role === 'manager' ? 'sky' : role === 'hr' ? 'amber' : 'slate'
                }
              >
                {t(`roles.${role}` as TranslationKey)}
              </Badge>
            </div>
            <button
              type="button"
              onClick={() => {
                void signOut().then(() => navigate('/login'));
              }}
              className="btn-ghost !px-3 !py-1.5 text-xs"
            >
              {t('common.signOut')}
            </button>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6">
          <Outlet />
        </main>
      </div>
    </div>
  );
}

export function PageHeader({
  title,
  subtitle,
  action,
}: {
  title: string;
  subtitle?: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
      <div>
        <h1 className="text-xl font-bold tracking-tight text-slate-900 sm:text-2xl">{title}</h1>
        {subtitle ? <p className="mt-1 text-sm text-slate-500">{subtitle}</p> : null}
      </div>
      {action}
    </div>
  );
}
