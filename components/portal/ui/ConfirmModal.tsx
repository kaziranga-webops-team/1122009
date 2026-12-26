'use client';

import React from 'react';
import { AlertTriangle, AlertCircle, Info } from 'lucide-react';
import { Button } from './Button';
import { Modal } from './Modal';
import { cn } from '@/lib/core/utils';

interface ConfirmModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: () => void;
  title: string;
  message: string;
  confirmText?: string;
  cancelText?: string;
  variant?: 'danger' | 'warning' | 'primary';
  isLoading?: boolean;
  /** Under the message: another way out. */
  children?: React.ReactNode;
}

const variantMeta = {
  danger: {
    Icon: AlertCircle,
    tone: 'bg-signal-danger/[0.08] text-signal-danger',
    button: 'danger' as const,
  },
  warning: {
    Icon: AlertTriangle,
    tone: 'bg-signal-warn/[0.1] text-signal-warn',
    button: 'primary' as const,
  },
  primary: {
    Icon: Info,
    tone: 'bg-brand/[0.08] text-brand',
    button: 'primary' as const,
  },
};

export const ConfirmModal: React.FC<ConfirmModalProps> = ({
  isOpen,
  onClose,
  onConfirm,
  title,
  message,
  confirmText = 'Confirm',
  cancelText = 'Cancel',
  variant = 'danger',
  isLoading = false,
  children,
}) => {
  const { Icon, tone, button } = variantMeta[variant];

  return (
    <Modal
      isOpen={isOpen}
      onClose={() => !isLoading && onClose()}
      title={title}
      maxWidth="md"
      footer={
        <>
          <Button variant="ghost" size="md" onClick={onClose} disabled={isLoading}>
            {cancelText}
          </Button>
          <Button variant={button} size="md" onClick={onConfirm} isLoading={isLoading}>
            {confirmText}
          </Button>
        </>
      }
    >
      <div className="flex items-start gap-4">
        <span
          // a rubber-stamp roundel: inked double ring, set a little askew
          className={cn(
            'grid place-items-center w-12 h-12 rounded-[10px] border-2 border-current shrink-0 -rotate-6',
            'shadow-[inset_0_0_0_2px_rgb(var(--surface-overlay)),inset_0_0_0_3px_currentColor]',
            tone
          )}
          aria-hidden
        >
          <Icon className="w-5 h-5" />
        </span>
        <p className="text-body text-ink-muted leading-relaxed pt-1.5">{message}</p>
      </div>
      {children}
    </Modal>
  );
};
