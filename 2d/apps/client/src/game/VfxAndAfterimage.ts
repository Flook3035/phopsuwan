import Phaser from 'phaser';

export class AfterimagePool {
  private pool: Phaser.GameObjects.Sprite[] = [];

  constructor(scene: Phaser.Scene, size = 36) {
    for (let i = 0; i < size; i++) {
      const ghost = scene.add.sprite(0, 0, 'vfx_sparkle', 0);
      ghost.setVisible(false).setActive(false).setDepth(6);
      this.pool.push(ghost);
    }
  }

  public spawnTrail(source: Phaser.GameObjects.Sprite, tint = 0xf59e0b, count = 4) {
    for (let i = 0; i < count; i++) {
      const ghost = this.pool.find((g) => !g.active);
      if (!ghost) break;

      ghost
        .setTexture(source.texture.key, source.frame.name)
        .setPosition(source.x - (source.flipX ? -1 : 1) * (i * 12), source.y)
        .setFlipX(source.flipX)
        .setScale(source.scaleX, source.scaleY)
        .setTint(tint)
        .setAlpha(0.62 - i * 0.12)
        .setVisible(true)
        .setActive(true);

      source.scene.tweens.add({
        targets: ghost,
        alpha: 0,
        scaleX: source.scaleX * 1.08,
        scaleY: source.scaleY * 1.08,
        duration: 210 + i * 45,
        onComplete: () => {
          ghost.setVisible(false).setActive(false);
        },
      });
    }
  }
}

export class VfxManager {
  private scene: Phaser.Scene;
  private hitstopActive = false;

  constructor(scene: Phaser.Scene) {
    this.scene = scene;
  }

  public triggerHitstop(durationMs = 55) {
    if (this.hitstopActive || !this.scene.sys?.isActive()) return;
    this.hitstopActive = true;
    this.scene.tweens.pauseAll();
    this.scene.time.delayedCall(durationMs, () => {
      if (this.scene.sys?.isActive()) {
        this.scene.tweens.resumeAll();
      }
      this.hitstopActive = false;
    });
  }

  public flashWhiteOneFrame(sprite: Phaser.GameObjects.Sprite, durationMs = 70) {
    sprite.setTintFill(0xffffff);
    this.scene.time.delayedCall(durationMs, () => {
      if (sprite.active) sprite.clearTint();
    });
  }

  public shake(intensity = 0.008, duration = 120) {
    this.scene.cameras.main.shake(duration, intensity);
  }

  public spawnFootstepDust(x: number, y: number) {
    const puff = this.scene.add.sprite(x, y - 4, 'vfx_smoke').setScale(0.32).setAlpha(0.55).setTint(0xfff1e6).setDepth(8);
    this.scene.tweens.add({
      targets: puff,
      y: y - 16,
      scale: 0.55,
      alpha: 0,
      duration: 280,
      onComplete: () => puff.destroy(),
    });
  }

  public spawnSparkleBurst(x: number, y: number, tint = 0xfde047, count = 6) {
    for (let i = 0; i < count; i++) {
      const ang = (Math.PI * 2 * i) / count + Math.random() * 0.4;
      const dist = 28 + Math.random() * 28;
      const sp = this.scene.add.sprite(x, y, 'vfx_sparkle').setTint(tint).setScale(0.45 + Math.random() * 0.35).setDepth(32);
      this.scene.tweens.add({
        targets: sp,
        x: x + Math.cos(ang) * dist,
        y: y + Math.sin(ang) * dist - 10,
        alpha: 0,
        angle: 120,
        scale: 0.1,
        duration: 360 + Math.random() * 140,
        onComplete: () => sp.destroy(),
      });
    }
  }

