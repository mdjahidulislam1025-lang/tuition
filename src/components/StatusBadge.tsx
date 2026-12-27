import { STATUS_LABELS } from '../data/policies';
import type { Language } from '../types/tuition';

interface StatusBadgeProps {
  status: string;
  lang: Language;
}

export function StatusBadge({ status, lang }: StatusBadgeProps) {
  const meta = STATUS_LABELS[status] || {
    bn: status,
    en: status,
    tone: 'bg-slate-100 text-slate-700 border-slate-300',
  };

  return (
    <span
      className={`inline-flex items-center px-2.5 py-0.5 rounded-md border text-xs font-medium whitespace-nowrap ${meta.tone}`}
    >
      {lang === 'bn' ? meta.bn : meta.en}
    </span>
  );
}
