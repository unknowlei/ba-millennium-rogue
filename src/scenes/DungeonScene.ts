import Phaser from 'phaser';
import { GAME_WIDTH, GAME_HEIGHT, WALL_THICK, DOOR_SIZE, DEPTH, PALETTE, EVENTS } from '../config';
import { CHARACTERS } from '../data/characters';
import { generateFloor, FloorMap, RoomNode, roomAt } from '../systems/dungeonGen';
import { Player, PlayerKeys } from '../entities/Player';
import { Enemy, EnemyKind } from '../entities/Enemy';
import { Boss, BOSS_DEFS } from '../entities/Boss';
import { Drone } from '../entities/Drone';
import { Fx } from '../utils/fx';
import { bus } from '../utils/bus';
import { castEx } from '../systems/exSkills';
import { ItemDef, randomItems } from '../data/items';
import { audio } from '../systems/audio';

type Dir = 'up' | 'down' | 'left' | 'right';

const DIR_INFO: Record<Dir, { dx: number; dy: number; opposite: Dir }> = {
  up: { dx: 0, dy: -1, opposite: 'down' },
  down: { dx: 0, dy: 1, opposite: 'up' },
  left: { dx: -1, dy: 0, opposite: 'right' },
  right: { dx: 1, dy: 0, opposite: 'left' },
};

const MAX_FLOOR = 3;
const FLOOR_NAMES: Record<number, string> = {
  1: '第一层 · 千年学院教学楼',
  2: '第二层 · 地下服务器室',
  3: '第三层 · 游戏世界核心',
};

/** 可交互物（道具台座/商店商品/下层入口） */
interface Interactable {
  zone: Phaser.GameObjects.Zone;
  prompt: Phaser.GameObjects.Text;
  action: () => void;
  inRange: boolean;
}

export class DungeonScene extends Phaser.Scene {
  private player!: Player;
  private fx!: Fx;
  private floorMap!: FloorMap;
  private currentRoom!: RoomNode;
  private floorNum = 1;
  private rng!: Phaser.Math.RandomDataGenerator;

  private playerBullets!: Phaser.Physics.Arcade.Group;
  private enemyBullets!: Phaser.Physics.Arcade.Group;
  private enemies!: Phaser.Physics.Arcade.Group;
  private coins!: Phaser.Physics.Arcade.Group;
  private walls!: Phaser.Physics.Arcade.StaticGroup;

  private boss?: Boss;
  private bossColliders: Phaser.Physics.Arcade.Collider[] = [];
  private drones: Drone[] = [];
  private permDroneCount = 0;

  private roomLayer!: Phaser.GameObjects.Container;
  private doorZones: { dir: Dir; zone: Phaser.GameObjects.Zone; visual: Phaser.GameObjects.Rectangle }[] = [];
  private interactables: Interactable[] = [];
  private keyE!: Phaser.Input.Keyboard.Key;
  private keys!: PlayerKeys;
  private transitioning = false;
  private killCount = 0;
  private startTime = 0;
  /** 每层道具房/商店的道具缓存（离开房间再回来不刷新） */
  private itemRoomStock = new Map<string, ItemDef | null>();
  private shopStock = new Map<string, (ItemDef | null)[]>();

  constructor() {
    super('Dungeon');
  }

