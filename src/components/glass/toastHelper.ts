export type ToastVariant = 'success' | 'error' | 'info';

export const TOAST_WAKE_EVENT = 'aakashdas:toast-wake';

async function emit(variant: ToastVariant, message: string): Promise<void> {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent(TOAST_WAKE_EVENT));
  }
  const { toast } = await import('@/components/liquid-glass/glass-toast');
  if (variant === 'success') toast.success(message);
  else if (variant === 'error') toast.error(message);
  else toast.info(message);
}

export const showToast = {
  success: (message: string) => void emit('success', message),
  error: (message: string) => void emit('error', message),
  info: (message: string) => void emit('info', message),
};
