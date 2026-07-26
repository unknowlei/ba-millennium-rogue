import Phaser from 'phaser';
import { DEPTH } from '../config';

/** 手感反馈工具集：hit-stop、屏震、伤害数字、粒子爆裂 */
export class Fx {
  constructor(private scene: Phaser.Scene) {}

  /** 命中停顿：短暂减慢全局时间流速 */
  hitStop(ms = 45, scale = 0.05): void {
    const s = this.scene;
    if (s.time.timeScale !== 1) return; // 防叠加
    s.time.timeScale = scale;
    s.physics.world.timeScale = 1 / scale;
    s.tweens.timeScale = scale;
    s.time.delayedCall(ms * scale, () => {
      s.time.timeScale = 1;
      s.physics.world.timeScale = 1;
      s.tweens.timeScale = 1;
    });
  }

  shake(intensity = 0.004, duration = 90): void {
    this.scene.cameras.main.shake(duration, intensity);
  }

  damageNumber(x: number, y: number, value: number, color = '#ffffff'): void {
    const t = this.scene.add
      .text(x + Phaser.Math.Between(-6, 6), y - 8, `${Math.round(value)}`, {
        fontFamily: 'monospace',
        fontSize: '15px',
        color,
        fontStyle: 'bold',
      })
      .setOrigin(0.5)
      .setDepth(DEPTH.FX);
    this.scene.tweens.add({
      targets: t,
      y: y - 34,
      alpha: 0,
      duration: 450,
      ease: 'Cubic.easeOut',
      onComplete: () => t.destroy(),
    });
  }

  /** 死亡/命中粒子爆裂 */
  burst(x: number, y: number, tint: number, count = 10, speed = 120): void {
    const emitter = this.scene.add
      .particles(x, y, 'px', {
        speed: { min: speed * 0.4, max: speed },
        angle: { min: 0, max: 360 },
        scale: { start: 2.2, end: 0 },
        lifespan: { min: 200, max: 420 },
        quantity: count,
        tint,
        emitting: false,
      })
      .setDepth(DEPTH.FX);
    emitter.explode(count);
    this.scene.time.delayedCall(600, () => emitter.destroy());
  }

  /** 枪口火光 */
  muzzleFlash(x: number, y: number, angle: number, tint = 0xffe9a0): void {
    const flash = this.scene.add
      .image(x, y, 'px')
      .setScale(5, 2.5)
      .setRotation(angle)
      .setTint(tint)
      .setAlpha(0.9)
      .setDepth(DEPTH.FX);
    this.scene.time.delayedCall(40, () => flash.destroy());
  }

  flashSprite(target: Phaser.GameObjects.Sprite | Phaser.GameObjects.Image): void {
    target.setTintFill(0xffffff);
    this.scene.time.delayedCall(60, () => target.clearTint());
  }
}
