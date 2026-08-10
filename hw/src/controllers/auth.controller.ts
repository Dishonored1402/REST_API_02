import { Request, Response } from 'express';
import bcrypt from 'bcrypt';
import jwt, { Secret } from 'jsonwebtoken';
import prisma from '../../prisma/client';

const JWT_SECRET: Secret = process.env.JWT_SECRET || 'secret';

const generateTokens = (userId: number, username: string) => {
  const accessToken = jwt.sign({ sub: userId, username }, JWT_SECRET, { expiresIn: '15m' });
  const refreshToken = jwt.sign({ sub: userId, username }, JWT_SECRET, { expiresIn: '7d' });
  return { accessToken, refreshToken };
};

export const register = async (req: Request, res: Response) => {
  const { username, email, password, name } = req.body;

  const existingUser = await prisma.user.findFirst({
    where: { OR: [{ username }, { email }] },
  });

  if (existingUser) {
    return res.status(409).json({ message: 'Username or email already taken' });
  }

  const hashedPassword = await bcrypt.hash(password, 10);

  const user = await prisma.user.create({
    data: { username, email, password: hashedPassword, name },
  });

  const { accessToken, refreshToken } = generateTokens(user.id, user.username);

  await prisma.refreshToken.create({
    data: { token: refreshToken, userId: user.id },
  });

  const { password: _, ...userWithoutPassword } = user;

  res.status(201).json({
    user: userWithoutPassword,
    accessToken,
    refreshToken,
  });
};

export const login = async (req: Request, res: Response) => {
  const { username, password } = req.body;

  const user = await prisma.user.findUnique({ where: { username } });
  if (!user) {
    return res.status(401).json({ message: 'Invalid credentials' });
  }

  const isPasswordValid = await bcrypt.compare(password, user.password);
  if (!isPasswordValid) {
    return res.status(401).json({ message: 'Invalid credentials' });
  }

  const { accessToken, refreshToken } = generateTokens(user.id, user.username);

  await prisma.refreshToken.deleteMany({ where: { userId: user.id } });
  await prisma.refreshToken.create({
    data: { token: refreshToken, userId: user.id },
  });

  const { password: _, ...userWithoutPassword } = user;

  res.status(200).json({
    user: userWithoutPassword,
    accessToken,
    refreshToken,
  });
};

export const refresh = async (req: Request, res: Response) => {
  const { refreshToken } = req.body;

  try {
    const payload = jwt.verify(refreshToken, JWT_SECRET) as unknown as { sub: number; username: string };
    const storedToken = await prisma.refreshToken.findUnique({ where: { token: refreshToken } });

    if (!storedToken) {
      return res.status(401).json({ message: 'Invalid token' });
    }

    const tokens = generateTokens(payload.sub, payload.username);

    await prisma.refreshToken.delete({ where: { token: refreshToken } });
    await prisma.refreshToken.create({
      data: { token: tokens.refreshToken, userId: payload.sub },
    });

    res.status(200).json(tokens);
  } catch (error) {
    res.status(401).json({ message: 'Invalid token' });
  }
};

export const logout = async (req: Request, res: Response) => {
  const userId = req.user?.sub;
  if (userId) {
    await prisma.refreshToken.deleteMany({ where: { userId } });
  }
  res.status(204).send();
};

export const me = async (req: Request, res: Response) => {
  const userId = req.user?.sub;
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { id: true, username: true, email: true, name: true, createdAt: true },
  });

  if (!user) {
    return res.status(404).json({ message: 'User not found' });
  }

  res.status(200).json(user);
};