  create(data: { charId?: string }): void {
    const def = CHARACTERS.find((c) => c.id === data.charId) ?? CHARACTERS[2];
    this.fx = new Fx(this);
    this.transitioning = false;
    this.killCount = 0;
    this.floorNum = 1;
    this.startTime = this.time.now;
    this.boss = undefined;
    this.drones = [];
    this.permDroneCount = 0;
    this.itemRoomStock.clear();
    this.shopStock.clear();
    this.rng = new Phaser.Math.RandomDataGenerator([`${Date.now()}`]);

    this.playerBullets = this.physics.add.group({ classType: Phaser.Physics.Arcade.Image, maxSize: 150 });
    this.enemyBullets = this.physics.add.group({ classType: Phaser.Physics.Arcade.Image, maxSize: 120 });
    this.enemies = this.physics.add.group({ classType: Enemy, maxSize: 50, runChildUpdate: true });
    this.coins = this.physics.add.group({ maxSize: 80 });
    this.walls = this.physics.add.staticGroup();
    this.roomLayer = this.add.container(0, 0);

    const kb = this.input.keyboard!;
    this.keys = {
      up: kb.addKey('W'),
      down: kb.addKey('S'),
      left: kb.addKey('A'),
      right: kb.addKey('D'),
      shootUp: kb.addKey('UP'),
      shootDown: kb.addKey('DOWN'),
      shootLeft: kb.addKey('LEFT'),
      shootRight: kb.addKey('RIGHT'),
      dash: kb.addKey('SHIFT'),
      ex: kb.addKey('SPACE'),
    };
    this.keyE = kb.addKey('E');
    this.player = new Player(this, GAME_WIDTH / 2, GAME_HEIGHT / 2, def, this.keys, this.playerBullets, this.fx);

    // 绿：初始携带一台永久无人机
    if (def.id === 'midori') {
      this.addPermanentDrone();
    }

    this.setupCollisions();
    this.startFloor(1);
    audio.playBgm('battle');

    this.scene.launch('UI');
    this.time.delayedCall(0, () => this.pushHud());
  }

  // ---------- 楼层 ----------

  private startFloor(n: number): void {
    this.floorNum = n;
    this.boss = undefined;
    this.floorMap = generateFloor(8 + n * 2, this.rng);
    this.enterRoom(this.floorMap.start, undefined);
    this.announceFloor();
    bus.emit(EVENTS.FLOOR_CHANGE, { bossVisible: false });
  }

  private announceFloor(): void {
    const t = this.add
      .text(GAME_WIDTH / 2, GAME_HEIGHT / 2 - 100, FLOOR_NAMES[this.floorNum] ?? `第${this.floorNum}层`, {
        fontFamily: 'sans-serif',
        fontSize: '30px',
        color: '#8ee5ff',
        fontStyle: 'bold',
      })
      .setOrigin(0.5)
      .setDepth(DEPTH.UI)
      .setAlpha(0)
      .setShadow(0, 3, '#000', 6);
    this.tweens.add({
      targets: t,
      alpha: 1,
      duration: 400,
      hold: 1200,
      yoyo: true,
      onComplete: () => t.destroy(),
    });
  }

  // ---------- 碰撞 ----------

  private setupCollisions(): void {
    this.physics.add.collider(this.player, this.walls);
    this.physics.add.collider(this.enemies, this.walls);
    this.physics.add.collider(this.enemies, this.enemies);

    this.physics.add.overlap(this.playerBullets, this.enemies, (bObj, eObj) => {
      const b = bObj as Phaser.Physics.Arcade.Image;
      const e = eObj as Enemy;
      if (!b.active || !e.active) return;
      this.handleBulletHit(b, (dmg) => {
        const died = e.takeDamage(dmg, b.x, b.y);
        if (died) this.onEnemyDied(e);
      }, e);
    });

    this.physics.add.collider(this.playerBullets, this.walls, (bObj) => {
      const b = bObj as Phaser.Physics.Arcade.Image;
      this.fx.burst(b.x, b.y, 0x8ee5ff, 4, 60);
      b.disableBody(true, true);
    });
    this.physics.add.collider(this.enemyBullets, this.walls, (bObj) => {
      (bObj as Phaser.Physics.Arcade.Image).disableBody(true, true);
    });

    this.physics.add.overlap(this.enemyBullets, this.player, (_p, bObj) => {
      const b = bObj as Phaser.Physics.Arcade.Image;
      if (!b.active) return;
      if (this.player.takeDamage(1)) this.afterPlayerHit();
      b.disableBody(true, true);
    });
    this.physics.add.overlap(this.player, this.enemies, (_p, eObj) => {
      const e = eObj as Enemy;
      if (!e.active) return;
      if (this.player.takeDamage(e.touchDamage)) this.afterPlayerHit();
    });

    this.physics.add.overlap(this.player, this.coins, (_p, cObj) => {
      const c = cObj as Phaser.Physics.Arcade.Image;
      if (!c.active) return;
      this.player.coins += 1;
      audio.sfx('coin');
      this.fx.damageNumber(c.x, c.y, 1, '#ffd166');
      c.disableBody(true, true);
      this.pushHud();
    });
  }

