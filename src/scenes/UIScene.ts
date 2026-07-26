import Phaser from 'phaser';
import { GAME_WIDTH, GAME_HEIGHT, EVENTS } from '../config';
import { bus } from '../utils/bus';
import { RoomType } from '../systems/dungeonGen';

interface FloorData {
  bossVisible: boolean;
  bossName?: string;
  bossHp?: number;
  bossMaxHp?: number;
}

interface HudData {
  hp: number;
  maxHp: number;
  cost: number;
  maxCost: number;
  coins: number;
  floor: number;
  charName: string;
  charColor: string;
}

interface MinimapRoom {
  x: number;
  y: number;
  type: RoomType;
  visited: boolean;
  current: boolean;
}

export class UIScene extends Phaser.Scene {
  private hearts: Phaser.GameObjects.Image[] = [];
  private costBar!: Phaser.GameObjects.Rectangle;
  private costBarBg!: Phaser.GameObjects.Rectangle;
  private coinText!: Phaser.GameObjects.Text;
  private nameText!: Phaser.GameObjects.Text;
  private minimapG!: Phaser.GameObjects.Graphics;
  private floorText!: Phaser.GameObjects.Text;
  private bossBarBg!: Phaser.GameObjects.Rectangle;
  private bossBar!: Phaser.GameObjects.Rectangle;
  private bossNameText!: Phaser.GameObjects.Text;

  constructor() {
    super('UI');
  }

  create(): void {
    this.hearts = [];
    this.nameText = this.add.text(16, 10, '', { fontFamily: 'sans-serif', fontSize: '15px', fontStyle: 'bold' });

    // Cost 条
    this.costBarBg = this.add.rectangle(16, 58, 140, 8, 0x1a2236).setOrigin(0, 0.5).setStrokeStyle(1, 0x2e3a5c);
    this.costBar = this.add.rectangle(17, 58, 0, 6, 0x8ee5ff).setOrigin(0, 0.5);
    this.add.text(160, 51, 'EX', { fontFamily: 'monospace', fontSize: '12px', color: '#8ee5ff' });

    // 金币
    this.add.image(22, 80, 'coin');
    this.coinText = this.add.text(34, 72, '0', { fontFamily: 'monospace', fontSize: '15px', color: '#ffd166' });

    this.minimapG = this.add.graphics();

    // 楼层
    this.floorText = this.add
      .text(GAME_WIDTH - 24, 24, '', { fontFamily: 'sans-serif', fontSize: '14px', color: '#8ee5ff' })
      .setOrigin(1, 0.5);

    // Boss 血条（底部）
    this.bossBarBg = this.add
      .rectangle(GAME_WIDTH / 2, GAME_HEIGHT - 26, 520, 14, 0x1a2236)
      .setStrokeStyle(1, 0x4a5a8a)
      .setVisible(false);
    this.bossBar = this.add
      .rectangle(GAME_WIDTH / 2 - 258, GAME_HEIGHT - 26, 516, 10, 0xd45c5c)
      .setOrigin(0, 0.5)
      .setVisible(false);
    this.bossNameText = this.add
      .text(GAME_WIDTH / 2, GAME_HEIGHT - 46, '', {
        fontFamily: 'sans-serif', fontSize: '14px', color: '#ffb0b8', fontStyle: 'bold',
      })
      .setOrigin(0.5)
      .setVisible(false);

    bus.on(EVENTS.HUD_UPDATE, this.onHud, this);
    bus.on(EVENTS.MINIMAP_UPDATE, this.onMinimap, this);
    bus.on(EVENTS.FLOOR_CHANGE, this.onFloor, this);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      bus.off(EVENTS.HUD_UPDATE, this.onHud, this);
      bus.off(EVENTS.MINIMAP_UPDATE, this.onMinimap, this);
      bus.off(EVENTS.FLOOR_CHANGE, this.onFloor, this);
    });
  }

  private onFloor(d: FloorData): void {
    this.bossBarBg.setVisible(d.bossVisible);
    this.bossBar.setVisible(d.bossVisible);
    this.bossNameText.setVisible(d.bossVisible);
    if (d.bossVisible && d.bossHp !== undefined && d.bossMaxHp) {
      this.bossBar.width = Math.max(0, (d.bossHp / d.bossMaxHp) * 516);
      this.bossNameText.setText(d.bossName ?? '');
    }
  }

  private onHud(d: HudData): void {
    this.nameText.setText(d.charName).setColor(d.charColor);

    // 血量
    if (this.hearts.length !== d.maxHp) {
      this.hearts.forEach((h) => h.destroy());
      this.hearts = [];
      for (let i = 0; i < d.maxHp; i++) {
        this.hearts.push(this.add.image(22 + i * 18, 36, 'heart'));
      }
    }
    this.hearts.forEach((h, i) => h.setAlpha(i < d.hp ? 1 : 0.18));

    this.costBar.width = Math.max(0, (d.cost / d.maxCost) * 138);
    this.costBar.setFillStyle(d.cost >= d.maxCost ? 0xffffff : 0x8ee5ff);
    this.coinText.setText(`${d.coins}`);
    this.floorText.setText(`${d.floor}F`);
  }

  private onMinimap(rooms: MinimapRoom[]): void {
    const g = this.minimapG;
    g.clear();
    const cell = 14;
    const gap = 2;
    const originX = GAME_WIDTH - 90;
    const originY = 50;

    rooms.forEach((r) => {
      // 未访问且不与已访问相邻的房间不显示
      if (!r.visited) {
        const adjacent = rooms.some(
          (o) => o.visited && Math.abs(o.x - r.x) + Math.abs(o.y - r.y) === 1,
        );
        if (!adjacent) return;
      }
      const px = originX + r.x * (cell + gap);
      const py = originY + r.y * (cell + gap);
      let color = 0x2e3a5c;
      if (r.visited) color = 0x5a6a8a;
      if (r.type === 'boss') color = 0xaa3344;
      if (r.type === 'item') color = 0xccaa33;
      if (r.type === 'shop') color = 0x33aa77;
      const alpha = r.visited ? 1 : 0.45;
      g.fillStyle(color, alpha).fillRect(px, py, cell, cell);
      if (r.current) {
        g.lineStyle(2, 0xffffff, 1).strokeRect(px - 1, py - 1, cell + 2, cell + 2);
      }
    });
  }
}
