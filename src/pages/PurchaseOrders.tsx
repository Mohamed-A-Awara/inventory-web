import { useState, type FormEvent } from 'react';
import { PageHeader } from '../components/Layout';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { Field, Select, TextArea, TextInput } from '../components/ui/Field';
import { Modal } from '../components/ui/Modal';
import { Empty, ErrorBox, Loading } from '../components/ui/States';
import { Table } from '../components/ui/Table';
import { api, ApiError } from '../lib/api';
import { useI18n, type TranslationKey } from '../lib/i18n';
import { useAsync } from '../lib/useAsync';
import type { PurchaseOrderStatus } from '../lib/types';

const tone: Record<PurchaseOrderStatus, 'slate' | 'sky' | 'emerald' | 'rose'> = {
  draft: 'slate',
  ordered: 'sky',
  received: 'emerald',
  cancelled: 'rose',
};

interface Line {
  product: string;
  quantity: string;
  unitCost: string;
}

export function PurchaseOrders() {
  const { t, num, money, date } = useI18n();
  const [status, setStatus] = useState('');
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const [form, setForm] = useState<{ supplier: string; warehouse: string; notes: string; lines: Line[] }>({
    supplier: '',
    warehouse: '',
    notes: '',
    lines: [{ product: '', quantity: '1', unitCost: '0' }],
  });

  const orders = useAsync(() => api.purchaseOrders.list({ status, limit: 30 }), [status]);
  const suppliers = useAsync(() => api.suppliers.list({ limit: 100, active: true }), []);
  const warehouses = useAsync(() => api.warehouses.list({ limit: 50, active: true }), []);
  const products = useAsync(() => api.products.list({ limit: 100, active: true }), []);

  async function submit(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    setProblem(null);
    try {
      await api.purchaseOrders.create({
        supplier: form.supplier,
        warehouse: form.warehouse,
        notes: form.notes || undefined,
        lines: form.lines
          .filter((line) => line.product)
          .map((line) => ({
            product: line.product,
            quantity: Number(line.quantity),
            unitCost: Number(line.unitCost),
          })),
      });
      setNotice(t('po.created'));
      setOpen(false);
      setForm({ supplier: '', warehouse: '', notes: '', lines: [{ product: '', quantity: '1', unitCost: '0' }] });
      orders.reload();
    } catch (caught) {
      setProblem(caught instanceof ApiError ? caught.message : t('error.generic'));
    } finally {
      setBusy(false);
    }
  }

  async function act(action: 'ordered' | 'cancelled' | 'receive', id: string) {
    setProblem(null);
    try {
      if (action === 'receive') {
        if (!window.confirm(t('po.receiveConfirm'))) return;
        await api.purchaseOrders.receive(id);
        setNotice(t('po.received'));
      } else {
        await api.purchaseOrders.setStatus(id, action);
      }
      orders.reload();
    } catch (caught) {
      setProblem(caught instanceof ApiError ? caught.message : t('error.generic'));
    }
  }

  return (
    <>
      <PageHeader
        title={t('po.title')}
        subtitle={t('po.subtitle')}
        action={<Button onClick={() => setOpen(true)}>{t('po.new')}</Button>}
      />

      {notice ? (
        <div className="mb-4 rounded-xl bg-emerald-50 px-4 py-2 text-sm text-emerald-700">{notice}</div>
      ) : null}
      {problem ? <div className="mb-4"><ErrorBox message={problem} /></div> : null}

      <div className="card mb-4 flex flex-wrap items-end gap-3 p-4">
        <div className="min-w-[200px]">
          <Field label={t('common.status')}>
            <Select value={status} onChange={(event) => setStatus(event.target.value)}>
              <option value="">{t('po.allStatuses')}</option>
              <option value="draft">{t('po.status.draft')}</option>
              <option value="ordered">{t('po.status.ordered')}</option>
              <option value="received">{t('po.status.received')}</option>
              <option value="cancelled">{t('po.status.cancelled')}</option>
            </Select>
          </Field>
        </div>
        <p className="ms-auto pb-2 text-xs text-slate-500">{t('po.draftHint')}</p>
      </div>

      <div className="card overflow-hidden">
        {orders.loading ? (
          <Loading />
        ) : orders.error ? (
          <div className="p-4">
            <ErrorBox
              message={orders.error === 'network' ? t('error.network') : t('error.generic')}
              onRetry={orders.reload}
            />
          </div>
        ) : orders.data && orders.data.items.length > 0 ? (
          <Table
            head={[
              t('po.code'),
              t('po.supplier'),
              t('po.warehouse'),
              t('po.total'),
              t('common.status'),
              t('common.date'),
              t('common.actions'),
            ]}
          >
            {orders.data.items.map((order) => (
              <tr key={order.id} className="hover:bg-slate-50">
                <td className="td font-mono text-xs text-slate-600">{order.code}</td>
                <td className="td">{order.supplier?.name ?? '—'}</td>
                <td className="td">{order.warehouse?.name ?? '—'}</td>
                <td className="td font-semibold">{money(order.total)}</td>
                <td className="td">
                  <Badge tone={tone[order.status]}>
                    {t(`po.status.${order.status}` as TranslationKey)}
                  </Badge>
                </td>
                <td className="td text-xs text-slate-500">
                  {date(order.receivedAt ?? order.createdAt)}
                </td>
                <td className="td">
                  <div className="flex flex-wrap gap-2">
                    {order.status === 'draft' ? (
                      <button
                        type="button"
                        className="text-xs font-medium text-sky-700 hover:underline"
                        onClick={() => void act('ordered', order.id)}
                      >
                        {t('po.markOrdered')}
                      </button>
                    ) : null}
                    {order.status === 'draft' || order.status === 'ordered' ? (
                      <>
                        <button
                          type="button"
                          className="text-xs font-medium text-emerald-700 hover:underline"
                          onClick={() => void act('receive', order.id)}
                        >
                          {t('po.receive')}
                        </button>
                        <button
                          type="button"
                          className="text-xs font-medium text-rose-600 hover:underline"
                          onClick={() => void act('cancelled', order.id)}
                        >
                          {t('po.cancelOrder')}
                        </button>
                      </>
                    ) : null}
                    {order.status === 'received' || order.status === 'cancelled' ? (
                      <span className="text-xs text-slate-400">
                        {order.lines.length} · {num(order.total)}
                      </span>
                    ) : null}
                  </div>
                </td>
              </tr>
            ))}
          </Table>
        ) : (
          <Empty>{t('po.empty')}</Empty>
        )}
      </div>

      {open ? (
        <Modal
          title={t('po.new')}
          onClose={() => setOpen(false)}
          wide
          footer={
            <>
              <Button variant="ghost" onClick={() => setOpen(false)}>
                {t('common.cancel')}
              </Button>
              <Button form="po-form" type="submit" disabled={busy}>
                {busy ? t('common.saving') : t('common.create')}
              </Button>
            </>
          }
        >
          <form id="po-form" onSubmit={submit} className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label={t('po.supplier')}>
                <Select
                  required
                  value={form.supplier}
                  onChange={(event) => setForm({ ...form, supplier: event.target.value })}
                >
                  <option value="">—</option>
                  {(suppliers.data?.items ?? []).map((item) => (
                    <option key={item.id} value={item.id}>
                      {item.name}
                    </option>
                  ))}
                </Select>
              </Field>
              <Field label={t('po.warehouse')}>
                <Select
                  required
                  value={form.warehouse}
                  onChange={(event) => setForm({ ...form, warehouse: event.target.value })}
                >
                  <option value="">—</option>
                  {(warehouses.data?.items ?? []).map((item) => (
                    <option key={item.id} value={item.id}>
                      {item.name}
                    </option>
                  ))}
                </Select>
              </Field>
            </div>

            <div>
              <div className="mb-2 flex items-center justify-between">
                <span className="label !mb-0">{t('po.lines')}</span>
                <button
                  type="button"
                  className="text-xs font-medium text-emerald-700 hover:underline"
                  onClick={() =>
                    setForm({ ...form, lines: [...form.lines, { product: '', quantity: '1', unitCost: '0' }] })
                  }
                >
                  + {t('po.addLine')}
                </button>
              </div>
              <div className="space-y-2">
                {form.lines.map((line, index) => (
                  <div key={index} className="grid grid-cols-12 items-end gap-2">
                    <div className="col-span-6">
                      <Select
                        value={line.product}
                        onChange={(event) => {
                          const lines = [...form.lines];
                          lines[index] = { ...line, product: event.target.value };
                          setForm({ ...form, lines });
                        }}
                      >
                        <option value="">—</option>
                        {(products.data?.items ?? []).map((item) => (
                          <option key={item.id} value={item.id}>
                            {item.name} · {item.sku}
                          </option>
                        ))}
                      </Select>
                    </div>
                    <div className="col-span-2">
                      <TextInput
                        type="number"
                        min="1"
                        value={line.quantity}
                        onChange={(event) => {
                          const lines = [...form.lines];
                          lines[index] = { ...line, quantity: event.target.value };
                          setForm({ ...form, lines });
                        }}
                      />
                    </div>
                    <div className="col-span-3">
                      <TextInput
                        type="number"
                        min="0"
                        step="0.01"
                        value={line.unitCost}
                        onChange={(event) => {
                          const lines = [...form.lines];
                          lines[index] = { ...line, unitCost: event.target.value };
                          setForm({ ...form, lines });
                        }}
                      />
                    </div>
                    <div className="col-span-1">
                      <button
                        type="button"
                        className="w-full rounded-lg border border-slate-200 py-2 text-xs text-rose-600 hover:bg-rose-50"
                        onClick={() =>
                          setForm({ ...form, lines: form.lines.filter((_, i) => i !== index) })
                        }
                        title={t('po.removeLine')}
                      >
                        ×
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <Field label={t('po.notes')}>
              <TextArea
                rows={2}
                value={form.notes}
                onChange={(event) => setForm({ ...form, notes: event.target.value })}
              />
            </Field>
            <p className="text-xs text-slate-500">{t('po.receiveHint')}</p>
          </form>
        </Modal>
      ) : null}
    </>
  );
}
