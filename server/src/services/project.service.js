import { prisma as defaultPrisma } from '../config/database.js';
import { createHttpError } from '../utils/http-error.js';

function assertActor(userId) {
  if (typeof userId !== 'string' || userId.trim().length === 0) {
    throw createHttpError(401, 'UNAUTHENTICATED', 'Authentication required');
  }
}

export function projectAccessWhere(projectId, userId) {
  return {
    id: projectId,
    organization: {
      memberships: {
        some: { userId },
      },
    },
  };
}

function projectNotFound() {
  return createHttpError(404, 'PROJECT_NOT_FOUND', 'Project not found');
}

export function createProjectService(prisma = defaultPrisma) {
  async function createForUser(userId, { organizationId, name, description }) {
    assertActor(userId);
    const membership = await prisma.membership.findUnique({
      where: { userId_organizationId: { userId, organizationId } },
      select: { id: true },
    });
    if (!membership) throw createHttpError(403, 'FORBIDDEN', 'You do not have access to this organization');
    return prisma.project.create({
      data: { organizationId, name: name.trim(), description: description?.trim() || null },
      select: { id: true, organizationId: true, name: true, description: true, status: true, createdAt: true },
    });
  }

  async function getProject({ projectId, userId }) {
    assertActor(userId);

    const project = await prisma.project.findFirst({
      where: projectAccessWhere(projectId, userId),
      select: {
        id: true,
        name: true,
        description: true,
        status: true,
        createdAt: true,
        updatedAt: true,
        organization: {
          select: { id: true, name: true },
        },
      },
    });

    if (!project) throw projectNotFound();
    return project;
  }

  return { createForUser, getProject };
}

const projectService = createProjectService();

export const getProject = (input) => projectService.getProject(input);
