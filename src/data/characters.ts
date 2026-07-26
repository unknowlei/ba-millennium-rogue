// 三位可选角色定义。M2 阶段将扩展武器机制/EX 技能字段。
export interface CharacterDef {
  id: 'momoi' | 'midori' | 'alice';
  name: string;
  title: string;
  texKey: string;
  color: number;
  colorCss: string;
  desc: string;
  // 基础数值
  maxHp: number;
  moveSpeed: number;
  fireRate: number; // 毫秒/发
  damage: number;
  bulletSpeed: number;
}

export const CHARACTERS: CharacterDef[] = [
  {
    id: 'momoi',
    name: '才羽桃',
    title: '游戏开发部 · 原画(自称)',
    texKey: 'p_momoi',
    color: 0xff9eb5,
    colorCss: '#ff9eb5',
    desc: '双持冲锋枪，高射速扇形散射。\n走位流，覆盖面广但单发伤害低。',
    maxHp: 6,
    moveSpeed: 175,
    fireRate: 130,
    damage: 4,
    bulletSpeed: 420,
  },
  {
    id: 'midori',
    name: '才羽绿',
    title: '游戏开发部 · 原画担当',
    texKey: 'p_midori',
    color: 0x7ee08a,
    colorCss: '#7ee08a',
    desc: '精准射手，单发高伤。\n自动索敌无人机僚机协同作战。',
    maxHp: 6,
    moveSpeed: 165,
    fireRate: 340,
    damage: 11,
    bulletSpeed: 520,
  },
  {
    id: 'alice',
    name: '爱丽丝',
    title: '游戏开发部 · 传说勇者',
    texKey: 'p_alice',
    color: 0xcfd8ea,
    colorCss: '#cfd8ea',
    desc: '电磁炮「光之剑」，可蓄力。\n蓄满穿透一整排敌人。邦邦卡邦！',
    maxHp: 6,
    moveSpeed: 155,
    fireRate: 420,
    damage: 14,
    bulletSpeed: 620,
  },
];
