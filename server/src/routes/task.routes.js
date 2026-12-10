import { Router } from 'express';
import { z } from 'zod';
import { requireAuth } from '../middleware/require-auth.js';
import { validateRequest } from '../middleware/validate-request.js';
import { createDeleteTaskController } from '../controllers/task.controller.js';
import { createTaskAssignmentController } from '../controllers/task-assignment.controller.js';
import { taskAssignmentBodySchema } from '../schemas/task-assignment.schema.js';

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
    return res.status(400).json({
      success: false,
      message: 'Validation failed',
      errors: [{ field: 'headers.x-organization-id', message: 'Must be a valid organization UUID' }],
    });
  }

  req.organizationScopeId = parsed.data;
  return next();
}

/**
 * Router is mounted at both /tasks and /projects/:projectId/tasks.
 * Services verify the task's persisted project and organization before mutation.
 */
export function createTaskRouter(service) {
  const router = Router({ mergeParams: true });
  const deleteController = createDeleteTaskController(
    service?.deleteTask ? { deleteTask: (args) => service.deleteTask(args) } : undefined,
  );
  const assignmentController = createTaskAssignmentController(
    service?.assignTask ? { assignTask: (args) => service.assignTask(args) } : undefined,
  );

  router.patch(
    '/:taskId/assignee',
    requireAuth,
    validateRequest({ params: paramsSchema, body: taskAssignmentBodySchema }),
    assignmentController,
  );

  router.delete(
    '/:taskId',
    requireAuth,
    validateRequest({ params: paramsSchema, query: querySchema }),
    validateOrganizationHeader,
    deleteController,
  );

  return router;
}

export default createTaskRouter();
