import { Request, Response, NextFunction } from 'express';
import fs from 'fs/promises';
import prisma from '../../prisma/client';
import cloudinary from '../config/cloudinary';
import logger from '../logger';

const userSelect = { id: true, username: true, email: true, name: true };

const uploadImage = async (filePath: string): Promise<string> => {
  const result = await cloudinary.uploader.upload(filePath, {
    folder: 'announcements',
  });
  // Cloudinary upload succeeded, so the temp file on disk is no longer needed.
  await fs.unlink(filePath);
  return result.secure_url;
};

export const getAnnouncements = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { search, sort, page } = req.query as { search?: string; sort?: string; page?: number };
    const perPage = 10;
    const currentPage = Number(page) || 1;
    const orderBy = { createdAt: sort === 'oldest' ? ('asc' as const) : ('desc' as const) };

    if (search) {
      // SQLite's `contains` is only case-insensitive for ASCII characters
      // (Prisma's `mode: 'insensitive'` isn't supported on the sqlite
      // provider either), so a search for "велосипед" would not match
      // "Велосипед". To support Cyrillic case-insensitive search we fetch
      // matches and filter/paginate in JS instead of in the query.
      const all = await prisma.announcement.findMany({
        orderBy,
        include: { user: { select: userSelect } },
      });

      const searchLower = search.toLowerCase();
      const filtered = all.filter((a) => a.title.toLowerCase().includes(searchLower));

      const total = filtered.length;
      const totalPages = Math.ceil(total / perPage);
      const skip = (currentPage - 1) * perPage;
      const data = filtered.slice(skip, skip + perPage);

      return res.status(200).json({
        data,
        pagination: { total, page: currentPage, totalPages, perPage },
      });
    }

    const skip = (currentPage - 1) * perPage;
    const [data, total] = await Promise.all([
      prisma.announcement.findMany({
        orderBy,
        skip,
        take: perPage,
        include: { user: { select: userSelect } },
      }),
      prisma.announcement.count(),
    ]);

    const totalPages = Math.ceil(total / perPage);

    res.status(200).json({
      data,
      pagination: { total, page: currentPage, totalPages, perPage },
    });
  } catch (err) {
    next(err);
  }
};

export const getAnnouncementById = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const id = Number(req.params.id);

    const announcement = await prisma.announcement.findUnique({
      where: { id },
      include: { user: { select: userSelect } },
    });

    if (!announcement) {
      return res.status(404).json({ message: 'Announcement not found' });
    }

    res.status(200).json(announcement);
  } catch (err) {
    next(err);
  }
};

export const createAnnouncement = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const userId = req.user!.sub;
    const { title, description, price, category } = req.body;

    let imageUrl: string | undefined;
    if (req.file) {
      imageUrl = await uploadImage(req.file.path);
      logger.info({ userId }, 'Photo uploaded for new announcement');
    }

    const announcement = await prisma.announcement.create({
      data: { title, description, price, category, imageUrl, userId },
      include: { user: { select: userSelect } },
    });

    logger.info({ userId, announcementId: announcement.id }, 'Announcement created');

    res.status(201).json(announcement);
  } catch (err) {
    next(err);
  }
};

export const updateAnnouncement = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const userId = req.user!.sub;
    const id = Number(req.params.id);

    const existing = await prisma.announcement.findUnique({ where: { id } });
    if (!existing) {
      return res.status(404).json({ message: 'Announcement not found' });
    }

    if (existing.userId !== userId) {
      return res.status(403).json({ message: 'Access denied' });
    }

    let imageUrl: string | undefined;
    if (req.file) {
      imageUrl = await uploadImage(req.file.path);
      logger.info({ userId, announcementId: id }, 'Photo uploaded for announcement update');
    }

    const updated = await prisma.announcement.update({
      where: { id },
      data: { ...req.body, ...(imageUrl ? { imageUrl } : {}) },
      include: { user: { select: userSelect } },
    });

    logger.info({ userId, announcementId: id }, 'Announcement updated');

    res.status(200).json(updated);
  } catch (err) {
    next(err);
  }
};

export const deleteAnnouncement = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const userId = req.user!.sub;
    const id = Number(req.params.id);

    const existing = await prisma.announcement.findUnique({ where: { id } });
    if (!existing) {
      return res.status(404).json({ message: 'Announcement not found' });
    }

    if (existing.userId !== userId) {
      return res.status(403).json({ message: 'Access denied' });
    }

    await prisma.announcement.delete({ where: { id } });

    logger.info({ userId, announcementId: id }, 'Announcement deleted');

    res.status(204).send();
  } catch (err) {
    next(err);
  }
};
