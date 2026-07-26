import Phaser from 'phaser';

// 跨场景事件总线（Dungeon <-> UI）
export const bus = new Phaser.Events.EventEmitter();
