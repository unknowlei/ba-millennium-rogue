import Phaser from 'phaser';
import { DEPTH, GAME_WIDTH, GAME_HEIGHT, WALL_THICK } from '../config';
import { Fx } from '../utils/fx';
import { Player } from './Player';
import { audio } from '../systems/audio';

export type BossKind = 'drone_mother' | 'virus' | 'sushi';

export interface BossDef {
  kind: BossKind;
  name: string;
  tex: string;
  hp: number;
}

export const BOSS_DEFS: Record<number, BossDef> = {
  1: { kind: 'drone_mother', name: '无人机母机 MK-II', tex: 'boss_drone', hp: 380 },
  2: { kind: 'virus', name: '异常进程 VIRUS.EXE', tex: 'boss_virus', hp: 520 },
  3: { kind: 'sushi', name: '回转寿司机器人 Kaiten-FX Mk.0', tex: 'boss_sushi', hp: 700 },
};

/** 多阶段 Boss：血量低于 50% 进入二阶段（攻击更密集） */
export class Boss extends Phaser.Physics.Arcade.Sprite {
  def: BossDef;
  hp: number;
  maxHp: number;
  touchDamage = 1;

  private fx: Fx;
  private target: Player;
  private enemyBullets: Phaser.Physics.Arcade.Group;
  private nextAttackAt = 0;
  private nextMoveAt = 0;
  private moveTarget = new Phaser.Math.Vector2();
  private knockback = new Phaser.Math.Vector2();
  private phase2 = false;
  private spiralAngle = 0;
  onSummon?: (x: number, y: number) => void;
  onDefeated?: () => void;
  onHpChange?: (hp: number, maxHp: number) => void;

  constructor(
    scene: Phaser.Scene,
    x: number,
    y: number,
    def: BossDef,
    target: Player,
    enemyBullets: Phaser.Physics.Arcade.Group,
    fx: Fx,
  ) {
    super(scene, x, y, def.tex);
    this.def = def;
    this.hp = def.hp;
    this.maxHp = def.hp;
    this.target = target;
    this.enemyBullets = enemyBullets;
    this.fx = fx;

    scene.add.existing(this);
    scene.physics.add.existing(this);
    this.setDepth(DEPTH.ENTITY);
    this.play(`${def.tex}_anim`);
    const body = this.body as Phaser.Physics.Arcade.Body;
    const size = this.width * 0.75;
    body.setSize(size, size).setOffset((this.width - size) / 2, (this.height - size) / 2);
    body.setImmovable(false);
    this.moveTarget.set(x, y);

    // 登场动画（32px 基准放大 2.6x）
    this.setScale(0);
    scene.tweens.add({ targets: this, scale: 2.6, duration: 500, ease: 'Back.easeOut' });
    this.nextAttackAt = scene.time.now + 1200;
  }

  override update(time: number): void {
    if (!this.active || !this.target.active) return;
    const body = this.body as Phaser.Physics.Arcade.Body;

    if (this.knockback.lengthSq() > 4) {
      body.setVelocity(this.knockback.x, this.knockback.y);
      this.knockback.scale(0.82);
      return;
    }

    // 移动：周期性选取新位置游走
    if (time >= this.nextMoveAt) {
      this.nextMoveAt = time + Phaser.Math.Between(1800, 2800);
      this.moveTarget.set(
        Phaser.Math.Between(WALL_THICK + 100, GAME_WIDTH - WALL_THICK - 100),
        Phaser.Math.Between(WALL_THICK + 100, GAME_HEIGHT - WALL_THICK - 100),
      );
    }
    const dx = this.moveTarget.x - this.x;
    const dy = this.moveTarget.y - this.y;
    const dist = Math.hypot(dx, dy);
    const speed = this.phase2 ? 70 : 50;
    if (dist > 10) {
      body.setVelocity((dx / dist) * speed, (dy / dist) * speed);
    } else {
      body.setVelocity(0, 0);
    }

    // 攻击循环
    if (time >= this.nextAttackAt) {
      this.attack(time);
    }
  }

  private attack(time: number): void {
    const interval = this.phase2 ? 0.65 : 1;
    switch (this.def.kind) {
      case 'drone_mother':
        // 交替：环形弹幕 / 召唤小兵
        if (Math.random() < 0.6) {
          this.ringShot(this.phase2 ? 14 : 10, 150);
          this.nextAttackAt = time + 2200 * interval;
        } else {
          this.summonMinions(this.phase2 ? 3 : 2);
          this.nextAttackAt = time + 3000 * interval;
        }
        break;
      case 'virus':
        // 交替：瞄准三连发 / 螺旋弹
        if (Math.random() < 0.5) {
          this.aimedBurst(3, 220);
          this.nextAttackAt = time + 1800 * interval;
        } else {
          this.spiralBurst(this.phase2 ? 16 : 10);
          this.nextAttackAt = time + 2600 * interval;
        }
        break;
      case 'sushi':
        // 三招轮换：环形 / 瞄准扇形 / 召唤
        const roll = Math.random();
        if (roll < 0.4) {
          this.ringShot(this.phase2 ? 18 : 12, 170);
          this.nextAttackAt = time + 2000 * interval;
        } else if (roll < 0.75) {
          this.fanShot(this.phase2 ? 7 : 5, 240);
          this.nextAttackAt = time + 1600 * interval;
        } else {
          this.summonMinions(this.phase2 ? 3 : 2);
          this.nextAttackAt = time + 3200 * interval;
        }
        break;
    }
  }

