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
import type { Department, Employee, EmployeeStatus } from '../lib/types';

interface EmployeeForm {
  id?: string;
  name: string;
  nameAr: string;
  jobTitle: string;
  department: string;
  phone: string;
  email: string;
  hireDate: string;
  status: EmployeeStatus;
  notes: string;
}

interface DepartmentForm {
  id?: string;
  name: string;
  nameAr: string;
  manager: string;
  description: string;
  active: boolean;
}

const blankEmployee: EmployeeForm = {
  name: '',
  nameAr: '',
  jobTitle: '',
  department: '',
  phone: '',
  email: '',
  hireDate: new Date().toISOString().slice(0, 10),
  status: 'active',
  notes: '',
};

const blankDepartment: DepartmentForm = {
  name: '',
  nameAr: '',
  manager: '',
  description: '',
  active: true,
};

export function Employees() {
  const { t } = useI18n();
  const { user } = useAuth();
  const canWrite = user?.role === 'admin' || user?.role === 'manager' || user?.role === 'hr';

  const [search, setSearch] = useState('');
  const [department, setDepartment] = useState('');
  const [status, setStatus] = useState('');
  const [form, setForm] = useState<EmployeeForm | null>(null);
  const [departmentForm, setDepartmentForm] = useState<DepartmentForm | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [problem, setProblem] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const employees = useAsync(
    () => api.employees.list({ search, department: department || undefined, status: status || undefined, limit: 100 }),
    [search, department, status],
  );
  const departments = useAsync(() => api.departments.list({ limit: 100 }), []);

  function flash(message: string) {
    setNotice(message);
    setProblem(null);
  }

  function fail(caught: unknown) {
    setProblem(caught instanceof ApiError ? caught.message : t('error.generic'));
    setNotice(null);
  }

  async function submitEmployee(event: FormEvent) {
    event.preventDefault();
    if (!form) return;
    setBusy(true);
    try {
      const body = {
        name: form.name,
        nameAr: form.nameAr || undefined,
        jobTitle: form.jobTitle,
        department: form.department,
        phone: form.phone || undefined,
        email: form.email || undefined,
        hireDate: form.hireDate,
        status: form.status,
        notes: form.notes || undefined,
      };
      if (form.id) {
        await api.employees.update(form.id, body);
        flash(t('employees.updated'));
      } else {
        await api.employees.create(body);
        flash(t('employees.created'));
      }
      setForm(null);
      employees.reload();
      departments.reload();
    } catch (caught) {
      fail(caught);
    } finally {
      setBusy(false);
    }
  }

  async function removeEmployee(employee: Employee) {
    if (!window.confirm(t('employees.deleteConfirm', { name: employee.name }))) return;
    try {
      await api.employees.remove(employee.id);
      flash(t('employees.deleted'));
      employees.reload();
    } catch (caught) {
      fail(caught);
    }
  }

  async function submitDepartment(event: FormEvent) {
    event.preventDefault();
    if (!departmentForm) return;
    setBusy(true);
    try {
      const body = {
        name: departmentForm.name,
        nameAr: departmentForm.nameAr || undefined,
        manager: departmentForm.manager || null,
        description: departmentForm.description || undefined,
        active: departmentForm.active,
      };
      if (departmentForm.id) {
        await api.departments.update(departmentForm.id, body);
        flash(t('employees.departmentUpdated'));
      } else {
        await api.departments.create(body);
        flash(t('employees.departmentCreated'));
      }
      setDepartmentForm(null);
      departments.reload();
      employees.reload();
    } catch (caught) {
      fail(caught);
    } finally {
      setBusy(false);
    }
  }

  async function removeDepartment(row: Department) {
    if (!window.confirm(t('employees.departmentDeleteConfirm', { name: row.name }))) return;
    try {
      await api.departments.remove(row.id);
      flash(t('employees.departmentDeleted'));
      departments.reload();
    } catch (caught) {
      fail(caught);
    }
  }

  const departmentOptions = departments.data?.items ?? [];
  const employeeOptions = employees.data?.items ?? [];

  return (
    <>
      <PageHeader
        title={t('employees.title')}
        subtitle={t('employees.subtitle')}
        action={
          canWrite ? (
            <Button onClick={() => setForm({ ...blankEmployee, department: departmentOptions[0]?.id ?? '' })}>
              {t('employees.new')}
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

      <div className="card mb-4 grid gap-4 p-4 sm:grid-cols-3">
        <Field label={t('common.search')}>
          <TextInput
            value={search}
            placeholder={t('common.searchPlaceholder')}
            onChange={(event) => setSearch(event.target.value)}
          />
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
        <Field label={t('common.status')}>
          <Select value={status} onChange={(event) => setStatus(event.target.value)}>
            <option value="">{t('employees.allStatuses')}</option>
            <option value="active">{t('employees.status.active')}</option>
            <option value="on_leave">{t('employees.status.on_leave')}</option>
            <option value="terminated">{t('employees.status.terminated')}</option>
          </Select>
        </Field>
      </div>

      <div className="card mb-6 overflow-hidden">
        {employees.loading ? (
          <Loading />
        ) : employees.error ? (
          <div className="p-4">
            <ErrorBox
              message={employees.error === 'network' ? t('error.network') : t('error.generic')}
              onRetry={employees.reload}
            />
          </div>
        ) : employeeOptions.length > 0 ? (
          <Table
            head={[
              t('common.code'),
              t('common.name'),
              t('common.jobTitle'),
              t('common.department'),
              t('common.phone'),
              t('common.hireDate'),
              t('common.status'),
              t('common.actions'),
            ]}
          >
            {employeeOptions.map((employee) => (
              <tr key={employee.id} className="hover:bg-slate-50">
                <td className="td font-mono text-xs text-slate-500">{employee.code}</td>
                <td className="td font-medium text-slate-800">{employee.name}</td>
                <td className="td">{employee.jobTitle}</td>
                <td className="td">{employee.department?.name ?? '—'}</td>
                <td className="td text-xs text-slate-500">{employee.phone || '—'}</td>
                <td className="td text-xs text-slate-500">{shortDate(employee.hireDate)}</td>
                <td className="td">
                  <Badge
                    tone={
                      employee.status === 'active'
                        ? 'emerald'
                        : employee.status === 'on_leave'
                          ? 'amber'
                          : 'slate'
                    }
                  >
                    {t(`employees.status.${employee.status}`)}
                  </Badge>
                </td>
                <td className="td">
                  {canWrite ? (
                    <div className="flex gap-2">
                      <button
                        type="button"
                        className="text-xs font-medium text-emerald-700 hover:underline"
                        onClick={() =>
                          setForm({
                            id: employee.id,
                            name: employee.name,
                            nameAr: employee.nameAr,
                            jobTitle: employee.jobTitle,
                            department: employee.department?.id ?? '',
                            phone: employee.phone,
                            email: employee.email,
                            hireDate: employee.hireDate.slice(0, 10),
                            status: employee.status,
                            notes: employee.notes,
                          })
                        }
                      >
                        {t('common.edit')}
                      </button>
                      {user?.role === 'admin' ? (
                        <button
                          type="button"
                          className="text-xs font-medium text-rose-600 hover:underline"
                          onClick={() => void removeEmployee(employee)}
                        >
                          {t('common.delete')}
                        </button>
                      ) : null}
                    </div>
                  ) : (
                    <span className="text-xs text-slate-400">—</span>
                  )}
                </td>
              </tr>
            ))}
          </Table>
        ) : (
          <Empty>{t('employees.empty')}</Empty>
        )}
      </div>

      <div className="mb-3 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="text-base font-semibold text-slate-900">{t('employees.departments')}</h2>
          <p className="text-sm text-slate-500">{t('employees.departmentsHint')}</p>
        </div>
        {canWrite ? (
          <Button variant="ghost" onClick={() => setDepartmentForm({ ...blankDepartment })}>
            {t('employees.newDepartment')}
          </Button>
        ) : null}
      </div>

      <div className="card overflow-hidden">
        {departments.loading ? (
          <Loading />
        ) : departmentOptions.length > 0 ? (
          <Table head={[t('common.name'), t('employees.manager'), t('common.description'), t('common.status'), t('common.actions')]}>
            {departmentOptions.map((row) => (
              <tr key={row.id} className="hover:bg-slate-50">
                <td className="td font-medium text-slate-800">{row.name}</td>
                <td className="td">{row.manager?.name ?? t('employees.noManager')}</td>
                <td className="td text-xs text-slate-500">{row.description || '—'}</td>
                <td className="td">
                  <Badge tone={row.active ? 'emerald' : 'slate'}>
                    {row.active ? t('common.active') : t('common.inactive')}
                  </Badge>
                </td>
                <td className="td">
                  {canWrite ? (
                    <div className="flex gap-2">
                      <button
                        type="button"
                        className="text-xs font-medium text-emerald-700 hover:underline"
                        onClick={() =>
                          setDepartmentForm({
                            id: row.id,
                            name: row.name,
                            nameAr: row.nameAr,
                            manager: row.manager?.id ?? '',
                            description: row.description,
                            active: row.active,
                          })
                        }
                      >
                        {t('common.edit')}
                      </button>
                      {user?.role === 'admin' ? (
                        <button
                          type="button"
                          className="text-xs font-medium text-rose-600 hover:underline"
                          onClick={() => void removeDepartment(row)}
                        >
                          {t('common.delete')}
                        </button>
                      ) : null}
                    </div>
                  ) : (
                    <span className="text-xs text-slate-400">—</span>
                  )}
                </td>
              </tr>
            ))}
          </Table>
        ) : (
          <Empty>{t('employees.departmentEmpty')}</Empty>
        )}
      </div>

      {form ? (
        <Modal
          title={form.id ? t('employees.edit') : t('employees.new')}
          onClose={() => setForm(null)}
          footer={
            <>
              <Button variant="ghost" onClick={() => setForm(null)}>
                {t('common.cancel')}
              </Button>
              <Button form="employee-form" type="submit" disabled={busy}>
                {busy ? t('common.saving') : t('common.save')}
              </Button>
            </>
          }
        >
          <form id="employee-form" onSubmit={submitEmployee} className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label={t('common.name')}>
                <TextInput
                  required
                  value={form.name}
                  onChange={(event) => setForm({ ...form, name: event.target.value })}
                />
              </Field>
              <Field label={t('employees.nameAr')}>
                <TextInput
                  dir="rtl"
                  value={form.nameAr}
                  onChange={(event) => setForm({ ...form, nameAr: event.target.value })}
                />
              </Field>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label={t('common.jobTitle')}>
                <TextInput
                  required
                  value={form.jobTitle}
                  onChange={(event) => setForm({ ...form, jobTitle: event.target.value })}
                />
              </Field>
              <Field label={t('common.department')}>
                <Select
                  required
                  value={form.department}
                  onChange={(event) => setForm({ ...form, department: event.target.value })}
                >
                  <option value="">{t('employees.pickDepartment')}</option>
                  {departmentOptions.map((row) => (
                    <option key={row.id} value={row.id}>
                      {row.name}
                    </option>
                  ))}
                </Select>
              </Field>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label={t('common.phone')}>
                <TextInput
                  value={form.phone}
                  onChange={(event) => setForm({ ...form, phone: event.target.value })}
                />
              </Field>
              <Field label={t('common.email')}>
                <TextInput
                  type="email"
                  value={form.email}
                  onChange={(event) => setForm({ ...form, email: event.target.value })}
                />
              </Field>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label={t('common.hireDate')}>
                <TextInput
                  type="date"
                  required
                  value={form.hireDate}
                  onChange={(event) => setForm({ ...form, hireDate: event.target.value })}
                />
              </Field>
              <Field label={t('common.status')}>
                <Select
                  value={form.status}
                  onChange={(event) =>
                    setForm({ ...form, status: event.target.value as EmployeeStatus })
                  }
                >
                  <option value="active">{t('employees.status.active')}</option>
                  <option value="on_leave">{t('employees.status.on_leave')}</option>
                  <option value="terminated">{t('employees.status.terminated')}</option>
                </Select>
              </Field>
            </div>
            <Field label={t('common.notes')}>
              <TextArea
                rows={2}
                value={form.notes}
                onChange={(event) => setForm({ ...form, notes: event.target.value })}
              />
            </Field>
          </form>
        </Modal>
      ) : null}

      {departmentForm ? (
        <Modal
          title={departmentForm.id ? t('employees.editDepartment') : t('employees.newDepartment')}
          onClose={() => setDepartmentForm(null)}
          footer={
            <>
              <Button variant="ghost" onClick={() => setDepartmentForm(null)}>
                {t('common.cancel')}
              </Button>
              <Button form="department-form" type="submit" disabled={busy}>
                {busy ? t('common.saving') : t('common.save')}
              </Button>
            </>
          }
        >
          <form id="department-form" onSubmit={submitDepartment} className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label={t('common.name')}>
                <TextInput
                  required
                  value={departmentForm.name}
                  onChange={(event) => setDepartmentForm({ ...departmentForm, name: event.target.value })}
                />
              </Field>
              <Field label={t('employees.nameAr')}>
                <TextInput
                  dir="rtl"
                  value={departmentForm.nameAr}
                  onChange={(event) =>
                    setDepartmentForm({ ...departmentForm, nameAr: event.target.value })
                  }
                />
              </Field>
            </div>
            <Field label={t('employees.manager')} hint={t('employees.managerHint')}>
              <Select
                value={departmentForm.manager}
                onChange={(event) =>
                  setDepartmentForm({ ...departmentForm, manager: event.target.value })
                }
              >
                <option value="">{t('employees.noManager')}</option>
                {employeeOptions.map((employee) => (
                  <option key={employee.id} value={employee.id}>
                    {employee.name} ({employee.code})
                  </option>
                ))}
              </Select>
            </Field>
            <Field label={t('common.description')}>
              <TextArea
                rows={2}
                value={departmentForm.description}
                onChange={(event) =>
                  setDepartmentForm({ ...departmentForm, description: event.target.value })
                }
              />
            </Field>
            <label className="flex items-center gap-2 text-sm text-slate-600">
              <input
                type="checkbox"
                className="h-4 w-4 rounded border-slate-300 text-emerald-600"
                checked={departmentForm.active}
                onChange={(event) =>
                  setDepartmentForm({ ...departmentForm, active: event.target.checked })
                }
              />
              {t('common.active')}
            </label>
          </form>
        </Modal>
      ) : null}
    </>
  );
}
