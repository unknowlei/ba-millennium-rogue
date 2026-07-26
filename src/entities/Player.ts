import Phaser from 'phaser';
import { DEPTH } from '../config';
import { CharacterDef } from '../data/characters';
import { Fx } from '../utils/fx';
import { audio } from '../systems/audio';

export interface PlayerKeys {
  up: Phaser.Input.Keyboard.Key;
  down: Phaser.Input.Keyboard.Key;
  left: Phaser.Input.Keyboard.Key;
  right: Phaser.Input.Keyboard.Key;
  shootUp: Phaser.Input.Keyboard.Key;
  shootDown: Phaser.Input.Keyboard.Key;
  shootLeft: Phaser.Input.Keyboard.Key;
  shootRight: Phaser.Input.Keyboard.Key;
  dash: Phaser.Input.Keyboard.Key;
  ex: Phaser.Input.Keyboard.Key;
}

/** 可被道具修改的成长数值 */
export interface PlayerStats {
  damage: number;
  fireRate: number; // ms/发，越小越快
  moveSpeed: number;
  bulletSpeed: number;
  extraShots: number; // 额外弹道数
  pierce: number; // 穿透次数
  costGain: number; // 击杀回复 Cost
  luck: number; // 金币掉落加成
}

const DASH_SPEED = 430;
const DASH_TIME = 160;
const DASH_COOLDOWN = 550;
const INVULN_TIME = 800;
const ALICE_CHARGE_TIME = 650; // 蓄满耗时 ms

export class Player extends Phaser.Physics.Arcade.Sprite {
  def: CharacterDef;
  hp: number;
  maxHp: number;
  cost = 0;
  maxCost = 100;
  coins = 0;
  stats: PlayerStats;
  itemIds: string[] = [];

  // 桃 EX：扫射 buff 截止时间
  rampageUntil = 0;

  private keys: PlayerKeys;
  private fx: Fx;
  private bullets: Phaser.Physics.Arcade.Group;
  private lastShot = 0;
  private dashUntil = 0;
  private dashReadyAt = 0;
  private invulnUntil = 0;
  private dashDir = new Phaser.Math.Vector2(1, 0);
  private moveDir = new Phaser.Math.Vector2(0, 0);
  private aimDir = new Phaser.Math.Vector2(1, 0);

  // 爱丽丝蓄力
  private chargeStart = 0;
  private charging = false;
  private chargeGlow?: Phaser.GameObjects.Arc;

  constructor(
    scene: Phaser.Scene,
    x: number,
    y: number,
    def: CharacterDef,
    keys: PlayerKeys,
    bullets: Phaser.Physics.Arcade.Group,
    fx: Fx,
  ) {
    super(scene, x, y, def.texKey);
    this.def = def;
    this.keys = keys;
    this.bullets = bullets;
    this.fx = fx;
    this.hp = def.maxHp;
    this.maxHp = def.maxHp;
    this.stats = {
      damage: def.damage,
      fireRate: def.fireRate,
      moveSpeed: def.moveSpeed,
      bulletSpeed: def.bulletSpeed,
      extraShots: 0,
      pierce: 0,
      costGain: 8,
      luck: 0,
    };

    scene.add.existing(this);
    scene.physics.add.existing(this);
    this.setDepth(DEPTH.ENTITY).setCollideWorldBounds(false);
    const body = this.body as Phaser.Physics.Arcade.Body;
    body.setSize(12, 14).setOffset(4, 9);
  }

  get isDashing(): boolean {
    return this.scene.time.now < this.dashUntil;
  }

  get isInvulnerable(): boolean {
    return this.isDashing || this.scene.time.now < this.invulnUntil;
  }

  get chargeRatio(): number {
    if (!this.charging) return 0;
    return Math.min(1, (this.scene.time.now - this.chargeStart) / ALICE_CHARGE_TIME);
  }

  get lastAim(): Phaser.Math.Vector2 {
    return this.aimDir;
  }

  override update(time: number): void {
    if (!this.active) return;
    this.handleMove(time);
    this.handleShoot(time);
    this.updateChargeGlow();
  }