  public spawnImpactVfx(x: number, y: number, type: string, color: number, khongKuenBurst: boolean) {
    const texKey =
      type === 'SIGIL' || khongKuenBurst
        ? 'vfx_sigil'
        : type === 'SMOKE'
        ? 'vfx_smoke'
        : type === 'WAVE' || type === 'SONG'
        ? 'vfx_wave'
        : 'vfx_slash';

    const fx = this.scene.add.sprite(x, y, texKey).setTint(color).setDepth(30).setScale(khongKuenBurst ? 2.0 : 1.15);
    this.scene.tweens.add({
      targets: fx,
      scale: khongKuenBurst ? 3.2 : 1.85,
      alpha: 0,
      angle: texKey === 'vfx_sigil' ? 120 : 0,
      duration: khongKuenBurst ? 450 : 240,
      onComplete: () => fx.destroy(),
    });
    this.spawnSparkleBurst(x, y, color, khongKuenBurst ? 12 : 5);
  }

  /**
   * Rotating ground-level Thai Yant magic circle + rising mana column & rune sparkles
   * played whenever a character casts a spell.
   */
  public spawnCastingCircle(x: number, groundY: number, color = 0xfde047, durationMs = 520) {
    const circle = this.scene.add
      .sprite(x, groundY + 1, 'vfx_yant_circle')
      .setTint(color)
      .setScale(0.35, 0.14)
      .setAlpha(0.95)
      .setDepth(8);

    this.scene.tweens.add({
      targets: circle,
      scaleX: 1.35,
      scaleY: 0.42,
      angle: 180,
      duration: Math.round(durationMs * 0.42),
      ease: 'Cubic.easeOut',
      onComplete: () => {
        this.scene.tweens.add({
          targets: circle,
          angle: 360,
          alpha: 0,
          scaleX: 1.55,
          scaleY: 0.48,
          duration: Math.round(durationMs * 0.58),
          onComplete: () => circle.destroy(),
        });
      },
    });

    // Translucent rising mana pillar around caster
    const pillar = this.scene.add
      .rectangle(x, groundY - 62, 46, 128, color, 0.24)
      .setDepth(9);
    this.scene.tweens.add({
      targets: pillar,
      scaleX: 1.5,
      scaleY: 1.35,
      alpha: 0,
      duration: durationMs,
      ease: 'Quad.easeOut',
      onComplete: () => pillar.destroy(),
    });

    // Rising glowing rune motes
    for (let i = 0; i < 8; i++) {
      const rx = x + (Math.random() - 0.5) * 76;
      const mote = this.scene.add
        .sprite(rx, groundY - 4 - Math.random() * 14, 'vfx_sparkle')
        .setTint(i % 2 === 0 ? color : 0xffffff)
        .setScale(0.35 + Math.random() * 0.3)
        .setDepth(19);
      this.scene.tweens.add({
        targets: mote,
        y: groundY - 82 - Math.random() * 44,
        alpha: 0,
        angle: 90,
        duration: 420 + Math.random() * 240,
        onComplete: () => mote.destroy(),
      });
    }
  }

  /**
   * Layered dramatic spell explosion tailored by skillId and element type.
   */
  public spawnSpellImpact(
    x: number,
    y: number,
    skillId: string | undefined,
    vfxType: string,
    color: number,
    khongKuenBurst: boolean
  ) {
    const isPillar =
      khongKuenBurst ||
      skillId === 'occ_phra_ruang' ||
      skillId === 'tma_khong_kuen' ||
      skillId === 'war_leklai' ||
      skillId === 'occ_khoy_bolt' ||
      vfxType === 'SIGIL';

    if (isPillar) {
      const pillar = this.scene.add
        .sprite(x, y - 48, 'vfx_lightning_pillar')
        .setTint(color)
        .setScale(khongKuenBurst ? 1.75 : 1.25, khongKuenBurst ? 1.35 : 1.05)
        .setAlpha(0.95)
        .setDepth(31);
      this.scene.tweens.add({
        targets: pillar,
        scaleX: pillar.scaleX * 1.45,
        alpha: 0,
        duration: khongKuenBurst ? 480 : 340,
        onComplete: () => pillar.destroy(),
      });
    }

    const lotus = this.scene.add
      .sprite(x, y - 6, skillId?.startsWith('sum_') || skillId?.startsWith('min_') || skillId === 'occ_saisin' ? 'vfx_lotus_burst' : 'vfx_yant_circle')
      .setTint(color)
      .setScale(0.4)
      .setAlpha(0.95)
      .setDepth(30);
    this.scene.tweens.add({
      targets: lotus,
      scale: khongKuenBurst ? 1.9 : 1.25,
      angle: 135,
      alpha: 0,
      duration: khongKuenBurst ? 480 : 340,
      ease: 'Cubic.easeOut',
      onComplete: () => lotus.destroy(),
    });

    const ring = this.scene.add
      .sprite(x, y, 'vfx_wave')
      .setTint(0xffffff)
      .setScale(0.55)
      .setDepth(31);
    this.scene.tweens.add({
      targets: ring,
      scale: khongKuenBurst ? 2.6 : 1.75,
      alpha: 0,
      duration: 300,
      onComplete: () => ring.destroy(),
    });

    this.spawnSparkleBurst(x, y - 10, color, khongKuenBurst ? 14 : 9);
    if (khongKuenBurst) {
      this.shake(0.014, 180);
    }
  }

