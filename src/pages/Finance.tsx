import { useState } from 'react';
import { PageHeader } from '../components/Layout';
import { Field, TextInput } from '../components/ui/Field';
import { StatCard } from '../components/ui/StatCard';
import { Empty, ErrorBox, Loading } from '../components/ui/States';
import { Table } from '../components/ui/Table';
import { api } from '../lib/api';
import { useI18n } from '../lib/i18n';
import { useAsync } from '../lib/useAsync';
import { dayKey, firstOfMonth } from '../lib/dates';

type Tab = 'profit' | 'margin' | 'purchases' | 'departments';

const icon = (
  <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.7">
    <path d="M5 19V5m0 14h14M9 15V9m4 6V6m4 9v-4" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

export function Finance() {
  const { t, money, num, date } = useI18n();
  const [tab, setTab] = useState<Tab>('profit');
  const [from, setFrom] = useState(firstOfMonth());
  const [to, setTo] = useState(dayKey());

  const profit = useAsync(() => api.reports.profit({ from, to }), [from, to]);
  const margin = useAsync(() => api.reports.margin({ from, to }), [from, to]);
  const purchases = useAsync(() => api.reports.purchases({ from, to }), [from, to]);
  const departments = useAsync(() => api.reports.departments({ from, to }), [from, to]);

  const tabs: { key: Tab; label: string }[] = [
    { key: 'profit', label: t('finance.tabProfit') },
    { key: 'margin', label: t('finance.tabMargin') },
    { key: 'purchases', label: t('finance.tabPurchases') },
    { key: 'departments', label: t('finance.tabDepartments') },
  ];

  return (
    <>
      <PageHeader title={t('finance.title')} subtitle={t('finance.subtitle')} />

      <div className="card mb-4 grid gap-4 p-4 sm:grid-cols-2 sm:max-w-xl">
        <Field label={t('common.from')}>
          <TextInput type="date" value={from} onChange={(event) => setFrom(event.target.value)} />
        </Field>
        <Field label={t('common.to')}>
          <TextInput type="date" value={to} onChange={(event) => setTo(event.target.value)} />
        </Field>
      </div>

      <div className="mb-4 flex flex-wrap gap-2">
        {tabs.map((item) => (
          <button
            key={item.key}
            type="button"
            className={tab === item.key ? 'btn-primary' : 'btn-ghost'}
            onClick={() => setTab(item.key)}
          >
            {item.label}
          </button>
        ))}
      </div>

      {tab === 'profit' ? (
        profit.loading ? (
          <Loading />
        ) : profit.error ? (
          <ErrorBox message={t('error.generic')} onRetry={profit.reload} />
        ) : profit.data ? (
          <div className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <StatCard label={t('finance.revenue')} value={money(profit.data.revenue)} icon={icon} tone="emerald" />
              <StatCard
                label={t('finance.cost')}
                value={money(profit.data.costOfGoodsSold)}
                hint={t('finance.costHint')}
                icon={icon}
                tone="sky"
              />
              <StatCard label={t('finance.expenses')} value={money(profit.data.expenses)} icon={icon} tone="amber" />
              <StatCard
                label={t('finance.netProfit')}
                value={money(profit.data.netProfit)}
                hint={`${t('finance.margin')} ${num(profit.data.marginPercent)}%`}
                icon={icon}
                tone="violet"
              />
            </div>
            <div className="card card-pad text-sm text-slate-600">
              <p>
                {t('finance.grossMarginLine', {
                  gross: money(profit.data.grossMargin),
                  percent: num(profit.data.marginPercent),
                })}
              </p>
              <p className="mt-2 text-xs text-slate-500">
                {date(profit.data.from)} — {date(profit.data.to)}
              </p>
            </div>
          </div>
        ) : (
          <Empty>{t('reports.noData')}</Empty>
        )
      ) : null}

      {tab === 'margin' ? (
        margin.loading ? (
          <Loading />
        ) : margin.error ? (
          <ErrorBox message={t('error.generic')} onRetry={margin.reload} />
        ) : (margin.data?.items.length ?? 0) > 0 ? (
          <div className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <StatCard label={t('finance.unitsSold')} value={num(margin.data?.totals.unitsSold ?? 0)} icon={icon} tone="sky" />
              <StatCard label={t('finance.revenue')} value={money(margin.data?.totals.revenue ?? 0)} icon={icon} tone="emerald" />
              <StatCard label={t('finance.cost')} value={money(margin.data?.totals.cost ?? 0)} icon={icon} tone="amber" />
              <StatCard
                label={t('finance.margin')}
                value={money(margin.data?.totals.margin ?? 0)}
                hint={`${num(margin.data?.totals.marginPercent ?? 0)}%`}
                icon={icon}
                tone="violet"
              />
            </div>
            <div className="card overflow-hidden">
              <Table
                head={[
                  t('common.product'),
                  t('finance.unitsSold'),
                  t('finance.revenue'),
                  t('finance.cost'),
                  t('finance.margin'),
                  t('finance.marginPercent'),
                ]}
              >
                {(margin.data?.items ?? []).map((row) => (
                  <tr key={row.product.id} className="hover:bg-slate-50">
                    <td className="td">
                      {row.product.name}
                      <span className="ms-2 font-mono text-xs text-slate-400">{row.product.sku}</span>
                    </td>
                    <td className="td" dir="ltr">
                      {num(row.unitsSold)}
                    </td>
                    <td className="td" dir="ltr">
                      {money(row.revenue)}
                    </td>
                    <td className="td" dir="ltr">
                      {money(row.cost)}
                    </td>
                    <td className={`td ${row.margin < 0 ? 'text-rose-600' : 'text-emerald-700'}`} dir="ltr">
                      {money(row.margin)}
                    </td>
                    <td className="td" dir="ltr">
                      {num(row.marginPercent)}%
                    </td>
                  </tr>
                ))}
              </Table>
            </div>
          </div>
        ) : (
          <Empty>{t('reports.noData')}</Empty>
        )
      ) : null}

      {tab === 'purchases' ? (
        purchases.loading ? (
          <Loading />
        ) : purchases.error ? (
          <ErrorBox message={t('error.generic')} onRetry={purchases.reload} />
        ) : (purchases.data?.items.length ?? 0) > 0 ? (
          <div className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <StatCard label={t('finance.purchasedUnits')} value={num(purchases.data?.totals.units ?? 0)} icon={icon} tone="sky" />
              <StatCard label={t('finance.purchaseCost')} value={money(purchases.data?.totals.cost ?? 0)} icon={icon} tone="amber" />
            </div>
            <div className="card overflow-hidden">
              <Table head={[t('common.product'), t('finance.purchasedUnits'), t('finance.purchaseCost')]}>
                {(purchases.data?.items ?? []).map((row) => (
                  <tr key={row.product.id} className="hover:bg-slate-50">
                    <td className="td">
                      {row.product.name}
                      <span className="ms-2 font-mono text-xs text-slate-400">{row.product.sku}</span>
                    </td>
                    <td className="td" dir="ltr">
                      {num(row.units)}
                    </td>
                    <td className="td" dir="ltr">
                      {money(row.cost)}
                    </td>
                  </tr>
                ))}
              </Table>
            </div>
          </div>
        ) : (
          <Empty>{t('reports.noData')}</Empty>
        )
      ) : null}

      {tab === 'departments' ? (
        departments.loading ? (
          <Loading />
        ) : departments.error ? (
          <ErrorBox message={t('error.generic')} onRetry={departments.reload} />
        ) : (departments.data?.rows.length ?? 0) > 0 ? (
          <div className="card overflow-hidden">
            <Table
              head={[
                t('common.department'),
                t('finance.people'),
                t('attendance.status.present'),
                t('attendance.status.late'),
                t('attendance.status.absent'),
                t('attendance.worked'),
                t('finance.custodyHeld'),
                t('finance.expenses'),
              ]}
            >
              {(departments.data?.rows ?? []).map((row) => (
                <tr key={row.department.id} className="hover:bg-slate-50">
                  <td className="td font-medium">{row.department.name}</td>
                  <td className="td" dir="ltr">
                    {num(row.activeEmployees)}/{num(row.employees)}
                  </td>
                  <td className="td text-emerald-700" dir="ltr">
                    {num(row.present)}
                  </td>
                  <td className="td text-amber-600" dir="ltr">
                    {num(row.late)}
                  </td>
                  <td className="td text-rose-600" dir="ltr">
                    {num(row.absent)}
                  </td>
                  <td className="td" dir="ltr">
                    {num(Math.round(row.workedHours))}
                  </td>
                  <td className="td" dir="ltr">
                    {num(row.custodyHeld)}
                  </td>
                  <td className="td" dir="ltr">
                    {money(row.expenses)}
                  </td>
                </tr>
              ))}
            </Table>
          </div>
        ) : (
          <Empty>{t('reports.noData')}</Empty>
        )
      ) : null}
    </>
  );
}
