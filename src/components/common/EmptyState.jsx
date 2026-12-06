import { Pill } from 'lucide-react';

/**
 * EmptyState – reusable UI displayed when a list or view has no data.
 * It shows an icon, a title, a description, and an optional call‑to‑action button.
 *
 * Props:
 *   title: string – headline text
 *   description: string – supportive text
 *   actionLabel?: string – label for CTA button
 *   onAction?: () => void – callback when CTA is clicked
 */
export default function EmptyState({
  title,
  description,
  actionLabel,
  onAction,
}) {
  return (
    <div className="flex flex-col items-center justify-center gap-4 rounded-3xl border border-slate-200 bg-white px-6 py-10 text-center shadow-sm">
      <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-blue-50 text-blue-700">
        <Pill className="h-8 w-8" aria-hidden="true" />
      </div>
      <h2 className="text-xl font-black text-slate-900">{title}</h2>
      <p className="max-w-md text-sm font-medium leading-5 text-slate-600">{description}</p>
      {actionLabel && onAction && (
        <button
          type="button"
          onClick={onAction}
          className="mt-3 min-h-12 rounded-xl bg-primary px-5 py-3 text-base font-bold text-white hover:bg-primary-dark focus:outline-none focus:ring-4 focus:ring-primary-light"
        >
          {actionLabel}
        </button>
      )}
    </div>
  );
}
