import React, { useState } from 'react';
import { HelpCircle, X, AlertTriangle, CheckCircle2, Info, AlertCircle } from 'lucide-react';
import type { ToastMessage } from '../../types';

/* ---------- Button ---------- */
interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'outline' | 'danger' | 'ghost' | 'success';
  size?: 'sm' | 'md' | 'lg';
  icon?: React.ReactNode;
}

export const Button: React.FC<ButtonProps> = ({
  variant = 'primary',
  size = 'md',
  icon,
  children,
  className = '',
  type = 'button',
  ...props
}) => {
  const sizeCls =
    size === 'sm'
      ? 'px-3 py-1.5 text-xs gap-1.5 rounded-lg'
      : size === 'lg'
        ? 'px-5 py-3 text-sm gap-2 rounded-xl'
        : 'px-4 py-2 text-sm gap-2 rounded-xl';

  const variantStyle: Record<string, string> = {
    primary:
      'bg-blue-600 hover:bg-blue-500 text-white border border-blue-500/40 shadow-sm shadow-blue-950/30',
    success:
      'bg-emerald-600 hover:bg-emerald-500 text-white border border-emerald-500/40 shadow-sm',
    secondary:
      'border border-[var(--border-strong)] bg-[var(--bg-surface-elevated)] hover:bg-[var(--bg-hover)] text-[var(--text-primary)]',
    outline:
      'border border-[var(--border-subtle)] bg-transparent hover:bg-[var(--bg-hover)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]',
    danger:
      'bg-rose-600/90 hover:bg-rose-500 text-white border border-rose-500/40',
    ghost:
      'bg-transparent hover:bg-[var(--bg-hover)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] border border-transparent',
  };

  return (
    <button
      type={type}
      className={`inline-flex items-center justify-center font-medium transition-all duration-150 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed active:scale-[0.99] whitespace-nowrap ${sizeCls} ${variantStyle[variant]} ${className}`}
      {...props}
    >
      {icon && <span className="shrink-0 flex items-center">{icon}</span>}
      {children}
    </button>
  );
};

/* ---------- Card ---------- */
export const Card: React.FC<{
  children: React.ReactNode;
  className?: string;
  padding?: string;
}> = ({ children, className = '', padding = 'p-5 sm:p-6' }) => (
  <div className={`surface-card rounded-2xl ${padding} ${className}`}>{children}</div>
);

/* ---------- Stat / KPI Card ---------- */
export const StatCard: React.FC<{
  label: string;
  value: string;
  sublabel?: string;
  icon: React.ReactNode;
  accent?: 'blue' | 'emerald' | 'amber' | 'rose' | 'slate';
  badge?: string;
}> = ({ label, value, sublabel, icon, accent = 'blue', badge }) => {
  const accentColors: Record<string, string> = {
    blue: 'bg-blue-500/15 text-blue-400 border-blue-500/25',
    emerald: 'bg-emerald-500/15 text-emerald-400 border-emerald-500/25',
    amber: 'bg-amber-500/15 text-amber-400 border-amber-500/25',
    rose: 'bg-rose-500/15 text-rose-400 border-rose-500/25',
    slate: 'bg-slate-500/15 text-slate-400 border-slate-500/25',
  };

  return (
    <div className="surface-card rounded-2xl p-5 flex flex-col justify-between gap-3 transition-transform duration-150 hover:-translate-y-0.5">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">
            {label}
          </p>
          <p className="mt-2 text-2xl font-bold tracking-tight text-[var(--text-primary)] font-mono-num truncate">
            {value}
          </p>
        </div>
        <div className={`w-10 h-10 rounded-xl border flex items-center justify-center shrink-0 ${accentColors[accent]}`}>
          {icon}
        </div>
      </div>
      {(sublabel || badge) && (
        <div className="flex items-center justify-between gap-2 pt-2 border-t border-[var(--border-subtle)] text-xs text-[var(--text-muted)]">
          <span className="truncate">{sublabel}</span>
          {badge && (
            <span className="px-2 py-0.5 rounded-full bg-[var(--accent-soft)] text-[var(--accent)] font-medium shrink-0">
              {badge}
            </span>
          )}
        </div>
      )}
    </div>
  );
};

