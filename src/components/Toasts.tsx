import { Icon } from './icons'

export interface ToastItem {
  id: number
  message: string
  actionLabel?: string
  onAction?: () => void
  onExpire?: () => void
}

interface ToastsProps {
  toasts: ToastItem[]
  onDismiss: (id: number) => void
  onAction: (toast: ToastItem) => void
}

export function Toasts({ toasts, onDismiss, onAction }: ToastsProps) {
  if (toasts.length === 0) return null
  return (
    <div className="toasts" aria-live="polite">
      {toasts.map((toast) => (
        <div key={toast.id} className="toast">
          <span>{toast.message}</span>
          {toast.actionLabel ? (
            <button type="button" className="toast-action" onClick={() => onAction(toast)}>
              {toast.actionLabel}
            </button>
          ) : null}
          <button
            type="button"
            className="icon-btn toast-close"
            aria-label="Dismiss notification"
            onClick={() => onDismiss(toast.id)}
          >
            <Icon name="close" size={12} />
          </button>
        </div>
      ))}
    </div>
  )
}
