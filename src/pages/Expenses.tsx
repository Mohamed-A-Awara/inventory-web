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
import { dayKey, firstOfMonth, shortDate } from '../lib/dates';
import type { Expense, ExpenseCategory } from '../lib/types';

const categories: ExpenseCategory[] = [
  'rent',
  'salaries',
  'utilities',
  'transport',
  'maintenance',
  'supplies',
  'other',
];

interface ExpenseForm {
  id?: string;
  date: string;
  category: ExpenseCategory;
  amount: string;
  description: string;
  department: string;
  supplier: string;
}

const icon = (
  <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.7">
    <path d="M4 6h16v12H4V6zm4 6h8" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

export function Expenses() {
  const { t, money, num } = useI18n();
  const [from, setFrom] = useState(firstOfMonth());
  const [to, setTo] = useState(dayKey());
  const [category, setCategory] = useState('');
  const [form, setForm] = useState<ExpenseForm | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [problem, setProblem] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const expenses = useAsync(
    () =>
      api.expenses.list({
        from,
        to,
        category: category || undefined,
        limit: 100,
      }),
    [from, to, category],
  );
  const summary = useAsync(() => api.expenses.summary({ from, to }), [from, to]);
  const departments = useAsync(() => api.departments.list({ limit: 100 }), []);
  const suppliers = useAsync(() => api.suppliers.list({ limit: 100 }), []);

  const departmentOptions = departments.data?.items ?? [];
  const supplierOptions = suppliers.data?.items ?? [];

  function flash(message: string) {
    setNotice(message);
    setProblem(null);
  }

  function fail(caught: unknown) {
    setProblem(caught instanceof ApiError ? caught.message : t('error.generic'));
    setNotice(null);
  }

  function reloadAll() {
    expenses.reload();
    summary.reload();
  }

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (!form) return;
    setBusy(true);
    try {
      const body = {
        date: form.date,
        category: form.category,
        amount: Number(form.amount),
        description: form.description,
        department: form.department || undefined,
        supplier: form.supplier || undefined,
      };
      if (form.id) {
        await api.expenses.update(form.id, body);
        flash(t('expenses.updated'));
      } else {
        await api.expenses.create(body);
        flash(t('expenses.created'));
      }
      setForm(null);
      reloadAll();
    } catch (caught) {
      fail(caught);
    } finally {
      setBusy(false);
    }
  }

  async function remove(row: Expense) {
    if (!window.confirm(t('expenses.deleteConfirm'))) return;
    try {
      await api.expenses.remove(row.id);
      flash(t('expenses.deleted'));
      reloadAll();
    } catch (caught) {
      fail(caught);
    }
  }

  function edit(row: Expense) {
    setForm({
      id: row.id,
      date: row.date.slice(0, 10),
      category: row.category,
      amount: String(row.amount),
      description: row.description,
      department: row.department?.id ?? '',
      supplier: row.supplier?.id ?? '',
    });
  }

  const topCategory = (summary.data?.rows ?? []).reduce(
    (best, row) => (row.amount > best.amount ? row : best),
    { category: 'other' as ExpenseCategory, count: 0, amount: 0 },
  );

  return (
    <>
      <PageHeader
        title={t('expenses.title')}
        subtitle={t('expenses.subtitle')}
        action={
          <Button
            onClick={() =>
              setForm({
                date: dayKey(),
                category: 'supplies',
                amount: '',
                description: '',
                department: '',
                supplier: '',
              })
            }
          >
            {t('expenses.new')}
          </Button>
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
        <Field label={t('common.from')}>
          <TextInput type="date" value={from} onChange={(event) => setFrom(event.target.value)} />
        </Field>
        <Field label={t('common.to')}>
          <TextInput type="date" value={to} onChange={(event) => setTo(event.target.value)} />
        </Field>
        <Field label={t('common.type')}>
          <Select value={category} onChange={(event) => setCategory(event.target.value)}>
            <option value="">{t('common.all')}</option>
            {categories.map((item) => (
              <option key={item} value={item}>
                {t(`expenses.categories.${item}`)}
              </option>
            ))}
          </Select>
        </Field>
      </div>

      <div className="mb-4 grid gap-4 sm:grid-cols-3">
        <StatCard
          label={t('expenses.total')}
          value={money(summary.data?.total ?? expenses.data?.sum ?? 0)}
          hint={t('expenses.totalHint')}
          icon={icon}
          tone="emerald"
        />
        <StatCard
          label={t('expenses.biggest')}
          value={money(topCategory.amount)}
          hint={t(`expenses.categories.${topCategory.category}`)}
          icon={icon}
          tone="amber"
        />
        <StatCard
          label={t('expenses.count')}
          value={num(summary.data?.rows.reduce((sum, row) => sum + row.count, 0) ?? 0)}
          hint={t('expenses.countHint')}
          icon={icon}
          tone="sky"
        />
      </div>

      <div className="card overflow-hidden">
        {expenses.loading ? (
          <Loading />
        ) : expenses.error ? (
          <div className="p-4">
            <ErrorBox message={t('error.generic')} onRetry={expenses.reload} />
          </div>
        ) : (expenses.data?.items.length ?? 0) > 0 ? (
          <Table
            head={[
              t('common.date'),
              t('common.type'),
              t('common.description'),
              t('common.department'),
              t('common.supplier'),
              t('common.value'),
              t('common.actions'),
            ]}
          >
            {(expenses.data?.items ?? []).map((row) => (
              <tr key={row.id} className="hover:bg-slate-50">
                <td className="td text-xs text-slate-500">{shortDate(row.date)}</td>
                <td className="td">
                  <Badge tone="violet">{t(`expenses.categories.${row.category}`)}</Badge>
                </td>
                <td className="td">{row.description}</td>
                <td className="td text-xs text-slate-500">{row.department?.name ?? '—'}</td>
                <td className="td text-xs text-slate-500">{row.supplier?.name ?? '—'}</td>
                <td className="td font-medium" dir="ltr">
                  {money(row.amount)}
                </td>
                <td className="td">
                  <div className="flex gap-2">
                    <button
                      type="button"
                      className="text-xs font-medium text-emerald-700 hover:underline"
                      onClick={() => edit(row)}
                    >
                      {t('common.edit')}
                    </button>
                    <button
                      type="button"
                      className="text-xs font-medium text-rose-600 hover:underline"
                      onClick={() => void remove(row)}
                    >
                      {t('common.delete')}
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </Table>
        ) : (
          <Empty>{t('expenses.empty')}</Empty>
        )}
      </div>

      {form ? (
        <Modal
          title={form.id ? t('expenses.edit') : t('expenses.new')}
          onClose={() => setForm(null)}
          footer={
            <>
              <Button variant="ghost" onClick={() => setForm(null)}>
                {t('common.cancel')}
              </Button>
              <Button form="expense-form" type="submit" disabled={busy}>
                {busy ? t('common.saving') : t('common.save')}
              </Button>
            </>
          }
        >
          <form id="expense-form" onSubmit={submit} className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label={t('common.date')}>
                <TextInput
                  type="date"
                  required
                  value={form.date}
                  onChange={(event) => setForm({ ...form, date: event.target.value })}
                />
              </Field>
              <Field label={t('common.type')}>
                <Select
                  value={form.category}
                  onChange={(event) =>
                    setForm({ ...form, category: event.target.value as ExpenseCategory })
                  }
                >
                  {categories.map((item) => (
                    <option key={item} value={item}>
                      {t(`expenses.categories.${item}`)}
                    </option>
                  ))}
                </Select>
              </Field>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label={t('expenses.amount')}>
                <TextInput
                  type="number"
                  min={0}
                  step="0.01"
                  required
                  value={form.amount}
                  onChange={(event) => setForm({ ...form, amount: event.target.value })}
                />
              </Field>
              <Field label={t('common.department')}>
                <Select
                  value={form.department}
                  onChange={(event) => setForm({ ...form, department: event.target.value })}
                >
                  <option value="">{t('expenses.noDepartment')}</option>
                  {departmentOptions.map((row) => (
                    <option key={row.id} value={row.id}>
                      {row.name}
                    </option>
                  ))}
                </Select>
              </Field>
            </div>
            <Field label={t('common.description')}>
              <TextArea
                rows={2}
                required
                value={form.description}
                onChange={(event) => setForm({ ...form, description: event.target.value })}
              />
            </Field>
            <Field label={t('common.supplier')} hint={t('expenses.supplierHint')}
            >
              <Select
                value={form.supplier}
                onChange={(event) => setForm({ ...form, supplier: event.target.value })}
              >
                <option value="">{t('expenses.noSupplier')}</option>
                {supplierOptions.map((row) => (
                  <option key={row.id} value={row.id}>
                    {row.name}
                  </option>
                ))}
              </Select>
            </Field>
          </form>
        </Modal>
      ) : null}
    </>
  );
}
