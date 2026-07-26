// 全局配置常量
export const GAME_WIDTH = 960;
export const GAME_HEIGHT = 540;

// 房间布局
export const WALL_THICK = 48;
export const DOOR_SIZE = 96;

// 渲染深度
export const DEPTH = {
  FLOOR: 0,
  DECOR: 5,
  DOOR: 8,
  SHADOW: 9,
  ENTITY: 10,
  BULLET: 20,
  FX: 30,
  UI: 100,
} as const;

// 配色（BA 蓝白科技风基调）
export const PALETTE = {
  bg: 0x0a0e1a,
  floor: 0x1a2236,
  floorLine: 0x232d47,
  wall: 0x2e3a5c,
  wallEdge: 0x4a5a8a,
  uiBlue: 0x4db5ff,
  uiCyan: 0x8ee5ff,
  white: 0xffffff,
  danger: 0xff5566,
  gold: 0xffd166,
  momoi: 0xff9eb5,
  midori: 0x7ee08a,
  alice: 0xcfd8ea,
  aliceAccent: 0x6ee7ff,
} as const;

export const EVENTS = {
  HUD_UPDATE: 'hud-update',
  MINIMAP_UPDATE: 'minimap-update',
  FLOOR_CHANGE: 'floor-change',
} as const;
