import Phaser from 'phaser';
import { PALETTE } from '../config';
import { registerPixelTexture } from '../art/pixel';
import { CHARACTER_ART } from '../art/sprites';
import { ENEMY_ART, YUUKA_ART } from '../art/enemies';
import { BOSS_ART } from '../art/bosses';

/**
 * BootScene：注册角色像素美术 + 程序化生成通用纹理。
 */
export class BootScene extends Phaser.Scene {
  constructor() {
    super('Boot');
  }

  create(): void {
    this.makeRectTex('px', 2, 2, 0xffffff);

    // 角色像素精灵（idle/walk 两帧 + 立绘）
    for (const [id, art] of Object.entries(CHARACTER_ART)) {
      registerPixelTexture(this, `p_${id}`, art.idle, art.palette);
      registerPixelTexture(this, `p_${id}_walk`, art.walk, art.palette);
      registerPixelTexture(this, `portrait_${id}`, art.portrait, art.palette);
      this.anims.create({
        key: `${id}_walk`,
        frames: [{ key: `p_${id}` }, { key: `p_${id}_walk` }],
        frameRate: 8,
        repeat: -1,
      });
      this.anims.create({
        key: `${id}_idle`,
        frames: [{ key: `p_${id}` }],
        frameRate: 1,
      });
    }

    // 无人机（绿的僚机）
    this.makeDroneTex();
    // 子弹
    this.makeBulletTex('bullet_player', 10, 4, 0x8ee5ff, 0xffffff);
    this.makeBulletTex('bullet_enemy', 8, 8, 0xff5566, 0xffb0b8);
    this.makeBulletTex('bullet_rail', 26, 6, 0x6ee7ff, 0xffffff);
    // 敌人像素画（两帧动画）
    for (const [key, art] of Object.entries(ENEMY_ART)) {
      registerPixelTexture(this, key, art.frames[0], art.palette);
      registerPixelTexture(this, `${key}_f2`, art.frames[1], art.palette);
      this.anims.create({
        key: `${key}_anim`,
        frames: [{ key }, { key: `${key}_f2` }],
        frameRate: 5,
        repeat: -1,
      });
    }
    // Boss 像素画
    for (const [key, art] of Object.entries(BOSS_ART)) {
      registerPixelTexture(this, key, art.frames[0], art.palette);
      registerPixelTexture(this, `${key}_f2`, art.frames[1], art.palette);
      this.anims.create({
        key: `${key}_anim`,
        frames: [{ key }, { key: `${key}_f2` }],
        frameRate: 4,
        repeat: -1,
      });
    }
    // 优香（商店 NPC）
    registerPixelTexture(this, 'npc_yuuka', YUUKA_ART.sprite, YUUKA_ART.palette);
    // 拾取物
    this.makeCoinTex();
    this.makeHeartTex();
    this.makeItemPedestalTex();
    this.scene.start('Title');
  }

  private makeRectTex(key: string, w: number, h: number, color: number): void {
    const g = this.add.graphics();
    g.fillStyle(color, 1).fillRect(0, 0, w, h);
    g.generateTexture(key, w, h);
    g.destroy();
  }

  private makeDroneTex(): void {
    const g = this.add.graphics();
    g.fillStyle(0x1e2a20, 1).fillRoundedRect(0, 3, 14, 8, 3);
    g.fillStyle(0x8ade90, 1).fillRoundedRect(1, 4, 12, 6, 2);
    g.fillStyle(0x54c8f0, 1).fillRect(5, 5, 4, 3); // 镜头
    g.fillStyle(0xc2f0c4, 1).fillRect(0, 0, 3, 2).fillRect(11, 0, 3, 2); // 旋翼
    g.generateTexture('drone', 14, 12);
    g.destroy();
  }

  private makeBulletTex(key: string, w: number, h: number, color: number, core: number): void {
    const g = this.add.graphics();
    g.fillStyle(color, 1).fillRoundedRect(0, 0, w, h, Math.min(w, h) / 2);
    g.fillStyle(core, 1).fillRoundedRect(w * 0.2, h * 0.25, w * 0.6, h * 0.5, h * 0.25);
    g.generateTexture(key, w, h);
    g.destroy();
  }

  private makeCoinTex(): void {
    const g = this.add.graphics();
    g.fillStyle(0xb8860b, 1).fillCircle(6, 6, 6);
    g.fillStyle(PALETTE.gold, 1).fillCircle(6, 6, 5);
    g.fillStyle(0xfff3c4, 1).fillCircle(4.5, 4.5, 2);
    g.generateTexture('coin', 12, 12);
    g.destroy();
  }

  private makeItemPedestalTex(): void {
    const g = this.add.graphics();
    g.fillStyle(0x2e3a5c, 1).fillRoundedRect(0, 20, 32, 10, 3);
    g.fillStyle(0x4a5a8a, 1).fillRoundedRect(2, 18, 28, 8, 3);
    g.generateTexture('pedestal', 32, 30);
    g.destroy();
  }

  private makeHeartTex(): void {
    const g = this.add.graphics();
    g.fillStyle(0xff5566, 1);
    g.fillCircle(4, 4, 4).fillCircle(10, 4, 4);
    g.fillTriangle(0.5, 6, 13.5, 6, 7, 13);
    g.generateTexture('heart', 14, 14);
    g.destroy();
  }
}