/* ---------- Info Tooltip ---------- */
export const InfoTooltip: React.FC<{ text: string }> = ({ text }) => {
  const [open, setOpen] = useState(false);
  return (
    <span
      className="relative inline-flex items-center ml-1.5"
      onMouseEnter={() => setOpen(true)}
      onMouseLeave={() => setOpen(false)}
    >
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-label="Help information"
        className="text-[var(--text-muted)] hover:text-[var(--accent)] transition-colors cursor-pointer"
      >
        <HelpCircle className="w-3.5 h-3.5" />
      </button>
      {open && (
        <span className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 w-60 p-2.5 rounded-xl text-[11px] leading-relaxed font-normal normal-case tracking-normal bg-[#0b1426] text-slate-100 border border-slate-700 shadow-xl z-50 pointer-events-none">
          {text}
        </span>
      )}
    </span>
  );
};

/* ---------- Labeled Number/Text Input ---------- */
interface FieldLabelProps {
  label: string;
  htmlFor?: string;
  tooltip?: string;
  error?: string;
  hint?: string;
  children: React.ReactNode;
}

export const FormField: React.FC<FieldLabelProps> = ({
  label,
  htmlFor,
  tooltip,
  error,
  hint,
  children,
}) => (
  <div className="flex flex-col gap-1.5">
    <label
      htmlFor={htmlFor}
      className="flex items-center text-xs font-semibold text-[var(--text-secondary)]"
    >
      {label}
      {tooltip && <InfoTooltip text={tooltip} />}
    </label>
    {children}
    {error ? (
      <p className="text-[11px] text-rose-400 font-medium">{error}</p>
    ) : hint ? (
      <p className="text-[11px] text-[var(--text-muted)]">{hint}</p>
    ) : null}
  </div>
);

/* ---------- Badge ---------- */
export const Badge: React.FC<{
  children: React.ReactNode;
  variant?: 'blue' | 'emerald' | 'amber' | 'rose' | 'slate';
}> = ({ children, variant = 'blue' }) => {
  const map: Record<string, string> = {
    blue: 'bg-blue-500/15 text-blue-400 border-blue-500/25',
    emerald: 'bg-emerald-500/15 text-emerald-400 border-emerald-500/25',
    amber: 'bg-amber-500/15 text-amber-400 border-amber-500/25',
    rose: 'bg-rose-500/15 text-rose-400 border-rose-500/25',
    slate: 'bg-slate-500/15 text-slate-300 border-slate-500/25',
  };
  return (
    <span className={`inline-flex items-center px-2 py-0.5 rounded-md text-[11px] font-semibold border ${map[variant]}`}>
      {children}
    </span>
  );
};

/* ---------- Empty State ---------- */
export const EmptyState: React.FC<{
  icon: React.ReactNode;
  title: string;
  description: string;
  action?: React.ReactNode;
}> = ({ icon, title, description, action }) => (
  <div className="flex flex-col items-center justify-center text-center py-12 px-6 border border-dashed border-[var(--border-strong)] rounded-2xl bg-[var(--bg-surface-elevated)]/40">
    <div className="w-12 h-12 rounded-2xl bg-[var(--accent-soft)] text-[var(--accent)] flex items-center justify-center mb-3">
      {icon}
    </div>
    <h4 className="text-sm font-semibold text-[var(--text-primary)]">{title}</h4>
    <p className="text-xs text-[var(--text-muted)] max-w-sm mt-1.5 leading-relaxed">
      {description}
    </p>
    {action && <div className="mt-4">{action}</div>}
  </div>
);

/* ---------- Modal ---------- */
export const Modal: React.FC<{
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  children: React.ReactNode;
  maxWidth?: string;
  printClassName?: string;
}> = ({ open, onClose, title, subtitle, children, maxWidth = 'max-w-lg', printClassName = '' }) => {
  if (!open) return null;
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-sm animate-fade-in"
      role="dialog"
      aria-modal="true"
    >
      <div
        className={`surface-card w-full ${maxWidth} rounded-2xl overflow-hidden max-h-[92vh] flex flex-col ${printClassName}`}
      >
        <div className="no-print flex items-start justify-between gap-4 px-6 py-4 border-b border-[var(--border-subtle)] bg-[var(--bg-surface-elevated)]">
          <div>
            <h3 className="text-base font-bold text-[var(--text-primary)]">{title}</h3>
            {subtitle && (
              <p className="text-xs text-[var(--text-muted)] mt-0.5">{subtitle}</p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="p-1.5 rounded-lg text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
        <div className="p-6 overflow-y-auto">{children}</div>
      </div>
    </div>
  );
};

/* ---------- Confirm Dialog ---------- */
export const ConfirmModal: React.FC<{
  open: boolean;
  title: string;
  description: string;
  confirmLabel?: string;
  danger?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}> = ({
  open,
  title,
  description,
  confirmLabel = 'Confirm',
  danger = true,
  onConfirm,
  onCancel,
}) => (
  <Modal open={open} onClose={onCancel} title={title} maxWidth="max-w-md">
    <div className="flex items-start gap-3">
      <div
        className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
          danger ? 'bg-rose-500/15 text-rose-400' : 'bg-amber-500/15 text-amber-400'
        }`}
      >
        <AlertTriangle className="w-5 h-5" />
      </div>
      <p className="text-sm text-[var(--text-secondary)] leading-relaxed">{description}</p>
    </div>
    <div className="flex items-center justify-end gap-2.5 mt-6">
      <Button variant="secondary" onClick={onCancel}>
        Cancel
      </Button>
      <Button variant={danger ? 'danger' : 'primary'} onClick={onConfirm}>
        {confirmLabel}
      </Button>
    </div>
  </Modal>
);

/* ---------- Toast Container ---------- */
export const ToastContainer: React.FC<{
  toasts: ToastMessage[];
  onDismiss: (id: string) => void;
}> = ({ toasts, onDismiss }) => {
  if (toasts.length === 0) return null;
  return (
    <div className="no-print fixed bottom-5 right-5 z-[60] flex flex-col gap-2.5 w-80 max-w-[calc(100vw-2rem)]">
      {toasts.map((t) => {
        const icon =
          t.type === 'success' ? (
            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
          ) : t.type === 'error' ? (
            <AlertCircle className="w-4 h-4 text-rose-400 shrink-0" />
          ) : t.type === 'warning' ? (
            <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0" />
          ) : (
            <Info className="w-4 h-4 text-blue-400 shrink-0" />
          );
        const border =
          t.type === 'success'
            ? 'border-emerald-500/40'
            : t.type === 'error'
              ? 'border-rose-500/40'
              : t.type === 'warning'
                ? 'border-amber-500/40'
                : 'border-blue-500/40';
        return (
          <div
            key={t.id}
            className={`surface-card border ${border} rounded-xl px-4 py-3 flex items-start gap-3 shadow-2xl animate-fade-in`}
          >
            <div className="mt-0.5">{icon}</div>
            <div className="flex-1 min-w-0">
              <p className="text-xs font-semibold text-[var(--text-primary)]">{t.title}</p>
              {t.description && (
                <p className="text-[11px] text-[var(--text-muted)] mt-0.5 leading-snug">
                  {t.description}
                </p>
              )}
            </div>
            <button
              type="button"
              onClick={() => onDismiss(t.id)}
              className="text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
              aria-label="Dismiss notification"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        );
      })}
    </div>
  );
};

/* ---------- Save Name Modal ---------- */
export const SaveDialog: React.FC<{
  open: boolean;
  defaultName: string;
  title?: string;
  onSave: (name: string, notes: string) => void;
  onClose: () => void;
}> = ({ open, defaultName, title = 'Save Calculation', onSave, onClose }) => {
  const [name, setName] = useState(defaultName);
  const [notes, setNotes] = useState('');

  React.useEffect(() => {
    if (open) {
      setName(defaultName);
      setNotes('');
    }
  }, [open, defaultName]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    onSave(name.trim(), notes.trim());
    onClose();
  };

  return (
    <Modal open={open} onClose={onClose} title={title} maxWidth="max-w-md">
      <form onSubmit={handleSubmit} className="space-y-4">
        <FormField label="Calculation Name" htmlFor="save-calc-name">
          <input
            id="save-calc-name"
            type="text"
            className="input-field"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="e.g., Q1 2027 Web Dev Rate"
            required
            autoFocus
          />
        </FormField>
        <FormField label="Notes (optional)" htmlFor="save-calc-notes">
          <textarea
            id="save-calc-notes"
            className="input-field min-h-[80px] resize-y"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Assumptions, client context, or reminders..."
          />
        </FormField>
        <div className="flex items-center justify-end gap-2 pt-2">
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" variant="primary">
            Save to History
          </Button>
        </div>
      </form>
    </Modal>
  );
};