  /** 处理子弹命中（含穿透逻辑） */
  private handleBulletHit(
    b: Phaser.Physics.Arcade.Image,
    applyDamage: (dmg: number) => void,
    target: object,
  ): void {
    const dmg = (b.getData('damage') as number) ?? 1;
    const pierce = (b.getData('pierce') as number) ?? 0;
    const hitSet = b.getData('hitSet') as Set<object> | undefined;
    if (hitSet) {
      if (hitSet.has(target)) return; // 已命中过同一目标
      hitSet.add(target);
    }
    applyDamage(dmg);
    if (pierce > 0) {
      b.setData('pierce', pierce - 1);
    } else {
      b.disableBody(true, true);
    }
  }

  private afterPlayerHit(): void {
    this.pushHud();
    if (this.player.hp <= 0) this.gameOver(false);
  }

  private onEnemyDied(e: Enemy): void {
    this.killCount++;
    this.player.addCost(this.player.stats.costGain);
    const bonus = this.player.stats.luck > 0 && Phaser.Math.Between(0, 4) < this.player.stats.luck ? 1 : 0;
    const n = Phaser.Math.Between(e.coinDrop[0], e.coinDrop[1]) + bonus;
    for (let i = 0; i < n; i++) this.dropCoin(e.x, e.y);
    this.pushHud();
    this.checkRoomClear();
  }

  private dropCoin(x: number, y: number): void {
    const c = this.coins.get(x, y, 'coin') as Phaser.Physics.Arcade.Image;
    if (!c) return;
    c.setActive(true).setVisible(true).setDepth(DEPTH.ENTITY - 1);
    const body = c.body as Phaser.Physics.Arcade.Body;
    body.enable = true;
    body.reset(x, y);
    body.setVelocity(Phaser.Math.Between(-90, 90), Phaser.Math.Between(-90, 90));
    body.setDrag(200, 200);
  }

  private checkRoomClear(): void {
    if (this.currentRoom.cleared) return;
    if (this.enemies.countActive(true) > 0) return;
    if (this.boss?.active) return;
    this.currentRoom.cleared = true;
    this.openDoors(true);
    audio.sfx('door');
    this.fx.shake(0.002, 120);
    this.pushMinimap();
  }

  // ---------- 房间 ----------

  private enterRoom(room: RoomNode, fromDir: Dir | undefined): void {
    this.currentRoom = room;
    room.visited = true;
    this.clearRoomObjects();
    this.buildRoomVisuals(room);
    this.buildWalls(room);

    if (fromDir) {
      const enterFrom = DIR_INFO[fromDir].opposite;
      const pos = this.doorPosition(enterFrom, 70);
      this.player.setPosition(pos.x, pos.y);
    } else {
      this.player.setPosition(GAME_WIDTH / 2, GAME_HEIGHT / 2);
    }
    // 无人机跟随瞬移
    this.drones.forEach((d) => d.setPosition(this.player.x, this.player.y - 20));

    if (!room.cleared && room.type === 'boss') {
      this.spawnBoss();
      this.openDoors(false);
      audio.playBgm('boss');
    } else if (!room.cleared && room.type === 'normal') {
      this.spawnEnemies(room);
      this.openDoors(false);
    } else {
      this.openDoors(true);
      bus.emit(EVENTS.FLOOR_CHANGE, { bossVisible: false });
    }

    if (room.type === 'item') this.setupItemRoom(room);
    if (room.type === 'shop') this.setupShopRoom(room);
    if (room.type === 'boss' && room.cleared) this.setupFloorExit();

    this.pushMinimap();
    this.cameras.main.fadeIn(120, 10, 14, 26);
  }

  private roomKey(room: RoomNode): string {
    return `${this.floorNum}:${room.x},${room.y}`;
  }

