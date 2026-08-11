import { OpenAPIRegistry, OpenApiGeneratorV3, extendZodWithOpenApi } from '@asteasolutions/zod-to-openapi';
import { z } from 'zod';
import { registerSchema, loginSchema, refreshSchema } from './validators/auth.validator';

extendZodWithOpenApi(z);

export const registry = new OpenAPIRegistry();

// Схема для валидации и документации ID параметров
const idParamSchema = z.object({
  id: z.coerce.number().openapi({
    description: 'Numeric ID of the announcement',
    example: 1,
  }),
});

// POST/PATCH /announcements are documented separately from the Zod
// validators used at runtime: those use z.coerce for multipart/form-data
// compatibility, which doesn't map cleanly to an OpenAPI schema. These
// mirror the same fields for documentation purposes only.
const announcementFormFields = {
  title: z.string().min(5).max(50).openapi({ example: 'Продам велосипед' }),
  description: z
    .string()
    .min(10)
    .openapi({ example: 'Гірський велосипед, 21 швидкість' }),
  price: z.number().positive().openapi({ example: 8000 }),
  category: z.enum(['sale', 'service', 'job', 'other']).openapi({ example: 'sale' }),
  image: z
    .any()
    .optional()
    .openapi({ type: 'string', format: 'binary', description: 'Optional announcement photo' }),
};

const createAnnouncementFormSchema = z.object(announcementFormFields).openapi('CreateAnnouncementForm');

const updateAnnouncementFormSchema = z
  .object({
    title: announcementFormFields.title.optional(),
    description: announcementFormFields.description.optional(),
    price: announcementFormFields.price.optional(),
    category: announcementFormFields.category.optional(),
    image: announcementFormFields.image,
  })
  .openapi('UpdateAnnouncementForm');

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
  responses: {
    201: { description: 'User created, returns user + access/refresh tokens' },
    409: { description: 'Username or email already taken' },
  },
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
  responses: { 200: { description: 'Paginated list of announcements' } },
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
  description: 'Sent as multipart/form-data so an optional photo can be attached in the "image" field.',
  security: [{ bearerAuth: [] }],
  request: {
    body: { content: { 'multipart/form-data': { schema: createAnnouncementFormSchema } } },
  },
  responses: {
    201: { description: 'Announcement created' },
    400: { description: 'Validation error' },
    401: { description: 'Missing or invalid access token' },
  },
});

registry.registerPath({
  method: 'patch',
  path: '/announcements/{id}',
  summary: 'Update announcement',
  description:
    'Sent as multipart/form-data. All fields optional but the body cannot be empty; a new "image" replaces the existing photo.',
  security: [{ bearerAuth: [] }],
  request: {
    params: idParamSchema,
    body: { content: { 'multipart/form-data': { schema: updateAnnouncementFormSchema } } },
  },
  responses: {
    200: { description: 'Announcement updated' },
    403: { description: 'Access denied — not the owner of this announcement' },
    404: { description: 'Not found' },
  },
});

registry.registerPath({
  method: 'delete',
  path: '/announcements/{id}',
  summary: 'Delete announcement',
  security: [{ bearerAuth: [] }],
  request: {
    params: idParamSchema,
  },
  responses: {
    204: { description: 'Announcement deleted' },
    403: { description: 'Access denied — not the owner of this announcement' },
    404: { description: 'Not found' },
  },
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
