import { useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../lib/auth';
import { useI18n } from '../lib/i18n';
import { LanguageSwitch } from '../components/LanguageSwitch';

export function Login() {
  const { t } = useI18n();
  const { signIn, error } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);

  async function submit(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    try {
      await signIn(email, password);
      navigate('/', { replace: true });
    } catch {
      /* the message is already in the auth context */
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="grid min-h-screen lg:grid-cols-2">
      <div className="hidden flex-col justify-between bg-ink-900 p-10 text-slate-300 lg:flex">
        <div className="flex items-center gap-3">
          <span className="grid h-11 w-11 place-items-center rounded-xl bg-emerald-500 text-lg font-bold text-ink-900">
            M
          </span>
          <div>
            <p className="font-semibold text-white">{t('app.name')}</p>
            <p className="text-xs text-slate-400">{t('app.tagline')}</p>
          </div>
        </div>

        <div className="max-w-md">
          <h2 className="text-3xl font-bold leading-snug text-white">
            {t('auth.subtitle')}
          </h2>
          <ul className="mt-8 space-y-3 text-sm">
            {[t('nav.products'), t('nav.stock'), t('nav.movements'), t('nav.purchaseOrders'), t('nav.reports')].map(
              (item) => (
                <li key={item} className="flex items-center gap-3">
                  <span className="grid h-6 w-6 place-items-center rounded-full bg-emerald-500/20 text-emerald-300">
                    ✓
                  </span>
                  {item}
                </li>
              ),
            )}
          </ul>
        </div>

        <p className="text-xs text-slate-500">MongoDB · Express · React · Node · TypeScript</p>
      </div>

      <div className="flex flex-col items-center justify-center bg-slate-50 p-6">
        <div className="w-full max-w-sm">
          <div className="mb-6 flex items-center justify-between">
            <div className="flex items-center gap-2 lg:hidden">
              <span className="grid h-9 w-9 place-items-center rounded-lg bg-emerald-500 text-sm font-bold text-ink-900">
                M
              </span>
              <span className="font-semibold text-slate-900">{t('app.name')}</span>
            </div>
            <div className="ms-auto">
              <LanguageSwitch />
            </div>
          </div>

          <h1 className="text-2xl font-bold text-slate-900">{t('auth.title')}</h1>
          <p className="mt-1 text-sm text-slate-500">{t('auth.footer')}</p>

          <form onSubmit={submit} className="mt-6 space-y-4">
            <label className="block">
              <span className="label">{t('auth.email')}</span>
              <input
                type="email"
                required
                autoComplete="username"
                className="input"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
              />
            </label>

            <label className="block">
              <span className="label">{t('auth.password')}</span>
              <input
                type="password"
                required
                autoComplete="current-password"
                className="input"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
              />
            </label>

            {error ? (
              <p className="rounded-xl bg-rose-50 px-3 py-2 text-sm text-rose-700">
                {error === 'network' ? t('error.network') : t('auth.failed')}
              </p>
            ) : null}

            <button type="submit" className="btn-primary w-full" disabled={busy}>
              {busy ? t('auth.submitting') : t('auth.submit')}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