  private clearRoomObjects(): void {
    this.roomLayer.removeAll(true);
    this.walls.clear(true, true);
    this.doorZones.forEach((d) => d.zone.destroy());
    this.doorZones = [];
    this.interactables.forEach((i) => {
      i.zone.destroy();
      i.prompt.destroy();
    });
    this.interactables = [];
    [this.playerBullets, this.enemyBullets, this.coins].forEach((group) => {
      group.getChildren().forEach((obj) => {
        (obj as Phaser.Physics.Arcade.Image).disableBody(true, true);
      });
    });
    this.enemies.getChildren().forEach((obj) => (obj as Enemy).disableBody(true, true));
    this.bossColliders.forEach((c) => c.destroy());
    this.bossColliders = [];
    if (this.boss) {
      this.boss.destroy();
      this.boss = undefined;
    }
  }

  private buildRoomVisuals(room: RoomNode): void {
    const g = this.add.graphics().setDepth(DEPTH.FLOOR);
    // 楼层配色微调
    const floorColors = [PALETTE.floor, 0x1a2030, 0x201a30][this.floorNum - 1] ?? PALETTE.floor;
    g.fillStyle(floorColors, 1).fillRect(WALL_THICK, WALL_THICK, GAME_WIDTH - WALL_THICK * 2, GAME_HEIGHT - WALL_THICK * 2);
    g.lineStyle(1, PALETTE.floorLine, 0.6);
    for (let x = WALL_THICK; x <= GAME_WIDTH - WALL_THICK; x += 48) g.lineBetween(x, WALL_THICK, x, GAME_HEIGHT - WALL_THICK);
    for (let y = WALL_THICK; y <= GAME_HEIGHT - WALL_THICK; y += 48) g.lineBetween(WALL_THICK, y, GAME_WIDTH - WALL_THICK, y);
    g.fillStyle(PALETTE.wall, 1);
    g.fillRect(0, 0, GAME_WIDTH, WALL_THICK);
    g.fillRect(0, GAME_HEIGHT - WALL_THICK, GAME_WIDTH, WALL_THICK);
    g.fillRect(0, 0, WALL_THICK, GAME_HEIGHT);
    g.fillRect(GAME_WIDTH - WALL_THICK, 0, WALL_THICK, GAME_HEIGHT);
    g.lineStyle(2, PALETTE.wallEdge, 1).strokeRect(WALL_THICK, WALL_THICK, GAME_WIDTH - WALL_THICK * 2, GAME_HEIGHT - WALL_THICK * 2);
    this.roomLayer.add(g);

    (['up', 'down', 'left', 'right'] as Dir[]).forEach((dir) => {
      if (!room.doors[dir]) return;
      const pos = this.doorPosition(dir, WALL_THICK / 2);
      const horizontal = dir === 'up' || dir === 'down';
      const visual = this.add
        .rectangle(pos.x, pos.y, horizontal ? DOOR_SIZE : WALL_THICK, horizontal ? WALL_THICK : DOOR_SIZE, 0x101624)
        .setDepth(DEPTH.DOOR);
      this.roomLayer.add(visual);

      const zone = this.add.zone(pos.x, pos.y, horizontal ? DOOR_SIZE * 0.7 : WALL_THICK, horizontal ? WALL_THICK : DOOR_SIZE * 0.7);
      this.physics.add.existing(zone, true);
      this.physics.add.overlap(this.player, zone, () => this.tryTransition(dir));
      this.doorZones.push({ dir, zone, visual });
    });
  }

  private buildWalls(room: RoomNode): void {
    const addWall = (x: number, y: number, w: number, h: number) => {
      const r = this.add.rectangle(x + w / 2, y + h / 2, w, h);
      this.physics.add.existing(r, true);
      this.walls.add(r);
    };
    const midX = GAME_WIDTH / 2;
    const midY = GAME_HEIGHT / 2;
    const half = DOOR_SIZE / 2;

    if (room.doors.up) {
      addWall(0, 0, midX - half, WALL_THICK);
      addWall(midX + half, 0, GAME_WIDTH - midX - half, WALL_THICK);
    } else addWall(0, 0, GAME_WIDTH, WALL_THICK);
    if (room.doors.down) {
      addWall(0, GAME_HEIGHT - WALL_THICK, midX - half, WALL_THICK);
      addWall(midX + half, GAME_HEIGHT - WALL_THICK, GAME_WIDTH - midX - half, WALL_THICK);
    } else addWall(0, GAME_HEIGHT - WALL_THICK, GAME_WIDTH, WALL_THICK);
    if (room.doors.left) {
      addWall(0, 0, WALL_THICK, midY - half);
      addWall(0, midY + half, WALL_THICK, GAME_HEIGHT - midY - half);
    } else addWall(0, 0, WALL_THICK, GAME_HEIGHT);
    if (room.doors.right) {
      addWall(GAME_WIDTH - WALL_THICK, 0, WALL_THICK, midY - half);
      addWall(GAME_WIDTH - WALL_THICK, midY + half, WALL_THICK, GAME_HEIGHT - midY - half);
    } else addWall(GAME_WIDTH - WALL_THICK, 0, WALL_THICK, GAME_HEIGHT);
  }

