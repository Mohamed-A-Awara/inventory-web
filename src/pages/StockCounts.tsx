import { useState, type FormEvent } from 'react';
import { PageHeader } from '../components/Layout';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { Field, Select, TextInput } from '../components/ui/Field';
import { Modal } from '../components/ui/Modal';
import { Empty, ErrorBox, Loading } from '../components/ui/States';
import { Table } from '../components/ui/Table';
import { api, ApiError } from '../lib/api';
import { can } from '../lib/access';
import { useAuth } from '../lib/auth';
import { useI18n } from '../lib/i18n';
import { useAsync } from '../lib/useAsync';
import { shortDate } from '../lib/dates';
import type { StockCount } from '../lib/types';

export function StockCounts() {
  const { t } = useI18n();
  const { user } = useAuth();
  const allowed = can(user, 'stock.count');

  const [status, setStatus] = useState('');
  const [creating, setCreating] = useState(false);
  const [warehouse, setWarehouse] = useState('');
  const [openId, setOpenId] = useState<string | null>(null);
  const [counted, setCounted] = useState<Record<string, string>>({});
  const [notice, setNotice] = useState<string | null>(null);
  const [problem, setProblem] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const counts = useAsync(
    () => api.stockCounts.list({ status: status || undefined, limit: 50 }),
    [status],
  );
  const warehouses = useAsync(() => api.warehouses.list({ limit: 50 }), []);
  const detail = useAsync(
    () => (openId ? api.stockCounts.get(openId) : Promise.resolve(null)),
    [openId],
  );

  const warehouseOptions = warehouses.data?.items ?? [];

  function flash(message: string) {
    setNotice(message);
    setProblem(null);
  }

  function fail(caught: unknown) {
    setProblem(caught instanceof ApiError ? caught.message : t('error.generic'));
    setNotice(null);
  }

  function open(row: StockCount) {
    const next: Record<string, string> = {};
    for (const line of row.lines) {
      next[line.product.id] = line.countedQuantity === null ? '' : String(line.countedQuantity);
    }
    setCounted(next);
    setOpenId(row.id);
  }

  async function create(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    try {
      const created = await api.stockCounts.create({ warehouse });
      flash(t('counts.created'));
      setCreating(false);
      counts.reload();
      open(created);
    } catch (caught) {
      fail(caught);
    } finally {
      setBusy(false);
    }
  }

  async function save() {
    if (!openId) return;
    setBusy(true);
    try {
      const lines = Object.entries(counted)
        .filter(([, value]) => value !== '')
        .map(([product, value]) => ({ product, countedQuantity: Number(value) }));
      await api.stockCounts.saveLines(openId, lines);
      flash(t('counts.saved'));
      detail.reload();
      counts.reload();
    } catch (caught) {
      fail(caught);
    } finally {
      setBusy(false);
    }
  }

  async function closeSheet() {
    if (!openId) return;
    setBusy(true);
    try {
      await api.stockCounts.close(openId);
      flash(t('counts.closed'));
      detail.reload();
      counts.reload();
    } catch (caught) {
      fail(caught);
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <PageHeader
        title={t('counts.title')}
        subtitle={t('counts.subtitle')}
        action={allowed ? <Button onClick={() => setCreating(true)}>{t('counts.new')}</Button> : undefined}
      />

      {notice ? (
        <div className="mb-4 rounded-xl bg-emerald-50 px-4 py-2 text-sm text-emerald-700">{notice}</div>
      ) : null}
      {problem ? (
        <div className="mb-4">
          <ErrorBox message={problem} />
        </div>
      ) : null}

      <div className="card mb-4 p-4 sm:w-64">
        <Field label={t('common.status')}>
          <Select value={status} onChange={(event) => setStatus(event.target.value)}>
            <option value="">{t('counts.allStatuses')}</option>
            <option value="draft">{t('counts.status.draft')}</option>
            <option value="closed">{t('counts.status.closed')}</option>
          </Select>
        </Field>
      </div>

      <div className="card overflow-hidden">
        {counts.loading ? (
          <Loading />
        ) : counts.error ? (
          <div className="p-4">
            <ErrorBox
              message={counts.error === 'network' ? t('error.network') : t('error.generic')}
              onRetry={counts.reload}
            />
          </div>
        ) : (counts.data?.items.length ?? 0) > 0 ? (
          <Table
            head={[
              t('common.code'),
              t('common.warehouse'),
              t('counts.progress'),
              t('counts.surplus'),
              t('counts.shortage'),
              t('common.status'),
              t('common.date'),
              t('common.actions'),
            ]}
          >
            {(counts.data?.items ?? []).map((row) => (
              <tr key={row.id} className="hover:bg-slate-50">
                <td className="td font-mono text-xs text-slate-600">{row.code}</td>
                <td className="td">{row.warehouse?.name ?? '—'}</td>
                <td className="td" dir="ltr">
                  {row.countedLines}/{row.linesCount}
                </td>
                <td className="td text-emerald-700" dir="ltr">
                  {row.surplus}
                </td>
                <td className="td text-rose-600" dir="ltr">
                  {row.shortage}
                </td>
                <td className="td">
                  <Badge tone={row.status === 'closed' ? 'emerald' : 'amber'}>
                    {t(`counts.status.${row.status}`)}
                  </Badge>
                </td>
                <td className="td text-xs text-slate-500">{shortDate(row.createdAt)}</td>
                <td className="td">
                  <button
                    type="button"
                    className="text-xs font-medium text-emerald-700 hover:underline"
                    onClick={() => open(row)}
                  >
                    {row.status === 'draft' ? t('counts.continue') : t('counts.view')}
                  </button>
                </td>
              </tr>
            ))}
          </Table>
        ) : (
          <Empty>{t('counts.empty')}</Empty>
        )}
      </div>

      {creating ? (
        <Modal
          title={t('counts.new')}
          onClose={() => setCreating(false)}
          footer={
            <>
              <Button variant="ghost" onClick={() => setCreating(false)}>
                {t('common.cancel')}
              </Button>
              <Button form="count-form" type="submit" disabled={busy}>
                {busy ? t('common.saving') : t('common.create')}
              </Button>
            </>
          }
        >
          <form id="count-form" onSubmit={create} className="space-y-4">
            <Field label={t('common.warehouse')} hint={t('counts.newHint')}>
              <Select required value={warehouse} onChange={(event) => setWarehouse(event.target.value)}>
                <option value="">{t('counts.pickWarehouse')}</option>
                {warehouseOptions.map((row) => (
                  <option key={row.id} value={row.id}>
                    {row.name}
                  </option>
                ))}
              </Select>
            </Field>
          </form>
        </Modal>
      ) : null}

      {openId ? (
        <Modal title={t('counts.sheet')} onClose={() => setOpenId(null)} wide>
          {detail.loading ? (
            <Loading />
          ) : detail.data ? (
            <div className="space-y-4">
              <p className="text-sm text-slate-600">
                {detail.data.code} · {detail.data.warehouse?.name} ·{' '}
                {t(`counts.status.${detail.data.status}`)}
              </p>
              <Table
                head={[t('common.product'), t('counts.expected'), t('counts.counted'), t('counts.difference')]}
              >
                {detail.data.lines.map((line) => {
                  const typed = counted[line.product.id] ?? '';
                  const difference = typed === '' ? null : Number(typed) - line.expectedQuantity;
                  return (
                    <tr key={line.product.id}>
                      <td className="td">
                        {line.product.name}
                        <span className="ms-2 font-mono text-xs text-slate-400">{line.product.sku}</span>
                      </td>
                      <td className="td" dir="ltr">
                        {line.expectedQuantity}
                      </td>
                      <td className="td">
                        <TextInput
                          type="number"
                          min={0}
                          className="input w-24"
                          disabled={detail.data?.status === 'closed'}
                          value={typed}
                          onChange={(event) =>
                            setCounted({ ...counted, [line.product.id]: event.target.value })
                          }
                        />
                      </td>
                      <td
                        className={`td ${
                          difference !== null && difference < 0
                            ? 'text-rose-600'
                            : difference
                              ? 'text-emerald-700'
                              : ''
                        }`}
                        dir="ltr"
                      >
                        {difference === null ? '—' : difference > 0 ? `+${difference}` : difference}
                      </td>
                    </tr>
                  );
                })}
              </Table>
              {detail.data.status === 'draft' ? (
                <div className="flex justify-end gap-2">
                  <Button variant="ghost" onClick={() => void save()} disabled={busy}>
                    {t('common.save')}
                  </Button>
                  <Button onClick={() => void closeSheet()} disabled={busy}>
                    {t('counts.close')}
                  </Button>
                </div>
              ) : (
                <p className="text-xs text-slate-500">{t('counts.closedHint')}</p>
              )}
            </div>
          ) : (
            <Empty>{t('common.noResults')}</Empty>
          )}
        </Modal>
      ) : null}
    </>
  );
}
