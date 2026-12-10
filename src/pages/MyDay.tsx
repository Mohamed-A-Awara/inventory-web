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
import { useI18n } from '../lib/i18n';
import { useAsync } from '../lib/useAsync';
import { clockTime, dayKey, firstOfMonth, hours, shortDate } from '../lib/dates';
import type { LeaveType } from '../lib/types';

const icon = (
  <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.7">
    <path d="M12 8v4l3 2M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18z" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

export function MyDay() {
  const { t, num } = useI18n();
  const [notice, setNotice] = useState<string | null>(null);
  const [problem, setProblem] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [leaveForm, setLeaveForm] = useState<{
    type: LeaveType;
    from: string;
    to: string;
    reason: string;
  } | null>(null);

  const mine = useAsync(() => api.attendance.me({ from: firstOfMonth(), to: dayKey() }), []);
  const leaves = useAsync(() => api.leaves.mine(), []);

  function flash(message: string) {
    setNotice(message);
    setProblem(null);
  }

  function fail(caught: unknown) {
    setProblem(caught instanceof ApiError ? caught.message : t('error.generic'));
    setNotice(null);
  }

  async function checkIn() {
    setBusy(true);
    try {
      await api.attendance.meCheckIn();
      flash(t('my.checkedIn'));
      mine.reload();
    } catch (caught) {
      fail(caught);
    } finally {
      setBusy(false);
    }
  }

  async function checkOut() {
    setBusy(true);
    try {
      await api.attendance.meCheckOut();
      flash(t('my.checkedOut'));
      mine.reload();
    } catch (caught) {
      fail(caught);
    } finally {
      setBusy(false);
    }
  }

  async function submitLeave(event: FormEvent) {
    event.preventDefault();
    if (!leaveForm) return;
    setBusy(true);
    try {
      await api.leaves.requestMine({
        type: leaveForm.type,
        from: leaveForm.from,
        to: leaveForm.to,
        reason: leaveForm.reason || undefined,
      });
      flash(t('my.leaveSent'));
      setLeaveForm(null);
      leaves.reload();
    } catch (caught) {
      fail(caught);
    } finally {
      setBusy(false);
    }
  }

  const today = mine.data?.today ?? dayKey();
  const todayRow = (mine.data?.items ?? []).find((row) => row.day === today);

  return (
    <>
      <PageHeader
        title={t('my.title')}
        subtitle={t('my.subtitle')}
        action={
          mine.data ? (
            <div className="flex gap-2">
              <Button onClick={() => void checkIn()} disabled={busy}>
                {t('my.checkIn')}
              </Button>
              <Button variant="ghost" onClick={() => void checkOut()} disabled={busy}>
                {t('my.checkOut')}
              </Button>
            </div>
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

      {mine.loading ? (
        <Loading />
      ) : mine.error ? (
        <ErrorBox
          message={
            mine.error === 'network'
              ? t('error.network')
              : mine.error && mine.error.toLowerCase().includes('linked')
                ? t('my.notLinked')
                : t('error.generic')
          }
          onRetry={mine.reload}
        />
      ) : mine.data ? (
        <div className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <StatCard
              label={t('my.today')}
              value={todayRow ? t(`attendance.status.${todayRow.status}`) : t('attendance.noRecord')}
              hint={
                todayRow
                  ? `${clockTime(todayRow.checkIn)} → ${clockTime(todayRow.checkOut)}`
                  : undefined
              }
              icon={icon}
              tone="emerald"
            />
            <StatCard
              label={t('attendance.status.present')}
              value={num(mine.data.totals.present)}
              hint={t('my.thisMonth')}
              icon={icon}
              tone="sky"
            />
            <StatCard
              label={t('attendance.status.late')}
              value={num(mine.data.totals.late)}
              hint={t('my.thisMonth')}
              icon={icon}
              tone="amber"
            />
            <StatCard
              label={t('attendance.worked')}
              value={hours(mine.data.totals.workedMinutes)}
              hint={t('my.thisMonth')}
              icon={icon}
              tone="violet"
            />
          </div>

          <div className="card overflow-hidden">
            <div className="border-b border-slate-100 px-4 py-3">
              <h2 className="text-sm font-semibold text-slate-900">{t('my.history')}</h2>
            </div>
            {(mine.data.items.length ?? 0) > 0 ? (
              <Table
                head={[
                  t('common.day'),
                  t('common.status'),
                  t('common.checkIn'),
                  t('common.checkOut'),
                  t('attendance.worked'),
                ]}
              >
                {mine.data.items.map((row) => (
                  <tr key={row.id} className="hover:bg-slate-50">
                    <td className="td text-xs text-slate-500">{shortDate(row.day)}</td>
                    <td className="td">
                      <Badge
                        tone={
                          row.status === 'present'
                            ? 'emerald'
                            : row.status === 'late'
                              ? 'amber'
                              : row.status === 'leave'
                                ? 'sky'
                                : 'rose'
                        }
                      >
                        {t(`attendance.status.${row.status}`)}
                      </Badge>
                    </td>
                    <td className="td" dir="ltr">
                      {clockTime(row.checkIn)}
                    </td>
                    <td className="td" dir="ltr">
                      {clockTime(row.checkOut)}
                    </td>
                    <td className="td" dir="ltr">
                      {hours(row.workedMinutes)}
                    </td>
                  </tr>
                ))}
              </Table>
            ) : (
              <Empty>{t('my.noHistory')}</Empty>
            )}
          </div>

          <div className="card overflow-hidden">
            <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3">
              <h2 className="text-sm font-semibold text-slate-900">{t('my.leaves')}</h2>
              <Button
                variant="ghost"
                onClick={() =>
                  setLeaveForm({ type: 'annual', from: dayKey(), to: dayKey(), reason: '' })
                }
              >
                {t('my.requestLeave')}
              </Button>
            </div>
            {leaves.loading ? (
              <Loading />
            ) : (leaves.data?.items.length ?? 0) > 0 ? (
              <Table
                head={[
                  t('common.type'),
                  t('leaves.range'),
                  t('leaves.days'),
                  t('common.status'),
                  t('common.reason'),
                ]}
              >
                {(leaves.data?.items ?? []).map((row) => (
                  <tr key={row.id} className="hover:bg-slate-50">
                    <td className="td">{t(`leaves.types.${row.type}`)}</td>
                    <td className="td text-xs text-slate-500">
                      {shortDate(row.from)} — {shortDate(row.to)}
                    </td>
                    <td className="td" dir="ltr">
                      {num(row.days)}
                    </td>
                    <td className="td">
                      <Badge
                        tone={
                          row.status === 'approved'
                            ? 'emerald'
                            : row.status === 'rejected'
                              ? 'rose'
                              : 'amber'
                        }
                      >
                        {t(`leaves.status.${row.status}`)}
                      </Badge>
                    </td>
                    <td className="td text-xs text-slate-500">{row.reason || '—'}</td>
                  </tr>
                ))}
              </Table>
            ) : (
              <Empty>{t('my.noLeaves')}</Empty>
            )}
          </div>
        </div>
      ) : null}

      {leaveForm ? (
        <Modal
          title={t('my.requestLeave')}
          onClose={() => setLeaveForm(null)}
          footer={
            <>
              <Button variant="ghost" onClick={() => setLeaveForm(null)}>
                {t('common.cancel')}
              </Button>
              <Button form="my-leave-form" type="submit" disabled={busy}>
                {busy ? t('common.saving') : t('common.save')}
              </Button>
            </>
          }
        >
          <form id="my-leave-form" onSubmit={submitLeave} className="space-y-4">
            <Field label={t('common.type')}>
              <Select
                value={leaveForm.type}
                onChange={(event) =>
                  setLeaveForm({ ...leaveForm, type: event.target.value as LeaveType })
                }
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
                  value={leaveForm.from}
                  onChange={(event) => setLeaveForm({ ...leaveForm, from: event.target.value })}
                />
              </Field>
              <Field label={t('common.to')}>
                <TextInput
                  type="date"
                  required
                  value={leaveForm.to}
                  onChange={(event) => setLeaveForm({ ...leaveForm, to: event.target.value })}
                />
              </Field>
            </div>
            <Field label={t('common.reason')}>
              <TextArea
                rows={2}
                value={leaveForm.reason}
                onChange={(event) => setLeaveForm({ ...leaveForm, reason: event.target.value })}
              />
            </Field>
            <p className="text-xs text-slate-500">{t('my.leaveHint')}</p>
          </form>
        </Modal>
      ) : null}
    </>
  );
}
