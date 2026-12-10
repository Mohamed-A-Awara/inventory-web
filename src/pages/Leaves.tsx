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
import { dayKey, shortDate } from '../lib/dates';
import type { LeaveType } from '../lib/types';

interface LeaveForm {
  employee: string;
  type: LeaveType;
  from: string;
  to: string;
  reason: string;
}

export function Leaves() {
  const { t } = useI18n();
  const { user } = useAuth();
  const canWrite = user?.role === 'admin' || user?.role === 'manager' || user?.role === 'hr';

  const [status, setStatus] = useState('');
  const [form, setForm] = useState<LeaveForm | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [problem, setProblem] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const leaves = useAsync(
    () => api.leaves.list({ status: status ? (status as 'pending' | 'approved' | 'rejected') : undefined, limit: 100 }),
    [status],
  );
  const employees = useAsync(() => api.employees.list({ status: 'active', limit: 100 }), []);

  function flash(message: string) {
    setNotice(message);
    setProblem(null);
  }

  function fail(caught: unknown) {
    setProblem(caught instanceof ApiError ? caught.message : t('error.generic'));
    setNotice(null);
  }

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (!form) return;
    setBusy(true);
    try {
      await api.leaves.create({
        employee: form.employee,
        type: form.type,
        from: form.from,
        to: form.to,
        reason: form.reason || undefined,
      });
      flash(t('leaves.created'));
      setForm(null);
      leaves.reload();
    } catch (caught) {
      fail(caught);
    } finally {
      setBusy(false);
    }
  }

  async function decide(id: string, next: 'approved' | 'rejected') {
    try {
      await api.leaves.decide(id, next);
      flash(next === 'approved' ? t('leaves.approved') : t('leaves.rejected'));
      leaves.reload();
    } catch (caught) {
      fail(caught);
    }
  }

  const rows = leaves.data?.items ?? [];
  const employeeOptions = employees.data?.items ?? [];

  return (
    <>
      <PageHeader
        title={t('leaves.title')}
        subtitle={t('leaves.subtitle')}
        action={
          canWrite ? (
            <Button
              onClick={() =>
                setForm({
                  employee: employeeOptions[0]?.id ?? '',
                  type: 'annual',
                  from: dayKey(),
                  to: dayKey(),
                  reason: '',
                })
              }
            >
              {t('leaves.new')}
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

      <div className="card mb-4 p-4 sm:w-64">
        <Field label={t('common.status')}>
          <Select value={status} onChange={(event) => setStatus(event.target.value)}>
            <option value="">{t('leaves.allStatuses')}</option>
            <option value="pending">{t('leaves.status.pending')}</option>
            <option value="approved">{t('leaves.status.approved')}</option>
            <option value="rejected">{t('leaves.status.rejected')}</option>
          </Select>
        </Field>
      </div>

      <div className="card overflow-hidden">
        {leaves.loading ? (
          <Loading />
        ) : leaves.error ? (
          <div className="p-4">
            <ErrorBox
              message={leaves.error === 'network' ? t('error.network') : t('error.generic')}
              onRetry={leaves.reload}
            />
          </div>
        ) : rows.length > 0 ? (
          <Table
            head={[
              t('common.employee'),
              t('common.type'),
              t('leaves.range'),
              t('leaves.days'),
              t('common.reason'),
              t('common.status'),
              t('common.actions'),
            ]}
          >
            {rows.map((leave) => (
              <tr key={leave.id} className="hover:bg-slate-50">
                <td className="td">
                  <span className="font-medium text-slate-800">{leave.employee?.name ?? '—'}</span>
                  <span className="ms-2 font-mono text-xs text-slate-400">
                    {leave.employee?.code ?? ''}
                  </span>
                </td>
                <td className="td">{t(`leaves.types.${leave.type}`)}</td>
                <td className="td text-xs text-slate-600" dir="ltr">
                  {shortDate(leave.from)} → {shortDate(leave.to)}
                </td>
                <td className="td" dir="ltr">{leave.days}</td>
                <td className="td text-xs text-slate-500">{leave.reason || '—'}</td>
                <td className="td">
                  <Badge
                    tone={
                      leave.status === 'approved'
                        ? 'emerald'
                        : leave.status === 'rejected'
                          ? 'rose'
                          : 'amber'
                    }
                  >
                    {t(`leaves.status.${leave.status}`)}
                  </Badge>
                </td>
                <td className="td">
                  {canWrite && leave.status === 'pending' ? (
                    <div className="flex gap-2">
                      <button
                        type="button"
                        className="text-xs font-medium text-emerald-700 hover:underline"
                        onClick={() => void decide(leave.id, 'approved')}
                      >
                        {t('leaves.approve')}
                      </button>
                      <button
                        type="button"
                        className="text-xs font-medium text-rose-600 hover:underline"
                        onClick={() => void decide(leave.id, 'rejected')}
                      >
                        {t('leaves.reject')}
                      </button>
                    </div>
                  ) : (
                    <span className="text-xs text-slate-400">
                      {leave.decidedBy ? leave.decidedBy.name : '—'}
                    </span>
                  )}
                </td>
              </tr>
            ))}
          </Table>
        ) : (
          <Empty>{t('leaves.empty')}</Empty>
        )}
      </div>

      {form ? (
        <Modal
          title={t('leaves.new')}
          onClose={() => setForm(null)}
          footer={
            <>
              <Button variant="ghost" onClick={() => setForm(null)}>
                {t('common.cancel')}
              </Button>
              <Button form="leave-form" type="submit" disabled={busy}>
                {busy ? t('common.saving') : t('common.save')}
              </Button>
            </>
          }
        >
          <form id="leave-form" onSubmit={submit} className="space-y-4">
            <Field label={t('common.employee')}>
              <Select
                required
                value={form.employee}
                onChange={(event) => setForm({ ...form, employee: event.target.value })}
              >
                <option value="">{t('leaves.pickEmployee')}</option>
                {employeeOptions.map((employee) => (
                  <option key={employee.id} value={employee.id}>
                    {employee.name} ({employee.code})
                  </option>
                ))}
              </Select>
            </Field>
            <Field label={t('common.type')}>
              <Select
                value={form.type}
                onChange={(event) => setForm({ ...form, type: event.target.value as LeaveType })}
              >
                <option value="annual">{t('leaves.types.annual')}</option>
                <option value="sick">{t('leaves.types.sick')}</option>
                <option value="unpaid">{t('leaves.types.unpaid')}</option>
              </Select>
            </Field>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label={t('common.from')}>
                <TextInput
                  type="date"
                  required
                  value={form.from}
                  onChange={(event) => setForm({ ...form, from: event.target.value })}
                />
              </Field>
              <Field label={t('common.to')}>
                <TextInput
                  type="date"
                  required
                  value={form.to}
                  onChange={(event) => setForm({ ...form, to: event.target.value })}
                />
              </Field>
            </div>
            <Field label={t('common.reason')}>
              <TextArea
                rows={2}
                value={form.reason}
                onChange={(event) => setForm({ ...form, reason: event.target.value })}
              />
            </Field>
            <p className="text-xs text-slate-500">{t('leaves.approvalHint')}</p>
          </form>
        </Modal>
      ) : null}
    </>
  );
}
