import { useState, type FormEvent } from 'react';
import { PageHeader } from '../components/Layout';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { Field, Select, TextArea, TextInput } from '../components/ui/Field';
import { Modal } from '../components/ui/Modal';
import { StatCard } from '../components/ui/StatCard';
import { Empty, ErrorBox, Loading } from '../components/ui/States';
import { Table } from '../components/ui/Table';
import { api, ApiError } from '../lib/api';
import { can } from '../lib/access';
import { useAuth } from '../lib/auth';
import { useI18n } from '../lib/i18n';
import { useAsync } from '../lib/useAsync';
import { firstOfMonth, shortDate } from '../lib/dates';
import type { WriteOffKind } from '../lib/types';

const writeOffKinds: WriteOffKind[] = ['damaged', 'expired', 'lost', 'other'];

const boxIcon = (
  <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.7">
    <path d="M4 7l8-3 8 3v10l-8 3-8-3V7zm8 3 8-3m-8 3L4 7m8 3v10" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

export function Returns() {
  const { t, money, num } = useI18n();
  const { user } = useAuth();
  const canReturn = can(user, 'purchase.manage');
  const canWriteOff = can(user, 'stock.writeoff');

  const [tab, setTab] = useState<'supplier' | 'writeoff'>('supplier');
  const [notice, setNotice] = useState<string | null>(null);
  const [problem, setProblem] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const [returnForm, setReturnForm] = useState<{
    supplier: string;
    warehouse: string;
    reason: string;
    product: string;
    quantity: string;
  } | null>(null);
  const [writeOffForm, setWriteOffForm] = useState<{
    warehouse: string;
    product: string;
    quantity: string;
    kind: WriteOffKind;
    reason: string;
  } | null>(null);

  const returns = useAsync(() => api.supplierReturns.list({ limit: 50 }), []);
  const writeOffs = useAsync(() => api.writeOffs.list({ limit: 50 }), []);
  const summary = useAsync(() => api.writeOffs.summary({ from: firstOfMonth() }), []);
  const suppliers = useAsync(() => api.suppliers.list({ limit: 100 }), []);
  const warehouses = useAsync(() => api.warehouses.list({ limit: 50 }), []);
  const products = useAsync(() => api.products.list({ limit: 100 }), []);

  const supplierOptions = suppliers.data?.items ?? [];
  const warehouseOptions = warehouses.data?.items ?? [];
  const productOptions = products.data?.items ?? [];

  function flash(message: string) {
    setNotice(message);
    setProblem(null);
  }

  function fail(caught: unknown) {
    setProblem(caught instanceof ApiError ? caught.message : t('error.generic'));
    setNotice(null);
  }

  async function submitReturn(event: FormEvent) {
    event.preventDefault();
    if (!returnForm) return;
    setBusy(true);
    try {
      await api.supplierReturns.create({
        supplier: returnForm.supplier,
        warehouse: returnForm.warehouse,
        reason: returnForm.reason || undefined,
        lines: [{ product: returnForm.product, quantity: Number(returnForm.quantity) }],
      });
      flash(t('returns.created'));
      setReturnForm(null);
      returns.reload();
    } catch (caught) {
      fail(caught);
    } finally {
      setBusy(false);
    }
  }

  async function completeReturn(id: string) {
    try {
      await api.supplierReturns.complete(id);
      flash(t('returns.completed'));
      returns.reload();
    } catch (caught) {
      fail(caught);
    }
  }

  async function cancelReturn(id: string) {
    try {
      await api.supplierReturns.cancel(id);
      flash(t('returns.cancelled'));
      returns.reload();
    } catch (caught) {
      fail(caught);
    }
  }

  async function submitWriteOff(event: FormEvent) {
    event.preventDefault();
    if (!writeOffForm) return;
    setBusy(true);
    try {
      await api.writeOffs.create({
        warehouse: writeOffForm.warehouse,
        product: writeOffForm.product,
        quantity: Number(writeOffForm.quantity),
        kind: writeOffForm.kind,
        reason: writeOffForm.reason || undefined,
      });
      flash(t('writeoffs.created'));
      setWriteOffForm(null);
      writeOffs.reload();
      summary.reload();
    } catch (caught) {
      fail(caught);
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <PageHeader
        title={t('returns.title')}
        subtitle={t('returns.subtitle')}
        action={
          tab === 'supplier' && canReturn ? (
            <Button
              onClick={() =>
                setReturnForm({
                  supplier: supplierOptions[0]?.id ?? '',
                  warehouse: warehouseOptions[0]?.id ?? '',
                  reason: '',
                  product: productOptions[0]?.id ?? '',
                  quantity: '1',
                })
              }
            >
              {t('returns.new')}
            </Button>
          ) : tab === 'writeoff' && canWriteOff ? (
            <Button
              onClick={() =>
                setWriteOffForm({
                  warehouse: warehouseOptions[0]?.id ?? '',
                  product: productOptions[0]?.id ?? '',
                  quantity: '1',
                  kind: 'damaged',
                  reason: '',
                })
              }
            >
              {t('writeoffs.new')}
            </Button>
          ) : undefined
        }
      />

      {notice ? (
        <div className="mb-4 rounded-xl bg-emerald-50 px-4 py-2 text-sm text-emerald-700">{notice}</div>
      ) : null}
      {problem ? (
        <div className="mb-4">
          <ErrorBox message={problem} />
        </div>
      ) : null}

      <div className="mb-4 flex gap-2">
        <button
          type="button"
          className={tab === 'supplier' ? 'btn-primary' : 'btn-ghost'}
          onClick={() => setTab('supplier')}
        >
          {t('returns.tabSupplier')}
        </button>
        <button
          type="button"
          className={tab === 'writeoff' ? 'btn-primary' : 'btn-ghost'}
          onClick={() => setTab('writeoff')}
        >
          {t('returns.tabWriteOff')}
        </button>
      </div>

      {tab === 'supplier' ? (
        <div className="card overflow-hidden">
          {returns.loading ? (
            <Loading />
          ) : returns.error ? (
            <div className="p-4">
              <ErrorBox message={t('error.generic')} onRetry={returns.reload} />
            </div>
          ) : (returns.data?.items.length ?? 0) > 0 ? (
            <Table
              head={[
                t('common.code'),
                t('common.supplier'),
                t('common.warehouse'),
                t('common.quantity'),
                t('common.value'),
                t('common.status'),
                t('common.date'),
                t('common.actions'),
              ]}
            >
              {(returns.data?.items ?? []).map((row) => (
                <tr key={row.id} className="hover:bg-slate-50">
                  <td className="td font-mono text-xs text-slate-600">{row.code}</td>
                  <td className="td">{row.supplier?.name ?? '—'}</td>
                  <td className="td">{row.warehouse?.name ?? '—'}</td>
                  <td className="td" dir="ltr">
                    {num(row.lines.reduce((sum, line) => sum + line.quantity, 0))}
                  </td>
                  <td className="td" dir="ltr">
                    {money(row.total)}
                  </td>
                  <td className="td">
                    <Badge
                      tone={
                        row.status === 'completed'
                          ? 'emerald'
                          : row.status === 'cancelled'
                            ? 'rose'
                            : 'slate'
                      }
                    >
                      {t(`returns.status.${row.status}`)}
                    </Badge>
                  </td>
                  <td className="td text-xs text-slate-500">{shortDate(row.createdAt)}</td>
                  <td className="td">
                    {canReturn && row.status === 'draft' ? (
                      <div className="flex gap-2">
                        <button
                          type="button"
                          className="text-xs font-medium text-emerald-700 hover:underline"
                          onClick={() => void completeReturn(row.id)}
                        >
                          {t('returns.complete')}
                        </button>
                        <button
                          type="button"
                          className="text-xs font-medium text-rose-600 hover:underline"
                          onClick={() => void cancelReturn(row.id)}
                        >
                          {t('common.cancel')}
                        </button>
                      </div>
                    ) : (
                      <span className="text-xs text-slate-400">—</span>
                    )}
                  </td>
                </tr>
              ))}
            </Table>
          ) : (
            <Empty>{t('returns.empty')}</Empty>
          )}
        </div>
      ) : (
        <div className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {(summary.data?.rows ?? []).map((row) => (
              <StatCard
                key={row.kind}
                label={t(`writeoffs.kinds.${row.kind}`)}
                value={money(row.value)}
                hint={`${num(row.units)} ${t('reports.units')}`}
                icon={boxIcon}
                tone="amber"
              />
            ))}
            <StatCard
              label={t('writeoffs.totalMonth')}
              value={money(summary.data?.total ?? 0)}
              icon={boxIcon}
              tone="violet"
            />
          </div>

          <div className="card overflow-hidden">
            {writeOffs.loading ? (
              <Loading />
            ) : writeOffs.error ? (
              <div className="p-4">
                <ErrorBox message={t('error.generic')} onRetry={writeOffs.reload} />
              </div>
            ) : (writeOffs.data?.items.length ?? 0) > 0 ? (
              <Table
                head={[
                  t('common.code'),
                  t('common.product'),
                  t('common.warehouse'),
                  t('common.quantity'),
                  t('common.type'),
                  t('common.value'),
                  t('common.reason'),
                  t('common.date'),
                ]}
              >
                {(writeOffs.data?.items ?? []).map((row) => (
                  <tr key={row.id} className="hover:bg-slate-50">
                    <td className="td font-mono text-xs text-slate-600">{row.code}</td>
                    <td className="td">{row.product?.name ?? '—'}</td>
                    <td className="td">{row.warehouse?.name ?? '—'}</td>
                    <td className="td" dir="ltr">
                      {num(row.quantity)}
                    </td>
                    <td className="td">
                      <Badge tone={row.kind === 'lost' ? 'rose' : 'amber'}>
                        {t(`writeoffs.kinds.${row.kind}`)}
                      </Badge>
                    </td>
                    <td className="td" dir="ltr">
                      {money(row.value)}
                    </td>
                    <td className="td text-xs text-slate-500">{row.reason || '—'}</td>
                    <td className="td text-xs text-slate-500">{shortDate(row.createdAt)}</td>
                  </tr>
                ))}
              </Table>
            ) : (
              <Empty>{t('writeoffs.empty')}</Empty>
            )}
          </div>
        </div>
      )}

      {returnForm ? (
        <Modal
          title={t('returns.new')}
          onClose={() => setReturnForm(null)}
          footer={
            <>
              <Button variant="ghost" onClick={() => setReturnForm(null)}>
                {t('common.cancel')}
              </Button>
              <Button form="return-form" type="submit" disabled={busy}>
                {busy ? t('common.saving') : t('common.save')}
              </Button>
            </>
          }
        >
          <form id="return-form" onSubmit={submitReturn} className="space-y-4">
            <Field label={t('common.supplier')}>
              <Select
                required
                value={returnForm.supplier}
                onChange={(event) => setReturnForm({ ...returnForm, supplier: event.target.value })}
              >
                {supplierOptions.map((row) => (
                  <option key={row.id} value={row.id}>
                    {row.name}
                  </option>
                ))}
              </Select>
            </Field>
            <Field label={t('common.warehouse')}>
              <Select
                required
                value={returnForm.warehouse}
                onChange={(event) => setReturnForm({ ...returnForm, warehouse: event.target.value })}
              >
                {warehouseOptions.map((row) => (
                  <option key={row.id} value={row.id}>
                    {row.name}
                  </option>
                ))}
              </Select>
            </Field>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label={t('common.product')}>
                <Select
                  required
                  value={returnForm.product}
                  onChange={(event) => setReturnForm({ ...returnForm, product: event.target.value })}
                >
                  {productOptions.map((row) => (
                    <option key={row.id} value={row.id}>
                      {row.name} ({row.sku})
                    </option>
                  ))}
                </Select>
              </Field>
              <Field label={t('common.quantity')}>
                <TextInput
                  type="number"
                  min={1}
                  required
                  value={returnForm.quantity}
                  onChange={(event) => setReturnForm({ ...returnForm, quantity: event.target.value })}
                />
              </Field>
            </div>
            <Field label={t('common.reason')}>
              <TextArea
                rows={2}
                value={returnForm.reason}
                onChange={(event) => setReturnForm({ ...returnForm, reason: event.target.value })}
              />
            </Field>
            <p className="text-xs text-slate-500">{t('returns.hint')}</p>
          </form>
        </Modal>
      ) : null}

      {writeOffForm ? (
        <Modal
          title={t('writeoffs.new')}
          onClose={() => setWriteOffForm(null)}
          footer={
            <>
              <Button variant="ghost" onClick={() => setWriteOffForm(null)}>
                {t('common.cancel')}
              </Button>
              <Button form="writeoff-form" type="submit" disabled={busy}>
                {busy ? t('common.saving') : t('common.save')}
              </Button>
            </>
          }
        >
          <form id="writeoff-form" onSubmit={submitWriteOff} className="space-y-4">
            <Field label={t('common.warehouse')}>
              <Select
                required
                value={writeOffForm.warehouse}
                onChange={(event) =>
                  setWriteOffForm({ ...writeOffForm, warehouse: event.target.value })
                }
              >
                {warehouseOptions.map((row) => (
                  <option key={row.id} value={row.id}>
                    {row.name}
                  </option>
                ))}
              </Select>
            </Field>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label={t('common.product')}>
                <Select
                  required
                  value={writeOffForm.product}
                  onChange={(event) => setWriteOffForm({ ...writeOffForm, product: event.target.value })}
                >
                  {productOptions.map((row) => (
                    <option key={row.id} value={row.id}>
                      {row.name} ({row.sku})
                    </option>
                  ))}
                </Select>
              </Field>
              <Field label={t('common.quantity')}>
                <TextInput
                  type="number"
                  min={1}
                  required
                  value={writeOffForm.quantity}
                  onChange={(event) => setWriteOffForm({ ...writeOffForm, quantity: event.target.value })}
                />
              </Field>
            </div>
            <Field label={t('common.type')}>
              <Select
                value={writeOffForm.kind}
                onChange={(event) =>
                  setWriteOffForm({ ...writeOffForm, kind: event.target.value as WriteOffKind })
                }
              >
                {writeOffKinds.map((kind) => (
                  <option key={kind} value={kind}>
                    {t(`writeoffs.kinds.${kind}`)}
                  </option>
                ))}
              </Select>
            </Field>
            <Field label={t('common.reason')}>
              <TextArea
                rows={2}
                value={writeOffForm.reason}
                onChange={(event) => setWriteOffForm({ ...writeOffForm, reason: event.target.value })}
              />
            </Field>
            <p className="text-xs text-slate-500">{t('writeoffs.hint')}</p>
          </form>
        </Modal>
      ) : null}
    </>
  );
}
