import { useState, type FormEvent } from 'react';
import { PageHeader } from '../components/Layout';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { Field, Select, TextInput } from '../components/ui/Field';
import { Modal } from '../components/ui/Modal';
import { Empty, ErrorBox, Loading } from '../components/ui/States';
import { Table } from '../components/ui/Table';
import { api, ApiError } from '../lib/api';
import { useI18n, type TranslationKey } from '../lib/i18n';
import { useAsync } from '../lib/useAsync';
import type { Permission, Role, User } from '../lib/types';

const roles: Role[] = ['admin', 'manager', 'hr', 'accountant', 'warehouse', 'cashier'];

const allPermissions: Permission[] = [
  'stock.adjust',
  'stock.transfer',
  'stock.count',
  'stock.writeoff',
  'purchase.manage',
  'custody.manage',
  'finance.expenses',
  'finance.reports',
  'people.manage',
  'user.manage',
];

export function Users() {
  const { t, date } = useI18n();
  const [role, setRole] = useState('');
  const [search, setSearch] = useState('');
  const [open, setOpen] = useState(false);
  const [resetting, setResetting] = useState<User | null>(null);
  const [editingPerms, setEditingPerms] = useState<{ user: User; values: Permission[] } | null>(
    null,
  );
  const [notice, setNotice] = useState<string | null>(null);
  const [problem, setProblem] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const [form, setForm] = useState({ name: '', email: '', password: '', role: 'cashier' as Role });
  const [newPassword, setNewPassword] = useState('');

  const users = useAsync(() => api.users.list({ role, search, limit: 50 }), [role, search]);

  async function create(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    setProblem(null);
    try {
      await api.users.create(form);
      setNotice(t('users.created'));
      setOpen(false);
      setForm({ name: '', email: '', password: '', role: 'cashier' });
      users.reload();
    } catch (caught) {
      setProblem(caught instanceof ApiError ? caught.message : t('error.generic'));
    } finally {
      setBusy(false);
    }
  }

  async function toggleActive(user: User) {
    setProblem(null);
    try {
      await api.users.update(user.id, { active: !user.active });
      setNotice(t('users.updated'));
      users.reload();
    } catch (caught) {
      setProblem(caught instanceof ApiError ? caught.message : t('error.generic'));
    }
  }

  async function changeRole(user: User, nextRole: Role) {
    setProblem(null);
    try {
      await api.users.update(user.id, { role: nextRole });
      setNotice(t('users.updated'));
      users.reload();
    } catch (caught) {
      setProblem(caught instanceof ApiError ? caught.message : t('error.generic'));
    }
  }

  async function savePermissions(event: FormEvent) {
    event.preventDefault();
    if (!editingPerms) return;
    setBusy(true);
    setProblem(null);
    try {
      await api.users.update(editingPerms.user.id, { permissions: editingPerms.values });
      setNotice(t('users.permissionsSaved'));
      setEditingPerms(null);
      users.reload();
    } catch (caught) {
      setProblem(caught instanceof ApiError ? caught.message : t('error.generic'));
    } finally {
      setBusy(false);
    }
  }

  async function resetPassword(event: FormEvent) {
    event.preventDefault();
    if (!resetting) return;
    setBusy(true);
    setProblem(null);
    try {
      await api.users.resetPassword(resetting.id, newPassword);
      setNotice(t('users.updated'));
      setResetting(null);
      setNewPassword('');
    } catch (caught) {
      setProblem(caught instanceof ApiError ? caught.message : t('error.generic'));
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <PageHeader
        title={t('users.title')}
        subtitle={t('users.subtitle')}
        action={<Button onClick={() => setOpen(true)}>{t('users.new')}</Button>}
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
          <Field label={t('common.role')}>
            <Select value={role} onChange={(event) => setRole(event.target.value)}>
              <option value="">{t('users.allRoles')}</option>
              {roles.map((item) => (
                <option key={item} value={item}>
                  {t(`roles.${item}` as TranslationKey)}
                </option>
              ))}
            </Select>
          </Field>
        </div>
        <p className="ms-auto max-w-md pb-2 text-xs text-slate-500">{t('users.roleHint')}</p>
      </div>

      <div className="card overflow-hidden">
        {users.loading ? (
          <Loading />
        ) : users.error ? (
          <div className="p-4">
            <ErrorBox
              message={users.error === 'network' ? t('error.network') : t('error.generic')}
              onRetry={users.reload}
            />
          </div>
        ) : users.data && users.data.items.length > 0 ? (
          <Table
            head={[t('common.name'), t('common.email'), t('common.role'), t('common.status'), t('common.actions')]}
          >
            {users.data.items.map((user) => (
              <tr key={user.id} className="hover:bg-slate-50">
                <td className="td">
                  <p className="font-medium text-slate-800">{user.name}</p>
                  {user.createdAt ? (
                    <p className="text-xs text-slate-400">{date(user.createdAt)}</p>
                  ) : null}
                </td>
                <td className="td text-xs text-slate-500">{user.email}</td>
                <td className="td">
                  <select
                    className="rounded-lg border border-slate-200 bg-white px-2 py-1 text-xs"
                    value={user.role}
                    onChange={(event) => void changeRole(user, event.target.value as Role)}
                  >
                    {roles.map((item) => (
                      <option key={item} value={item}>
                        {t(`roles.${item}` as TranslationKey)}
                      </option>
                    ))}
                  </select>
                </td>
                <td className="td">
                  <Badge tone={user.active === false ? 'rose' : 'emerald'}>
                    {user.active === false ? t('common.inactive') : t('common.active')}
                  </Badge>
                </td>
                <td className="td">
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      className="text-xs font-medium text-emerald-700 hover:underline"
                      onClick={() => {
                        setResetting(user);
                        setNewPassword('');
                      }}
                    >
                      {t('users.resetPassword')}
                    </button>
                    <button
                      type="button"
                      className="text-xs font-medium text-sky-700 hover:underline"
                      onClick={() =>
                        setEditingPerms({ user, values: (user.permissions ?? []) as Permission[] })
                      }
                    >
                      {t('users.permissions')}
                    </button>
                    <button
                      type="button"
                      className="text-xs font-medium text-slate-600 hover:underline"
                      onClick={() => void toggleActive(user)}
                    >
                      {user.active === false ? t('users.activate') : t('users.deactivate')}
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </Table>
        ) : (
          <Empty>{t('users.empty')}</Empty>
        )}
      </div>

      {open ? (
        <Modal
          title={t('users.new')}
          onClose={() => setOpen(false)}
          footer={
            <>
              <Button variant="ghost" onClick={() => setOpen(false)}>
                {t('common.cancel')}
              </Button>
              <Button form="user-form" type="submit" disabled={busy}>
                {busy ? t('common.saving') : t('common.create')}
              </Button>
            </>
          }
        >
          <form id="user-form" onSubmit={create} className="space-y-4">
            <Field label={t('common.name')}>
              <TextInput
                required
                value={form.name}
                onChange={(event) => setForm({ ...form, name: event.target.value })}
              />
            </Field>
            <Field label={t('common.email')}>
              <TextInput
                type="email"
                required
                value={form.email}
                onChange={(event) => setForm({ ...form, email: event.target.value })}
              />
            </Field>
            <Field label={t('common.password')}>
              <TextInput
                type="password"
                required
                minLength={8}
                value={form.password}
                onChange={(event) => setForm({ ...form, password: event.target.value })}
              />
            </Field>
            <Field label={t('common.role')}>
              <Select
                value={form.role}
                onChange={(event) => setForm({ ...form, role: event.target.value as Role })}
              >
                {roles.map((item) => (
                  <option key={item} value={item}>
                    {t(`roles.${item}` as TranslationKey)}
                  </option>
                ))}
              </Select>
            </Field>
          </form>
        </Modal>
      ) : null}

      {resetting ? (
        <Modal
          title={t('users.resetPassword')}
          onClose={() => setResetting(null)}
          footer={
            <>
              <Button variant="ghost" onClick={() => setResetting(null)}>
                {t('common.cancel')}
              </Button>
              <Button form="reset-form" type="submit" disabled={busy}>
                {busy ? t('common.saving') : t('common.save')}
              </Button>
            </>
          }
        >
          <form id="reset-form" onSubmit={resetPassword} className="space-y-4">
            <p className="text-sm text-slate-600">{t('users.resetHint')}</p>
            <Field label={t('common.newPassword')}>
              <TextInput
                type="password"
                required
                minLength={8}
                value={newPassword}
                onChange={(event) => setNewPassword(event.target.value)}
              />
            </Field>
          </form>
        </Modal>
      ) : null}
      {editingPerms ? (
        <Modal
          title={`${t('users.permissions')} · ${editingPerms.user.name}`}
          onClose={() => setEditingPerms(null)}
          footer={
            <>
              <Button variant="ghost" onClick={() => setEditingPerms(null)}>
                {t('common.cancel')}
              </Button>
              <Button form="perms-form" type="submit" disabled={busy}>
                {busy ? t('common.saving') : t('common.save')}
              </Button>
            </>
          }
        >
          <form id="perms-form" onSubmit={savePermissions} className="space-y-3">
            <p className="text-sm text-slate-600">{t('users.permissionsHint')}</p>
            <div className="grid gap-2 sm:grid-cols-2">
              {allPermissions.map((permission) => {
                const checked = editingPerms.values.includes(permission);
                return (
                  <label
                    key={permission}
                    className="flex items-start gap-2 rounded-xl border border-slate-200 px-3 py-2 text-sm"
                  >
                    <input
                      type="checkbox"
                      className="mt-0.5"
                      checked={checked}
                      onChange={() =>
                        setEditingPerms({
                          ...editingPerms,
                          values: checked
                            ? editingPerms.values.filter((item) => item !== permission)
                            : [...editingPerms.values, permission],
                        })
                      }
                    />
                    <span>
                      <span className="block font-medium text-slate-700">
                        {t(`perms.${permission}` as TranslationKey)}
                      </span>
                    </span>
                  </label>
                );
              })}
            </div>
          </form>
        </Modal>
      ) : null}
    </>
  );
}
