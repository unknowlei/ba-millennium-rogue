import Phaser from 'phaser';
import { GAME_WIDTH, GAME_HEIGHT } from '../config';
import { audio } from '../systems/audio';

interface DialogLine {
  speaker: string;
  color: string;
  portrait?: string;
  text: string;
}

const SCRIPT: DialogLine[] = [
  { speaker: '桃', color: '#ff9eb5', portrait: 'portrait_momoi', text: '完成了！游戏开发部的最新作——《千年地下城》！' },
  { speaker: '绿', color: '#7ee08a', portrait: 'portrait_midori', text: '这次的 Roguelike 企划……应该、没有 bug 了吧。' },
  { speaker: '爱丽丝', color: '#cfd8ea', portrait: 'portrait_alice', text: '哦哦！勇者爱丽丝将第一个进行攻略！邦邦卡邦！' },
  { speaker: '桃', color: '#ff9eb5', portrait: 'portrait_momoi', text: '那就开始最终测试！按下启动键——' },
  { speaker: '？？？', color: '#ff5566', text: '——检测到异常进程。正在将测试者传送至游戏世界……' },
  { speaker: '绿', color: '#7ee08a', portrait: 'portrait_midori', text: '诶？屏幕在发光……呜哇！？' },
  { speaker: '系统', color: '#8ee5ff', text: '欢迎来到《千年地下城》。通关全部三层，即可返回现实。' },
];

export class IntroScene extends Phaser.Scene {
  private index = 0;
  private textObj!: Phaser.GameObjects.Text;
  private nameObj!: Phaser.GameObjects.Text;
  private portraitObj!: Phaser.GameObjects.Image;
  private typing?: Phaser.Time.TimerEvent;
  private fullText = '';

  constructor() {
    super('Intro');
  }

  create(): void {
    this.index = 0;

    // 背景：昏暗的部室
    const g = this.add.graphics();
    g.fillStyle(0x0d1220, 1).fillRect(0, 0, GAME_WIDTH, GAME_HEIGHT);
    g.lineStyle(1, 0x1a2440, 0.6);
    for (let x = 0; x < GAME_WIDTH; x += 40) g.lineBetween(x, 0, x, GAME_HEIGHT);
    for (let y = 0; y < GAME_HEIGHT; y += 40) g.lineBetween(0, y, GAME_WIDTH, y);
    // 一台发光的"游戏机"
    const screen = this.add.rectangle(GAME_WIDTH / 2, 200, 220, 140, 0x8ee5ff, 0.12).setStrokeStyle(2, 0x4db5ff);
    this.tweens.add({ targets: screen, fillAlpha: 0.3, duration: 800, yoyo: true, repeat: -1 });

    // 对话框
    this.add
      .rectangle(GAME_WIDTH / 2, 448, 860, 130, 0x101828, 0.94)
      .setStrokeStyle(2, 0x2e3a5c);
    this.portraitObj = this.add.image(120, 430, 'portrait_momoi').setScale(4).setVisible(false);
    this.nameObj = this.add.text(200, 398, '', {
      fontFamily: 'sans-serif', fontSize: '18px', fontStyle: 'bold',
    });
    this.textObj = this.add.text(200, 428, '', {
      fontFamily: 'sans-serif', fontSize: '17px', color: '#e8eef8',
      wordWrap: { width: 640 }, lineSpacing: 6,
    });
    this.add
      .text(GAME_WIDTH / 2, 522, '空格 继续 / ESC 跳过', {
        fontFamily: 'sans-serif', fontSize: '13px', color: '#5a6a8a',
      })
      .setOrigin(0.5);

    this.showLine();
    this.input.keyboard!.on('keydown-SPACE', () => this.advance());
    this.input.keyboard!.once('keydown-ESC', () => this.scene.start('CharSelect'));
  }

  private showLine(): void {
    const line = SCRIPT[this.index];
    this.nameObj.setText(line.speaker).setColor(line.color);
    if (line.portrait) {
      this.portraitObj.setTexture(line.portrait).setVisible(true);
    } else {
      this.portraitObj.setVisible(false);
    }
    // 打字机效果
    this.fullText = line.text;
    this.textObj.setText('');
    let i = 0;
    this.typing?.remove();
    this.typing = this.time.addEvent({
      delay: 28,
      repeat: this.fullText.length - 1,
      callback: () => {
        i++;
        this.textObj.setText(this.fullText.slice(0, i));
        if (i % 3 === 0) audio.sfx('ui_move');
      },
    });
  }

  private advance(): void {
    // 打字未完成 → 直接显示全部
    if (this.textObj.text.length < this.fullText.length) {
      this.typing?.remove();
      this.textObj.setText(this.fullText);
      return;
    }
    audio.sfx('ui_confirm');
    this.index++;
    if (this.index >= SCRIPT.length) {
      this.scene.start('CharSelect');
    } else {
      this.showLine();
    }
  }
}
