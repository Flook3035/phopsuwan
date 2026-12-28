import { Router, Request, Response } from 'express';
import crypto from 'crypto';
import bcrypt from 'bcryptjs';
import { prisma } from '@phop-suwan/database';
import { registerSchema, loginSchema } from '@phop-suwan/shared';
import { ENV } from '../config/env';
import { signAccessToken } from '../utils/jwt';
import { authRateLimiter } from '../middleware/rateLimit';
import { requireAuth, AuthRequest } from '../middleware/auth';

export const authRouter = Router();

const REFRESH_COOKIE_NAME = 'ps_refresh_token';

authRouter.post('/register', authRateLimiter, async (req: Request, res: Response): Promise<void> => {
  const parsed = registerSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'ข้อมูลไม่ถูกต้อง', details: parsed.error.flatten() });
    return;
  }

  const { username, email, password } = parsed.data;
  const existing = await prisma.user.findFirst({
    where: { OR: [{ username }, { email }] },
  });

  if (existing) {
    res.status(409).json({ error: 'ชื่อผู้ใช้หรืออีเมลนี้ถูกใช้งานแล้ว' });
    return;
  }

  const passwordHash = await bcrypt.hash(password, 12);
  const user = await prisma.user.create({
    data: {
      username,
      email,
      passwordHash,
      lastIp: req.ip || 'unknown',
    },
    select: { id: true, username: true, email: true, role: true },
  });

  res.status(201).json({ message: 'สมัครสมาชิกสำเร็จ', user });
});

authRouter.post('/login', authRateLimiter, async (req: Request, res: Response): Promise<void> => {
  const parsed = loginSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'ข้อมูลเข้าสู่ระบบไม่ถูกต้อง' });
    return;
  }

  const { identifier, password } = parsed.data;
  const ip = req.ip || 'unknown';

  const ipBan = await prisma.ban.findFirst({
    where: {
      ipAddress: ip,
      type: 'IP_BAN',
      isActive: true,
      OR: [{ expiresAt: null }, { expiresAt: { gt: new Date() } }],
    },
  });

  if (ipBan) {
    res.status(403).json({
      error: 'IP ของคุณถูกระงับการใช้งาน',
      reason: ipBan.reason,
      expiresAt: ipBan.expiresAt,
    });
    return;
  }

  const user = await prisma.user.findFirst({
    where: { OR: [{ username: identifier }, { email: identifier }] },
  });

  if (!user || !(await bcrypt.compare(password, user.passwordHash))) {
    res.status(401).json({ error: 'ชื่อผู้ใช้หรือรหัสผ่านไม่ถูกต้อง' });
    return;
  }

  const activeBan = await prisma.ban.findFirst({
    where: {
      userId: user.id,
      isActive: true,
      OR: [{ expiresAt: null }, { expiresAt: { gt: new Date() } }],
    },
  });

  if (activeBan) {
    res.status(403).json({
      error: 'บัญชีของคุณถูกระงับการใช้งาน',
      reason: activeBan.reason,
      expiresAt: activeBan.expiresAt,
    });
    return;
  }

  await prisma.session.updateMany({
    where: { userId: user.id, isActive: true },
    data: { isActive: false },
  });

  const refreshToken = crypto.randomBytes(48).toString('hex');
  const expiresAt = new Date();
  expiresAt.setDate(expiresAt.getDate() + ENV.REFRESH_TOKEN_EXPIRES_DAYS);

  const session = await prisma.session.create({
    data: {
      userId: user.id,
      refreshToken,
      ipAddress: ip,
      userAgent: req.headers['user-agent'] || null,
      expiresAt,
    },
  });

  await prisma.user.update({
    where: { id: user.id },
    data: { lastIp: ip },
  });

  const accessToken = signAccessToken({
    userId: user.id,
    username: user.username,
    role: user.role,
    sessionId: session.id,
  });

  const isHttps = req.secure || req.headers['x-forwarded-proto'] === 'https';
  res.cookie(REFRESH_COOKIE_NAME, refreshToken, {
    httpOnly: true,
    secure: isHttps,
    sameSite: isHttps ? 'none' : 'lax',
    expires: expiresAt,
  });

  res.json({
    accessToken,
    user: { id: user.id, username: user.username, role: user.role },
  });
});

authRouter.post('/refresh', async (req: Request, res: Response): Promise<void> => {
  const token = req.cookies?.[REFRESH_COOKIE_NAME];
  if (!token) {
    res.status(401).json({ error: 'ไม่พบ Refresh Token' });
    return;
  }

  const session = await prisma.session.findUnique({
    where: { refreshToken: token },
    include: { user: true },
  });

  if (!session || !session.isActive || session.expiresAt < new Date()) {
    res.status(401).json({ error: 'Refresh Token หมดอายุหรือถูกยกเลิก' });
    return;
  }

  const accessToken = signAccessToken({
    userId: session.user.id,
    username: session.user.username,
    role: session.user.role,
    sessionId: session.id,
  });

  res.json({ accessToken });
});

authRouter.post('/logout', requireAuth, async (req: AuthRequest, res: Response): Promise<void> => {
  if (req.user?.sessionId) {
    await prisma.session.update({
      where: { id: req.user.sessionId },
      data: { isActive: false },
    });
  }
  res.clearCookie(REFRESH_COOKIE_NAME);
  res.json({ message: 'ออกจากระบบสำเร็จ' });
});
