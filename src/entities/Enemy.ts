import Phaser from 'phaser';
import { DEPTH, GAME_WIDTH, GAME_HEIGHT, WALL_THICK } from '../config';
import { Fx } from '../utils/fx';
import { Player } from './Player';
import { audio } from '../systems/audio';

export type EnemyKind =
  | 'chaser'
  | 'shooter'
  | 'tank'
  | 'dasher'
  | 'summoner'
  | 'minion'
  | 'orbiter';

interface EnemyStats {
  tex: string;
  hp: number;
  speed: number;
  touchDamage: number;
  coinDrop: [number, number];
  scale: number;
}

const STATS: Record<EnemyKind, EnemyStats> = {
  chaser: { tex: 'e_chaser', hp: 20, speed: 95, touchDamage: 1, coinDrop: [1, 2], scale: 1.6 },
  shooter: { tex: 'e_shooter', hp: 16, speed: 55, touchDamage: 1, coinDrop: [1, 3], scale: 1.6 },
  tank: { tex: 'e_tank', hp: 55, speed: 40, touchDamage: 1, coinDrop: [2, 4], scale: 2.2 },
  dasher: { tex: 'e_dasher', hp: 14, speed: 70, touchDamage: 1, coinDrop: [1, 3], scale: 1.5 },
  summoner: { tex: 'e_summoner', hp: 30, speed: 45, touchDamage: 1, coinDrop: [2, 4], scale: 1.9 },
  minion: { tex: 'e_minion', hp: 6, speed: 120, touchDamage: 1, coinDrop: [0, 1], scale: 1.2 },
  orbiter: { tex: 'e_orbiter', hp: 18, speed: 80, touchDamage: 1, coinDrop: [1, 3], scale: 1.6 },
};

export class Enemy extends Phaser.Physics.Arcade.Sprite {
  kind: EnemyKind = 'chaser';
  hp = 1;
  maxHpVal = 1;
  touchDamage = 1;
  coinDrop: [number, number] = [1, 2];

  protected speed = 60;
  protected fx!: Fx;
  protected target!: Player;
  protected enemyBullets!: Phaser.Physics.Arcade.Group;
  protected nextShotAt = 0;
  private knockback = new Phaser.Math.Vector2();
  // dasher 状态
  private dashState: 'wander' | 'aim' | 'dash' = 'wander';
  private dashVec = new Phaser.Math.Vector2();
  private stateUntil = 0;
  // orbiter 绕行方向
  private orbitSign = 1;
  // summoner 召唤回调
  onSummon?: (x: number, y: number) => void;

  constructor(scene: Phaser.Scene, x: number, y: number) {
    super(scene, x, y, 'e_chaser');
  }

  spawn(
    kind: EnemyKind,
    x: number,
    y: number,
    target: Player,
    enemyBullets: Phaser.Physics.Arcade.Group,
    fx: Fx,
    hpMul = 1,
  ): void {
    const s = STATS[kind];
    this.kind = kind;
    this.hp = Math.round(s.hp * hpMul);
    this.maxHpVal = this.hp;
    this.speed = s.speed;
    this.touchDamage = s.touchDamage;
    this.coinDrop = s.coinDrop;
    this.target = target;
    this.enemyBullets = enemyBullets;
    this.fx = fx;
    this.nextShotAt = this.scene.time.now + Phaser.Math.Between(600, 1400);
    this.dashState = 'wander';
    this.stateUntil = 0;
    this.orbitSign = Math.random() < 0.5 ? 1 : -1;
    this.knockback.set(0, 0);

    this.setTexture(s.tex);
    this.play(`${s.tex}_anim`);
    this.setActive(true).setVisible(true).setDepth(DEPTH.ENTITY).setAlpha(1).clearTint();
    const body = this.body as Phaser.Physics.Arcade.Body;
    body.enable = true;
    body.reset(x, y);
    const size = this.width * 0.7;
    body.setSize(size, size).setOffset((this.width - size) / 2, (this.height - size) / 2);

    this.setScale(0);
    this.scene.tweens.add({ targets: this, scale: s.scale, duration: 220, ease: 'Back.easeOut' });
  }

