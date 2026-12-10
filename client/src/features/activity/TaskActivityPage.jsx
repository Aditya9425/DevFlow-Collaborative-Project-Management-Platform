import { Link, useParams, useSearchParams } from 'react-router-dom';
import TaskActivityTimeline from './TaskActivityTimeline.jsx';
import { fetchTaskActivity } from './activityApi.js';

const DEMO_EVENTS = [
  {
    id: 'evt-1',
    action: 'TASK_CREATED',
    createdAt: '2026-12-09T09:15:00.000Z',
    actor: { name: 'Ada Lovelace', isActive: true }
  },
  {
    id: 'evt-2',
    action: 'TASK_ASSIGNED',
    createdAt: '2026-12-09T10:30:00.000Z',
    actor: { name: 'Ada Lovelace', isActive: true },
    metadata: { assignee: { name: 'Grace Hopper', isActive: true } }
  },
  {
    id: 'evt-3',
    action: 'TASK_UPDATED',
    createdAt: '2026-12-09T12:00:00.000Z',
    actor: { name: 'Grace Hopper', isActive: true },
    metadata: { fields: ['priority', 'dueDate'] }
  },
  {
    id: 'evt-4',
    action: 'STATUS_CHANGED',
    createdAt: '2026-12-09T14:45:00.000Z',
    actor: { name: 'Grace Hopper', isActive: true },
    metadata: { fromStatus: 'TODO', toStatus: 'IN_PROGRESS' }
  },
  {
    id: 'evt-5',
    action: 'COMMENT_ADDED',
    createdAt: '2026-12-10T08:10:00.000Z',
    actor: { name: 'Former Teammate', isActive: false }
  }
];

async function fetchDemoActivity(_taskId, { page = 1, limit = 3 } = {}) {
  const start = (page - 1) * limit;
  const items = DEMO_EVENTS.slice(start, start + limit);
  const total = DEMO_EVENTS.length;
  const totalPages = Math.ceil(total / limit);

  return {
    items,
    pagination: {
      page,
      limit,
      total,
      totalPages,
      hasNextPage: page < totalPages,
      hasPrevPage: page > 1
    }
  };
}

export default function TaskActivityPage() {
  const { taskId = 'demo-task' } = useParams();
  const [searchParams] = useSearchParams();
  const isDemoMode = searchParams.get('demo') === '1';

  return (
    <main className="shell">
      <nav className="nav">
        <Link className="brand" to="/">◈ DevFlow</Link>
        <span className="nav-note">Task Activity</span>
      </nav>

      <div className="activity-page">
        <div className="activity-page-bar">
          <Link className="secondary" to="/">← Back to home</Link>
          {!isDemoMode && (
            <Link className="secondary" to={`/tasks/${encodeURIComponent(taskId)}/activity?demo=1`}>
              Preview sample timeline
            </Link>
          )}
        </div>

        <TaskActivityTimeline
          taskId={taskId}
          fetchActivity={isDemoMode ? fetchDemoActivity : fetchTaskActivity}
          initialLimit={isDemoMode ? 3 : 10}
        />
      </div>
    </main>
  );
}
