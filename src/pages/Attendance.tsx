import { useMemo, useState } from 'react';
import { PageHeader } from '../components/Layout';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { Field, Select, TextInput } from '../components/ui/Field';
import { Empty, ErrorBox, Loading } from '../components/ui/States';
import { Table } from '../components/ui/Table';
import { api, ApiError } from '../lib/api';
import { useAuth } from '../lib/auth';
import { useI18n } from '../lib/i18n';
import { useAsync } from '../lib/useAsync';
import { clockTime, dayKey, firstOfMonth, hours } from '../lib/dates';
import type { AttendanceRow, AttendanceStatus } from '../lib/types';

export function Attendance() {
  const { t } = useI18n();
  const { user } = useAuth();
  const canWrite = user?.role === 'admin' || user?.role === 'manager' || user?.role === 'hr';

  const [day, setDay] = useState(dayKey());
  const [department, setDepartment] = useState('');
  const [shift, setShift] = useState('');
  const [from, setFrom] = useState(firstOfMonth());
  const [to, setTo] = useState(dayKey());
  const [notice, setNotice] = useState<string | null>(null);
  const [problem, setProblem] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  const departments = useAsync(() => api.departments.list({ limit: 100 }), []);
  const shifts = useAsync(() => api.shifts.list({ limit: 50 }), []);
  const employees = useAsync(
    () => api.employees.list({ department: department || undefined, limit: 100 }),
    [department],
  );
  const sheet = useAsync(
    () => api.attendance.list({ from: day, to: day, department: department || undefined, limit: 100 }),
    [day, department],
  );
  const summary = useAsync(
    () => api.attendance.summary({ from, to, department: department || undefined }),
    [from, to, department],
  );

  const byEmployee = useMemo(() => {
    const map = new Map<string, AttendanceRow>();
    for (const row of sheet.data?.items ?? []) {
      if (row.employee) map.set(row.employee.id, row);
    }
    return map;
  }, [sheet.data]);

  function flash(message: string) {
    setNotice(message);
    setProblem(null);
  }

  function fail(caught: unknown) {
    setProblem(caught instanceof ApiError ? caught.message : t('error.generic'));
    setNotice(null);
  }

  async function checkIn(employeeId: string) {
    setBusyId(employeeId);
    try {
      await api.attendance.checkIn({ employee: employeeId, shift: shift || null });
      flash(t('attendance.checkedIn'));
      sheet.reload();
      summary.reload();
    } catch (caught) {
      fail(caught);
    } finally {
      setBusyId(null);
    }
  }

  async function checkOut(employeeId: string) {
    setBusyId(employeeId);
    try {
      await api.attendance.checkOut({ employee: employeeId });
      flash(t('attendance.checkedOut'));
      sheet.reload();
      summary.reload();
    } catch (caught) {
      fail(caught);
    } finally {
      setBusyId(null);
    }
  }

  async function mark(employeeId: string, status: AttendanceStatus) {
    setBusyId(employeeId);
    try {
      await api.attendance.mark({ employee: employeeId, day, status });
      flash(t('attendance.marked'));
      sheet.reload();
      summary.reload();
    } catch (caught) {
      fail(caught);
    } finally {
      setBusyId(null);
    }
  }

  const rows = employees.data?.items ?? [];
  const departmentOptions = departments.data?.items ?? [];
  const shiftOptions = shifts.data?.items ?? [];

  return (
    <>
      <PageHeader title={t('attendance.title')} subtitle={t('attendance.subtitle')} />

      {notice ? (
        <div className="mb-4 rounded-xl bg-emerald-50 px-4 py-2 text-sm text-emerald-700">{notice}</div>
      ) : null}
      {problem ? (
        <div className="mb-4">
          <ErrorBox message={problem} />
        </div>
      ) : null}

      <div className="card mb-4 grid gap-4 p-4 sm:grid-cols-3">
        <Field label={t('common.day')}>
          <TextInput type="date" value={day} onChange={(event) => setDay(event.target.value)} />
        </Field>
        <Field label={t('common.department')}>
          <Select value={department} onChange={(event) => setDepartment(event.target.value)}>
            <option value="">{t('common.allDepartments')}</option>
            {departmentOptions.map((row) => (
              <option key={row.id} value={row.id}>
                {row.name}
              </option>
            ))}
          </Select>
        </Field>
        <Field label={t('attendance.shiftForCheckIn')} hint={t('attendance.shiftHint')}>
          <Select value={shift} onChange={(event) => setShift(event.target.value)}>
            <option value="">{t('attendance.noShift')}</option>
            {shiftOptions.map((row) => (
              <option key={row.id} value={row.id}>
                {row.name} ({row.startTime}–{row.endTime})
              </option>
            ))}
          </Select>
        </Field>
      </div>

      <div className="card mb-6 overflow-hidden">
        {employees.loading || sheet.loading ? (
          <Loading />
        ) : employees.error || sheet.error ? (
          <div className="p-4">
            <ErrorBox message={t('error.generic')} onRetry={() => { employees.reload(); sheet.reload(); }} />
          </div>
        ) : rows.length > 0 ? (
          <Table
            head={[
              t('common.employee'),
              t('common.department'),
              t('common.checkIn'),
              t('common.checkOut'),
              t('common.status'),
              t('attendance.lateBy'),
              t('attendance.worked'),
              t('common.actions'),
            ]}
          >
            {rows.map((employee) => {
              const record = byEmployee.get(employee.id);
              return (
                <tr key={employee.id} className="hover:bg-slate-50">
                  <td className="td">
                    <span className="font-medium text-slate-800">{employee.name}</span>
                    <span className="ms-2 font-mono text-xs text-slate-400">{employee.code}</span>
                  </td>
                  <td className="td text-xs text-slate-500">{employee.department?.name ?? '—'}</td>
                  <td className="td" dir="ltr">
                    {clockTime(record?.checkIn ?? null)}
                  </td>
                  <td className="td" dir="ltr">
                    {clockTime(record?.checkOut ?? null)}
                  </td>
                  <td className="td">
                    {record ? (
                      <Badge
                        tone={
                          record.status === 'present'
                            ? 'emerald'
                            : record.status === 'late'
                              ? 'amber'
                              : record.status === 'leave'
                                ? 'sky'
                                : 'rose'
                        }
                      >
                        {t(`attendance.status.${record.status}`)}
                      </Badge>
                    ) : (
                      <span className="text-xs text-slate-400">{t('attendance.noRecord')}</span>
                    )}
                  </td>
                  <td className="td" dir="ltr">
                    {record && record.lateMinutes > 0 ? `${record.lateMinutes}` : '—'}
                  </td>
                  <td className="td" dir="ltr">
                    {record && record.workedMinutes > 0 ? hours(record.workedMinutes) : '—'}
                  </td>
                  <td className="td">
                    {canWrite ? (
                      <div className="flex flex-wrap gap-2">
                        {!record?.checkIn ? (
                          <button
                            type="button"
                            disabled={busyId === employee.id}
                            className="text-xs font-medium text-emerald-700 hover:underline disabled:opacity-50"
                            onClick={() => void checkIn(employee.id)}
                          >
                            {t('common.checkIn')}
                          </button>
                        ) : null}
                        {record?.checkIn && !record.checkOut ? (
                          <button
                            type="button"
                            disabled={busyId === employee.id}
                            className="text-xs font-medium text-emerald-700 hover:underline disabled:opacity-50"
                            onClick={() => void checkOut(employee.id)}
                          >
                            {t('common.checkOut')}
                          </button>
                        ) : null}
                        {!record?.checkIn ? (
                          <>
                            <button
                              type="button"
                              className="text-xs font-medium text-amber-700 hover:underline"
                              onClick={() => void mark(employee.id, 'absent')}
                            >
                              {t('attendance.markAbsent')}
                            </button>
                            <button
                              type="button"
                              className="text-xs font-medium text-sky-700 hover:underline"
                              onClick={() => void mark(employee.id, 'leave')}
                            >
                              {t('attendance.markLeave')}
                            </button>
                          </>
                        ) : null}
                      </div>
                    ) : (
                      <span className="text-xs text-slate-400">—</span>
                    )}
                  </td>
                </tr>
              );
            })}
          </Table>
        ) : (
          <Empty>{t('attendance.empty')}</Empty>
        )}
      </div>

      <div className="mb-3 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="text-base font-semibold text-slate-900">{t('attendance.summary')}</h2>
          <p className="text-sm text-slate-500">{t('attendance.summaryHint')}</p>
        </div>
        <div className="flex items-end gap-2">
          <Field label={t('common.from')}>
            <TextInput type="date" value={from} onChange={(event) => setFrom(event.target.value)} />
          </Field>
          <Field label={t('common.to')}>
            <TextInput type="date" value={to} onChange={(event) => setTo(event.target.value)} />
          </Field>
          <Button variant="ghost" onClick={summary.reload}>
            {t('common.apply')}
          </Button>
        </div>
      </div>

      <div className="card overflow-hidden">
        {summary.loading ? (
          <Loading />
        ) : summary.data && summary.data.items.length > 0 ? (
          <Table
            head={[
              t('common.employee'),
              t('attendance.status.present'),
              t('attendance.status.late'),
              t('attendance.status.absent'),
              t('attendance.status.leave'),
              t('attendance.lateBy'),
              t('attendance.worked'),
            ]}
          >
            {summary.data.items.map((row) => (
              <tr key={row.employee.id} className="hover:bg-slate-50">
                <td className="td">
                  <span className="font-medium text-slate-800">{row.employee.name}</span>
                  <span className="ms-2 font-mono text-xs text-slate-400">{row.employee.code}</span>
                </td>
                <td className="td" dir="ltr">{row.present}</td>
                <td className="td" dir="ltr">{row.late}</td>
                <td className="td" dir="ltr">{row.absent}</td>
                <td className="td" dir="ltr">{row.leave}</td>
                <td className="td" dir="ltr">{row.lateMinutes}</td>
                <td className="td" dir="ltr">{hours(row.workedMinutes)}</td>
              </tr>
            ))}
          </Table>
        ) : (
          <Empty>{t('attendance.summaryEmpty')}</Empty>
        )}
      </div>
    </>
  );
}
