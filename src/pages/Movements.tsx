import { useState, type FormEvent } from 'react';
import { PageHeader } from '../components/Layout';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { Field, Select, TextInput } from '../components/ui/Field';
import { Modal } from '../components/ui/Modal';
import { Empty, ErrorBox, Loading } from '../components/ui/States';
import { Table } from '../components/ui/Table';
import { api, ApiError } from '../lib/api';
import { useAuth } from '../lib/auth';
import { useI18n } from '../lib/i18n';
import { useAsync } from '../lib/useAsync';
import type { MovementType } from '../lib/types';

const tone: Record<MovementType, 'emerald' | 'rose' | 'amber'> = {
  in: 'emerald',
  out: 'rose',
  adjustment: 'amber',
};

export function Movements() {
  const { t, num, dateTime } = useI18n();
  const { user } = useAuth();
  const [type, setType] = useState('');
  const [warehouse, setWarehouse] = useState('');
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const [form, setForm] = useState({
    type: 'in' as MovementType,
    product: '',
    warehouse: '',
    quantity: '1',
    reason: '',
    reference: '',
  });

  const movements = useAsync(
    () => api.movements.list({ type, warehouse, limit: 40 }),
    [type, warehouse],
  );
  const products = useAsync(() => api.products.list({ limit: 100, active: true }), []);
  const warehouses = useAsync(() => api.warehouses.list({ limit: 50, active: true }), []);

  async function submit(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    setProblem(null);
    try {
      await api.movements.create({
        type: form.type,
        product: form.product,
        warehouse: form.warehouse,
        quantity: Number(form.quantity),
        reason: form.reason || undefined,
        reference: form.reference || undefined,
      });
      setNotice(t('movements.recorded'));
      setOpen(false);
      setForm({ type: 'in', product: '', warehouse: '', quantity: '1', reason: '', reference: '' });
      movements.reload();
    } catch (caught) {
      if (caught instanceof ApiError) {
        setProblem(
          caught.status === 409
            ? t('movements.insufficient')
            : caught.status === 403
              ? t('movements.adjustmentRestricted')
              : caught.message,
        );
      } else {
        setProblem(t('error.generic'));
      }
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <PageHeader
        title={t('movements.title')}
        subtitle={t('movements.subtitle')}
        action={<Button onClick={() => setOpen(true)}>{t('movements.record')}</Button>}
      />

      {notice ? (
        <div className="mb-4 rounded-xl bg-emerald-50 px-4 py-2 text-sm text-emerald-700">{notice}</div>
      ) : null}

      <div className="card mb-4 flex flex-wrap items-end gap-3 p-4">
        <div className="min-w-[180px]">
          <Field label={t('movements.type')}>
            <Select value={type} onChange={(event) => setType(event.target.value)}>
              <option value="">{t('movements.allTypes')}</option>
              <option value="in">{t('movements.in')}</option>
              <option value="out">{t('movements.out')}</option>
              <option value="adjustment">{t('movements.adjustment')}</option>
            </Select>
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
        <p className="ms-auto pb-2 text-xs text-slate-500">{t('movements.ledgerNote')}</p>
      </div>

      <div className="card overflow-hidden">
        {movements.loading ? (
          <Loading />
        ) : movements.error ? (
          <div className="p-4">
            <ErrorBox
              message={movements.error === 'network' ? t('error.network') : t('error.generic')}
              onRetry={movements.reload}
            />
          </div>
        ) : movements.data && movements.data.items.length > 0 ? (
          <Table
            head={[
              t('common.date'),
              t('movements.type'),
              t('po.product'),
              t('stock.warehouse'),
              t('common.quantity'),
              t('movements.resulting'),
              t('common.reference'),
              t('movements.by'),
            ]}
          >
            {movements.data.items.map((movement) => (
              <tr key={movement.id} className="hover:bg-slate-50">
                <td className="td whitespace-nowrap text-xs text-slate-500">
                  {dateTime(movement.createdAt)}
                </td>
                <td className="td">
                  <Badge tone={tone[movement.type]}>{t(`movements.${movement.type}`)}</Badge>
                </td>
                <td className="td">
                  <p className="font-medium text-slate-800">{movement.product.name}</p>
                  <p className="font-mono text-xs text-slate-400">{movement.product.sku}</p>
                </td>
                <td className="td">{movement.warehouse.name}</td>
                <td className="td font-semibold">
                  {movement.type === 'out' ? '−' : movement.type === 'in' ? '+' : '='}
                  {num(movement.quantity)}
                </td>
                <td className="td">{num(movement.resultingQuantity)}</td>
                <td className="td text-xs text-slate-500">{movement.reference || '—'}</td>
                <td className="td text-xs text-slate-500">{movement.createdBy.name}</td>
              </tr>
            ))}
          </Table>
        ) : (
          <Empty>{t('movements.empty')}</Empty>
        )}
      </div>

      {open ? (
        <Modal
          title={t('movements.record')}
          onClose={() => setOpen(false)}
          footer={
            <>
              <Button variant="ghost" onClick={() => setOpen(false)}>
                {t('common.cancel')}
              </Button>
              <Button form="movement-form" type="submit" disabled={busy}>
                {busy ? t('common.saving') : t('common.save')}
              </Button>
            </>
          }
        >
          <form id="movement-form" onSubmit={submit} className="space-y-4">
            {problem ? <ErrorBox message={problem} /> : null}

            <Field
              label={t('movements.type')}
              hint={
                form.type === 'in'
                  ? t('movements.inHint')
                  : form.type === 'out'
                    ? t('movements.outHint')
                    : t('movements.adjustmentHint')
              }
            >
              <Select
                value={form.type}
                onChange={(event) => setForm({ ...form, type: event.target.value as MovementType })}
              >
                <option value="in">{t('movements.in')}</option>
                <option value="out">{t('movements.out')}</option>
                {user?.role !== 'cashier' ? (
                  <option value="adjustment">{t('movements.adjustment')}</option>
                ) : null}
              </Select>
            </Field>

            <Field label={t('po.product')}>
              <Select
                required
                value={form.product}
                onChange={(event) => setForm({ ...form, product: event.target.value })}
              >
                <option value="">—</option>
                {(products.data?.items ?? []).map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.name} · {item.sku}
                  </option>
                ))}
              </Select>
            </Field>

            <Field label={t('stock.warehouse')}>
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

            <div className="grid gap-4 sm:grid-cols-2">
              <Field
                label={
                  form.type === 'adjustment' ? t('movements.countedQuantity') : t('movements.quantity')
                }
              >
                <TextInput
                  type="number"
                  min="0"
                  step="1"
                  required
                  value={form.quantity}
                  onChange={(event) => setForm({ ...form, quantity: event.target.value })}
                />
              </Field>
              <Field label={t('common.reference')}>
                <TextInput
                  value={form.reference}
                  onChange={(event) => setForm({ ...form, reference: event.target.value })}
                />
              </Field>
            </div>

            <Field label={t('common.reason')}>
              <TextInput
                value={form.reason}
                onChange={(event) => setForm({ ...form, reason: event.target.value })}
              />
            </Field>
          </form>
        </Modal>
      ) : null}
    </>
  );
}
