import Phaser from 'phaser';
import { GAME_WIDTH, PALETTE } from '../config';
import { CHARACTERS } from '../data/characters';
import { audio } from '../systems/audio';

const SELECT_LINES: Record<string, string> = {
  momoi: '嘿嘿，包在我身上！桃的实力可是货真价实的！',
  midori: '我会认真瞄准的……姐姐也一起加油吧。',
  alice: '光之剑在手！爱丽丝，出击！邦邦卡邦！',
};

export class CharSelectScene extends Phaser.Scene {
  private index = 0;
  private cards: Phaser.GameObjects.Container[] = [];
  private quoteText!: Phaser.GameObjects.Text;
  private confirmed = false;

  constructor() {
    super('CharSelect');
  }

  create(): void {
    this.index = 0;
    this.cards = [];
    this.confirmed = false;

    this.add
      .text(GAME_WIDTH / 2, 48, '选择角色', {
        fontFamily: 'sans-serif',
        fontSize: '34px',
        color: '#8ee5ff',
        fontStyle: 'bold',
      })
      .setOrigin(0.5);

    const spacing = 280;
    const startX = GAME_WIDTH / 2 - spacing;
    CHARACTERS.forEach((c, i) => {
      const card = this.buildCard(startX + i * spacing, 265, i);
      this.cards.push(card);
    });

    // 台词栏
    this.quoteText = this.add
      .text(GAME_WIDTH / 2, 462, '', {
        fontFamily: 'sans-serif',
        fontSize: '17px',
        color: '#c8d4ee',
        fontStyle: 'italic',
      })
      .setOrigin(0.5);

    this.add
      .text(GAME_WIDTH / 2, 505, '← → 选择   空格 确认', {
        fontFamily: 'sans-serif',
        fontSize: '16px',
        color: '#5a6a8a',
      })
      .setOrigin(0.5);

    const kb = this.input.keyboard!;
    kb.on('keydown-LEFT', () => this.move(-1));
    kb.on('keydown-RIGHT', () => this.move(1));
    kb.on('keydown-A', () => this.move(-1));
    kb.on('keydown-D', () => this.move(1));
    kb.on('keydown-SPACE', () => this.confirm());

    this.refresh();
  }

  private buildCard(x: number, y: number, i: number): Phaser.GameObjects.Container {
    const c = CHARACTERS[i];
    const bg = this.add.rectangle(0, 0, 245, 330, 0x141b30).setStrokeStyle(2, 0x2e3a5c);
    // 立绘（大）
    const portrait = this.add.image(0, -85, `portrait_${c.id}`).setScale(5);
    const name = this.add
      .text(0, 8, c.name, {
        fontFamily: 'sans-serif',
        fontSize: '25px',
        color: c.colorCss,
        fontStyle: 'bold',
      })
      .setOrigin(0.5);
    const title = this.add
      .text(0, 38, c.title, { fontFamily: 'sans-serif', fontSize: '13px', color: '#7a8ab0' })
      .setOrigin(0.5);
    const desc = this.add
      .text(0, 95, c.desc, {
        fontFamily: 'sans-serif',
        fontSize: '13px',
        color: '#c8d4ee',
        align: 'center',
        lineSpacing: 5,
      })
      .setOrigin(0.5);
    return this.add.container(x, y, [bg, portrait, name, title, desc]);
  }

  private move(dir: number): void {
    if (this.confirmed) return;
    audio.sfx('ui_move');
    this.index = Phaser.Math.Wrap(this.index + dir, 0, CHARACTERS.length);
    this.refresh();
  }

  private refresh(): void {
    const c = CHARACTERS[this.index];
    this.quoteText.setText(`「${SELECT_LINES[c.id]}」`).setColor(c.colorCss);
    this.cards.forEach((card, i) => {
      const bg = card.getAt(0) as Phaser.GameObjects.Rectangle;
      const active = i === this.index;
      bg.setStrokeStyle(active ? 3 : 2, active ? PALETTE.uiBlue : 0x2e3a5c);
      card.setScale(active ? 1.06 : 0.95);
      card.setAlpha(active ? 1 : 0.6);
    });
  }

  /** 确认演出：选中卡片放大 + 闪光后进入游戏 */
  private confirm(): void {
    if (this.confirmed) return;
    this.confirmed = true;
    audio.sfx('ui_confirm');
    audio.stopBgm();
    const card = this.cards[this.index];
    const c = CHARACTERS[this.index];
    this.cards.forEach((other, i) => {
      if (i !== this.index) {
        this.tweens.add({ targets: other, alpha: 0, duration: 200 });
      }
    });
    this.tweens.add({
      targets: card,
      scale: 1.18,
      duration: 250,
      ease: 'Back.easeOut',
    });
    const flash = this.add
      .rectangle(GAME_WIDTH / 2, 270, GAME_WIDTH, 560, 0xffffff, 0)
      .setDepth(50);
    this.tweens.add({
      targets: flash,
      fillAlpha: 0.25,
      duration: 120,
      yoyo: true,
    });
    this.time.delayedCall(550, () => this.scene.start('Dungeon', { charId: c.id }));
  }
}
