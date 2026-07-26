import Phaser from 'phaser';

// Isaac 式楼层生成：网格上随机扩张房间，死胡同分配特殊房
export type RoomType = 'start' | 'normal' | 'item' | 'shop' | 'boss';

export interface RoomNode {
  x: number; // 网格坐标
  y: number;
  type: RoomType;
  visited: boolean;
  cleared: boolean;
  doors: { up: boolean; down: boolean; left: boolean; right: boolean };
}

export interface FloorMap {
  rooms: Map<string, RoomNode>;
  start: RoomNode;
}

const key = (x: number, y: number) => `${x},${y}`;

const DIRS = [
  { dx: 0, dy: -1, door: 'up', opposite: 'down' },
  { dx: 0, dy: 1, door: 'down', opposite: 'up' },
  { dx: -1, dy: 0, door: 'left', opposite: 'right' },
  { dx: 1, dy: 0, door: 'right', opposite: 'left' },
] as const;

export function generateFloor(roomCount: number, rng: Phaser.Math.RandomDataGenerator): FloorMap {
  // 反复尝试直到生成满足条件的楼层（房间数足够 + 至少 3 个死胡同）
  for (let attempt = 0; attempt < 50; attempt++) {
    const result = tryGenerate(roomCount, rng);
    if (result) return result;
  }
  // 兜底：最后一次强制返回
  return tryGenerate(roomCount, rng, true)!;
}

function tryGenerate(
  roomCount: number,
  rng: Phaser.Math.RandomDataGenerator,
  force = false,
): FloorMap | null {
  const rooms = new Map<string, RoomNode>();
  const makeRoom = (x: number, y: number): RoomNode => {
    const r: RoomNode = {
      x,
      y,
      type: 'normal',
      visited: false,
      cleared: false,
      doors: { up: false, down: false, left: false, right: false },
    };
    rooms.set(key(x, y), r);
    return r;
  };

  const start = makeRoom(0, 0);
  start.type = 'start';
  start.cleared = true;

  // 随机扩张
  const frontier: RoomNode[] = [start];
  while (rooms.size < roomCount && frontier.length > 0) {
    const from = frontier[rng.between(0, frontier.length - 1)];
    const dir = DIRS[rng.between(0, 3)];
    const nx = from.x + dir.dx;
    const ny = from.y + dir.dy;
    if (rooms.has(key(nx, ny))) continue;
    // 限制邻居数量，避免团块（保持 Isaac 式走廊感）
    const neighborCount = DIRS.filter((d) => rooms.has(key(nx + d.dx, ny + d.dy))).length;
    if (neighborCount > 1 && rng.frac() < 0.8) continue;
    const room = makeRoom(nx, ny);
    frontier.push(room);
  }

  if (rooms.size < roomCount && !force) return null;

  // 连门：相邻房间即连通
  for (const room of rooms.values()) {
    for (const d of DIRS) {
      if (rooms.has(key(room.x + d.dx, room.y + d.dy))) {
        room.doors[d.door] = true;
      }
    }
  }

  // 找死胡同（只有一个门且不是起点），按离起点距离排序
  const deadEnds = [...rooms.values()]
    .filter((r) => r.type !== 'start' && countDoors(r) === 1)
    .sort((a, b) => dist(b) - dist(a));

  if (deadEnds.length < 3 && !force) return null;

  // 分配特殊房：最远死胡同 = Boss；再取两个 = 道具房、商店
  if (deadEnds[0]) deadEnds[0].type = 'boss';
  if (deadEnds[1]) deadEnds[1].type = 'item';
  if (deadEnds[2]) deadEnds[2].type = 'shop';
  // 死胡同不足时从普通房挑（force 兜底路径）
  if (!deadEnds[1] || !deadEnds[2]) {
    const normals = [...rooms.values()].filter((r) => r.type === 'normal').sort((a, b) => dist(b) - dist(a));
    if (!deadEnds[1] && normals[0]) normals[0].type = 'item';
    if (!deadEnds[2] && normals[1]) normals[1].type = 'shop';
  }

  return { rooms, start };
}

function countDoors(r: RoomNode): number {
  return (+r.doors.up) + (+r.doors.down) + (+r.doors.left) + (+r.doors.right);
}

function dist(r: RoomNode): number {
  return Math.abs(r.x) + Math.abs(r.y);
}

export function roomAt(map: FloorMap, x: number, y: number): RoomNode | undefined {
  return map.rooms.get(key(x, y));
}
