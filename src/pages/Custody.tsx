import { useState, type FormEvent } from 'react';
import { PageHeader } from '../components/Layout';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { Field, Select, TextArea, TextInput } from '../components/ui/Field';
import { Modal } from '../components/ui/Modal';
import { Empty, ErrorBox, Loading } from '../components/ui/States';
import { Table } from '../components/ui/Table';
import { api, ApiError } from '../lib/api';
import { useAuth } from '../lib/auth';
import { useI18n } from '../lib/i18n';
import { useAsync } from '../lib/useAsync';
import { shortDate } from '../lib/dates';

interface IssueForm {
  employee: string;
  product: string;
  warehouse: string;
  quantity: string;
  note: string;
}

interface HandBackForm {
  id: string;
  quantity: string;
  reason: string;
}

export function Custody() {
  const { t } = useI18n();
  const { user } = useAuth();
  const canWrite = user?.role === 'admin' || user?.role === 'manager';

  const [tab, setTab] = useState<'records' | 'balances'>('records');
  const [status, setStatus] = useState('open');
  const [issueForm, setIssueForm] = useState<IssueForm | null>(null);
  const [returnForm, setReturnForm] = useState<HandBackForm | null>(null);
  const [lossForm, setLossForm] = useState<HandBackForm | null>(null);
  const [history, setHistory] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [problem, setProblem] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const records = useAsync(
    () => api.custody.list({ status: status || undefined, limit: 100 }),
    [status],
  );
  const balances = useAsync(() => api.custody.balances(), []);
  const employees = useAsync(() => api.employees.list({ status: 'active', limit: 100 }), []);
  const products = useAsync(() => api.products.list({ limit: 100 }), []);
  const warehouses = useAsync(() => api.warehouses.list({ limit: 100 }), []);
  const detail = useAsync(
    () => (history ? api.custody.history(history) : Promise.resolve(null)),
    [history],
  );

  function flash(message: string) {
    setNotice(message);
    setProblem(null);
  }

  function fail(caught: unknown) {
    setProblem(caught instanceof ApiError ? caught.message : t('error.generic'));
    setNotice(null);
  }

  function refresh() {
    records.reload();
    balances.reload();
    if (history) detail.reload();
  }

  async function submitIssue(event: FormEvent) {
    event.preventDefault();
    if (!issueForm) return;
    setBusy(true);
    try {
      await api.custody.issue({
        employee: issueForm.employee,
        product: issueForm.product,
        warehouse: issueForm.warehouse,
        quantity: Number(issueForm.quantity),
        note: issueForm.note || undefined,
      });
      flash(t('custody.issued'));
      setIssueForm(null);
      refresh();
    } catch (caught) {
      fail(caught);
    } finally {
      setBusy(false);
    }
  }

  async function submitReturn(event: FormEvent) {
    event.preventDefault();
    if (!returnForm) return;
    setBusy(true);
    try {
      await api.custody.returnUnits(
        returnForm.id,
        Number(returnForm.quantity),
        returnForm.reason || undefined,
      );
      flash(t('custody.returned'));
      setReturnForm(null);
      refresh();
    } catch (caught) {
      fail(caught);
    } finally {
      setBusy(false);
    }
  }

  async function submitLoss(event: FormEvent) {
    event.preventDefault();
    if (!lossForm) return;
    setBusy(true);
    try {
      await api.custody.writeOff(lossForm.id, Number(lossForm.quantity), lossForm.reason);
      flash(t('custody.lossSaved'));
      setLossForm(null);
      refresh();
    } catch (caught) {
      fail(caught);
    } finally {
      setBusy(false);
    }
  }

  const rows = records.data?.items ?? [];
  const employeeOptions = employees.data?.items ?? [];
  const productOptions = products.data?.items ?? [];
  const warehouseOptions = warehouses.data?.items ?? [];

  return (
    <>
      <PageHeader
        title={t('custody.title')}
        subtitle={t('custody.subtitle')}
        action={
          canWrite ? (
            <Button
              onClick={() =>
                setIssueForm({
                  employee: employeeOptions[0]?.id ?? '',
                  product: '',
                  warehouse: warehouseOptions[0]?.id ?? '',
                  quantity: '1',
                  note: '',
                })
              }
            >
              {t('custody.issue')}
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

      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex rounded-xl bg-white p-1 shadow-sm ring-1 ring-slate-200">
          <button
            type="button"
            className={`rounded-lg px-3 py-1.5 text-sm ${
              tab === 'records' ? 'bg-emerald-500 font-semibold text-white' : 'text-slate-600'
            }`}
            onClick={() => setTab('records')}
          >
            {t('custody.records')}
          </button>
          <button
            type="button"
            className={`rounded-lg px-3 py-1.5 text-sm ${
              tab === 'balances' ? 'bg-emerald-500 font-semibold text-white' : 'text-slate-600'
            }`}
            onClick={() => setTab('balances')}
          >
            {t('custody.balances')}
          </button>
        </div>

        {tab === 'records' ? (
          <div className="w-48">
            <Select value={status} onChange={(event) => setStatus(event.target.value)}>
              <option value="">{t('custody.allStatuses')}</option>
              <option value="open">{t('custody.status.open')}</option>
              <option value="closed">{t('custody.status.closed')}</option>
            </Select>
          </div>
        ) : null}
      </div>

      {tab === 'records' ? (
        <div className="card overflow-hidden">
          {records.loading ? (
            <Loading />
          ) : records.error ? (
            <div className="p-4">
              <ErrorBox
                message={records.error === 'network' ? t('error.network') : t('error.generic')}
                onRetry={records.reload}
              />
            </div>
          ) : rows.length > 0 ? (
            <Table
              head={[
                t('common.employee'),
                t('common.product'),
                t('common.warehouse'),
                t('custody.issued'),
                t('custody.returned'),
                t('custody.lost'),
                t('custody.remaining'),
                t('common.status'),
                t('common.actions'),
              ]}
            >
              {rows.map((row) => (
                <tr key={row.id} className="hover:bg-slate-50">
                  <td className="td">
                    <span className="font-medium text-slate-800">{row.employee?.name ?? '—'}</span>
                    <span className="ms-2 font-mono text-xs text-slate-400">
                      {row.employee?.code ?? ''}
                    </span>
                  </td>
                  <td className="td">
                    {row.product?.name ?? '—'}
                    <span className="ms-2 font-mono text-xs text-slate-400">
                      {row.product?.sku ?? ''}
                    </span>
                  </td>
                  <td className="td text-xs text-slate-500">{row.warehouse?.name ?? '—'}</td>
                  <td className="td" dir="ltr">{row.quantityIssued}</td>
                  <td className="td" dir="ltr">{row.quantityReturned}</td>
                  <td className="td" dir="ltr">{row.quantityLost}</td>
                  <td className="td font-semibold" dir="ltr">{row.remaining}</td>
                  <td className="td">
                    <Badge tone={row.status === 'open' ? 'amber' : 'emerald'}>
                      {t(`custody.status.${row.status}`)}
                    </Badge>
                  </td>
                  <td className="td">
                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        className="text-xs font-medium text-slate-600 hover:underline"
                        onClick={() => setHistory(row.id)}
                      >
                        {t('custody.history')}
                      </button>
                      {canWrite && row.status === 'open' ? (
                        <>
                          <button
                            type="button"
                            className="text-xs font-medium text-emerald-700 hover:underline"
                            onClick={() =>
                              setReturnForm({ id: row.id, quantity: String(row.remaining), reason: '' })
                            }
                          >
                            {t('custody.returnAction')}
                          </button>
                          <button
                            type="button"
                            className="text-xs font-medium text-rose-600 hover:underline"
                            onClick={() => setLossForm({ id: row.id, quantity: '1', reason: '' })}
                          >
                            {t('custody.lossAction')}
                          </button>
                        </>
                      ) : null}
                    </div>
                  </td>
                </tr>
              ))}
            </Table>
          ) : (
            <Empty>{t('custody.empty')}</Empty>
          )}
        </div>
      ) : (
        <div className="card overflow-hidden">
          {balances.loading ? (
            <Loading />
          ) : balances.data && balances.data.items.length > 0 ? (
            <Table
              head={[
                t('common.employee'),
                t('custody.openRecords'),
                t('custody.issued'),
                t('custody.returned'),
                t('custody.lost'),
                t('custody.stillHeld'),
              ]}
            >
              {balances.data.items.map((row) => (
                <tr key={row.employee.id} className="hover:bg-slate-50">
                  <td className="td">
                    <span className="font-medium text-slate-800">{row.employee.name}</span>
                    <span className="ms-2 font-mono text-xs text-slate-400">{row.employee.code}</span>
                  </td>
                  <td className="td" dir="ltr">{row.openRecords}</td>
                  <td className="td" dir="ltr">{row.quantityIssued}</td>
                  <td className="td" dir="ltr">{row.quantityReturned}</td>
                  <td className="td text-rose-600" dir="ltr">{row.quantityLost}</td>
                  <td className="td font-semibold" dir="ltr">{row.stillHeld}</td>
                </tr>
              ))}
            </Table>
          ) : (
            <Empty>{t('custody.balancesEmpty')}</Empty>
          )}
        </div>
      )}

      {issueForm ? (
        <Modal
          title={t('custody.issue')}
          onClose={() => setIssueForm(null)}
          footer={
            <>
              <Button variant="ghost" onClick={() => setIssueForm(null)}>
                {t('common.cancel')}
              </Button>
              <Button form="custody-form" type="submit" disabled={busy}>
                {busy ? t('common.saving') : t('common.save')}
              </Button>
            </>
          }
        >
          <form id="custody-form" onSubmit={submitIssue} className="space-y-4">
            <Field label={t('common.employee')}>
              <Select
                required
                value={issueForm.employee}
                onChange={(event) => setIssueForm({ ...issueForm, employee: event.target.value })}
              >
                <option value="">{t('custody.pickEmployee')}</option>
                {employeeOptions.map((employee) => (
                  <option key={employee.id} value={employee.id}>
                    {employee.name} ({employee.code})
                  </option>
                ))}
              </Select>
            </Field>
            <Field label={t('common.product')}>
              <Select
                required
                value={issueForm.product}
                onChange={(event) => setIssueForm({ ...issueForm, product: event.target.value })}
              >
                <option value="">{t('custody.pickProduct')}</option>
                {productOptions.map((product) => (
                  <option key={product.id} value={product.id}>
                    {product.name} ({product.sku})
                  </option>
                ))}
              </Select>
            </Field>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label={t('common.warehouse')}>
                <Select
                  required
                  value={issueForm.warehouse}
                  onChange={(event) => setIssueForm({ ...issueForm, warehouse: event.target.value })}
                >
                  {warehouseOptions.map((warehouse) => (
                    <option key={warehouse.id} value={warehouse.id}>
                      {warehouse.name}
                    </option>
                  ))}
                </Select>
              </Field>
              <Field label={t('common.quantity')}>
                <TextInput
                  type="number"
                  min={1}
                  required
                  value={issueForm.quantity}
                  onChange={(event) => setIssueForm({ ...issueForm, quantity: event.target.value })}
                />
              </Field>
            </div>
            <Field label={t('common.notes')}>
              <TextArea
                rows={2}
                value={issueForm.note}
                onChange={(event) => setIssueForm({ ...issueForm, note: event.target.value })}
              />
            </Field>
            <p className="text-xs text-slate-500">{t('custody.issueHint')}</p>
          </form>
        </Modal>
      ) : null}

      {returnForm ? (
        <Modal
          title={t('custody.returnTitle')}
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
            <Field label={t('common.quantity')}>
              <TextInput
                type="number"
                min={1}
                required
                value={returnForm.quantity}
                onChange={(event) => setReturnForm({ ...returnForm, quantity: event.target.value })}
              />
            </Field>
            <Field label={t('common.reason')}>
              <TextInput
                value={returnForm.reason}
                onChange={(event) => setReturnForm({ ...returnForm, reason: event.target.value })}
              />
            </Field>
            <p className="text-xs text-slate-500">{t('custody.returnHint')}</p>
          </form>
        </Modal>
      ) : null}

      {lossForm ? (
        <Modal
          title={t('custody.lossTitle')}
          onClose={() => setLossForm(null)}
          footer={
            <>
              <Button variant="ghost" onClick={() => setLossForm(null)}>
                {t('common.cancel')}
              </Button>
              <Button form="loss-form" type="submit" disabled={busy}>
                {busy ? t('common.saving') : t('common.save')}
              </Button>
            </>
          }
        >
          <form id="loss-form" onSubmit={submitLoss} className="space-y-4">
            <Field label={t('common.quantity')}>
              <TextInput
                type="number"
                min={1}
                required
                value={lossForm.quantity}
                onChange={(event) => setLossForm({ ...lossForm, quantity: event.target.value })}
              />
            </Field>
            <Field label={t('common.reason')} hint={t('custody.lossReasonHint')}>
              <TextArea
                rows={2}
                required
                value={lossForm.reason}
                onChange={(event) => setLossForm({ ...lossForm, reason: event.target.value })}
              />
            </Field>
          </form>
        </Modal>
      ) : null}

      {history ? (
        <Modal title={t('custody.historyTitle')} onClose={() => setHistory(null)} wide>
          {detail.loading ? (
            <Loading />
          ) : detail.data ? (
            <div className="space-y-4">
              <div className="rounded-xl bg-slate-50 p-3 text-sm text-slate-600">
                <p className="font-semibold text-slate-800">
                  {detail.data.custody.employee?.name} — {detail.data.custody.product?.name}
                </p>
                <p className="mt-1 text-xs">
                  {t('custody.issued')}: {detail.data.custody.quantityIssued} ·{' '}
                  {t('custody.returned')}: {detail.data.custody.quantityReturned} ·{' '}
                  {t('custody.lost')}: {detail.data.custody.quantityLost} ·{' '}
                  {t('custody.remaining')}: {detail.data.custody.remaining}
                </p>
              </div>
              <Table
                head={[
                  t('common.date'),
                  t('common.type'),
                  t('common.quantity'),
                  t('custody.remaining'),
                  t('common.reason'),
                  t('movements.by'),
                ]}
              >
                {detail.data.movements.map((movement) => (
                  <tr key={movement.id}>
                    <td className="td text-xs text-slate-500">{shortDate(movement.createdAt)}</td>
                    <td className="td">
                      <Badge
                        tone={
                          movement.type === 'issue'
                            ? 'sky'
                            : movement.type === 'return'
                              ? 'emerald'
                              : 'rose'
                        }
                      >
                        {t(`custody.movements.${movement.type}`)}
                      </Badge>
                    </td>
                    <td className="td" dir="ltr">{movement.quantity}</td>
                    <td className="td" dir="ltr">{movement.remainingQuantity}</td>
                    <td className="td text-xs text-slate-500">{movement.reason || '—'}</td>
                    <td className="td text-xs text-slate-500">{movement.createdBy?.name ?? '—'}</td>
                  </tr>
                ))}
              </Table>
            </div>
          ) : (
            <Empty />
          )}
        </Modal>
      ) : null}
    </>
  );
}
