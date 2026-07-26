import Phaser from 'phaser';
import { DEPTH } from '../config';
import { Player } from './Player';
import { Enemy } from './Enemy';
import { Fx } from '../utils/fx';

/** 绿的自动索敌无人机僚机。绕玩家悬浮，自动攻击最近敌人。 */
export class Drone extends Phaser.GameObjects.Image {
  private owner: Player;
  private enemies: Phaser.Physics.Arcade.Group;
  private bullets: Phaser.Physics.Arcade.Group;
  private fx: Fx;
  private orbitOffset: number;
  private nextShotAt = 0;
  private fireRate: number;
  private expireAt: number; // 0 = 永久

  constructor(
    scene: Phaser.Scene,
    owner: Player,
    enemies: Phaser.Physics.Arcade.Group,
    bullets: Phaser.Physics.Arcade.Group,
    fx: Fx,
    orbitOffset = 0,
    fireRate = 700,
    lifespanMs = 0,
  ) {
    super(scene, owner.x, owner.y, 'drone');
    this.owner = owner;
    this.enemies = enemies;
    this.bullets = bullets;
    this.fx = fx;
    this.orbitOffset = orbitOffset;
    this.fireRate = fireRate;
    this.expireAt = lifespanMs > 0 ? scene.time.now + lifespanMs : 0;
    scene.add.existing(this);
    this.setDepth(DEPTH.ENTITY + 1);
  }

  /** 返回 false 表示已过期需销毁 */
  tick(time: number): boolean {
    if (this.expireAt > 0 && time > this.expireAt) {
      this.fx.burst(this.x, this.y, 0x8ade90, 6, 80);
      this.destroy();
      return false;
    }

    // 绕玩家椭圆悬浮
    const t = time / 600 + this.orbitOffset;
    const tx = this.owner.x + Math.cos(t) * 34;
    const ty = this.owner.y + Math.sin(t) * 22 - 18;
    this.x = Phaser.Math.Linear(this.x, tx, 0.12);
    this.y = Phaser.Math.Linear(this.y, ty, 0.12);

    // 索敌射击
    if (time >= this.nextShotAt) {
      const target = this.findNearest();
      if (target) {
        this.nextShotAt = time + this.fireRate;
        this.shoot(target);
      }
    }
    return true;
  }

  private findNearest(): Enemy | null {
    let best: Enemy | null = null;
    let bestD = 380 * 380;
    this.enemies.getChildren().forEach((obj) => {
      const e = obj as Enemy;
      if (!e.active) return;
      const d = Phaser.Math.Distance.Squared(this.x, this.y, e.x, e.y);
      if (d < bestD) {
        bestD = d;
        best = e;
      }
    });
    return best;
  }

  private shoot(target: Enemy): void {
    const b = this.bullets.get(this.x, this.y, 'bullet_player') as Phaser.Physics.Arcade.Image;
    if (!b) return;
    b.setActive(true).setVisible(true).setDepth(DEPTH.BULLET).setTint(0x8ade90);
    b.setData('damage', Math.max(3, this.owner.stats.damage * 0.45));
    b.setData('pierce', 0);
    const body = b.body as Phaser.Physics.Arcade.Body;
    body.enable = true;
    body.reset(this.x, this.y);
    body.setSize(8, 8);
    const angle = Phaser.Math.Angle.Between(this.x, this.y, target.x, target.y);
    b.setRotation(angle);
    this.scene.physics.velocityFromRotation(angle, 480, body.velocity);
  }
}
