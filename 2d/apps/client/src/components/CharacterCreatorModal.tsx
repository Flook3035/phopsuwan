import { useState } from 'react';
import {
  DEFAULT_APPEARANCE,
  JOB_CLASSES,
  type CharacterAppearance,
  type JobClassId,
} from '@phop-suwan/shared';
import { ChibiPreviewCanvas, type ChibiPreviewPose } from './ChibiPreviewCanvas';
import { defaultAppearanceForClass, normalizeAppearance } from '../game/ChibiSpriteRenderer';

interface Props {
  mode: 'create' | 'customize';
  initialName?: string;
  initialJob?: JobClassId;
  initialAppearance?: CharacterAppearance;
  onClose: () => void;
  onSubmit: (payload: {
    name: string;
    jobClass: JobClassId;
    subStyle?: string;
    appearance: CharacterAppearance;
  }) => Promise<void> | void;
}

type CreatorTab = 'face' | 'outfit' | 'gear';

const SKIN_SWATCHES = ['#fff0e3', '#ffe7d4', '#f5cfa8', '#e8b994', '#d9a074', '#b87a50', '#8d5a3b'];
const HAIR_COLORS = [
  '#1f2937',
  '#2a203b',
  '#5a3524',
  '#7c2d12',
  '#991b1b',
  '#be4b72',
  '#312e81',
  '#4c1d5e',
  '#0f766e',
  '#d97706',
  '#e2e8f0',
  '#cbd5e1',
];
const EYE_COLORS = ['#f59e0b', '#dc2626', '#10b981', '#2563eb', '#9333ea', '#06b6d4', '#e11d48', '#334155'];
const OUTFIT_COLORS = [
  '#b91c1c',
  '#9f1239',
  '#c2410c',
  '#b45309',
  '#15803d',
  '#047857',
  '#0f766e',
  '#273a6e',
  '#1e1b4b',
  '#581c87',
  '#7e22ce',
  '#334155',
];

const HAIR_STYLES: Array<{ id: CharacterAppearance['hairStyle']; label: string }> = [
  { id: 'spiky', label: 'ชี้จอมยุทธ์' },
  { id: 'warrior_topknot', label: 'มวยผมขุนศึก' },
  { id: 'bob', label: 'บ็อบไทยประยุกต์' },
  { id: 'ponytail', label: 'หางม้าผ้าแดง' },
  { id: 'braided_long', label: 'เปียยาวโบราณ' },
  { id: 'twin_buns', label: 'มวยจุกคู่' },
  { id: 'side_sweep', label: 'ปัดข้างอาคม' },
  { id: 'messy', label: 'นักล่าหิมพานต์' },
  { id: 'long', label: 'ผมยาวสลวย' },
  { id: 'short_monk', label: 'สั้นเกรียนศิษย์วัด' },
];

const EYE_STYLES: Array<{ id: CharacterAppearance['eyeStyle']; label: string }> = [
  { id: 'anime', label: 'ตาโตใส' },
  { id: 'sparkle', label: 'แววอาคม' },
  { id: 'happy', label: 'ยิ้มหวาน' },
  { id: 'determined', label: 'มุ่งมั่น' },
  { id: 'cool', label: 'มาดขุนศึก' },
  { id: 'cat', label: 'ตาเสือสมิง' },
  { id: 'sleepy', label: 'ง่วงสงบ' },
  { id: 'mystic', label: 'เนตรมนตรา' },
];

const MOUTH_STYLES: Array<{ id: CharacterAppearance['mouthStyle']; label: string }> = [
  { id: 'smile', label: 'ยิ้มอ่อน' },
  { id: 'grin', label: 'ยิ้มกว้าง' },
  { id: 'cat', label: 'ยิ้มเจ้าเล่ห์' },
  { id: 'serious', label: 'ขรึมนิ่ง' },
  { id: 'o', label: 'ตกใจ' },
];

const OUTFIT_STYLES: Array<{ id: CharacterAppearance['outfitStyle']; label: string }> = [
  { id: 'muay_thai', label: 'มวยคาดเชือก' },
  { id: 'thai_chut', label: 'ชุดไทยสไบ' },
  { id: 'lanna_silk', label: 'ผ้าไหมล้านนา' },
  { id: 'siam_armor', label: 'เกราะศึกสยาม' },
  { id: 'royal_coat', label: 'เสื้อราชปะแตน' },
  { id: 'mor_hom', label: 'ม่อฮ่อมนักรบ' },
  { id: 'occult_robe', label: 'ชุดหมอผี' },
  { id: 'hermit_cloth', label: 'ชุดฤๅษีลายเสือ' },
  { id: 'ranger', label: 'พรานหิมพานต์' },
  { id: 'festival_tunic', label: 'ชุดเทศกาลทอง' },
];