  /**
   * Menacing per-monster/boss attack VFX tailored by spriteKey and boss attackKey.
   */
  public spawnMobAttackVfx(
    x: number,
    y: number,
    spriteKey: string | undefined,
    facing: 1 | -1,
    attackKey?: string
  ) {
    // Yaksha Boss — 3 signature attacks
    if (spriteKey === 'yaksha_boss') {
      if (attackKey === 'shockwave_stomp') {
        const ring = this.scene.add.ellipse(x, y + 24, 180, 34, 0xf97316, 0.78).setDepth(29);
        this.scene.tweens.add({ targets: ring, scaleX: 2.6, scaleY: 1.5, alpha: 0, duration: 420, onComplete: () => ring.destroy() });
        const wave = this.scene.add.sprite(x, y + 18, 'vfx_wave').setTint(0xfde047).setScale(1.4, 0.5).setDepth(30);
        this.scene.tweens.add({ targets: wave, scaleX: 3.4, scaleY: 0.9, alpha: 0, duration: 400, onComplete: () => wave.destroy() });
        this.spawnSparkleBurst(x, y + 10, 0xf59e0b, 12);
        this.shake(0.016, 200);
        return;
      }
      if (attackKey === 'meteor_roar') {
        const pillar = this.scene.add.sprite(x, y - 66, 'vfx_lightning_pillar').setTint(0xef4444).setScale(1.6, 1.5).setDepth(31);
        this.scene.tweens.add({ targets: pillar, scaleX: 2.4, alpha: 0, duration: 460, onComplete: () => pillar.destroy() });
        const burst = this.scene.add.sprite(x, y + 14, 'vfx_lotus_burst').setTint(0xfde047).setScale(0.9).setDepth(30);
        this.scene.tweens.add({ targets: burst, scale: 2.0, angle: 90, alpha: 0, duration: 400, onComplete: () => burst.destroy() });
        this.shake(0.014, 170);
        return;
      }
      // Default: club_slam
      const pillar = this.scene.add.sprite(x, y - 52, 'vfx_lightning_pillar').setTint(0xf59e0b).setScale(1.85, 1.35).setDepth(31);
      this.scene.tweens.add({ targets: pillar, scaleX: 2.5, alpha: 0, duration: 420, onComplete: () => pillar.destroy() });
      const mandala = this.scene.add.sprite(x, y + 26, 'vfx_yant_circle').setTint(0xdc2626).setScale(1.2, 0.38).setDepth(29);
      this.scene.tweens.add({ targets: mandala, scaleX: 2.3, scaleY: 0.65, angle: 120, alpha: 0, duration: 420, onComplete: () => mandala.destroy() });
      this.spawnSparkleBurst(x, y, 0xfbbf24, 12);
      this.shake(0.016, 190);
      return;
    }

    // Phaya Naga Boss — 3 signature attacks
    if (spriteKey === 'phaya_naga_boss') {
      if (attackKey === 'venom_wave') {
        const wave = this.scene.add.sprite(x, y - 4, 'vfx_wave').setTint(0x10b981).setScale(1.6, 0.9).setDepth(31);
        this.scene.tweens.add({ targets: wave, x: x + facing * 64, scaleX: 2.8, alpha: 0, duration: 420, onComplete: () => wave.destroy() });
        const smoke = this.scene.add.sprite(x, y + 4, 'vfx_smoke').setTint(0x2dd4bf).setScale(2.1).setDepth(30);
        this.scene.tweens.add({ targets: smoke, scale: 2.9, alpha: 0, duration: 420, onComplete: () => smoke.destroy() });
        this.spawnSparkleBurst(x, y, 0x2dd4bf, 12);
        this.shake(0.012, 160);
        return;
      }
      if (attackKey === 'celestial_fang') {
        const pillar = this.scene.add.sprite(x, y - 62, 'vfx_lightning_pillar').setTint(0x38bdf8).setScale(1.5, 1.45).setDepth(31);
        this.scene.tweens.add({ targets: pillar, scaleX: 2.2, alpha: 0, duration: 440, onComplete: () => pillar.destroy() });
        const mandala = this.scene.add.sprite(x, y + 22, 'vfx_yant_circle').setTint(0x2dd4bf).setScale(0.95, 0.32).setDepth(29);
        this.scene.tweens.add({ targets: mandala, scaleX: 1.9, scaleY: 0.55, angle: -120, alpha: 0, duration: 400, onComplete: () => mandala.destroy() });
        this.spawnSparkleBurst(x, y - 10, 0x38bdf8, 12);
        this.shake(0.013, 170);
        return;
      }
      // Default: tail_whip
      const sweep = this.scene.add.sprite(x, y + 8, 'vfx_slash').setTint(0x2dd4bf).setFlipX(facing === -1).setScale(2.1, 1.0).setDepth(31);
      this.scene.tweens.add({ targets: sweep, x: x + facing * 48, scaleX: 2.8, alpha: 0, duration: 360, onComplete: () => sweep.destroy() });
      const ring = this.scene.add.sprite(x, y + 20, 'vfx_lotus_burst').setTint(0xfbbf24).setScale(0.85).setDepth(30);
      this.scene.tweens.add({ targets: ring, scale: 1.9, angle: facing * 120, alpha: 0, duration: 380, onComplete: () => ring.destroy() });
      this.shake(0.014, 170);
      return;
    }

    if (spriteKey === 'phi_krahang') {
      const gust = this.scene.add.sprite(x, y - 6, 'vfx_wave').setTint(0xfbbf24).setScale(0.9).setDepth(30);
      this.scene.tweens.add({ targets: gust, x: x + facing * 34, scaleX: 2.2, scaleY: 1.3, alpha: 0, duration: 320, onComplete: () => gust.destroy() });
      const slam = this.scene.add.sprite(x, y + 4, 'vfx_slash').setTint(0xfef08a).setFlipX(facing === -1).setScale(1.3).setDepth(31);
      this.scene.tweens.add({ targets: slam, scale: 1.75, alpha: 0, duration: 280, onComplete: () => slam.destroy() });
      this.spawnSparkleBurst(x, y, 0xfbbf24, 6);
      return;
    }

    if (spriteKey === 'nang_takhian') {
      const slash = this.scene.add.sprite(x, y - 6, 'vfx_slash').setTint(0x2dd4bf).setFlipX(facing === -1).setScale(1.45, 1.1).setDepth(31);
      this.scene.tweens.add({ targets: slash, x: x + facing * 28, scale: 1.85, alpha: 0, duration: 320, onComplete: () => slash.destroy() });
      this.spawnSparkleBurst(x, y - 8, 0x22c55e, 8);
      return;
    }

    if (spriteKey === 'naga_warrior') {
      const wave = this.scene.add
        .sprite(x, y - 6, 'vfx_lotus_burst')
        .setTint(0x2dd4bf)
        .setScale(0.7)
        .setDepth(30);
      this.scene.tweens.add({
        targets: wave,
        scale: 1.55,
        angle: facing * 90,
        alpha: 0,
        duration: 320,
        onComplete: () => wave.destroy(),
      });
      this.spawnSparkleBurst(x, y, 0x38bdf8, 8);
      return;
    }

    if (spriteKey === 'pret_giant') {
      const shock = this.scene.add
        .ellipse(x, y + 22, 110, 28, 0xa855f7, 0.72)
        .setDepth(29);
      this.scene.tweens.add({
        targets: shock,
        scaleX: 2.1,
        scaleY: 1.5,
        alpha: 0,
        duration: 360,
        onComplete: () => shock.destroy(),
      });
      const smoke = this.scene.add
        .sprite(x, y, 'vfx_smoke')
        .setTint(0x581c87)
        .setScale(1.5)
        .setDepth(30);
      this.scene.tweens.add({
        targets: smoke,
        scale: 2.3,
        y: y - 24,
        alpha: 0,
        duration: 360,
        onComplete: () => smoke.destroy(),
      });
      this.shake(0.01, 130);
      return;
    }

    if (spriteKey === 'phi_krasue') {
      const orb = this.scene.add
        .sprite(x, y - 10, 'vfx_spirit_orb')
        .setScale(1.15)
        .setDepth(31);
      this.scene.tweens.add({
        targets: orb,
        scale: 2.0,
        angle: 180,
        alpha: 0,
        duration: 320,
        onComplete: () => orb.destroy(),
      });
      this.spawnSparkleBurst(x, y - 10, 0xfb7185, 7);
      return;
    }

    // Default / phi_pop: triple crimson claw rake
    const claw = this.scene.add
      .sprite(x, y - 8, 'vfx_claw_slash')
      .setFlipX(facing === -1)
      .setScale(1.15)
      .setDepth(31);
    this.scene.tweens.add({
      targets: claw,
      x: x + facing * 18,
      scale: 1.45,
      alpha: 0,
      duration: 240,
      onComplete: () => claw.destroy(),
    });
  }

