import { OpenAPIRegistry, OpenApiGeneratorV3, extendZodWithOpenApi } from '@asteasolutions/zod-to-openapi';
import { z } from 'zod';
import { registerSchema, loginSchema, refreshSchema } from './validators/auth.validator';
import { createAnnouncementSchema, updateAnnouncementSchema } from './validators/announcements.validator';

extendZodWithOpenApi(z);

export const registry = new OpenAPIRegistry();

// Схема для валидации и документации ID параметров
const idParamSchema = z.object({
  id: z.coerce.number().openapi({
    description: 'Numeric ID of the announcement',
    example: 1,
  }),
});

registry.registerComponent('securitySchemes', 'bearerAuth', {
  type: 'http',
  scheme: 'bearer',
  bearerFormat: 'JWT',
});

// Auth Routes
registry.registerPath({
  method: 'post',
  path: '/auth/register',
  summary: 'Register a new user',
  request: { body: { content: { 'application/json': { schema: registerSchema } } } },
  responses: { 201: { description: 'User created' }, 409: { description: 'Conflict' } },
});

registry.registerPath({
  method: 'post',
  path: '/auth/login',
  summary: 'Log in',
  request: { body: { content: { 'application/json': { schema: loginSchema } } } },
  responses: { 200: { description: 'Logged in' }, 401: { description: 'Invalid credentials' } },
});

registry.registerPath({
  method: 'post',
  path: '/auth/refresh',
  summary: 'Refresh JWT token',
  request: { body: { content: { 'application/json': { schema: refreshSchema } } } },
  responses: { 200: { description: 'Tokens refreshed' }, 401: { description: 'Invalid token' } },
});

registry.registerPath({
  method: 'post',
  path: '/auth/logout',
  summary: 'Logout user',
  security: [{ bearerAuth: [] }],
  responses: { 204: { description: 'Logged out' } },
});

registry.registerPath({
  method: 'get',
  path: '/auth/me',
  summary: 'Get current user profile',
  security: [{ bearerAuth: [] }],
  responses: { 200: { description: 'User profile' } },
});

// Announcements Routes
registry.registerPath({
  method: 'get',
  path: '/announcements',
  summary: 'List announcements',
  request: {
    query: z.object({
      page: z.coerce.number().optional().openapi({ example: 1 }),
      search: z.string().optional().openapi({ example: '' }),
      sort: z.enum(['newest', 'oldest']).optional().openapi({ example: 'newest' }),
    }),
  },
  responses: { 200: { description: 'List of announcements' } },
});

registry.registerPath({
  method: 'get',
  path: '/announcements/{id}',
  summary: 'Get announcement by ID',
  request: {
    params: idParamSchema,
  },
  responses: { 200: { description: 'Announcement details' }, 404: { description: 'Not found' } },
});

registry.registerPath({
  method: 'post',
  path: '/announcements',
  summary: 'Create announcement',
  security: [{ bearerAuth: [] }],
  request: { body: { content: { 'application/json': { schema: createAnnouncementSchema } } } },
  responses: { 201: { description: 'Announcement created' } },
});

registry.registerPath({
  method: 'patch',
  path: '/announcements/{id}',
  summary: 'Update announcement',
  security: [{ bearerAuth: [] }],
  request: {
    params: idParamSchema,
    body: { content: { 'application/json': { schema: updateAnnouncementSchema } } },
  },
  responses: { 200: { description: 'Announcement updated' }, 403: { description: 'Forbidden' } },
});

registry.registerPath({
  method: 'delete',
  path: '/announcements/{id}',
  summary: 'Delete announcement',
  security: [{ bearerAuth: [] }],
  request: {
    params: idParamSchema,
  },
  responses: { 204: { description: 'Announcement deleted' }, 403: { description: 'Forbidden' } },
});

export const getOpenApiDocumentation = () => {
  const generator = new OpenApiGeneratorV3(registry.definitions);
  return generator.generateDocument({
    openapi: '3.0.0',
    info: {
      version: '1.0.0',
      title: 'Announcements Bulletin Board API',
    },
  });
};