const ACCESSORIES: Array<{ id: CharacterAppearance['accessory']; label: string }> = [
  { id: 'mongkhon', label: 'มงคลมวยไทย' },
  { id: 'chada_crown', label: 'ชฎาทอง' },
  { id: 'naga_crest', label: 'มงกุฎพญานาค' },
  { id: 'lotus_crown', label: 'รัดเกล้าดอกบัว' },
  { id: 'bamboo_hat', label: 'งอบไทย' },
  { id: 'pha_khao_ma', label: 'ผ้าคาดหัวอาคม' },
  { id: 'feather_band', label: 'รัดเกล้าขนนก' },
  { id: 'spirit_beads', label: 'ประคำมงคล' },
  { id: 'dok_pin', label: 'ปิ่นดอกมะลิ' },
  { id: 'hanuman_ears', label: 'รัดเกล้าหนุมาน' },
  { id: 'yaksha_mask', label: 'หัวโขนยักษ์' },
  { id: 'none', label: 'ไม่ใส่' },
];

const BACK_ITEMS: Array<{ id: CharacterAppearance['backItem']; label: string }> = [
  { id: 'none', label: 'ไม่ใส่' },
  { id: 'red_cape', label: 'ผ้าคลุมแดง' },
  { id: 'gold_sash', label: 'สไบแพรทอง' },
  { id: 'spirit_orbs', label: 'ลูกแก้ววิญญาณ' },
  { id: 'khoy_scroll', label: 'ม้วนสมุดข่อย' },
  { id: 'bamboo_quiver', label: 'กระบอกธนู' },
  { id: 'golden_halo', label: 'ประภามณฑลทอง' },
];

const QUICK_PRESETS: Array<{ label: string; appearance: CharacterAppearance }> = [
  {
    label: 'มวยไชยา',
    appearance: {
      skin: '#e8b994',
      hairStyle: 'spiky',
      hairColor: '#2a203b',
      eyeStyle: 'determined',
      eyeColor: '#f59e0b',
      mouthStyle: 'grin',
      outfitStyle: 'muay_thai',
      outfitColor: '#b91c1c',
      accessory: 'mongkhon',
      backItem: 'red_cape',
      blush: false,
    },
  },
  {
    label: 'แม่หญิงสไบ',
    appearance: {
      skin: '#ffe7d4',
      hairStyle: 'braided_long',
      hairColor: '#312e81',
      eyeStyle: 'sparkle',
      eyeColor: '#e11d48',
      mouthStyle: 'smile',
      outfitStyle: 'lanna_silk',
      outfitColor: '#9f1239',
      accessory: 'lotus_crown',
      backItem: 'gold_sash',
      blush: true,
    },
  },
  {
    label: 'หมอผีอโยธยา',
    appearance: {
      skin: '#f5cfa8',
      hairStyle: 'side_sweep',
      hairColor: '#4c1d5e',
      eyeStyle: 'mystic',
      eyeColor: '#9333ea',
      mouthStyle: 'serious',
      outfitStyle: 'occult_robe',
      outfitColor: '#581c87',
      accessory: 'yaksha_mask',
      backItem: 'spirit_orbs',
      blush: false,
    },
  },
  {
    label: 'พรานหิมพานต์',
    appearance: {
      skin: '#d9a074',
      hairStyle: 'messy',
      hairColor: '#5a3524',
      eyeStyle: 'cat',
      eyeColor: '#10b981',
      mouthStyle: 'cat',
      outfitStyle: 'ranger',
      outfitColor: '#15803d',
      accessory: 'bamboo_hat',
      backItem: 'bamboo_quiver',
      blush: false,
    },
  },
  {
    label: 'ขุนศึกเกราะทอง',
    appearance: {
      skin: '#e8b994',
      hairStyle: 'warrior_topknot',
      hairColor: '#cbd5e1',
      eyeStyle: 'cool',
      eyeColor: '#06b6d4',
      mouthStyle: 'serious',
      outfitStyle: 'siam_armor',
      outfitColor: '#334155',
      accessory: 'naga_crest',
      backItem: 'golden_halo',
      blush: false,
    },
  },
  {
    label: 'ฤๅษีมนตรา',
    appearance: {
      skin: '#f5cfa8',
      hairStyle: 'short_monk',
      hairColor: '#7c2d12',
      eyeStyle: 'sleepy',
      eyeColor: '#f59e0b',
      mouthStyle: 'smile',
      outfitStyle: 'hermit_cloth',
      outfitColor: '#c2410c',
      accessory: 'spirit_beads',
      backItem: 'khoy_scroll',
      blush: false,
    },
  },
];

