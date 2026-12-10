import { useState, type FormEvent } from 'react';
import { PageHeader } from '../components/Layout';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { Field, TextArea, TextInput } from '../components/ui/Field';
import { Modal } from '../components/ui/Modal';
import { Empty, ErrorBox, Loading } from '../components/ui/States';
import { Table } from '../components/ui/Table';
import { api, ApiError } from '../lib/api';
import { useAuth } from '../lib/auth';
import { useI18n } from '../lib/i18n';
import { useAsync } from '../lib/useAsync';
import type { Supplier } from '../lib/types';

interface FormState {
  id?: string;
  name: string;
  contactName: string;
  phone: string;
  email: string;
  address: string;
  notes: string;
  active: boolean;
}

const blank: FormState = {
  name: '',
  contactName: '',
  phone: '',
  email: '',
  address: '',
  notes: '',
  active: true,
};

export function Suppliers() {
  const { t } = useI18n();
  const { user } = useAuth();
  const canWrite = user?.role === 'admin' || user?.role === 'manager';
  const [search, setSearch] = useState('');
  const [form, setForm] = useState<FormState | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [problem, setProblem] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const suppliers = useAsync(() => api.suppliers.list({ search, limit: 50 }), [search]);

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (!form) return;
    setBusy(true);
    setProblem(null);
    try {
      const body = {
        name: form.name,
        contactName: form.contactName || undefined,
        phone: form.phone || undefined,
        email: form.email || undefined,
        address: form.address || undefined,
        notes: form.notes || undefined,
        active: form.active,
      };
      if (form.id) {
        await api.suppliers.update(form.id, body);
        setNotice(t('suppliers.updated'));
      } else {
        await api.suppliers.create(body);
        setNotice(t('suppliers.created'));
      }
      setForm(null);
      suppliers.reload();
    } catch (caught) {
      setProblem(caught instanceof ApiError ? caught.message : t('error.generic'));
    } finally {
      setBusy(false);
    }
  }

  async function remove(supplier: Supplier) {
    if (!window.confirm(t('products.deleteConfirm', { name: supplier.name }))) return;
    setProblem(null);
    try {
      await api.suppliers.remove(supplier.id);
      setNotice(t('suppliers.deleted'));
      suppliers.reload();
    } catch (caught) {
      setProblem(caught instanceof ApiError ? caught.message : t('error.generic'));
    }
  }

  return (
    <>
      <PageHeader
        title={t('suppliers.title')}
        subtitle={t('suppliers.subtitle')}
        action={canWrite ? <Button onClick={() => setForm({ ...blank })}>{t('suppliers.new')}</Button> : undefined}
      />

      {notice ? (
        <div className="mb-4 rounded-xl bg-emerald-50 px-4 py-2 text-sm text-emerald-700">{notice}</div>
      ) : null}
      {problem ? <div className="mb-4"><ErrorBox message={problem} /></div> : null}

      <div className="card mb-4 p-4">
        <Field label={t('common.search')}>
          <TextInput
            value={search}
            placeholder={t('common.searchPlaceholder')}
            onChange={(event) => setSearch(event.target.value)}
          />
        </Field>
      </div>

      <div className="card overflow-hidden">
        {suppliers.loading ? (
          <Loading />
        ) : suppliers.error ? (
          <div className="p-4">
            <ErrorBox
              message={suppliers.error === 'network' ? t('error.network') : t('error.generic')}
              onRetry={suppliers.reload}
            />
          </div>
        ) : suppliers.data && suppliers.data.items.length > 0 ? (
          <Table
            head={[
              t('common.name'),
              t('suppliers.contactName'),
              t('common.phone'),
              t('common.email'),
              t('common.status'),
              t('common.actions'),
            ]}
          >
            {suppliers.data.items.map((supplier) => (
              <tr key={supplier.id} className="hover:bg-slate-50">
                <td className="td font-medium text-slate-800">{supplier.name}</td>
                <td className="td">{supplier.contactName || '—'}</td>
                <td className="td">{supplier.phone || '—'}</td>
                <td className="td text-xs text-slate-500">{supplier.email || '—'}</td>
                <td className="td">
                  <Badge tone={supplier.active ? 'emerald' : 'slate'}>
                    {supplier.active ? t('common.active') : t('common.inactive')}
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
                            id: supplier.id,
                            name: supplier.name,
                            contactName: supplier.contactName,
                            phone: supplier.phone,
                            email: supplier.email,
                            address: supplier.address,
                            notes: supplier.notes,
                            active: supplier.active,
                          })
                        }
                      >
                        {t('common.edit')}
                      </button>
                      {user?.role === 'admin' ? (
                        <button
                          type="button"
                          className="text-xs font-medium text-rose-600 hover:underline"
                          onClick={() => void remove(supplier)}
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
          <Empty>{t('suppliers.empty')}</Empty>
        )}
      </div>

      {form ? (
        <Modal
          title={form.id ? t('common.edit') : t('suppliers.new')}
          onClose={() => setForm(null)}
          footer={
            <>
              <Button variant="ghost" onClick={() => setForm(null)}>
                {t('common.cancel')}
              </Button>
              <Button form="supplier-form" type="submit" disabled={busy}>
                {busy ? t('common.saving') : t('common.save')}
              </Button>
            </>
          }
        >
          <form id="supplier-form" onSubmit={submit} className="space-y-4">
            <Field label={t('common.name')}>
              <TextInput
                required
                value={form.name}
                onChange={(event) => setForm({ ...form, name: event.target.value })}
              />
            </Field>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label={t('suppliers.contactName')}>
                <TextInput
                  value={form.contactName}
                  onChange={(event) => setForm({ ...form, contactName: event.target.value })}
                />
              </Field>
              <Field label={t('common.phone')}>
                <TextInput
                  value={form.phone}
                  onChange={(event) => setForm({ ...form, phone: event.target.value })}
                />
              </Field>
            </div>
            <Field label={t('common.email')}>
              <TextInput
                type="email"
                value={form.email}
                onChange={(event) => setForm({ ...form, email: event.target.value })}
              />
            </Field>
            <Field label={t('common.address')}>
              <TextInput
                value={form.address}
                onChange={(event) => setForm({ ...form, address: event.target.value })}
              />
            </Field>
            <Field label={t('common.notes')}>
              <TextArea
                rows={2}
                value={form.notes}
                onChange={(event) => setForm({ ...form, notes: event.target.value })}
              />
            </Field>
            <label className="flex items-center gap-2 text-sm text-slate-600">
              <input
                type="checkbox"
                className="h-4 w-4 rounded border-slate-300 text-emerald-600"
                checked={form.active}
                onChange={(event) => setForm({ ...form, active: event.target.checked })}
              />
              {t('common.active')}
            </label>
          </form>
        </Modal>
      ) : null}
    </>
  );
}
