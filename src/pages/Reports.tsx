import { useState } from 'react';
import { PageHeader } from '../components/Layout';
import { Field, Select } from '../components/ui/Field';
import { Empty, ErrorBox, Loading } from '../components/ui/States';
import { Table } from '../components/ui/Table';
import { api } from '../lib/api';
import { useI18n } from '../lib/i18n';
import { useAsync } from '../lib/useAsync';

export function Reports() {
  const { t, num, money, date } = useI18n();
  const [groupBy, setGroupBy] = useState<'category' | 'warehouse'>('category');

  const values = useAsync(() => api.reports.stockValue(groupBy), [groupBy]);
  const movements = useAsync(() => api.reports.movements(30), []);
  const lowStock = useAsync(() => api.reports.lowStock(), []);

  const maxValue = Math.max(1, ...(values.data?.rows ?? []).map((row) => row.value));
  const maxUnits = Math.max(
    1,
    ...(movements.data?.rows ?? []).map((row) => Math.max(row.in, row.out, row.adjustment)),
  );

  return (
    <>
      <PageHeader title={t('reports.title')} subtitle={t('reports.subtitle')} />

      <div className="grid gap-4 lg:grid-cols-2">
        <div className="card card-pad">
          <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
            <h2 className="text-sm font-semibold text-slate-900">{t('reports.stockValue')}</h2>
            <div className="w-44">
              <Field label={t('reports.groupBy')}>
                <Select
                  value={groupBy}
                  onChange={(event) => setGroupBy(event.target.value as 'category' | 'warehouse')}
                >
                  <option value="category">{t('reports.byCategory')}</option>
                  <option value="warehouse">{t('reports.byWarehouse')}</option>
                </Select>
              </Field>
            </div>
          </div>

          {values.loading ? (
            <Loading />
          ) : values.error ? (
            <ErrorBox message={t('error.generic')} onRetry={values.reload} />
          ) : values.data && values.data.rows.length > 0 ? (
            <div className="space-y-3">
              {values.data.rows.map((row) => (
                <div key={row.id || row.name}>
                  <div className="mb-1 flex items-center justify-between text-sm">
                    <span className="font-medium text-slate-700">{row.name}</span>
                    <span className="text-slate-500">
                      {num(row.units)} · {money(row.value)}
                    </span>
                  </div>
                  <div className="h-2 overflow-hidden rounded-full bg-slate-100">
                    <div
                      className="h-full rounded-full bg-emerald-500"
                      style={{ width: `${Math.round((row.value / maxValue) * 100)}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <Empty>{t('reports.noData')}</Empty>
          )}
        </div>

        <div className="card card-pad">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-sm font-semibold text-slate-900">{t('reports.movements')}</h2>
            <span className="text-xs text-slate-500">{t('reports.last30')}</span>
          </div>

          {movements.loading ? (
            <Loading />
          ) : movements.error ? (
            <ErrorBox message={t('error.generic')} onRetry={movements.reload} />
          ) : movements.data && movements.data.rows.length > 0 ? (
            <div className="flex h-48 items-end gap-1">
              {movements.data.rows.map((row) => (
                <div key={row.date} className="group flex flex-1 flex-col items-center justify-end gap-1">
                  <div className="flex w-full items-end justify-center gap-0.5">
                    <div
                      className="w-1/3 rounded-t bg-emerald-500"
                      style={{ height: `${(row.in / maxUnits) * 140}px` }}
                      title={`${t('reports.in')}: ${row.in}`}
                    />
                    <div
                      className="w-1/3 rounded-t bg-rose-400"
                      style={{ height: `${(row.out / maxUnits) * 140}px` }}
                      title={`${t('reports.out')}: ${row.out}`}
                    />
                    <div
                      className="w-1/3 rounded-t bg-amber-400"
                      style={{ height: `${(row.adjustment / maxUnits) * 140}px` }}
                      title={`${t('reports.adjustment')}: ${row.adjustment}`}
                    />
                  </div>
                  <span className="text-[10px] text-slate-400">{row.date.slice(5)}</span>
                </div>
              ))}
            </div>
          ) : (
            <Empty>{t('reports.noData')}</Empty>
          )}

          <div className="mt-4 flex gap-4 text-xs text-slate-500">
            <span className="flex items-center gap-1">
              <span className="h-2 w-2 rounded-full bg-emerald-500" /> {t('reports.in')}
            </span>
            <span className="flex items-center gap-1">
              <span className="h-2 w-2 rounded-full bg-rose-400" /> {t('reports.out')}
            </span>
            <span className="flex items-center gap-1">
              <span className="h-2 w-2 rounded-full bg-amber-400" /> {t('reports.adjustment')}
            </span>
          </div>
        </div>
      </div>

      <div className="card mt-4 overflow-hidden">
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-3">
          <h2 className="text-sm font-semibold text-slate-900">{t('reports.lowStock')}</h2>
          <span className="text-xs text-slate-500">{lowStock.data?.items.length ?? 0}</span>
        </div>

        {lowStock.loading ? (
          <Loading />
        ) : lowStock.error ? (
          <div className="p-4">
            <ErrorBox message={t('error.generic')} onRetry={lowStock.reload} />
          </div>
        ) : lowStock.data && lowStock.data.items.length > 0 ? (
          <Table
            head={[t('po.product'), t('common.sku'), t('common.quantity'), t('products.reorderLevel'), t('reports.shortage')]}
          >
            {lowStock.data.items.map((row) => (
              <tr key={row.id} className="hover:bg-slate-50">
                <td className="td font-medium text-slate-800">{row.name}</td>
                <td className="td font-mono text-xs text-slate-500">{row.sku}</td>
                <td className="td font-semibold text-amber-600">{num(row.quantity)}</td>
                <td className="td">{num(row.reorderLevel)}</td>
                <td className="td">{num(row.shortage)}</td>
              </tr>
            ))}
          </Table>
        ) : (
          <Empty>{t('dash.noLowStock')}</Empty>
        )}
      </div>

      {movements.data && movements.data.rows.length > 0 ? (
        <p className="mt-3 text-xs text-slate-500">
          {date(movements.data.from)} — {date(movements.data.to)}
        </p>
      ) : null}
    </>
  );
}
