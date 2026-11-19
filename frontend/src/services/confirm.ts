export type ConfirmTone = 'danger' | 'warning' | 'default';

export interface ConfirmOptions {
  /** Heading shown in the dialog. */
  title: string;
  /** Supporting copy explaining what will happen. */
  description?: string;
  /** Label for the destructive/primary action. Defaults to "Delete". */
  confirmLabel?: string;
  /** Label for the dismiss action. Defaults to "Cancel". */
  cancelLabel?: string;
  /** Visual tone. Defaults to "danger". */
  tone?: ConfirmTone;
  /** Optional bullet list of consequences, e.g. ["3 tasks will be removed"]. */
  bullets?: string[];
  /** When set, the confirm button stays disabled until the user types this exact text. */
  requireText?: string;
}

export interface ConfirmRequest {
  id: number;
  options: ConfirmOptions;
}

let current: ConfirmRequest | null = null;
let nextId = 1;

const listeners = new Set<() => void>();
const resolvers = new Map<number, (confirmed: boolean) => void>();

function emit(): void {
  listeners.forEach((listener) => listener());
}

export function subscribeConfirm(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function getConfirmState(): ConfirmRequest | null {
  return current;
}

/**
 * Programmatic replacement for `window.confirm`, rendered by <ConfirmHost />.
 * Resolves `true` when the user accepts and `false` when they cancel, dismiss,
 * press Escape, or click the overlay.
 *
 * If a confirmation is already open the new request resolves `false` immediately —
 * the dialog is modal, so a caller can never accidentally proceed past an unseen prompt.
 */
export function confirmDialog(options: ConfirmOptions): Promise<boolean> {
  if (current) return Promise.resolve(false);

  const id = nextId++;
  return new Promise<boolean>((resolve) => {
    resolvers.set(id, resolve);
    current = { id, options };
    emit();
  });
}

export function resolveConfirm(confirmed: boolean): void {
  if (!current) return;

  const request = current;
  current = null;
  emit();

  const resolve = resolvers.get(request.id);
  resolvers.delete(request.id);
  resolve?.(confirmed);
}