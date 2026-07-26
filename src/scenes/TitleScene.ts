import Phaser from 'phaser';
import { GAME_WIDTH, GAME_HEIGHT, PALETTE } from '../config';
import { CHARACTERS } from '../data/characters';
import { audio } from '../systems/audio';

export class TitleScene extends Phaser.Scene {
  constructor() {
    super('Title');
  }

  create(): void {
    const cx = GAME_WIDTH / 2;

    // 背景网格装饰
    const g = this.add.graphics();
    g.lineStyle(1, PALETTE.floorLine, 0.5);
    for (let x = 0; x < GAME_WIDTH; x += 32) g.lineBetween(x, 0, x, GAME_HEIGHT);
    for (let y = 0; y < GAME_HEIGHT; y += 32) g.lineBetween(0, y, GAME_WIDTH, y);

    this.add
      .text(cx, 150, '千年游戏开发部', {
        fontFamily: 'sans-serif',
        fontSize: '56px',
        color: '#8ee5ff',
        fontStyle: 'bold',
      })
      .setOrigin(0.5)
      .setShadow(0, 4, '#123', 8);

    this.add
      .text(cx, 215, '- MILLENNIUM ROGUE -', {
        fontFamily: 'monospace',
        fontSize: '22px',
        color: '#4db5ff',
      })
      .setOrigin(0.5);

    // 三人像素立绘展示
    CHARACTERS.forEach((c, i) => {
      const px = cx + (i - 1) * 130;
      const img = this.add.image(px, 305, `portrait_${c.id}`).setScale(4);
      this.tweens.add({
        targets: img,
        y: 298,
        duration: 1200 + i * 180,
        yoyo: true,
        repeat: -1,
        ease: 'Sine.easeInOut',
      });
    });

    const hint = this.add
      .text(cx, 420, '按 空格键 开始游戏', {
        fontFamily: 'sans-serif',
        fontSize: '24px',
        color: '#ffffff',
      })
      .setOrigin(0.5);
    this.tweens.add({ targets: hint, alpha: 0.2, duration: 700, yoyo: true, repeat: -1 });

    this.add
      .text(cx, 505, 'WASD 移动 / 方向键 射击 / Shift 冲刺 / 空格 EX技能 / E 交互', {
        fontFamily: 'sans-serif',
        fontSize: '15px',
        color: '#5a6a8a',
      })
      .setOrigin(0.5);

    this.add
      .text(cx, 528, '非官方粉丝作品 · Blue Archive © NEXON Games / Yostar · 免费同人游戏', {
        fontFamily: 'sans-serif',
        fontSize: '11px',
        color: '#3a4a6a',
      })
      .setOrigin(0.5);

    this.input.keyboard!.once('keydown-SPACE', () => {
      audio.init();
      audio.sfx('ui_confirm');
      audio.playBgm('title');
      this.scene.start('Intro');
    });
  }
}
