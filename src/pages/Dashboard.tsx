import { Link } from 'react-router-dom';
import { PageHeader } from '../components/Layout';
import { Badge } from '../components/ui/Badge';
import { StatCard } from '../components/ui/StatCard';
import { Empty, ErrorBox, Loading } from '../components/ui/States';
import { api } from '../lib/api';
import { useI18n } from '../lib/i18n';
import { useAsync } from '../lib/useAsync';
import type { MovementType } from '../lib/types';

const movementTone: Record<MovementType, 'emerald' | 'rose' | 'amber'> = {
  in: 'emerald',
  out: 'rose',
  adjustment: 'amber',
};

export function Dashboard() {
  const { t, num, money, dateTime } = useI18n();
  const overview = useAsync(() => api.reports.overview(), []);
  const lowStock = useAsync(() => api.reports.lowStock(), []);

  if (overview.loading) return <Loading />;
  if (overview.error || !overview.data) {
    return (
      <ErrorBox
        message={overview.error === 'network' ? t('error.network') : t('error.generic')}
        onRetry={overview.reload}
      />
    );
  }

  const data = overview.data;

  return (
    <>
      <PageHeader title={t('dash.title')} subtitle={t('dash.subtitle')} />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label={t('dash.stockValue')}
          value={money(data.stock.stockValue)}
          hint={t('dash.stockValueHint')}
          tone="emerald"
          icon={
            <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.7">
              <path d="M12 3v18M8 7h6a3 3 0 0 1 0 6H8m0 0h6a3 3 0 0 1 0 6H8" strokeLinecap="round" />
            </svg>
          }
        />
        <StatCard
          label={t('dash.totalUnits')}
          value={num(data.stock.totalUnits)}
          hint={t('dash.totalUnitsHint', { warehouses: num(data.counts.warehouses) })}
          tone="sky"
          icon={
            <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.7">
              <path d="M4 7l8-3 8 3v10l-8 3-8-3V7zm8 3 8-3m-8 3L4 7m8 3v10" strokeLinejoin="round" />
            </svg>
          }
        />
        <StatCard
          label={t('dash.lowStock')}
          value={num(data.stock.lowStockCount)}
          hint={t('dash.lowStockHint')}
          tone="amber"
          icon={
            <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.7">
              <path d="M12 8v5m0 3h.01M10.3 4.2 3.5 17a2 2 0 0 0 1.7 3h13.6a2 2 0 0 0 1.7-3L13.7 4.2a2 2 0 0 0-3.4 0z" strokeLinecap="round" />
            </svg>
          }
        />
        <StatCard
          label={t('dash.products')}
          value={num(data.counts.products)}
          hint={t('dash.productsHint', { active: num(data.counts.activeProducts) })}
          tone="violet"
          icon={
            <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.7">
              <path d="M4 6h16M4 12h16M4 18h10" strokeLinecap="round" />
            </svg>
          }
        />
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-3">
        <div className="card card-pad lg:col-span-2">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-sm font-semibold text-slate-900">{t('dash.recent')}</h2>
            <Link to="/movements" className="text-xs font-medium text-emerald-700 hover:underline">
              {t('dash.viewAll')}
            </Link>
          </div>

          {data.recentMovements.length === 0 ? (
            <Empty />
          ) : (
            <ul className="divide-y divide-slate-100">
              {data.recentMovements.map((movement) => (
                <li key={movement.id} className="flex items-center justify-between gap-3 py-2.5">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-slate-800">
                      {movement.product.name}
                      <span className="ms-2 text-xs text-slate-400">{movement.product.sku}</span>
                    </p>
                    <p className="text-xs text-slate-500">
                      {movement.warehouse.name} · {dateTime(movement.createdAt)}
                    </p>
                  </div>
                  <div className="flex items-center gap-3">
                    <Badge tone={movementTone[movement.type]}>{t(`movements.${movement.type}`)}</Badge>
                    <span
                      dir="ltr"
                      className="w-16 text-end text-sm font-semibold text-slate-700"
                    >
                      {movement.type === 'out' ? '−' : movement.type === 'in' ? '+' : '='}
                      {num(movement.quantity)}
                    </span>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="card card-pad">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-sm font-semibold text-slate-900">{t('dash.lowStockList')}</h2>
            <Badge tone="amber">{num(data.stock.lowStockCount)}</Badge>
          </div>

          {lowStock.loading ? (
            <Loading />
          ) : lowStock.data && lowStock.data.items.length > 0 ? (
            <ul className="space-y-3">
              {lowStock.data.items.slice(0, 6).map((row) => (
                <li key={row.id} className="flex items-center justify-between gap-2 text-sm">
                  <div className="min-w-0">
                    <p className="truncate font-medium text-slate-800">{row.name}</p>
                    <p className="text-xs text-slate-500">{row.sku}</p>
                  </div>
                  <div className="text-end">
                    <p className="font-semibold text-amber-600">{num(row.quantity)}</p>
                    <p className="text-[11px] text-slate-500">
                      {t('dash.shortage', { count: num(row.shortage) })}
                    </p>
                  </div>
                </li>
              ))}
            </ul>
          ) : (
            <Empty>{t('dash.noLowStock')}</Empty>
          )}
        </div>
      </div>

      <div className="mt-4 grid gap-4 sm:grid-cols-3">
        <div className="card card-pad">
          <p className="text-sm font-medium text-slate-500">{t('dash.inToday')}</p>
          <p className="mt-2 text-2xl font-bold text-emerald-600">+{num(data.today.in)}</p>
        </div>
        <div className="card card-pad">
          <p className="text-sm font-medium text-slate-500">{t('dash.outToday')}</p>
          <p className="mt-2 text-2xl font-bold text-rose-600">−{num(data.today.out)}</p>
        </div>
        <div className="card card-pad">
          <p className="text-sm font-medium text-slate-500">{t('dash.openOrders')}</p>
          <p className="mt-2 text-2xl font-bold text-slate-900">{num(data.openPurchaseOrders)}</p>
        </div>
      </div>
    </>
  );
}
