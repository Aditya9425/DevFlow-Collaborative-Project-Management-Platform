# Task Activity Timeline Panel

The `TaskActivityTimeline` component (`client/src/features/activity/TaskActivityTimeline.jsx`) displays task history events in chronological order with pagination, accessible localized timestamps, and safe actor/metadata rendering.

## Features
- **Versioned API integration**: Uses `client/src/api/client.js` (`VITE_API_BASE_URL` or `/api/v1` by default; never hardcodes `localhost`).
- **Chronological ordering & pagination**: Supports incremental loading via **Load more** using DevFlow's `items` + `pagination` (`page`, `limit`, `total`, `totalPages`, `hasNextPage`, `hasPrevPage`) contract.
- **Safe rendering**:
  - Deleted (`isDeleted: true`) or deactivated (`isActive: false` / `deactivatedAt`) actors render as `Former user` or `Deactivated user`.
  - Only safe, human-readable summaries are rendered for `TASK_CREATED`, `TASK_UPDATED`, `TASK_ASSIGNED`, `TASK_UNASSIGNED`, `COMMENT_ADDED`, and `STATUS_CHANGED`—internal IDs and raw metadata are never exposed.
- **Accessible & responsive states**: Includes loading (`role="status"`), empty, error (`role="alert"` with **Retry**), localized `<time>` elements with `aria-label`, visible focus rings, and mobile-friendly layout.

## Usage

```jsx
import TaskActivityTimeline from './features/activity/TaskActivityTimeline.jsx';

<TaskActivityTimeline taskId={taskId} initialLimit={10} />
```

## Expected API Contract

`GET /api/v1/tasks/:taskId/activity?page=1&limit=10`

```json
{
  "success": true,
  "message": "Activity fetched",
  "data": {
    "items": [
      {
        "id": "evt-1",
        "action": "STATUS_CHANGED",
        "createdAt": "2026-12-10T10:00:00.000Z",
        "actor": { "name": "Grace Hopper", "isActive": true },
        "metadata": { "fromStatus": "TODO", "toStatus": "IN_PROGRESS" }
      }
    ],
    "pagination": {
      "page": 1,
      "limit": 10,
      "total": 1,
      "totalPages": 1,
      "hasNextPage": false,
      "hasPrevPage": false
    }
  }
}
```

## Preview & Testing
- Preview route with sample data (useful before backend endpoint `#65` is merged): `/tasks/demo-task/activity?demo=1`
- Run client unit/component tests: `npm run test -w client`
- Build client bundle: `npm run build -w client`