  private doorPosition(dir: Dir, inset: number): Phaser.Math.Vector2 {
    switch (dir) {
      case 'up': return new Phaser.Math.Vector2(GAME_WIDTH / 2, inset);
      case 'down': return new Phaser.Math.Vector2(GAME_WIDTH / 2, GAME_HEIGHT - inset);
      case 'left': return new Phaser.Math.Vector2(inset, GAME_HEIGHT / 2);
      case 'right': return new Phaser.Math.Vector2(GAME_WIDTH - inset, GAME_HEIGHT / 2);
    }
  }

  private openDoors(open: boolean): void {
    this.doorZones.forEach((d) => {
      d.visual.setFillStyle(open ? 0x101624 : 0x552233);
      (d.zone.body as Phaser.Physics.Arcade.StaticBody).enable = open;
    });
  }

  private tryTransition(dir: Dir): void {
    if (this.transitioning || !this.currentRoom.cleared) return;
    const info = DIR_INFO[dir];
    const next = roomAt(this.floorMap, this.currentRoom.x + info.dx, this.currentRoom.y + info.dy);
    if (!next) return;
    this.transitioning = true;
    this.cameras.main.fadeOut(100, 10, 14, 26);
    this.cameras.main.once(Phaser.Cameras.Scene2D.Events.FADE_OUT_COMPLETE, () => {
      this.enterRoom(next, dir);
      this.transitioning = false;
    });
  }

  // ---------- 道具房 / 商店 / 层间入口 ----------

  private addInteractable(x: number, y: number, label: string, action: () => void): Interactable {
    const zone = this.add.zone(x, y, 60, 60);
    this.physics.add.existing(zone, true);
    const prompt = this.add
      .text(x, y - 46, label, {
        fontFamily: 'sans-serif',
        fontSize: '13px',
        color: '#ffffff',
        backgroundColor: '#0a0e1acc',
        padding: { x: 6, y: 3 },
        align: 'center',
      })
      .setOrigin(0.5)
      .setDepth(DEPTH.UI)
      .setVisible(false);
    const item: Interactable = { zone, prompt, action, inRange: false };
    this.physics.add.overlap(this.player, zone, () => {
      item.inRange = true;
    });
    this.interactables.push(item);
    return item;
  }

