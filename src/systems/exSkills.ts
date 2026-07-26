import Phaser from 'phaser';
import { GAME_WIDTH, GAME_HEIGHT, DEPTH } from '../config';
import { Player } from '../entities/Player';
import { Enemy } from '../entities/Enemy';
import { Drone } from '../entities/Drone';
import { Fx } from '../utils/fx';
import { audio } from '../systems/audio';

export interface ExContext {
  scene: Phaser.Scene;
  player: Player;
  enemies: Phaser.Physics.Arcade.Group;
  playerBullets: Phaser.Physics.Arcade.Group;
  fx: Fx;
  damageEnemy: (e: Enemy, dmg: number, fromX: number, fromY: number) => void;
  addDrone: (d: Drone) => void;
}

export const EX_LINES: Record<string, string> = {
  momoi: '火力全开！弹幕时间！',
  midori: '支援机，出击。',
  alice: '邦邦卡邦！！',
};

/** 释放 EX 技能。返回 false 表示 Cost 不足。 */
export function castEx(ctx: ExContext): boolean {
  const { player } = ctx;
  if (player.cost < player.maxCost) return false;
  player.cost = 0;

  audio.sfx('ex');
  showCutIn(ctx);
  switch (player.def.id) {
    case 'momoi':
      exMomoi(ctx);
      break;
    case 'midori':
      exMidori(ctx);
      break;
    case 'alice':
      exAlice(ctx);
      break;
  }
  return true;
}

/** cut-in 演出：角色立绘滑入 + 台词 */
function showCutIn(ctx: ExContext): void {
  const { scene, player } = ctx;
  const cy = GAME_HEIGHT / 2 - 40;

  const band = scene.add
    .rectangle(GAME_WIDTH / 2, cy, GAME_WIDTH, 110, 0x0a0e1a, 0.82)
    .setDepth(DEPTH.UI + 1)
    .setScale(1, 0);
  const portrait = scene.add
    .image(-80, cy, `portrait_${player.def.id}`)
    .setScale(4)
    .setDepth(DEPTH.UI + 2);
  const line = scene.add
    .text(GAME_WIDTH + 60, cy, EX_LINES[player.def.id], {
      fontFamily: 'sans-serif',
      fontSize: '30px',
      color: player.def.colorCss,
      fontStyle: 'bold',
    })
    .setOrigin(0.5)
    .setDepth(DEPTH.UI + 2)
    .setShadow(0, 3, '#000', 6);

  scene.tweens.add({ targets: band, scaleY: 1, duration: 110, ease: 'Cubic.easeOut' });
  scene.tweens.add({
    targets: portrait,
    x: GAME_WIDTH / 2 - 200,
    duration: 190,
    ease: 'Cubic.easeOut',
  });
  scene.tweens.add({
    targets: line,
    x: GAME_WIDTH / 2 + 110,
    duration: 190,
    ease: 'Cubic.easeOut',
  });

  scene.time.delayedCall(850, () => {
    scene.tweens.add({
      targets: [band, portrait, line],
      alpha: 0,
      duration: 160,
      onComplete: () => {
        band.destroy();
        portrait.destroy();
        line.destroy();
      },
    });
  });
}

/** 桃：弹幕扫射 — 5 秒射速+移速大幅提升 */
function exMomoi(ctx: ExContext): void {
  const { scene, player, fx } = ctx;
  player.rampageUntil = scene.time.now + 5000;
  fx.shake(0.004, 150);
  // 持续期粉色粒子环绕
  const emitter = scene.add
    .particles(0, 0, 'px', {
      speed: { min: 20, max: 60 },
      scale: { start: 1.8, end: 0 },
      lifespan: 300,
      tint: 0xff9eb5,
      frequency: 40,
      follow: player,
    })
    .setDepth(DEPTH.FX);
  scene.time.delayedCall(5000, () => emitter.destroy());
}

/** 绿：召唤 3 台临时无人机（12 秒），高射速 */
function exMidori(ctx: ExContext): void {
  const { scene, player, enemies, playerBullets, fx } = ctx;
  for (let i = 0; i < 3; i++) {
    const d = new Drone(
      scene,
      player,
      enemies,
      playerBullets,
      fx,
      (Math.PI * 2 * i) / 3 + 1,
      420,
      12000,
    );
    ctx.addDrone(d);
  }
  fx.burst(player.x, player.y, 0x8ade90, 16, 140);
}

/** 爱丽丝：光之剑 — 全屏直线大炮，命中路径上所有敌人 */
function exAlice(ctx: ExContext): void {
  const { scene, player, enemies, fx, damageEnemy } = ctx;
  const aim = player.lastAim;
  const angle = Math.atan2(aim.y, aim.x);

  scene.time.delayedCall(300, () => {
    if (!player.active) return;
    const len = Math.hypot(GAME_WIDTH, GAME_HEIGHT);
    const cx = player.x + Math.cos(angle) * (len / 2);
    const cy = player.y + Math.sin(angle) * (len / 2);

    // 光柱视觉：白芯 + 蓝光
    const outer = scene.add
      .rectangle(cx, cy, len, 90, 0x6ee7ff, 0.45)
      .setRotation(angle)
      .setDepth(DEPTH.FX);
    const core = scene.add
      .rectangle(cx, cy, len, 34, 0xffffff, 0.95)
      .setRotation(angle)
      .setDepth(DEPTH.FX + 1);

    fx.shake(0.014, 350);
    fx.hitStop(80, 0.05);

    // 路径判定：点到射线距离
    const dirX = Math.cos(angle);
    const dirY = Math.sin(angle);
    enemies.getChildren().forEach((obj) => {
      const e = obj as Enemy;
      if (!e.active) return;
      const relX = e.x - player.x;
      const relY = e.y - player.y;
      const along = relX * dirX + relY * dirY;
      if (along < -20) return; // 背后不判定
      const perp = Math.abs(relX * dirY - relY * dirX);
      if (perp < 60) {
        damageEnemy(e, player.stats.damage * 6, player.x, player.y);
      }
    });

    scene.tweens.add({
      targets: [outer, core],
      alpha: 0,
      scaleY: 0.1,
      duration: 420,
      ease: 'Cubic.easeIn',
      onComplete: () => {
        outer.destroy();
        core.destroy();
      },
    });
  });
}
