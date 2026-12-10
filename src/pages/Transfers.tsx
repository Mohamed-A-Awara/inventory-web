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
import type { Transfer } from '../lib/types';

interface Line {
  product: string;
  quantity: string;
}

export function Transfers() {
  const { t } = useI18n();
  const { user } = useAuth();
  const allowed = can(user, 'stock.transfer');

  const [status, setStatus] = useState('');
  const [form, setForm] = useState<{ from: string; to: string; note: string; lines: Line[] } | null>(
    null,
  );
  const [notice, setNotice] = useState<string | null>(null);
  const [problem, setProblem] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const transfers = useAsync(
    () => api.transfers.list({ status: status || undefined, limit: 50 }),
    [status],
  );
  const warehouses = useAsync(() => api.warehouses.list({ limit: 50 }), []);
  const products = useAsync(() => api.products.list({ limit: 100 }), []);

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

  function openForm() {
    setForm({
      from: warehouseOptions[0]?.id ?? '',
      to: warehouseOptions[1]?.id ?? '',
      note: '',
      lines: [{ product: '', quantity: '1' }],
    });
  }

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (!form) return;
    setBusy(true);
    try {
      await api.transfers.create({
        from: form.from,
        to: form.to,
        note: form.note || undefined,
        lines: form.lines
          .filter((line) => line.product && Number(line.quantity) > 0)
          .map((line) => ({ product: line.product, quantity: Number(line.quantity) })),
      });
      flash(t('transfers.created'));
      setForm(null);
      transfers.reload();
    } catch (caught) {
      fail(caught);
    } finally {
      setBusy(false);
    }
  }

  async function act(row: Transfer, action: 'send' | 'receive' | 'cancel') {
    try {
      await api.transfers[action](row.id);
      flash(t(`transfers.${action}Done`));
      transfers.reload();
    } catch (caught) {
      fail(caught);
    }
  }

  return (
    <>
      <PageHeader
        title={t('transfers.title')}
        subtitle={t('transfers.subtitle')}
        action={allowed ? <Button onClick={openForm}>{t('transfers.new')}</Button> : undefined}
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
            <option value="">{t('transfers.allStatuses')}</option>
            <option value="draft">{t('transfers.status.draft')}</option>
            <option value="sent">{t('transfers.status.sent')}</option>
            <option value="received">{t('transfers.status.received')}</option>
            <option value="cancelled">{t('transfers.status.cancelled')}</option>
          </Select>
        </Field>
      </div>

      <div className="card overflow-hidden">
        {transfers.loading ? (
          <Loading />
        ) : transfers.error ? (
          <div className="p-4">
            <ErrorBox
              message={transfers.error === 'network' ? t('error.network') : t('error.generic')}
              onRetry={transfers.reload}
            />
          </div>
        ) : (transfers.data?.items.length ?? 0) > 0 ? (
          <Table
            head={[
              t('common.code'),
              t('common.from'),
              t('common.to'),
              t('transfers.units'),
              t('common.status'),
              t('common.date'),
              t('common.actions'),
            ]}
          >
            {(transfers.data?.items ?? []).map((row) => (
              <tr key={row.id} className="hover:bg-slate-50">
                <td className="td font-mono text-xs text-slate-600">{row.code}</td>
                <td className="td">{row.from?.name ?? '—'}</td>
                <td className="td">{row.to?.name ?? '—'}</td>
                <td className="td" dir="ltr">
                  {row.totalUnits}
                </td>
                <td className="td">
                  <Badge
                    tone={
                      row.status === 'received'
                        ? 'emerald'
                        : row.status === 'sent'
                          ? 'sky'
                          : row.status === 'cancelled'
                            ? 'rose'
                            : 'slate'
                    }
                  >
                    {t(`transfers.status.${row.status}`)}
                  </Badge>
                </td>
                <td className="td text-xs text-slate-500">{shortDate(row.createdAt)}</td>
                <td className="td">
                  <div className="flex flex-wrap gap-2">
                    {allowed && row.status === 'draft' ? (
                      <button
                        type="button"
                        className="text-xs font-medium text-emerald-700 hover:underline"
                        onClick={() => void act(row, 'send')}
                      >
                        {t('transfers.send')}
                      </button>
                    ) : null}
                    {allowed && row.status === 'sent' ? (
                      <>
                        <button
                          type="button"
                          className="text-xs font-medium text-emerald-700 hover:underline"
                          onClick={() => void act(row, 'receive')}
                        >
                          {t('transfers.receive')}
                        </button>
                        <button
                          type="button"
                          className="text-xs font-medium text-rose-600 hover:underline"
                          onClick={() => void act(row, 'cancel')}
                        >
                          {t('common.cancel')}
                        </button>
                      </>
                    ) : null}
                    {!allowed ? <span className="text-xs text-slate-400">—</span> : null}
                  </div>
                </td>
              </tr>
            ))}
          </Table>
        ) : (
          <Empty>{t('transfers.empty')}</Empty>
        )}
      </div>

      {form ? (
        <Modal
          title={t('transfers.new')}
          onClose={() => setForm(null)}
          wide
          footer={
            <>
              <Button variant="ghost" onClick={() => setForm(null)}>
                {t('common.cancel')}
              </Button>
              <Button form="transfer-form" type="submit" disabled={busy}>
                {busy ? t('common.saving') : t('common.save')}
              </Button>
            </>
          }
        >
          <form id="transfer-form" onSubmit={submit} className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label={t('common.from')}>
                <Select
                  required
                  value={form.from}
                  onChange={(event) => setForm({ ...form, from: event.target.value })}
                >
                  {warehouseOptions.map((row) => (
                    <option key={row.id} value={row.id}>
                      {row.name}
                    </option>
                  ))}
                </Select>
              </Field>
              <Field label={t('common.to')}>
                <Select
                  required
                  value={form.to}
                  onChange={(event) => setForm({ ...form, to: event.target.value })}
                >
                  {warehouseOptions.map((row) => (
                    <option key={row.id} value={row.id}>
                      {row.name}
                    </option>
                  ))}
                </Select>
              </Field>
            </div>

            <div className="space-y-2">
              <p className="label">{t('transfers.lines')}</p>
              {form.lines.map((line, index) => (
                <div key={index} className="flex gap-2">
                  <Select
                    required
                    value={line.product}
                    onChange={(event) => {
                      const lines = [...form.lines];
                      lines[index] = { ...line, product: event.target.value };
                      setForm({ ...form, lines });
                    }}
                  >
                    <option value="">{t('custody.pickProduct')}</option>
                    {productOptions.map((product) => (
                      <option key={product.id} value={product.id}>
                        {product.name} ({product.sku})
                      </option>
                    ))}
                  </Select>
                  <TextInput
                    type="number"
                    min={1}
                    required
                    className="input w-28"
                    value={line.quantity}
                    onChange={(event) => {
                      const lines = [...form.lines];
                      lines[index] = { ...line, quantity: event.target.value };
                      setForm({ ...form, lines });
                    }}
                  />
                  <Button
                    type="button"
                    variant="ghost"
                    onClick={() => setForm({ ...form, lines: form.lines.filter((_, i) => i !== index) })}
                  >
                    {t('po.removeLine')}
                  </Button>
                </div>
              ))}
              <Button
                type="button"
                variant="ghost"
                onClick={() =>
                  setForm({ ...form, lines: [...form.lines, { product: '', quantity: '1' }] })
                }
              >
                {t('po.addLine')}
              </Button>
            </div>

            <Field label={t('common.notes')}>
              <TextInput
                value={form.note}
                onChange={(event) => setForm({ ...form, note: event.target.value })}
              />
            </Field>
            <p className="text-xs text-slate-500">{t('transfers.hint')}</p>
          </form>
        </Modal>
      ) : null}
    </>
  );
}