  private setupItemRoom(room: RoomNode): void {
    const key = this.roomKey(room);
    if (!this.itemRoomStock.has(key)) {
      this.itemRoomStock.set(key, randomItems(1, this.player.itemIds, this.rng)[0] ?? null);
    }
    const item = this.itemRoomStock.get(key);
    room.cleared = true;
    if (!item) return; // 已拿走

    const cx = GAME_WIDTH / 2;
    const cy = GAME_HEIGHT / 2;
    const pedestal = this.add.image(cx, cy + 10, 'pedestal').setDepth(DEPTH.DECOR);
    const icon = this.add
      .text(cx, cy - 14, item.icon, {
        fontFamily: 'sans-serif', fontSize: '24px', color: item.iconColor, fontStyle: 'bold',
      })
      .setOrigin(0.5)
      .setDepth(DEPTH.ENTITY);
    this.tweens.add({ targets: icon, y: cy - 20, duration: 900, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
    this.roomLayer.add([pedestal, icon]);

    this.addInteractable(cx, cy, `${item.name}\n${item.desc}\n[E] 拾取`, () => {
      this.acquireItem(item);
      this.itemRoomStock.set(key, null);
      pedestal.destroy();
      icon.destroy();
      const i = this.interactables[this.interactables.length - 1];
      i.zone.destroy();
      i.prompt.destroy();
      this.interactables = this.interactables.filter((x) => x !== i);
    });
  }

  private setupShopRoom(room: RoomNode): void {
    const key = this.roomKey(room);
    if (!this.shopStock.has(key)) {
      this.shopStock.set(key, randomItems(3, this.player.itemIds, this.rng));
    }
    const stock = this.shopStock.get(key)!;
    room.cleared = true;

    // 优香站柜台
    const yuuka = this.add.image(GAME_WIDTH / 2, WALL_THICK + 70, 'npc_yuuka').setDepth(DEPTH.ENTITY);
    const sign = this.add
      .text(GAME_WIDTH / 2, WALL_THICK + 34, '优香商店 · 概不赊账', {
        fontFamily: 'sans-serif', fontSize: '15px', color: '#8ea8e8', fontStyle: 'bold',
      })
      .setOrigin(0.5)
      .setDepth(DEPTH.DECOR);
    this.roomLayer.add([yuuka, sign]);

    const startX = GAME_WIDTH / 2 - 200;
    stock.forEach((item, idx) => {
      if (!item) return;
      const x = startX + idx * 200;
      const y = GAME_HEIGHT / 2 + 20;
      const pedestal = this.add.image(x, y + 10, 'pedestal').setDepth(DEPTH.DECOR);
      const icon = this.add
        .text(x, y - 14, item.icon, {
          fontFamily: 'sans-serif', fontSize: '22px', color: item.iconColor, fontStyle: 'bold',
        })
        .setOrigin(0.5)
        .setDepth(DEPTH.ENTITY);
      const price = this.add
        .text(x, y + 30, `${item.price} 金币`, {
          fontFamily: 'monospace', fontSize: '13px', color: '#ffd166',
        })
        .setOrigin(0.5)
        .setDepth(DEPTH.DECOR);
      this.roomLayer.add([pedestal, icon, price]);

      const inter = this.addInteractable(x, y, `${item.name} (${item.price}金币)\n${item.desc}\n[E] 购买`, () => {
        if (this.player.coins < item.price) {
          this.fx.damageNumber(this.player.x, this.player.y - 20, 0, '#ff5566');
          const warn = this.add
            .text(x, y - 60, '金币不足！', { fontFamily: 'sans-serif', fontSize: '14px', color: '#ff5566' })
            .setOrigin(0.5)
            .setDepth(DEPTH.UI);
          this.time.delayedCall(700, () => warn.destroy());
          return;
        }
        this.player.coins -= item.price;
        this.acquireItem(item);
        stock[idx] = null;
        pedestal.destroy();
        icon.destroy();
        price.destroy();
        inter.zone.destroy();
        inter.prompt.destroy();
        this.interactables = this.interactables.filter((x2) => x2 !== inter);
      });
    });
  }

  private acquireItem(item: ItemDef): void {
    audio.sfx('item');
    item.apply(this.player);
    this.player.itemIds.push(item.id);
    this.fx.burst(this.player.x, this.player.y, 0xffd166, 14, 120);
    // 获得道具横幅
    const banner = this.add
      .text(GAME_WIDTH / 2, GAME_HEIGHT / 2 - 120, `获得「${item.name}」！`, {
        fontFamily: 'sans-serif', fontSize: '22px', color: '#ffd166', fontStyle: 'bold',
      })
      .setOrigin(0.5)
      .setDepth(DEPTH.UI)
      .setShadow(0, 2, '#000', 4);
    this.tweens.add({
      targets: banner, y: banner.y - 20, alpha: 0, duration: 1300, ease: 'Cubic.easeOut',
      onComplete: () => banner.destroy(),
    });
    this.pushHud();
  }

  /** Boss 击破后生成下层入口 */
  private setupFloorExit(): void {
    if (this.floorNum >= MAX_FLOOR) return;
    const cx = GAME_WIDTH / 2;
    const cy = GAME_HEIGHT / 2;
    const hole = this.add.rectangle(cx, cy, 60, 60, 0x000000).setStrokeStyle(3, 0x8ee5ff).setDepth(DEPTH.DECOR);
    const label = this.add
      .text(cx, cy, '▼', { fontFamily: 'sans-serif', fontSize: '26px', color: '#8ee5ff' })
      .setOrigin(0.5)
      .setDepth(DEPTH.DECOR);
    this.roomLayer.add([hole, label]);
    this.addInteractable(cx, cy, '[E] 前往下一层', () => {
      this.transitioning = true;
      this.cameras.main.fadeOut(300, 0, 0, 0);
      this.cameras.main.once(Phaser.Cameras.Scene2D.Events.FADE_OUT_COMPLETE, () => {
        this.startFloor(this.floorNum + 1);
        this.transitioning = false;
      });
    });
  }

  // ---------- 敌人 / Boss 生成 ----------

  private spawnEnemyAt(kind: EnemyKind, x: number, y: number): Enemy | null {
    const e = this.enemies.get() as Enemy;
    if (!e) return null;
    const hpMul = 1 + (this.floorNum - 1) * 0.45;
    e.spawn(kind, x, y, this.player, this.enemyBullets, this.fx, hpMul);
    e.onSummon = (sx, sy) => {
      this.spawnEnemyAt('minion', sx, sy);
    };
    return e;
  }

  private spawnEnemies(room: RoomNode): void {
    const count = Phaser.Math.Between(3, 5) + Math.floor(this.floorNum / 2);
    // 楼层越深，敌人种类越丰富
    const pool: EnemyKind[] =
      this.floorNum === 1
        ? ['chaser', 'chaser', 'shooter', 'dasher', 'tank']
        : this.floorNum === 2
          ? ['chaser', 'shooter', 'dasher', 'orbiter', 'tank', 'summoner']
          : ['shooter', 'dasher', 'orbiter', 'tank', 'summoner', 'chaser'];

    for (let i = 0; i < count; i++) {
      const kind = pool[Phaser.Math.Between(0, pool.length - 1)];
      let x = 0, y = 0;
      for (let tries = 0; tries < 20; tries++) {
        x = Phaser.Math.Between(WALL_THICK + 60, GAME_WIDTH - WALL_THICK - 60);
        y = Phaser.Math.Between(WALL_THICK + 60, GAME_HEIGHT - WALL_THICK - 60);
        if (Phaser.Math.Distance.Between(x, y, this.player.x, this.player.y) > 180) break;
      }
      this.spawnEnemyAt(kind, x, y);
    }
  }

  private spawnBoss(): void {
    const def = BOSS_DEFS[this.floorNum];
    this.boss = new Boss(this, GAME_WIDTH / 2, GAME_HEIGHT / 2 - 80, def, this.player, this.enemyBullets, this.fx);
    this.boss.onSummon = (x, y) => {
      this.spawnEnemyAt('minion', x, y);
    };
    this.boss.onHpChange = (hp, maxHp) => {
      bus.emit(EVENTS.FLOOR_CHANGE, { bossVisible: true, bossName: def.name, bossHp: hp, bossMaxHp: maxHp });
    };
    this.boss.onDefeated = () => {
      this.killCount++;
      this.player.addCost(this.player.maxCost); // Boss 击杀回满
      for (let i = 0; i < 10; i++) this.dropCoin(this.boss!.x, this.boss!.y);
      bus.emit(EVENTS.FLOOR_CHANGE, { bossVisible: false });
      audio.playBgm('battle');
      this.time.delayedCall(900, () => {
        if (this.floorNum >= MAX_FLOOR) {
          this.gameOver(true);
        } else {
          this.currentRoom.cleared = true;
          this.openDoors(true);
          this.setupFloorExit();
          this.pushMinimap();
        }
      });
    };
    // Boss 子弹碰撞（记录 collider 便于清理）
    this.bossColliders.push(
      this.physics.add.collider(this.boss, this.walls),
      this.physics.add.overlap(this.playerBullets, this.boss, (bossObj, bObj) => {
        const b = bObj as Phaser.Physics.Arcade.Image;
        const boss = bossObj as Boss;
        if (!b.active || !boss.active) return;
        this.handleBulletHit(b, (dmg) => boss.takeDamage(dmg, b.x, b.y), boss);
      }),
      this.physics.add.overlap(this.player, this.boss, () => {
        if (!this.boss?.active) return;
        if (this.player.takeDamage(this.boss.touchDamage)) this.afterPlayerHit();
      }),
    );

    bus.emit(EVENTS.FLOOR_CHANGE, {
      bossVisible: true, bossName: def.name, bossHp: def.hp, bossMaxHp: def.hp,
    });
  }

  // ---------- EX / 无人机 ----------

  private addPermanentDrone(): void {
    const d = new Drone(this, this.player, this.enemies, this.playerBullets, this.fx, this.permDroneCount * 2.1, 700, 0);
    this.permDroneCount++;
    this.drones.push(d);
  }

  private tryCastEx(): void {
    const ok = castEx({
      scene: this,
      player: this.player,
      enemies: this.enemies,
      playerBullets: this.playerBullets,
      fx: this.fx,
      damageEnemy: (e, dmg, fx2, fy2) => {
        const died = e.takeDamage(dmg, fx2, fy2);
        if (died) this.onEnemyDied(e);
      },
      addDrone: (d) => this.drones.push(d),
    });
    if (ok) {
      // 爱丽丝 EX 也要打 Boss
      if (this.player.def.id === 'alice' && this.boss?.active) {
        const aim = this.player.lastAim;
        const angle = Math.atan2(aim.y, aim.x);
        const dirX = Math.cos(angle);
        const dirY = Math.sin(angle);
        this.time.delayedCall(320, () => {
          if (!this.boss?.active) return;
          const relX = this.boss.x - this.player.x;
          const relY = this.boss.y - this.player.y;
          const along = relX * dirX + relY * dirY;
          const perp = Math.abs(relX * dirY - relY * dirX);
          if (along > -20 && perp < 80) {
            this.boss.takeDamage(this.player.stats.damage * 6, this.player.x, this.player.y);
          }
        });
      }
      this.pushHud();
    }
  }

  // ---------- 结束 / HUD ----------

  private gameOver(victory: boolean): void {
    audio.stopBgm();
    if (victory) audio.sfx('ex');
    this.scene.stop('UI');
    this.scene.start('Result', {
      victory,
      kills: this.killCount,
      coins: this.player.coins,
      timeMs: this.time.now - this.startTime,
      charId: this.player.def.id,
      floor: this.floorNum,
      items: this.player.itemIds.length,
    });
  }

  private pushHud(): void {
    bus.emit(EVENTS.HUD_UPDATE, {
      hp: this.player.hp,
      maxHp: this.player.maxHp,
      cost: this.player.cost,
      maxCost: this.player.maxCost,
      coins: this.player.coins,
      floor: this.floorNum,
      charName: this.player.def.name,
      charColor: this.player.def.colorCss,
    });
  }

  private pushMinimap(): void {
    const rooms = [...this.floorMap.rooms.values()].map((r) => ({
      x: r.x,
      y: r.y,
      type: r.type,
      visited: r.visited,
      current: r === this.currentRoom,
    }));
    bus.emit(EVENTS.MINIMAP_UPDATE, rooms);
  }

  override update(time: number): void {
    this.player.update(time);
    this.boss?.update(time);

    // EX 释放
    if (Phaser.Input.Keyboard.JustDown(this.keys.ex)) {
      this.tryCastEx();
    }
    // Cost/血量实时刷新
    this.pushHud();

    // 无人机
    this.drones = this.drones.filter((d) => d.tick(time));

    // 交互提示
    this.interactables.forEach((i) => {
      if (i.inRange) {
        i.prompt.setVisible(true);
        if (Phaser.Input.Keyboard.JustDown(this.keyE)) i.action();
        i.inRange = false; // overlap 每帧重置
      } else {
        i.prompt.setVisible(false);
      }
    });

    // 越界子弹回收
    [this.playerBullets, this.enemyBullets].forEach((group) => {
      group.getChildren().forEach((obj) => {
        const b = obj as Phaser.Physics.Arcade.Image;
        if (b.active && (b.x < -20 || b.x > GAME_WIDTH + 20 || b.y < -20 || b.y > GAME_HEIGHT + 20)) {
          b.disableBody(true, true);
        }
      });
    });
  }
}