  private handleMove(time: number): void {
    const k = this.keys;
    if (this.isDashing) {
      this.setVelocity(this.dashDir.x * DASH_SPEED, this.dashDir.y * DASH_SPEED);
      return;
    }

    this.moveDir.set(
      (k.right.isDown ? 1 : 0) - (k.left.isDown ? 1 : 0),
      (k.down.isDown ? 1 : 0) - (k.up.isDown ? 1 : 0),
    );
    const speed = this.isRampage() ? this.stats.moveSpeed * 1.3 : this.stats.moveSpeed;
    if (this.moveDir.lengthSq() > 0) this.moveDir.normalize();
    this.setVelocity(this.moveDir.x * speed, this.moveDir.y * speed);

    // 动画与朝向
    if (this.moveDir.lengthSq() > 0) {
      this.play(`${this.def.id}_walk`, true);
      if (this.moveDir.x !== 0) this.setFlipX(this.moveDir.x < 0);
    } else {
      this.play(`${this.def.id}_idle`, true);
    }

    // 冲刺
    if (Phaser.Input.Keyboard.JustDown(k.dash) && time >= this.dashReadyAt) {
      const dir = this.moveDir.lengthSq() > 0 ? this.moveDir : this.dashDir;
      this.dashDir.copy(dir).normalize();
      this.dashUntil = time + DASH_TIME;
      this.dashReadyAt = time + DASH_COOLDOWN;
      audio.sfx('dash');
      this.setAlpha(0.55);
      this.scene.time.delayedCall(DASH_TIME, () => this.setAlpha(1));
      for (let i = 0; i < 3; i++) {
        this.scene.time.delayedCall(i * 45, () => {
          if (!this.active) return;
          const ghost = this.scene.add
            .image(this.x, this.y, this.texture.key)
            .setAlpha(0.3)
            .setTint(this.def.color)
            .setFlipX(this.flipX)
            .setDepth(DEPTH.ENTITY - 1);
          this.scene.tweens.add({
            targets: ghost,
            alpha: 0,
            duration: 200,
            onComplete: () => ghost.destroy(),
          });
        });
      }
    }
  }

  private isRampage(): boolean {
    return this.scene.time.now < this.rampageUntil;
  }

  private handleShoot(time: number): void {
    const k = this.keys;
    const sx = (k.shootRight.isDown ? 1 : 0) - (k.shootLeft.isDown ? 1 : 0);
    const sy = (k.shootDown.isDown ? 1 : 0) - (k.shootUp.isDown ? 1 : 0);
    const holding = sx !== 0 || sy !== 0;
    if (holding) this.aimDir.set(sx, sy).normalize();

    if (this.def.id === 'alice') {
      this.handleAliceShoot(time, holding);
      return;
    }

    if (!holding) return;
    const fireRate = this.isRampage() ? this.stats.fireRate * 0.45 : this.stats.fireRate;
    if (time - this.lastShot < fireRate) return;
    this.lastShot = time;

    const angle = Math.atan2(sy, sx);
    audio.sfx(this.def.id === 'midori' ? 'shoot_heavy' : 'shoot');
    if (this.def.id === 'momoi') {
      // 双枪散射：主弹道 + 抖动扇形
      const jitter = Phaser.Math.FloatBetween(-0.06, 0.06);
      this.fireBullet(angle + jitter, 1);
      this.fireBullet(angle + 0.2 + jitter, 0.65);
      this.fireBullet(angle - 0.2 + jitter, 0.65);
      for (let i = 0; i < this.stats.extraShots; i++) {
        this.fireBullet(angle + Phaser.Math.FloatBetween(-0.35, 0.35), 0.65);
      }
    } else {
      // 绿：精准单发
      this.fireBullet(angle, 1);
      for (let i = 0; i < this.stats.extraShots; i++) {
        this.fireBullet(angle + (i + 1) * 0.12 * (i % 2 === 0 ? 1 : -1), 0.8);
      }
    }
    this.fx.muzzleFlash(this.x + Math.cos(angle) * 18, this.y + Math.sin(angle) * 18, angle);
    const body = this.body as Phaser.Physics.Arcade.Body;
    body.velocity.x -= Math.cos(angle) * 16;
    body.velocity.y -= Math.sin(angle) * 16;
  }

