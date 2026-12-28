import { Router, type Request, type Response } from 'express';
import { roomManager } from '../game/RoomManager';
import { requireAuth } from '../middleware/auth';

export const roomsRouter = Router();

roomsRouter.get('/', requireAuth, (_req: Request, res: Response): void => {
  res.json({
    rooms: roomManager.listRoomSummaries(),
    events: roomManager.events,
    totalOnline: roomManager.getTotalOnlinePlayers(),
  });
});

roomsRouter.post('/auto-join', requireAuth, (req: Request, res: Response): void => {
  const regionId = String(req.body?.regionId || 'old_market');
  try {
    const room = roomManager.findOrCreateAvailableRoom(regionId);
    res.json({ roomId: room.roomId, nameTh: room.nameTh, playerCount: room.players.size, maxClients: room.maxClients });
  } catch (err) {
    res.status(400).json({ error: (err as Error).message });
  }
});
