import { Router } from 'express';
import { z } from 'zod';
import { requireAuth } from '../middleware/require-auth.js';
import { validateRequest } from '../middleware/validate-request.js';
import { createDeleteTaskController } from '../controllers/task.controller.js';
import { sendError } from '../utils/api-response.js';

const uuid = z.string().uuid();
const paramsSchema = z.object({
  taskId: uuid,
  projectId: uuid.optional(),
});
const querySchema = z.object({
  organizationId: uuid.optional(),
});

function validateOrganizationHeader(req, res, next) {
  const organizationId = req.get('x-organization-id');
  if (!organizationId) return next();

  const parsed = uuid.safeParse(organizationId);
  if (!parsed.success) {
    return sendError(res, {
      statusCode: 400,
      message: 'Validation failed',
      requestId: req?.id || res?.locals?.requestId || null,
      errors: [{ field: 'headers.x-organization-id', message: 'Must be a valid organization UUID' }],
    });
  }

  req.organizationScopeId = parsed.data;
  return next();
}

/**
 * Router is mounted at both /tasks and /projects/:projectId/tasks.
 * The projectId route parameter, when present, is checked against the task's
 * persisted project by the service before authorization or mutation.
 */
export function createTaskRouter(service, { auth = requireAuth } = {}) {
  const router = Router({ mergeParams: true });
  const controller = createDeleteTaskController(
    service ? { deleteTask: (args) => service.deleteTask(args) } : undefined,
  );

  router.delete(
    '/:taskId',
    auth,
    validateRequest({ params: paramsSchema, query: querySchema }),
    validateOrganizationHeader,
    controller,
  );

  return router;
}

export default createTaskRouter();
