# ภพสุวรรณ: รอยแยกพิกเซล (Phop Suwan: Pixel Rifts)

## 1. เริ่มต้นรันแบบ Local (VS Code)
1. ติดตั้ง **Node.js 22+**, **pnpm 9+**, และ **Docker Desktop**
2. ตรวจสอบไฟล์ `.env` (สคริปต์สร้างไว้ให้ที่ root, `packages/database/.env` และ `apps/server/.env` แล้ว)
3. เปิดฐานข้อมูล PostgreSQL + Redis:
   ```bash
   docker compose up -d postgres redis
   ```
4. ติดตั้งแพ็กเกจทั้งหมดและเตรียมฐานข้อมูล:
   ```bash
   pnpm install
   pnpm db:generate
   pnpm --filter @phop-suwan/shared build
   pnpm --filter @phop-suwan/database build
   pnpm db:push
   pnpm db:seed
   ```
5. บัญชี SUPERADMIN เริ่มต้น: `superadmin` / `SuperAdmin@PhopSuwan2026!`
6. รันเซิร์ฟเวอร์และไคลเอนต์พร้อมกัน:
   ```bash
   pnpm dev
   ```
   - หน้าเกม: `http://localhost:5173`
   - หน้าแอดมิน: `http://localhost:5173/admin`
   - API + Socket.io: `http://localhost:4000`

## 2. การควบคุมในเกม (Phaser 3)
- `A` / `D` หรือลูกศรซ้าย-ขวา: เดิน
- `W` / `Space` / ลูกศรขึ้น: กระโดด
- `J`: โจมตี / สกิลหลัก (Variable Frame Duration: Anticipation → Smear → Impact → Recovery)
- `K`: ปัดป้อง / Parry (สายมวยไทย + ยันต์เก้ายอดขยายหน้าต่าง Parry)
- `U` / `I`: สกิลสายอาชีพ (ซัมมอนควายธนู, วางป้อมปืน, ควันธูป, ปลุกของขึ้น)

## 3. Production Docker Deploy
```bash
docker compose up -d --build
```
เปิดเข้าใช้งานผ่าน `http://localhost:8080`
