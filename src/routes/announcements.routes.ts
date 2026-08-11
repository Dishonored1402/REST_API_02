import { Router } from 'express';
import {
  getAnnouncements,
  getAnnouncementById,
  createAnnouncement,
  updateAnnouncement,
  deleteAnnouncement,
} from '../controllers/announcements.controller';
import { validateBody, validateParams, validateQuery } from '../middleware/validate';
import { authenticate } from '../middleware/authenticate';
import { upload } from '../middleware/upload';
import {
  createAnnouncementSchema,
  updateAnnouncementSchema,
  announcementsQuerySchema,
  paramsIdSchema,
} from '../validators/announcements.validator';

const router = Router();

router.get('/', validateQuery(announcementsQuerySchema), getAnnouncements);
router.get('/:id', validateParams(paramsIdSchema), getAnnouncementById);
router.post(
  '/',
  authenticate,
  upload.single('image'),
  validateBody(createAnnouncementSchema),
  createAnnouncement
);
router.patch(
  '/:id',
  authenticate,
  upload.single('image'),
  validateParams(paramsIdSchema),
  validateBody(updateAnnouncementSchema),
  updateAnnouncement
);
router.delete('/:id', authenticate, validateParams(paramsIdSchema), deleteAnnouncement);

export default router;