  /**
   * Gleaming diamond Thai Yant barrier floating in front of the player on Guard [K].
   */
  public spawnGuardShield(x: number, y: number, facing: 1 | -1) {
    const shield = this.scene.add
      .sprite(x + facing * 28, y - 6, 'vfx_shield_barrier')
      .setScale(0.45)
      .setAlpha(0.95)
      .setDepth(31);
    this.scene.tweens.add({
      targets: shield,
      scale: 1.15,
      duration: 110,
      ease: 'Back.easeOut',
      onComplete: () => {
        this.scene.tweens.add({
          targets: shield,
          alpha: 0,
          scale: 1.32,
          duration: 230,
          onComplete: () => shield.destroy(),
        });
      },
    });
    this.spawnSparkleBurst(x + facing * 28, y - 6, 0x38bdf8, 6);
  }

  public spawnDamageNumber(x: number, y: number, damage: number, isCrit: boolean, isParry: boolean, khongKuenBurst: boolean) {
    const text = isParry
      ? 'ปัดป้อง!'
      : khongKuenBurst
      ? `ของขึ้น! ${damage}`
      : isCrit
      ? `คริ! ${damage}`
      : `${damage}`;
    const color = isParry ? '#38bdf8' : khongKuenBurst ? '#fde047' : isCrit ? '#fb923c' : '#fff8dc';

    const label = this.scene.add
      .text(x, y - 30, text, {
        fontFamily: 'monospace',
        fontSize: isCrit || khongKuenBurst ? '22px' : '16px',
        color,
        stroke: '#2c1540',
        strokeThickness: 5,
      })
      .setOrigin(0.5)
      .setDepth(42);

    this.scene.tweens.add({
      targets: label,
      y: y - 82,
      scale: 1.12,
      alpha: 0,
      duration: 780,
      onComplete: () => label.destroy(),
    });
  }
}
