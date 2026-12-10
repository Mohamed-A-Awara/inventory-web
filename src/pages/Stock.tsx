import { useState } from 'react';
import { PageHeader } from '../components/Layout';
import { Badge } from '../components/ui/Badge';
import { Field, Select, TextInput } from '../components/ui/Field';
import { Empty, ErrorBox, Loading } from '../components/ui/States';
import { Table } from '../components/ui/Table';
import { api } from '../lib/api';
import { useI18n, type TranslationKey } from '../lib/i18n';
import { useAsync } from '../lib/useAsync';

export function Stock() {
  const { t, num, money, date } = useI18n();
  const [warehouse, setWarehouse] = useState('');
  const [search, setSearch] = useState('');
  const [low, setLow] = useState(false);

  const stock = useAsync(() => api.stock.list({ warehouse, search, low, limit: 50 }), [warehouse, search, low]);
  const warehouses = useAsync(() => api.warehouses.list({ limit: 50 }), []);

  return (
    <>
      <PageHeader title={t('stock.title')} subtitle={t('stock.subtitle')} />

      <div className="card mb-4 flex flex-wrap items-end gap-3 p-4">
        <div className="min-w-[220px] flex-1">
          <Field label={t('common.search')}>
            <TextInput
              value={search}
              placeholder={t('common.searchPlaceholder')}
              onChange={(event) => setSearch(event.target.value)}
            />
          </Field>
        </div>
        <div className="min-w-[200px]">
          <Field label={t('stock.warehouse')}>
            <Select value={warehouse} onChange={(event) => setWarehouse(event.target.value)}>
              <option value="">{t('stock.allWarehouses')}</option>
              {(warehouses.data?.items ?? []).map((item) => (
                <option key={item.id} value={item.id}>
                  {item.name}
                </option>
              ))}
            </Select>
          </Field>
        </div>
        <label className="flex items-center gap-2 pb-2 text-sm text-slate-600">
          <input
            type="checkbox"
            className="h-4 w-4 rounded border-slate-300 text-emerald-600"
            checked={low}
            onChange={(event) => setLow(event.target.checked)}
          />
          {t('stock.lowOnly')}
        </label>
      </div>

      <div className="card overflow-hidden">
        {stock.loading ? (
          <Loading />
        ) : stock.error ? (
          <div className="p-4">
            <ErrorBox
              message={stock.error === 'network' ? t('error.network') : t('error.generic')}
              onRetry={stock.reload}
            />
          </div>
        ) : stock.data && stock.data.items.length > 0 ? (
          <Table
            head={[
              t('po.product'),
              t('common.unit'),
              t('stock.warehouse'),
              t('common.quantity'),
              t('common.value'),
              t('stock.updated'),
            ]}
          >
            {stock.data.items.map((row) => {
              const isLow = row.quantity <= row.product.reorderLevel;
              return (
                <tr key={row.id} className="hover:bg-slate-50">
                  <td className="td">
                    <p className="font-medium text-slate-800">{row.product.name}</p>
                    <p className="font-mono text-xs text-slate-400">{row.product.sku}</p>
                  </td>
                  <td className="td text-slate-500">
                    {t(`units.${row.product.unit}` as TranslationKey)}
                  </td>
                  <td className="td">{row.warehouse.name}</td>
                  <td className="td">
                    <div className="flex items-center gap-2">
                      <span className="font-semibold text-slate-800">{num(row.quantity)}</span>
                      {isLow ? <Badge tone="amber">{t('common.low')}</Badge> : null}
                    </div>
                  </td>
                  <td className="td">{money(row.value)}</td>
                  <td className="td text-xs text-slate-500">{date(row.updatedAt)}</td>
                </tr>
              );
            })}
          </Table>
        ) : (
          <Empty>{t('stock.empty')}</Empty>
        )}
      </div>
    </>
  );
}
