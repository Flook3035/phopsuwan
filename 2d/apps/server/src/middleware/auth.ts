import { Request, Response, NextFunction } from 'express';
import { prisma, Role } from '@phop-suwan/database';
import { verifyAccessToken, AccessTokenPayload } from '../utils/jwt';

export interface AuthRequest extends Request {
  user?: AccessTokenPayload;
}

export async function requireAuth(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader?.startsWith('Bearer ')) {
      res.status(401).json({ error: 'กรุณาเข้าสู่ระบบก่อนดำเนินการ' });
      return;
    }

    const token = authHeader.split(' ')[1];
    const payload = verifyAccessToken(token);

    const session = await prisma.session.findUnique({
      where: { id: payload.sessionId },
    });

    if (!session || !session.isActive || session.expiresAt < new Date()) {
      res.status(401).json({ error: 'เซสชันหมดอายุหรือมีการเข้าสู่ระบบจากอุปกรณ์อื่น' });
      return;
    }

    const activeBan = await prisma.ban.findFirst({
      where: {
        userId: payload.userId,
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

    req.user = payload;
    next();
  } catch {
    res.status(401).json({ error: 'Token ไม่ถูกต้องหรือหมดอายุ' });
  }
}

export function requireRoles(allowedRoles: Role[]) {
  return (req: AuthRequest, res: Response, next: NextFunction): void => {
    if (!req.user || !allowedRoles.includes(req.user.role)) {
      res.status(403).json({ error: 'คุณไม่มีสิทธิ์เข้าถึงส่วนนี้' });
      return;
    }
    next();
  };
}