  override update(time: number): void {
    if (!this.active || !this.target.active) return;
    const body = this.body as Phaser.Physics.Arcade.Body;

    if (this.knockback.lengthSq() > 4) {
      body.setVelocity(this.knockback.x, this.knockback.y);
      this.knockback.scale(0.85);
      return;
    }

    const dx = this.target.x - this.x;
    const dy = this.target.y - this.y;
    const dist = Math.hypot(dx, dy) || 1;

    switch (this.kind) {
      case 'chaser':
      case 'tank':
      case 'minion':
        if (dist > 4) body.setVelocity((dx / dist) * this.speed, (dy / dist) * this.speed);
        break;

      case 'shooter': {
        const desired = 220;
        const dir = dist > desired ? 1 : -1;
        if (Math.abs(dist - desired) > 30) {
          body.setVelocity((dx / dist) * this.speed * dir, (dy / dist) * this.speed * dir);
        } else {
          body.setVelocity(0, 0);
        }
        if (time >= this.nextShotAt && dist < 420) {
          this.nextShotAt = time + Phaser.Math.Between(1300, 2000);
          this.fireAt(this.target.x, this.target.y, 180);
        }
        break;
      }

      case 'dasher':
        this.updateDasher(time, body, dx, dy, dist);
        break;

      case 'orbiter': {
        // 绕玩家旋转 + 缓慢逼近，间歇射击
        const tangX = (-dy / dist) * this.orbitSign;
        const tangY = (dx / dist) * this.orbitSign;
        const inward = dist > 160 ? 0.5 : -0.2;
        body.setVelocity(
          (tangX + (dx / dist) * inward) * this.speed,
          (tangY + (dy / dist) * inward) * this.speed,
        );
        if (time >= this.nextShotAt && dist < 380) {
          this.nextShotAt = time + Phaser.Math.Between(1600, 2400);
          this.fireAt(this.target.x, this.target.y, 160);
        }
        break;
      }

      case 'summoner': {
        // 远离玩家，定期召唤 minion
        if (dist < 260) {
          body.setVelocity((-dx / dist) * this.speed, (-dy / dist) * this.speed);
        } else {
          body.setVelocity(0, 0);
        }
        if (time >= this.nextShotAt) {
          this.nextShotAt = time + Phaser.Math.Between(3200, 4500);
          this.doSummon();
        }
        break;
      }
    }
  }

  private updateDasher(
    time: number,
    body: Phaser.Physics.Arcade.Body,
    dx: number,
    dy: number,
    dist: number,
  ): void {
    switch (this.dashState) {
      case 'wander':
        if (dist > 4) body.setVelocity((dx / dist) * this.speed, (dy / dist) * this.speed);
        if (dist < 240 && time >= this.stateUntil) {
          this.dashState = 'aim';
          this.stateUntil = time + 500;
          body.setVelocity(0, 0);
          this.setTint(0xffcc88); // 预警
        }
        break;
      case 'aim':
        body.setVelocity(0, 0);
        if (time >= this.stateUntil) {
          this.dashState = 'dash';
          this.stateUntil = time + 450;
          this.dashVec.set(dx / dist, dy / dist);
          this.clearTint();
        }
        break;
      case 'dash':
        body.setVelocity(this.dashVec.x * 340, this.dashVec.y * 340);
        if (time >= this.stateUntil) {
          this.dashState = 'wander';
          this.stateUntil = time + 800;
        }
        break;
    }
  }

  private doSummon(): void {
    this.fx.burst(this.x, this.y, 0x5c8ad4, 8, 90);
    for (let i = 0; i < 2; i++) {
      const ang = Math.random() * Math.PI * 2;
      const sx = Phaser.Math.Clamp(this.x + Math.cos(ang) * 50, WALL_THICK + 30, GAME_WIDTH - WALL_THICK - 30);
      const sy = Phaser.Math.Clamp(this.y + Math.sin(ang) * 50, WALL_THICK + 30, GAME_HEIGHT - WALL_THICK - 30);
      this.onSummon?.(sx, sy);
    }
  }

  protected fireAt(tx: number, ty: number, speed: number, angleOffset = 0): void {
    const b = this.enemyBullets.get(this.x, this.y, 'bullet_enemy') as Phaser.Physics.Arcade.Image;
    if (!b) return;
    b.setActive(true).setVisible(true).setDepth(DEPTH.BULLET);
    b.setData('damage', 1);
    const body = b.body as Phaser.Physics.Arcade.Body;
    body.enable = true;
    body.reset(this.x, this.y);
    body.setSize(6, 6);
    const angle = Phaser.Math.Angle.Between(this.x, this.y, tx, ty) + angleOffset;
    this.scene.physics.velocityFromRotation(angle, speed, body.velocity);
  }

  /** 返回 true 表示死亡 */
  takeDamage(amount: number, fromX: number, fromY: number): boolean {
    if (!this.active) return false;
    this.hp -= amount;
    audio.sfx('hit');
    this.fx.flashSprite(this);
    this.fx.damageNumber(this.x, this.y - 10, amount);
    const angle = Phaser.Math.Angle.Between(fromX, fromY, this.x, this.y);
    const force = this.kind === 'tank' ? 60 : 150;
    this.knockback.set(Math.cos(angle) * force, Math.sin(angle) * force);

    if (this.hp <= 0) {
      this.die();
      return true;
    }
    return false;
  }

  protected die(): void {
    audio.sfx('enemy_die');
    this.fx.burst(this.x, this.y, 0xff8899, 14, 160);
    this.fx.hitStop(35, 0.05);
    this.emit('died', this);
    this.disableBody(true, true);
  }
}
