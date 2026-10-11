import { useTranslation } from 'react-i18next';
import { useEffect, useId, useRef, type ReactNode } from 'react';
import { Button } from './Button';
import { Icon } from './Icon';

interface DialogProps {
  open: boolean;
  onClose: () => void;
  title: string;
  description?: string;
  children: ReactNode;
  footer?: ReactNode;
  busy?: boolean;
}

export function Dialog({ open, onClose, title, description, children, footer, busy = false }: DialogProps) {
  const { t } = useTranslation();
  const ref = useRef<HTMLDialogElement>(null);
  const id = useId();
  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  return <dialog ref={ref} className="dialog" aria-labelledby={`${id}-title`}
    aria-describedby={description ? `${id}-description` : undefined}
    onCancel={event => { event.preventDefault(); if (!busy) onClose(); }}
    onClick={event => { if (!busy && event.target === event.currentTarget) onClose(); }}>
    <div className="dialog__content">
      <div className="dialog__header"><h2 id={`${id}-title`}>{title}</h2>
        <Button variant="ghost" size="sm" onClick={onClose} disabled={busy} aria-label={t("common.closeDialog")}><Icon name="close" /></Button>
      </div>
      {description && <p id={`${id}-description`} className="dialog__description">{description}</p>}
      {children}
      {footer && <div className="dialog__footer">{footer}</div>}
    </div>
  </dialog>;
}
