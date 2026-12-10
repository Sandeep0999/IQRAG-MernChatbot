import { getDocumentStatusMeta } from '../utils/formatters';

const toneClasses = {
  success:
    'bg-[var(--color-success-bg)] text-[var(--color-success)] border-[var(--color-success-border)]',
  warning:
    'bg-[var(--color-warning-bg)] text-[var(--color-warning)] border-[var(--color-warning-border)]',
  danger:
    'bg-[var(--color-danger-bg)] text-[var(--color-danger)] border-[var(--color-danger-border)]',
  neutral: 'bg-bg-secondary text-text-secondary border-border',
};

export function StatusBadge({ status }) {
  const { label, tone } = getDocumentStatusMeta(status);

  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[12px] font-medium border ${
        toneClasses[tone] || toneClasses.neutral
      }`}
    >
      <span
        className={`h-1.5 w-1.5 rounded-full bg-current ${
          status === 'processing' ? 'animate-pulse' : ''
        }`}
        aria-hidden="true"
      />
      {label}
    </span>
  );
}