export function CharacterCreatorModal({
  mode,
  initialName = '',
  initialJob = 'THAI_MARTIAL_ARTS',
  initialAppearance,
  onClose,
  onSubmit,
}: Props) {
  const [name, setName] = useState(initialName);
  const [jobClass, setJobClass] = useState<JobClassId>(initialJob);
  const [subStyle, setSubStyle] = useState('ไชยา');
  const [appearance, setAppearance] = useState<CharacterAppearance>(
    normalizeAppearance(
      initialAppearance || (mode === 'create' ? DEFAULT_APPEARANCE : defaultAppearanceForClass(initialJob)),
      initialJob
    )
  );
  const [tab, setTab] = useState<CreatorTab>('face');
  const [pose, setPose] = useState<ChibiPreviewPose>('idle');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  const pickRandom = () => {
    const rand = <T,>(arr: T[]) => arr[Math.floor(Math.random() * arr.length)];
    setAppearance({
      skin: rand(SKIN_SWATCHES),
      hairStyle: rand(HAIR_STYLES).id,
      hairColor: rand(HAIR_COLORS),
      eyeStyle: rand(EYE_STYLES).id,
      eyeColor: rand(EYE_COLORS),
      mouthStyle: rand(MOUTH_STYLES).id,
      outfitStyle: rand(OUTFIT_STYLES).id,
      outfitColor: rand(OUTFIT_COLORS),
      accessory: rand(ACCESSORIES).id,
      backItem: rand(BACK_ITEMS).id,
      blush: Math.random() > 0.45,
    });
  };

  async function handleConfirm(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    if (mode === 'create' && name.trim().length < 3) {
      setError('กรุณาตั้งชื่อตัวละครอย่างน้อย 3 ตัวอักษร');
      return;
    }
    setSaving(true);
    try {
      await onSubmit({ name: name.trim(), jobClass, subStyle, appearance });
      onClose();
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="fixed inset-0 bg-black/80 z-50 flex items-center justify-center p-4 overflow-y-auto">
      <form
        onSubmit={handleConfirm}
        className="w-full max-w-5xl rounded-xl border-2 border-[#f5b841] bg-[#1f1333]/96 shadow-2xl overflow-hidden text-amber-50"
      >
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-3.5 bg-[#2c1948] border-b border-amber-500/30">
          <div>
            <h2 className="text-lg font-bold text-amber-300">
              {mode === 'create' ? 'สร้างจอมยุทธ์ภพสุวรรณ' : 'ห้องแต่งตัว & ปรับแต่งหน้าตา'}
            </h2>
            <p className="text-xs text-amber-100/70">
              ปรับแต่งทรงผม 10 แบบ แววตา 8 แบบ ปาก 5 แบบ ชุดไทย 10 แบบ เครื่องประดับศีรษะ 12 แบบ และของติดหลัง 7 แบบ
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-xs font-medium"
          >
            ปิด
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-12 gap-5 p-5">
          {/* Left: Live Animated Chibi Stage + Presets */}
          <div className="md:col-span-5 flex flex-col items-center gap-3">
            <div
              className="relative w-full aspect-square max-w-[280px] rounded-xl border-2 border-amber-400/60 overflow-hidden flex items-end justify-center pb-5 bg-cover bg-center"
              style={{ backgroundImage: `url('/assets/maps/sala_thai.jpg')` }}
            >
              <div className="absolute inset-0 bg-gradient-to-t from-[#1f1333]/65 via-transparent to-transparent" />
              <div className="relative z-10 drop-shadow-[0_6px_12px_rgba(44,21,64,0.85)]">
                <ChibiPreviewCanvas appearance={appearance} scale={6} pose={pose} />
              </div>
            </div>

            <div className="flex flex-wrap justify-center gap-1.5">
              {([
                { id: 'idle', label: 'ยืน' },
                { id: 'run', label: 'วิ่ง' },
                { id: 'jump', label: 'กระโดด' },
                { id: 'punch', label: 'หมัด' },
                { id: 'kick', label: 'เตะ' },
                { id: 'slash', label: 'ฟัน' },
                { id: 'cast', label: 'ร่ายมนต์' },
                { id: 'ranged', label: 'ยิง/พิณ' },
                { id: 'parry', label: 'ปัดป้อง' },
              ] as const).map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => setPose(p.id)}
                  className={`px-2.5 py-1 rounded-md text-[11px] font-medium transition ${
                    pose === p.id ? 'bg-amber-400 text-[#2c1540] font-bold' : 'bg-white/10 text-amber-100 hover:bg-white/20'
                  }`}
                >
                  {p.label}
                </button>
              ))}
              <button
                type="button"
                onClick={pickRandom}
                className="px-2.5 py-1 rounded-md text-[11px] font-bold bg-pink-500/85 hover:bg-pink-400 text-white"
              >
                สุ่มลุค
              </button>
            </div>

            {/* Quick Archetype Presets */}
            <div className="w-full">
              <div className="text-[11px] font-bold text-amber-300/90 mb-1.5">ต้นแบบยอดนิยม (กดลองแต่งได้ทันที)</div>
              <div className="grid grid-cols-3 gap-1.5">
                {QUICK_PRESETS.map((preset) => (
                  <button
                    key={preset.label}
                    type="button"
                    onClick={() => setAppearance(preset.appearance)}
                    className="px-2 py-1.5 rounded-lg border border-amber-500/30 bg-[#2a1a46]/80 hover:bg-amber-400/20 hover:border-amber-300 text-[11px] text-amber-100 font-medium transition"
                  >
                    {preset.label}
                  </button>
                ))}
              </div>
            </div>

            {mode === 'create' && (
              <div className="w-full space-y-2 pt-1 border-t border-amber-500/25">
                <div>
                  <label className="block text-xs text-amber-200 mb-1">ชื่อตัวละคร (ภาษาไทย/อังกฤษ)</label>
                  <input
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="เช่น กล้าหาญ, บุหลัน, ขุนศึกน้อย"
                    className="w-full px-3 py-2 rounded-lg bg-black/40 border border-amber-500/50 text-sm text-white focus:outline-none focus:border-amber-300"
                  />
                </div>
                <div>
                  <label className="block text-xs text-amber-200 mb-1">สายอาชีพเริ่มต้น</label>
                  <select
                    value={jobClass}
                    onChange={(e) => {
                      const next = e.target.value as JobClassId;
                      setJobClass(next);
                      setAppearance(defaultAppearanceForClass(next));
                    }}
                    className="w-full px-3 py-2 rounded-lg bg-black/40 border border-amber-500/50 text-xs text-white"
                  >
                    {Object.values(JOB_CLASSES).map((c) => (
                      <option key={c.id} value={c.id} className="bg-[#1f1333]">
                        {c.nameTh} · เน้น {c.primaryStat} {c.canSakYant ? '(สักยันต์ได้)' : ''}
                      </option>
                    ))}
                  </select>
                </div>
                {jobClass === 'THAI_MARTIAL_ARTS' && (
                  <select
                    value={subStyle}
                    onChange={(e) => setSubStyle(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg bg-black/40 border border-amber-500/50 text-xs text-white"
                  >
                    {['ไชยา', 'โคราช', 'ท่าเสา', 'ลพบุรี', 'กระบี่กระบอง'].map((s) => (
                      <option key={s} value={s} className="bg-[#1f1333]">แขนง{s}</option>
                    ))}
                  </select>
                )}
              </div>
            )}
          </div>

          {/* Right: Tabbed Customization Controls */}
          <div className="md:col-span-7 flex flex-col">
            <div className="grid grid-cols-3 gap-2 mb-4">
              {([
                { id: 'face', label: 'ใบหน้า & ทรงผม' },
                { id: 'outfit', label: 'ชุด & สีอาภรณ์' },
                { id: 'gear', label: 'เครื่องประดับ & หลัง' },
              ] as const).map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setTab(t.id)}
                  className={`py-2 px-3 rounded-lg text-xs font-bold border transition ${
                    tab === t.id
                      ? 'bg-amber-400 text-[#2c1540] border-amber-200'
                      : 'bg-[#2a1a46] text-amber-100/80 border-amber-500/25 hover:bg-white/10'
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>

            <div className="space-y-4 max-h-[420px] overflow-y-auto pr-1">
              {tab === 'face' && (
                <>
                  {/* Skin */}
                  <div>
                    <div className="text-xs font-bold text-amber-300 mb-1.5">สีผิว</div>
                    <div className="flex flex-wrap gap-2">
                      {SKIN_SWATCHES.map((c) => (
                        <button
                          key={c}
                          type="button"
                          onClick={() => setAppearance((a) => ({ ...a, skin: c }))}
                          className={`w-8 h-8 rounded-full border-2 transition ${appearance.skin === c ? 'border-amber-300 scale-110' : 'border-white/30'}`}
                          style={{ backgroundColor: c }}
                          aria-label={c}
                        />
                      ))}
                    </div>
                  </div>

                  {/* Hair */}
                  <div>
                    <div className="text-xs font-bold text-amber-300 mb-1.5">ทรงผม (10 แบบ)</div>
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5 mb-2.5">
                      {HAIR_STYLES.map((h) => (
                        <button
                          key={h.id}
                          type="button"
                          onClick={() => setAppearance((a) => ({ ...a, hairStyle: h.id }))}
                          className={`px-2.5 py-2 rounded-lg text-xs border transition ${
                            appearance.hairStyle === h.id
                              ? 'border-amber-300 bg-amber-400/20 text-amber-100 font-bold'
                              : 'border-white/15 bg-white/5 text-amber-100/80 hover:bg-white/10'
                          }`}
                        >
                          {h.label}
                        </button>
                      ))}
                    </div>
                    <div className="text-[11px] text-amber-200/80 mb-1">สีผม</div>
                    <div className="flex flex-wrap gap-2">
                      {HAIR_COLORS.map((c) => (
                        <button
                          key={c}
                          type="button"
                          onClick={() => setAppearance((a) => ({ ...a, hairColor: c }))}
                          className={`w-7 h-7 rounded-full border-2 transition ${appearance.hairColor === c ? 'border-white scale-110' : 'border-black/40'}`}
                          style={{ backgroundColor: c }}
                          aria-label={c}
                        />
                      ))}
                    </div>
                  </div>

                  {/* Eyes */}
                  <div>
                    <div className="flex items-center justify-between mb-1.5">
                      <span className="text-xs font-bold text-amber-300">แววตา (8 แบบ)</span>
                      <label className="flex items-center gap-1.5 text-xs text-pink-200 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={appearance.blush}
                          onChange={(e) => setAppearance((a) => ({ ...a, blush: e.target.checked }))}
                        />
                        แก้มชมพู
                      </label>
                    </div>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5 mb-2.5">
                      {EYE_STYLES.map((es) => (
                        <button
                          key={es.id}
                          type="button"
                          onClick={() => setAppearance((a) => ({ ...a, eyeStyle: es.id }))}
                          className={`px-2 py-1.5 rounded-lg text-xs border transition ${
                            appearance.eyeStyle === es.id
                              ? 'border-sky-300 bg-sky-400/20 text-sky-100 font-bold'
                              : 'border-white/15 bg-white/5 text-amber-100/80 hover:bg-white/10'
                          }`}
                        >
                          {es.label}
                        </button>
                      ))}
                    </div>
                    <div className="text-[11px] text-amber-200/80 mb-1">สีดวงตา</div>
                    <div className="flex flex-wrap gap-2">
                      {EYE_COLORS.map((c) => (
                        <button
                          key={c}
                          type="button"
                          onClick={() => setAppearance((a) => ({ ...a, eyeColor: c }))}
                          className={`w-7 h-7 rounded-full border-2 transition ${appearance.eyeColor === c ? 'border-white scale-110' : 'border-black/40'}`}
                          style={{ backgroundColor: c }}
                          aria-label={c}
                        />
                      ))}
                    </div>
                  </div>

                  {/* Mouth */}
                  <div>
                    <div className="text-xs font-bold text-amber-300 mb-1.5">รูปปาก / สีหน้า (5 แบบ)</div>
                    <div className="grid grid-cols-3 sm:grid-cols-5 gap-1.5">
                      {MOUTH_STYLES.map((m) => (
                        <button
                          key={m.id}
                          type="button"
                          onClick={() => setAppearance((a) => ({ ...a, mouthStyle: m.id }))}
                          className={`px-2 py-1.5 rounded-lg text-xs border transition ${
                            appearance.mouthStyle === m.id
                              ? 'border-pink-300 bg-pink-400/20 text-pink-100 font-bold'
                              : 'border-white/15 bg-white/5 text-amber-100/80 hover:bg-white/10'
                          }`}
                        >
                          {m.label}
                        </button>
                      ))}
                    </div>
                  </div>
                </>
              )}

              {tab === 'outfit' && (
                <>
                  <div>
                    <div className="text-xs font-bold text-amber-300 mb-2">ชุดเสื้อผ้าไทยโบราณ & แฟนตาซี (10 แบบ)</div>
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 mb-4">
                      {OUTFIT_STYLES.map((o) => (
                        <button
                          key={o.id}
                          type="button"
                          onClick={() => setAppearance((a) => ({ ...a, outfitStyle: o.id }))}
                          className={`px-3 py-2.5 rounded-lg text-xs border transition ${
                            appearance.outfitStyle === o.id
                              ? 'border-amber-300 bg-amber-400/20 text-amber-100 font-bold'
                              : 'border-white/15 bg-white/5 text-amber-100/80 hover:bg-white/10'
                          }`}
                        >
                          {o.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <div className="text-xs font-bold text-amber-300 mb-2">สีหลักของอาภรณ์</div>
                    <div className="flex flex-wrap gap-2.5">
                      {OUTFIT_COLORS.map((c) => (
                        <button
                          key={c}
                          type="button"
                          onClick={() => setAppearance((a) => ({ ...a, outfitColor: c }))}
                          className={`w-9 h-9 rounded-full border-2 transition ${appearance.outfitColor === c ? 'border-white scale-110 ring-2 ring-amber-300' : 'border-black/40'}`}
                          style={{ backgroundColor: c }}
                          aria-label={c}
                        />
                      ))}
                    </div>
                  </div>
                </>
              )}

              {tab === 'gear' && (
                <>
                  <div>
                    <div className="text-xs font-bold text-amber-300 mb-2">เครื่องประดับศีรษะ / หน้ากาก (12 แบบ)</div>
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                      {ACCESSORIES.map((acc) => (
                        <button
                          key={acc.id}
                          type="button"
                          onClick={() => setAppearance((a) => ({ ...a, accessory: acc.id }))}
                          className={`px-2.5 py-2 rounded-lg text-xs border transition ${
                            appearance.accessory === acc.id
                              ? 'border-pink-300 bg-pink-400/20 text-pink-100 font-bold'
                              : 'border-white/15 bg-white/5 text-amber-100/80 hover:bg-white/10'
                          }`}
                        >
                          {acc.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <div className="text-xs font-bold text-amber-300 mb-2">เครื่องประดับหลัง / รัศมีอาคม (7 แบบ)</div>
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                      {BACK_ITEMS.map((item) => (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => setAppearance((a) => ({ ...a, backItem: item.id }))}
                          className={`px-2.5 py-2 rounded-lg text-xs border transition ${
                            appearance.backItem === item.id
                              ? 'border-cyan-300 bg-cyan-400/20 text-cyan-100 font-bold'
                              : 'border-white/15 bg-white/5 text-amber-100/80 hover:bg-white/10'
                          }`}
                        >
                          {item.label}
                        </button>
                      ))}
                    </div>
                  </div>
                </>
              )}
            </div>
          </div>
        </div>

        {error && (
          <div className="mx-6 mb-3 px-3 py-2 rounded-lg bg-red-950/90 border border-red-400 text-xs text-red-200">
            {error}
          </div>
        )}

        <div className="flex justify-end gap-3 px-6 py-3.5 bg-[#2c1948] border-t border-amber-500/30">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-lg bg-white/10 hover:bg-white/20 text-xs font-medium"
          >
            ยกเลิก
          </button>
          <button
            disabled={saving}
            className="px-6 py-2 rounded-lg bg-amber-400 hover:bg-amber-300 disabled:opacity-50 text-[#2c1540] font-bold text-sm transition"
          >
            {saving ? 'กำลังบันทึก...' : mode === 'create' ? 'สร้างตัวละครนี้' : 'บันทึกรูปลักษณ์'}
          </button>
        </div>
      </form>
    </div>
  );
}
