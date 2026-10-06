import { API_BASE_URL, ApiError, apiGet } from './http';
import { toast } from './toast';

const BOARD_ORIGIN = API_BASE_URL.replace(/\/api\/v1\/?$/, '');
const QUEUE_BOARD_PATH = '/admin/queues';

let opening = false;

export async function openQueueBoard(): Promise<void> {
  if (opening) return;
  opening = true;
  // Open the tab synchronously inside the click gesture (popup blockers allow
  // it), then fill in the URL once the short-lived ticket has been minted.
  const win = window.open('about:blank', '_blank');
  try {
    const data = await apiGet<{ ticket?: string } | null>('/admin/queue-board/ticket');
    if (!data?.ticket) {
      throw new Error('No ticket returned');
    }
    const url = `${BOARD_ORIGIN}${QUEUE_BOARD_PATH}?ticket=${encodeURIComponent(data.ticket)}`;
    if (win) {
      win.location.href = url;
      win.focus();
    } else {
      window.open(url, '_blank');
    }
  } catch (err) {
    win?.close();
    // apiGet failures already surface the server's error toast
    if (!(err instanceof ApiError)) {
      toast.error('Unable to open the queue dashboard');
    }
  } finally {
    opening = false;
  }
}
