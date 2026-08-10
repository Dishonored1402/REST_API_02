import { Request, Response } from 'express';
import prisma from '../../prisma/client';

export const getAnnouncements = async (req: Request, res: Response) => {
  const { search, sort, page } = req.query as any;
  const perPage = 10;
  const currentPage = Number(page) || 1;
  const skip = (currentPage - 1) * perPage;

  const where = search
    ? { title: { contains: search } }
    : {};

  const orderBy = { createdAt: sort === 'oldest' ? ('asc' as const) : ('desc' as const) };

  const [data, total] = await Promise.all([
    prisma.announcement.findMany({
      where,
      orderBy,
      skip,
      take: perPage,
      include: {
        user: { select: { id: true, username: true, email: true, name: true } },
      },
    }),
    prisma.announcement.count({ where }),
  ]);

  const totalPages = Math.ceil(total / perPage);

  res.status(200).json({
    data,
    pagination: {
      total,
      page: currentPage,
      totalPages,
      perPage,
    },
  });
};

export const getAnnouncementById = async (req: Request, res: Response) => {
  const id = Number(req.params.id);

  const announcement = await prisma.announcement.findUnique({
    where: { id },
    include: {
      user: { select: { id: true, username: true, email: true, name: true } },
    },
  });

  if (!announcement) {
    return res.status(404).json({ message: 'Announcement not found' });
  }

  res.status(200).json(announcement);
};

export const createAnnouncement = async (req: Request, res: Response) => {
  const userId = req.user!.sub;
  const { title, description, price, category } = req.body;

  const announcement = await prisma.announcement.create({
    data: {
      title,
      description,
      price,
      category,
      userId,
    },
  });

  res.status(201).json(announcement);
};

export const updateAnnouncement = async (req: Request, res: Response) => {
  const userId = req.user!.sub;
  const id = Number(req.params.id);

  const existing = await prisma.announcement.findUnique({ where: { id } });
  if (!existing) {
    return res.status(404).json({ message: 'Announcement not found' });
  }

  if (existing.userId !== userId) {
    return res.status(403).json({ message: 'Forbidden' });
  }

  const updated = await prisma.announcement.update({
    where: { id },
    data: req.body,
  });

  res.status(200).json(updated);
};

export const deleteAnnouncement = async (req: Request, res: Response) => {
  const userId = req.user!.sub;
  const id = Number(req.params.id);

  const existing = await prisma.announcement.findUnique({ where: { id } });
  if (!existing) {
    return res.status(404).json({ message: 'Announcement not found' });
  }

  if (existing.userId !== userId) {
    return res.status(403).json({ message: 'Forbidden' });
  }

  await prisma.announcement.delete({ where: { id } });

  res.status(204).send();
};