import { apiRequest } from '../../api/client.js';

export const DEFAULT_ACTIVITY_LIMIT = 10;

/**
 * Fetches paginated task activity events from the versioned `/api/v1` endpoint.
 */
export async function fetchTaskActivity(taskId, { page = 1, limit = DEFAULT_ACTIVITY_LIMIT, signal, token, fetchImpl } = {}) {
  if (typeof taskId !== 'string' || !taskId.trim()) {
    throw new Error('taskId is required to fetch task activity');
  }

  const payload = await apiRequest(`/tasks/${encodeURIComponent(taskId.trim())}/activity`, {
    method: 'GET',
    query: { page, limit },
    signal,
    token,
    fetchImpl
  });

  const data = payload?.data || {};
  const items = Array.isArray(data.items) ? data.items : [];
  const pagination = data.pagination || {
    page,
    limit,
    total: items.length,
    totalPages: items.length > 0 ? 1 : 0,
    hasNextPage: false,
    hasPrevPage: page > 1
  };

  return { items, pagination };
}
