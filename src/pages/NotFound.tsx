import { Link } from 'react-router-dom';
import { useI18n } from '../lib/i18n';

export function NotFound() {
  const { t } = useI18n();
  return (
    <div className="card card-pad mx-auto max-w-lg text-center">
      <h1 className="text-lg font-semibold text-slate-900">{t('error.notFound')}</h1>
      <p className="mt-2 text-sm text-slate-500">{t('error.notFoundBody')}</p>
      <Link to="/" className="btn-primary mt-5 inline-flex">
        {t('error.goHome')}
      </Link>
    </div>
  );
}
