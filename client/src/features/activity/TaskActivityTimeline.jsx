import { useCallback, useEffect, useId, useRef, useState } from 'react';
import { DEFAULT_ACTIVITY_LIMIT, fetchTaskActivity } from './activityApi.js';
import {
  formatActivitySummary,
  formatActivityTimestamp,
  formatActorName,
  getActorInitials,
  mergeChronologicalEvents
} from './activityFormatters.js';

export default function TaskActivityTimeline({
  taskId,
  fetchActivity = fetchTaskActivity,
  initialLimit = DEFAULT_ACTIVITY_LIMIT,
  locale,
  title = 'Task Activity'
}) {
  const headingId = useId();
  const [events, setEvents] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const [error, setError] = useState(null);
  const [loadMoreError, setLoadMoreError] = useState(null);
  const isMountedRef = useRef(true);
  const isLoadingMoreRef = useRef(false);

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
    };
  }, []);

  const loadInitial = useCallback(
    async (signal) => {
      setIsLoading(true);
      setError(null);
      setLoadMoreError(null);

      try {
        const result = await fetchActivity(taskId, { page: 1, limit: initialLimit, signal });
        if (!isMountedRef.current || signal?.aborted) return;

        setEvents(mergeChronologicalEvents([], result.items));
        setPagination(result.pagination);
      } catch (err) {
        if (err?.name === 'AbortError' || signal?.aborted || !isMountedRef.current) return;
        setError(err?.message || 'Unable to load task activity.');
        setEvents([]);
        setPagination(null);
      } finally {
        if (isMountedRef.current && !signal?.aborted) {
          setIsLoading(false);
        }
      }
    },
    [fetchActivity, initialLimit, taskId]
  );

  useEffect(() => {
    const controller = new AbortController();
    loadInitial(controller.signal);
    return () => controller.abort();
  }, [loadInitial]);

  const handleLoadMore = async () => {
    if (isLoadingMoreRef.current || !pagination?.hasNextPage) return;

    const nextPage = (pagination.page || 1) + 1;
    isLoadingMoreRef.current = true;
    setIsLoadingMore(true);
    setLoadMoreError(null);

    try {
      const result = await fetchActivity(taskId, { page: nextPage, limit: initialLimit });
      if (!isMountedRef.current) return;

      setEvents((prev) => mergeChronologicalEvents(prev, result.items));
      setPagination(result.pagination);
    } catch (err) {
      if (!isMountedRef.current) return;
      setLoadMoreError(err?.message || 'Unable to load more activity.');
    } finally {
      isLoadingMoreRef.current = false;
      if (isMountedRef.current) {
        setIsLoadingMore(false);
      }
    }
  };

  const totalCount = pagination?.total ?? events.length;

  return (
    <section className="activity-panel" aria-labelledby={headingId} aria-busy={isLoading || isLoadingMore}>
      <header className="activity-header">
        <div>
          <h2 id={headingId} className="activity-title">{title}</h2>
          {!isLoading && !error && (
            <p className="activity-count">
              {totalCount === 1 ? '1 event' : `${totalCount} events`}
            </p>
          )}
        </div>
      </header>

      {isLoading && (
        <div className="activity-state" role="status" aria-live="polite">
          Loading task activity...
        </div>
      )}

      {!isLoading && error && (
        <div className="activity-state activity-error" role="alert">
          <p>{error}</p>
          <button type="button" className="activity-btn" onClick={() => loadInitial()}>
            Retry
          </button>
        </div>
      )}

      {!isLoading && !error && events.length === 0 && (
        <div className="activity-state" role="status">
          No activity yet for this task.
        </div>
      )}

      {!isLoading && !error && events.length > 0 && (
        <>
          <ol className="activity-list">
            {events.map((event) => {
              const actorName = formatActorName(event.actor);
              const initials = getActorInitials(actorName);
              const summary = formatActivitySummary(event);
              const timestamp = formatActivityTimestamp(event.createdAt, locale);

              return (
                <li key={event.id} className="activity-item">
                  <span className="activity-avatar" aria-hidden="true">
                    {initials}
                  </span>
                  <div className="activity-body">
                    <p className="activity-text">
                      <strong className="activity-actor">{actorName}</strong>{' '}
                      <span className="activity-summary">{summary}</span>
                    </p>
                    <time
                      className="activity-time"
                      dateTime={timestamp.iso || undefined}
                      aria-label={timestamp.ariaLabel}
                      title={timestamp.ariaLabel}
                    >
                      {timestamp.display}
                    </time>
                  </div>
                </li>
              );
            })}
          </ol>

          {loadMoreError && (
            <div className="activity-inline-error" role="alert">
              <span>{loadMoreError}</span>
              <button type="button" className="activity-btn" onClick={handleLoadMore}>
                Retry
              </button>
            </div>
          )}

          {pagination?.hasNextPage && (
            <div className="activity-footer">
              <button
                type="button"
                className="activity-btn"
                onClick={handleLoadMore}
                disabled={isLoadingMore}
              >
                {isLoadingMore ? 'Loading more...' : 'Load more'}
              </button>
            </div>
          )}
        </>
      )}
    </section>
  );
}