  /** 爱丽丝：按住蓄力，松开释放。蓄满 => 穿透电磁炮 */
  private handleAliceShoot(time: number, holding: boolean): void {
    if (holding && !this.charging) {
      this.charging = true;
      this.chargeStart = time;
    } else if (!holding && this.charging) {
      this.charging = false;
      const ratio = Math.min(1, (time - this.chargeStart) / ALICE_CHARGE_TIME);
      const angle = Math.atan2(this.aimDir.y, this.aimDir.x);
      if (ratio >= 1) {
        // 满蓄力：穿透炮
        this.fireRailgun(angle);
      } else if (time - this.lastShot >= this.stats.fireRate) {
        this.lastShot = time;
        audio.sfx('shoot_heavy');
        this.fireBullet(angle, 1);
        this.fx.muzzleFlash(this.x + Math.cos(angle) * 18, this.y + Math.sin(angle) * 18, angle, 0x6ee7ff);
        const body = this.body as Phaser.Physics.Arcade.Body;
        body.velocity.x -= Math.cos(angle) * 20;
        body.velocity.y -= Math.sin(angle) * 20;
      }
    }
  }

  private fireRailgun(angle: number): void {
    const b = this.getBullet('bullet_rail');
    if (!b) return;
    audio.sfx('railgun');
    b.setRotation(angle);
    b.setData('damage', this.stats.damage * 3);
    b.setData('pierce', 99);
    b.setData('hitSet', new Set());
    const body = b.body as Phaser.Physics.Arcade.Body;
    body.setSize(20, 12);
    this.scene.physics.velocityFromRotation(angle, this.stats.bulletSpeed * 1.6, body.velocity);
    this.fx.shake(0.006, 120);
    this.fx.hitStop(40, 0.08);
    this.fx.muzzleFlash(this.x + Math.cos(angle) * 22, this.y + Math.sin(angle) * 22, angle, 0x6ee7ff);
    // 强后坐力
    const pbody = this.body as Phaser.Physics.Arcade.Body;
    pbody.velocity.x -= Math.cos(angle) * 140;
    pbody.velocity.y -= Math.sin(angle) * 140;
  }

  private fireBullet(angle: number, dmgMul = 1): void {
    const b = this.getBullet('bullet_player');
    if (!b) return;
    b.setRotation(angle);
    b.setData('damage', this.stats.damage * dmgMul);
    b.setData('pierce', this.stats.pierce);
    b.setData('hitSet', this.stats.pierce > 0 ? new Set() : undefined);
    const body = b.body as Phaser.Physics.Arcade.Body;
    body.setSize(8, 8);
    this.scene.physics.velocityFromRotation(angle, this.stats.bulletSpeed, body.velocity);
  }

  private getBullet(tex: string): Phaser.Physics.Arcade.Image | null {
    const b = this.bullets.get(this.x, this.y, tex) as Phaser.Physics.Arcade.Image | null;
    if (!b) return null;
    b.setTexture(tex);
    b.setActive(true).setVisible(true).setDepth(DEPTH.BULLET);
    const body = b.body as Phaser.Physics.Arcade.Body;
    body.enable = true;
    body.reset(this.x, this.y);
    return b;
  }

  private chargeFullNotified = false;

  private updateChargeGlow(): void {
    const ratio = this.chargeRatio;
    if (ratio >= 1 && !this.chargeFullNotified) {
      this.chargeFullNotified = true;
      audio.sfx('charge_full');
    } else if (ratio < 1) {
      this.chargeFullNotified = false;
    }
    if (ratio > 0.15) {
      if (!this.chargeGlow) {
        this.chargeGlow = this.scene.add
          .circle(this.x, this.y, 4, 0x6ee7ff, 0.35)
          .setDepth(DEPTH.ENTITY - 1);
      }
      this.chargeGlow.setPosition(this.x, this.y).setRadius(4 + ratio * 16);
      this.chargeGlow.setFillStyle(ratio >= 1 ? 0xaef4ff : 0x6ee7ff, ratio >= 1 ? 0.55 : 0.35);
    } else if (this.chargeGlow) {
      this.chargeGlow.destroy();
      this.chargeGlow = undefined;
    }
  }

  takeDamage(amount: number): boolean {
    if (this.isInvulnerable || !this.active) return false;
    this.hp -= amount;
    this.invulnUntil = this.scene.time.now + INVULN_TIME;
    audio.sfx('player_hurt');
    this.fx.shake(0.008, 150);
    this.fx.hitStop(60, 0.05);
    this.fx.burst(this.x, this.y, this.def.color, 8);
    this.scene.tweens.add({
      targets: this,
      alpha: 0.25,
      duration: 90,
      yoyo: true,
      repeat: 3,
      onComplete: () => this.setAlpha(1),
    });
    return true;
  }

  addCost(amount: number): void {
    this.cost = Math.min(this.maxCost, this.cost + amount);
  }

  heal(amount: number): void {
    this.hp = Math.min(this.maxHp, this.hp + amount);
  }
}