  private ringShot(count: number, speed: number): void {
    for (let i = 0; i < count; i++) {
      const angle = (Math.PI * 2 * i) / count + this.spiralAngle;
      this.fireAngle(angle, speed);
    }
    this.spiralAngle += 0.3;
    this.fx.shake(0.003, 100);
  }

  private aimedBurst(count: number, speed: number): void {
    for (let i = 0; i < count; i++) {
      this.scene.time.delayedCall(i * 180, () => {
        if (!this.active) return;
        const angle = Phaser.Math.Angle.Between(this.x, this.y, this.target.x, this.target.y);
        this.fireAngle(angle, speed);
      });
    }
  }

  private fanShot(count: number, speed: number): void {
    const base = Phaser.Math.Angle.Between(this.x, this.y, this.target.x, this.target.y);
    const spread = 0.7;
    for (let i = 0; i < count; i++) {
      const angle = base - spread / 2 + (spread * i) / (count - 1);
      this.fireAngle(angle, speed);
    }
  }

  private spiralBurst(count: number): void {
    for (let i = 0; i < count; i++) {
      this.scene.time.delayedCall(i * 90, () => {
        if (!this.active) return;
        this.spiralAngle += 0.5;
        this.fireAngle(this.spiralAngle, 160);
        this.fireAngle(this.spiralAngle + Math.PI, 160);
      });
    }
  }

  private summonMinions(count: number): void {
    this.fx.burst(this.x, this.y, 0x5c8ad4, 10, 100);
    for (let i = 0; i < count; i++) {
      const ang = Math.random() * Math.PI * 2;
      const sx = Phaser.Math.Clamp(this.x + Math.cos(ang) * 70, WALL_THICK + 30, GAME_WIDTH - WALL_THICK - 30);
      const sy = Phaser.Math.Clamp(this.y + Math.sin(ang) * 70, WALL_THICK + 30, GAME_HEIGHT - WALL_THICK - 30);
      this.onSummon?.(sx, sy);
    }
  }

  private fireAngle(angle: number, speed: number): void {
    const b = this.enemyBullets.get(this.x, this.y, 'bullet_enemy') as Phaser.Physics.Arcade.Image;
    if (!b) return;
    b.setActive(true).setVisible(true).setDepth(DEPTH.BULLET);
    b.setData('damage', 1);
    const body = b.body as Phaser.Physics.Arcade.Body;
    body.enable = true;
    body.reset(this.x, this.y);
    body.setSize(6, 6);
    this.scene.physics.velocityFromRotation(angle, speed, body.velocity);
  }

  takeDamage(amount: number, fromX: number, fromY: number): boolean {
    if (!this.active) return false;
    this.hp -= amount;
    audio.sfx('hit');
    this.fx.flashSprite(this);
    this.fx.damageNumber(this.x, this.y - 20, amount);
    const angle = Phaser.Math.Angle.Between(fromX, fromY, this.x, this.y);
    this.knockback.set(Math.cos(angle) * 30, Math.sin(angle) * 30);
    this.onHpChange?.(Math.max(0, this.hp), this.maxHp);

    if (!this.phase2 && this.hp <= this.maxHp / 2) {
      this.enterPhase2();
    }
    if (this.hp <= 0) {
      this.die();
      return true;
    }
    return false;
  }

  private enterPhase2(): void {
    this.phase2 = true;
    this.fx.shake(0.01, 300);
    this.fx.hitStop(120, 0.05);
    this.setTint(0xffaaaa);
    this.scene.time.delayedCall(200, () => this.clearTint());
    // 阶段转换：一轮环形弹
    this.ringShot(16, 130);
  }

  private die(): void {
    audio.sfx('boss_die');
    this.fx.shake(0.015, 500);
    this.fx.hitStop(150, 0.05);
    // 连环爆炸
    for (let i = 0; i < 6; i++) {
      this.scene.time.delayedCall(i * 120, () => {
        this.fx.burst(
          this.x + Phaser.Math.Between(-30, 30),
          this.y + Phaser.Math.Between(-30, 30),
          0xffcc66,
          16,
          200,
        );
      });
    }
    this.onDefeated?.();
    this.disableBody(true, true);
    this.setVisible(false);
  }
}
