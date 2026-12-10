import { useState, type FormEvent } from 'react';
import { PageHeader } from '../components/Layout';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { Field, TextInput } from '../components/ui/Field';
import { Modal } from '../components/ui/Modal';
import { Empty, ErrorBox, Loading } from '../components/ui/States';
import { Table } from '../components/ui/Table';
import { api, ApiError } from '../lib/api';
import { useAuth } from '../lib/auth';
import { useI18n } from '../lib/i18n';
import { useAsync } from '../lib/useAsync';
import type { Warehouse } from '../lib/types';

interface FormState {
  id?: string;
  name: string;
  code: string;
  address: string;
  active: boolean;
}

const blank: FormState = { name: '', code: '', address: '', active: true };

export function Warehouses() {
  const { t } = useI18n();
  const { user } = useAuth();
  const canWrite = user?.role === 'admin' || user?.role === 'manager';
  const [form, setForm] = useState<FormState | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [problem, setProblem] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const warehouses = useAsync(() => api.warehouses.list({ limit: 50 }), []);

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (!form) return;
    setBusy(true);
    setProblem(null);
    try {
      const body = { name: form.name, code: form.code, address: form.address || undefined, active: form.active };
      if (form.id) {
        await api.warehouses.update(form.id, body);
        setNotice(t('warehouses.updated'));
      } else {
        await api.warehouses.create(body);
        setNotice(t('warehouses.created'));
      }
      setForm(null);
      warehouses.reload();
    } catch (caught) {
      setProblem(caught instanceof ApiError ? caught.message : t('error.generic'));
    } finally {
      setBusy(false);
    }
  }

  async function remove(warehouse: Warehouse) {
    if (!window.confirm(t('products.deleteConfirm', { name: warehouse.name }))) return;
    setProblem(null);
    try {
      await api.warehouses.remove(warehouse.id);
      setNotice(t('warehouses.deleted'));
      warehouses.reload();
    } catch (caught) {
      setProblem(caught instanceof ApiError ? caught.message : t('error.generic'));
    }
  }

  return (
    <>
      <PageHeader
        title={t('warehouses.title')}
        subtitle={t('warehouses.subtitle')}
        action={canWrite ? <Button onClick={() => setForm({ ...blank })}>{t('warehouses.new')}</Button> : undefined}
      />

      {notice ? (
        <div className="mb-4 rounded-xl bg-emerald-50 px-4 py-2 text-sm text-emerald-700">{notice}</div>
      ) : null}
      {problem ? <div className="mb-4"><ErrorBox message={problem} /></div> : null}

      <div className="card overflow-hidden">
        {warehouses.loading ? (
          <Loading />
        ) : warehouses.error ? (
          <div className="p-4">
            <ErrorBox
              message={warehouses.error === 'network' ? t('error.network') : t('error.generic')}
              onRetry={warehouses.reload}
            />
          </div>
        ) : warehouses.data && warehouses.data.items.length > 0 ? (
          <Table
            head={[t('common.name'), t('common.code'), t('common.address'), t('common.status'), t('common.actions')]}
          >
            {warehouses.data.items.map((warehouse) => (
              <tr key={warehouse.id} className="hover:bg-slate-50">
                <td className="td font-medium text-slate-800">{warehouse.name}</td>
                <td className="td font-mono text-xs text-slate-500">{warehouse.code}</td>
                <td className="td">{warehouse.address || '—'}</td>
                <td className="td">
                  <Badge tone={warehouse.active ? 'emerald' : 'slate'}>
                    {warehouse.active ? t('common.active') : t('common.inactive')}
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
                            id: warehouse.id,
                            name: warehouse.name,
                            code: warehouse.code,
                            address: warehouse.address,
                            active: warehouse.active,
                          })
                        }
                      >
                        {t('common.edit')}
                      </button>
                      {user?.role === 'admin' ? (
                        <button
                          type="button"
                          className="text-xs font-medium text-rose-600 hover:underline"
                          onClick={() => void remove(warehouse)}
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
          <Empty>{t('warehouses.empty')}</Empty>
        )}
      </div>

      {form ? (
        <Modal
          title={form.id ? t('common.edit') : t('warehouses.new')}
          onClose={() => setForm(null)}
          footer={
            <>
              <Button variant="ghost" onClick={() => setForm(null)}>
                {t('common.cancel')}
              </Button>
              <Button form="warehouse-form" type="submit" disabled={busy}>
                {busy ? t('common.saving') : t('common.save')}
              </Button>
            </>
          }
        >
          <form id="warehouse-form" onSubmit={submit} className="space-y-4">
            <Field label={t('common.name')}>
              <TextInput
                required
                value={form.name}
                onChange={(event) => setForm({ ...form, name: event.target.value })}
              />
            </Field>
            <Field label={t('common.code')}>
              <TextInput
                required
                value={form.code}
                onChange={(event) => setForm({ ...form, code: event.target.value })}
              />
            </Field>
            <Field label={t('common.address')}>
              <TextInput
                value={form.address}
                onChange={(event) => setForm({ ...form, address: event.target.value })}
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
