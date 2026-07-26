import Phaser from 'phaser';
import { GAME_WIDTH, GAME_HEIGHT } from '../config';
import { CHARACTERS } from '../data/characters';

interface ResultData {
  victory: boolean;
  kills: number;
  coins: number;
  timeMs: number;
  charId: string;
  floor?: number;
  items?: number;
}

const WIN_LINES: Record<string, string> = {
  momoi: '通关啦！这就是游戏开发部的实力！',
  midori: '呼……总算是、结束了呢。',
  alice: '勇者爱丽丝，凯旋而归！邦邦卡邦！',
};

const LOSE_LINES: Record<string, string> = {
  momoi: '呜哇！？存、存档点在哪里！',
  midori: '对不起……我再试一次……',
  alice: '爱丽丝，需要复活药……',
};

export class ResultScene extends Phaser.Scene {
  constructor() {
    super('Result');
  }

  create(data: ResultData): void {
    const cx = GAME_WIDTH / 2;
    const def = CHARACTERS.find((c) => c.id === data.charId);

    this.add
      .text(cx, 150, data.victory ? 'STAGE CLEAR!' : 'GAME OVER', {
        fontFamily: 'monospace',
        fontSize: '52px',
        color: data.victory ? '#8ee5ff' : '#ff5566',
        fontStyle: 'bold',
      })
      .setOrigin(0.5);

    // 角色立绘 + 台词
    if (def) {
      this.add.image(cx - 220, 300, `portrait_${def.id}`).setScale(6);
      const line = data.victory ? WIN_LINES[def.id] : LOSE_LINES[def.id];
      this.add
        .text(cx - 220, 400, `「${line}」`, {
          fontFamily: 'sans-serif',
          fontSize: '15px',
          color: def.colorCss,
          fontStyle: 'italic',
          wordWrap: { width: 260 },
          align: 'center',
        })
        .setOrigin(0.5);
    }

    const seconds = Math.floor(data.timeMs / 1000);
    const lines = [
      `角色：${def?.name ?? '?'}`,
      `到达：第 ${data.floor ?? 1} 层`,
      `击破数：${data.kills}`,
      `收集道具：${data.items ?? 0} 个`,
      `金币：${data.coins}`,
      `用时：${Math.floor(seconds / 60)}分${seconds % 60}秒`,
    ];
    this.add
      .text(cx + 120, 300, lines.join('\n'), {
        fontFamily: 'sans-serif',
        fontSize: '19px',
        color: '#c8d4ee',
        align: 'left',
        lineSpacing: 10,
      })
      .setOrigin(0.5);

    const hint = this.add
      .text(cx, 440, '按 空格键 返回标题', {
        fontFamily: 'sans-serif',
        fontSize: '20px',
        color: '#ffffff',
      })
      .setOrigin(0.5);
    this.tweens.add({ targets: hint, alpha: 0.2, duration: 700, yoyo: true, repeat: -1 });

    this.input.keyboard!.once('keydown-SPACE', () => this.scene.start('Title'));
  }
}
