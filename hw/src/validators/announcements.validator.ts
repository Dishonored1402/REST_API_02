import { z } from 'zod';

export const createAnnouncementSchema = z.object({
  title: z.string().min(5).max(50),
  description: z.string().min(10),
  price: z.number().positive(),
  category: z.enum(['sale', 'service', 'job', 'other']),
});

export const updateAnnouncementSchema = createAnnouncementSchema.partial().refine(
  (data) => Object.keys(data).length > 0,
  { message: 'At least one field must be provided for update' }
);

export const announcementsQuerySchema = z.object({
  search: z.string().optional(),
  sort: z.enum(['newest', 'oldest']).optional().default('newest'),
  page: z.string().optional().transform((val) => (val ? parseInt(val, 10) : 1)).pipe(z.number().positive()),
});

export const paramsIdSchema = z.object({
  id: z.string().transform((val) => parseInt(val, 10)).pipe(z.number().positive()),
});