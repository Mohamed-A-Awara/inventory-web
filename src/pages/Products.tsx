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
import { useI18n, type TranslationKey } from '../lib/i18n';
import { useAsync } from '../lib/useAsync';
import type { Product, Unit } from '../lib/types';

const units: Unit[] = ['piece', 'box', 'kg', 'liter', 'pack', 'meter'];

interface FormState {
  id?: string;
  sku: string;
  name: string;
  nameAr: string;
  category: string;
  supplier: string;
  unit: Unit;
  costPrice: string;
  salePrice: string;
  reorderLevel: string;
}

const blank: FormState = {
  sku: '',
  name: '',
  nameAr: '',
  category: '',
  supplier: '',
  unit: 'piece',
  costPrice: '0',
  salePrice: '0',
  reorderLevel: '0',
};

export function Products() {
  const { t, num, money } = useI18n();
  const { user } = useAuth();
  const canWrite = user?.role === 'admin' || user?.role === 'manager';
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('');
  const [form, setForm] = useState<FormState | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [problem, setProblem] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const products = useAsync(
    () => api.products.list({ search, category, limit: 50 }),
    [search, category],
  );
  const categories = useAsync(() => api.categories.list({ limit: 100 }), []);
  const suppliers = useAsync(() => api.suppliers.list({ limit: 100 }), []);

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (!form) return;
    setBusy(true);
    setProblem(null);
    try {
      const body = {
        sku: form.sku,
        name: form.name,
        nameAr: form.nameAr || undefined,
        category: form.category,
        supplier: form.supplier || null,
        unit: form.unit,
        costPrice: Number(form.costPrice),
        salePrice: Number(form.salePrice),
        reorderLevel: Number(form.reorderLevel),
      };
      if (form.id) {
        await api.products.update(form.id, body);
        setNotice(t('products.updated'));
      } else {
        await api.products.create(body);
        setNotice(t('products.created'));
      }
      setForm(null);
      products.reload();
    } catch (caught) {
      setProblem(caught instanceof ApiError ? caught.message : t('error.generic'));
    } finally {
      setBusy(false);
    }
  }

  async function remove(product: Product) {
    if (!window.confirm(t('products.deleteConfirm', { name: product.name }))) return;
    setProblem(null);
    try {
      await api.products.remove(product.id);
      setNotice(t('products.deleted'));
      products.reload();
    } catch (caught) {
      setProblem(caught instanceof ApiError ? caught.message : t('error.generic'));
    }
  }

  return (
    <>
      <PageHeader
        title={t('products.title')}
        subtitle={t('products.subtitle')}
        action={
          canWrite ? (
            <Button onClick={() => setForm({ ...blank })}>{t('products.new')}</Button>
          ) : undefined
        }
      />

      {notice ? (
        <div className="mb-4 rounded-xl bg-emerald-50 px-4 py-2 text-sm text-emerald-700">{notice}</div>
      ) : null}
      {problem ? <div className="mb-4"><ErrorBox message={problem} /></div> : null}

      <div className="card mb-4 flex flex-wrap items-end gap-3 p-4">
        <div className="min-w-[220px] flex-1">
          <Field label={t('common.search')}>
            <TextInput
              value={search}
              placeholder={t('common.searchPlaceholder')}
              onChange={(event) => setSearch(event.target.value)}
            />
          </Field>
        </div>
        <div className="min-w-[180px]">
          <Field label={t('products.category')}>
            <Select value={category} onChange={(event) => setCategory(event.target.value)}>
              <option value="">{t('products.allCategories')}</option>
              {(categories.data?.items ?? []).map((item) => (
                <option key={item.id} value={item.id}>
                  {item.name}
                </option>
              ))}
            </Select>
          </Field>
        </div>
      </div>

      <div className="card overflow-hidden">
        {products.loading ? (
          <Loading />
        ) : products.error ? (
          <div className="p-4">
            <ErrorBox
              message={products.error === 'network' ? t('error.network') : t('error.generic')}
              onRetry={products.reload}
            />
          </div>
        ) : products.data && products.data.items.length > 0 ? (
          <Table
            head={[
              t('common.name'),
              t('common.sku'),
              t('products.category'),
              t('products.costPrice'),
              t('products.salePrice'),
              t('products.totalQuantity'),
              t('common.status'),
              t('common.actions'),
            ]}
          >
            {products.data.items.map((product) => {
              const low = product.totalQuantity <= product.reorderLevel;
              return (
                <tr key={product.id} className="hover:bg-slate-50">
                  <td className="td">
                    <p className="font-medium text-slate-800">{product.name}</p>
                    {product.nameAr ? (
                      <p className="text-xs text-slate-500" dir="rtl">
                        {product.nameAr}
                      </p>
                    ) : null}
                  </td>
                  <td className="td font-mono text-xs text-slate-500">{product.sku}</td>
                  <td className="td">{product.category?.name ?? '—'}</td>
                  <td className="td">{money(product.costPrice)}</td>
                  <td className="td">{money(product.salePrice)}</td>
                  <td className="td">
                    <div className="flex items-center gap-2">
                      <span className="font-semibold text-slate-800">{num(product.totalQuantity)}</span>
                      {low ? <Badge tone="amber">{t('common.low')}</Badge> : null}
                    </div>
                  </td>
                  <td className="td">
                    <Badge tone={product.active ? 'emerald' : 'slate'}>
                      {product.active ? t('common.active') : t('common.inactive')}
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
                              id: product.id,
                              sku: product.sku,
                              name: product.name,
                              nameAr: product.nameAr,
                              category: product.category?.id ?? '',
                              supplier: product.supplier?.id ?? '',
                              unit: product.unit,
                              costPrice: String(product.costPrice),
                              salePrice: String(product.salePrice),
                              reorderLevel: String(product.reorderLevel),
                            })
                          }
                        >
                          {t('common.edit')}
                        </button>
                        {user?.role === 'admin' ? (
                          <button
                            type="button"
                            className="text-xs font-medium text-rose-600 hover:underline"
                            onClick={() => void remove(product)}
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
              );
            })}
          </Table>
        ) : (
          <Empty>{t('products.empty')}</Empty>
        )}
      </div>

      {products.data ? (
        <p className="mt-3 text-xs text-slate-500">
          {t('common.showing', { count: num(products.data.items.length), total: num(products.data.total) })}
        </p>
      ) : null}

      {form ? (
        <Modal
          title={form.id ? t('products.edit') : t('products.new')}
          onClose={() => setForm(null)}
          wide
          footer={
            <>
              <Button variant="ghost" onClick={() => setForm(null)}>
                {t('common.cancel')}
              </Button>
              <Button form="product-form" type="submit" disabled={busy}>
                {busy ? t('common.saving') : t('common.save')}
              </Button>
            </>
          }
        >
          <form id="product-form" onSubmit={submit} className="grid gap-4 sm:grid-cols-2">
            <Field label={t('common.name')}>
              <TextInput
                required
                value={form.name}
                onChange={(event) => setForm({ ...form, name: event.target.value })}
              />
            </Field>
            <Field label={t('products.nameAr')}>
              <TextInput
                dir="rtl"
                value={form.nameAr}
                onChange={(event) => setForm({ ...form, nameAr: event.target.value })}
              />
            </Field>
            <Field label={t('common.sku')}>
              <TextInput
                required
                value={form.sku}
                onChange={(event) => setForm({ ...form, sku: event.target.value })}
              />
            </Field>
            <Field label={t('common.unit')}>
              <Select
                value={form.unit}
                onChange={(event) => setForm({ ...form, unit: event.target.value as Unit })}
              >
                {units.map((unit) => (
                  <option key={unit} value={unit}>
                    {t(`units.${unit}` as TranslationKey)}
                  </option>
                ))}
              </Select>
            </Field>
            <Field label={t('products.category')}>
              <Select
                required
                value={form.category}
                onChange={(event) => setForm({ ...form, category: event.target.value })}
              >
                <option value="">—</option>
                {(categories.data?.items ?? []).map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.name}
                  </option>
                ))}
              </Select>
            </Field>
            <Field label={t('products.supplier')}>
              <Select
                value={form.supplier}
                onChange={(event) => setForm({ ...form, supplier: event.target.value })}
              >
                <option value="">—</option>
                {(suppliers.data?.items ?? []).map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.name}
                  </option>
                ))}
              </Select>
            </Field>
            <Field label={t('products.costPrice')}>
              <TextInput
                type="number"
                min="0"
                step="0.01"
                required
                value={form.costPrice}
                onChange={(event) => setForm({ ...form, costPrice: event.target.value })}
              />
            </Field>
            <Field label={t('products.salePrice')}>
              <TextInput
                type="number"
                min="0"
                step="0.01"
                required
                value={form.salePrice}
                onChange={(event) => setForm({ ...form, salePrice: event.target.value })}
              />
            </Field>
            <Field label={t('products.reorderLevel')}>
              <TextInput
                type="number"
                min="0"
                required
                value={form.reorderLevel}
                onChange={(event) => setForm({ ...form, reorderLevel: event.target.value })}
              />
            </Field>
          </form>
        </Modal>
      ) : null}
    </>
  );
}
