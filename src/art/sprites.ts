// 像素字符画数据：'.'=透明，其余字符查调色板
// 精灵 20x24（idle/walk 两帧），立绘 24x24
// 三人组：才羽桃(粉/短双马尾)、才羽绿(绿/垂双马尾)、爱丽丝(银白长发/环状光环)

export interface SpriteArt {
  palette: Record<string, number>;
  idle: string[];
  walk: string[];
  portrait: string[];
}

// ---------- 才羽桃 ----------
const MOMOI_PAL: Record<string, number> = {
  K: 0x2a1e28, // 描边
  P: 0xf59ab5, // 粉发
  p: 0xffc9d9, // 粉发高光
  S: 0xffe8dc, // 皮肤
  E: 0xe85c7a, // 眼(粉红)
  e: 0xffffff, // 眼高光
  M: 0xd98a8a, // 嘴
  R: 0xffb8c0, // 腮红
  W: 0xf2f5ff, // 制服白
  C: 0x4d7dd8, // 领结蓝
  D: 0x35426e, // 裙
  B: 0x3a3548, // 鞋
  H: 0xffd94f, // 光环
};

const MOMOI_BASE = [
  '......HHHHHHHH......',
  '....................',
  '.....KKKKKKKKKK.....',
  '....KPPPPPPPPPPK....',
  '..KKPPPPPPPPPPPPKK..',
  '.KPPKPPPPPPPPPPKPPK.',
  '.KPpKPPpPPPPpPPKpPK.',
  '.KPPKSSSSSSSSSSKPPK.',
  '..KKSSEESSSSEESSKK..',
  '....SSEeSSSSEeSS....',
  '....KSSSSMMSSSSK....',
  '.....KSSSSSSSSK.....',
  '......KKKKKKKK......',
  '.....KWWWWWWWWK.....',
  '....KWWCWWWWCWWK....',
  '....KWWWWWWWWWWK....',
  '....KSWWWWWWWWSK....',
  '.....KDDDDDDDDK.....',
  '....KDDDDDDDDDDK....',
  '.....KKKKKKKKKK.....',
];

export const MOMOI_ART: SpriteArt = {
  palette: MOMOI_PAL,
  idle: [
    ...MOMOI_BASE,
    '......SS....SS......',
    '......SS....SS......',
    '.....KBBK..KBBK.....',
    '....................',
  ],
  walk: [
    ...MOMOI_BASE,
    '.....SS......SS.....',
    '.....SS......SS.....',
    '....KBBK....KBBK....',
    '....................',
  ],
  portrait: [
    '........HHHHHHHH........',
    '........................',
    '......KKKKKKKKKKKK......',
    '....KKPPPPPPPPPPPPKK....',
    '...KPPPPPPPPPPPPPPPPK...',
    '..KPPPPPPPPPPPPPPPPPPK..',
    '.KPPKPPPPPPPPPPPPPPKPPK.',
    '.KPpKPPpPPPPPPPpPPPKpPK.',
    '.KPPKPSSSSSSSSSSSSPKPPK.',
    '.KPPKSSSSSSSSSSSSSSKPPK.',
    '.KPPSSSSSSSSSSSSSSSSPPK.',
    '..KKSSKEESSSSSSEEKSSKK..',
    '....SSKEeSSSSSSEeKSS....',
    '....SSSEESSSSSSEESSS....',
    '....KSRRSSSSSSSSRRSK....',
    '....KSSSSSMMMMSSSSSK....',
    '.....KSSSSSSSSSSSSK.....',
    '......KKSSSSSSSSKK......',
    '........KKKKKKKK........',
    '......KWWWWWWWWWWK......',
    '.....KWWWCWWWWCWWWK.....',
    '....KWWWWWWWWWWWWWWK....',
    '....KWWWWWWWWWWWWWWK....',
    '........................',
  ],
};

// ---------- 才羽绿 ----------
const MIDORI_PAL: Record<string, number> = {
  K: 0x1e2a20,
  G: 0x8ade90, // 绿发
  g: 0xc2f0c4, // 绿发高光
  S: 0xffe8dc,
  E: 0xe89c4f, // 眼(橙)
  e: 0xffffff,
  M: 0xd98a8a,
  R: 0xffb8c0,
  W: 0xf2f5ff,
  C: 0x4d7dd8,
  D: 0x35426e,
  B: 0x3a3548,
  H: 0xffd94f,
};

const MIDORI_BASE = [
  '......HHHHHHHH......',
  '....................',
  '.....KKKKKKKKKK.....',
  '....KGGGGGGGGGGK....',
  '..KKGGGGGGGGGGGGKK..',
  '.KGGKGGGGGGGGGGKGGK.',
  '.KGgKGGgGGGGgGGKgGK.',
  '.KGGKSSSSSSSSSSKGGK.',
  '.KGGSSKKSSSSKKSSGGK.',
  '.KGGSSEESSSSEESSGGK.',
  '.KGGKSSSSMMSSSSKGGK.',
  '.KGGKSSSSSSSSSSKGGK.',
  '.KGG..KKKKKKKK..GGK.',
  '.KGG.KWWWWWWWWK.GGK.',
  '.KGGKWWCWWWWCWWKGGK.',
  '.KgGKWWWWWWWWWWKGgK.',
  '....KSWWWWWWWWSK....',
  '.....KDDDDDDDDK.....',
  '....KDDDDDDDDDDK....',
  '.....KKKKKKKKKK.....',
];

export const MIDORI_ART: SpriteArt = {
  palette: MIDORI_PAL,
  idle: [
    ...MIDORI_BASE,
    '......SS....SS......',
    '......SS....SS......',
    '.....KBBK..KBBK.....',
    '....................',
  ],
  walk: [
    ...MIDORI_BASE,
    '.....SS......SS.....',
    '.....SS......SS.....',
    '....KBBK....KBBK....',
    '....................',
  ],
  portrait: [
    '........HHHHHHHH........',
    '........................',
    '......KKKKKKKKKKKK......',
    '....KKGGGGGGGGGGGGKK....',
    '...KGGGGGGGGGGGGGGGGK...',
    '..KGGGGGGGGGGGGGGGGGGK..',
    '.KGGKGGGGGGGGGGGGGGKGGK.',
    '.KGgKGGgGGGGGGGgGGGKgGK.',
    '.KGGKGSSSSSSSSSSSSGKGGK.',
    '.KGGKSSSSSSSSSSSSSSKGGK.',
    '.KGGSSSSSSSSSSSSSSSSGGK.',
    '.KGGSSKKKSSSSSSKKKSSGGK.',
    '.KGGSSKEESSSSSSEEKSSGGK.',
    '.KGGSSSEESSSSSSEESSSGGK.',
    '.KGGKSRRSSSSSSSSRRSKGGK.',
    '.KGGKSSSSSSMMSSSSSSKGGK.',
    '.KGG.KSSSSSSSSSSSSK.GGK.',
    '.KGG..KKSSSSSSSSKK..GGK.',
    '.KGG....KKKKKKKK....GGK.',
    '.KgG..KWWWWWWWWWWK..GgK.',
    '.....KWWWCWWWWCWWWK.....',
    '....KWWWWWWWWWWWWWWK....',
    '....KWWWWWWWWWWWWWWK....',
    '........................',
  ],
};

// ---------- 爱丽丝 ----------
const ALICE_PAL: Record<string, number> = {
  K: 0x282433,
  A: 0xdfe4f0, // 银白发
  a: 0xf7f9ff, // 发高光
  S: 0xffe8dc,
  E: 0x54c8f0, // 眼(蓝)
  e: 0xffffff,
  M: 0xd98a8a,
  R: 0xffb8c0,
  W: 0xf2f5ff,
  C: 0x4d7dd8,
  D: 0x35426e,
  B: 0x3a3548,
  H: 0xffd94f,
};

const ALICE_BASE = [
  '.....HHHHHHHHHH.....',
  '.....H........H.....',
  '.....KKKKKKKKKK.....',
  '....KAAAAAAAAAAK....',
  '..KKAAAAAAAAAAAAKK..',
  '.KAAKAAAAAAAAAAKAAK.',
  '.KAaKAAaAAAAaAAKaAK.',
  '.KAAKSSSSSSSSSSKAAK.',
  '.KAASSEESSSSEESSAAK.',
  '.KAASSEeSSSSEeSSAAK.',
  '.KAAKSSSSMMSSSSKAAK.',
  '.KAAKSSSSSSSSSSKAAK.',
  '.KAA..KKKKKKKK..AAK.',
  '.KAA.KWWWWWWWWK.AAK.',
  '.KAAKWWCWWWWCWWKAAK.',
  '.KAAKWWWWWWWWWWKAAK.',
  '.KAAKSWWWWWWWWSKAAK.',
  '.KAA.KDDDDDDDDK.AAK.',
  '.KAAKDDDDDDDDDDKAAK.',
  '.KAa.KKKKKKKKKK.aAK.',
];

export const ALICE_ART: SpriteArt = {
  palette: ALICE_PAL,
  idle: [
    ...ALICE_BASE,
    '..KA..SS....SS..AK..',
    '......SS....SS......',
    '.....KBBK..KBBK.....',
    '....................',
  ],
  walk: [
    ...ALICE_BASE,
    '..KA.SS......SS.AK..',
    '.....SS......SS.....',
    '....KBBK....KBBK....',
    '....................',
  ],
  portrait: [
    '........HHHHHHHH........',
    '.......H........H.......',
    '......KKKKKKKKKKKK......',
    '....KKAAAAAAAAAAAAKK....',
    '...KAAAAAAAAAAAAAAAAK...',
    '..KAAAAAAAAAAAAAAAAAAK..',
    '.KAAKAAAAAAAAAAAAAAKAAK.',
    '.KAaKAAaAAAAAAAaAAAKaAK.',
    '.KAAKASSSSSSSSSSSSAKAAK.',
    '.KAAKSSSSSSSSSSSSSSKAAK.',
    '.KAASSSSSSSSSSSSSSSSAAK.',
    '.KAASSKEESSSSSSEEKSSAAK.',
    '.KAASSKEeSSSSSSEeKSSAAK.',
    '.KAASSSEESSSSSSEESSSAAK.',
    '.KAAKSRRSSSSSSSSRRSKAAK.',
    '.KAAKSSSSSSMMSSSSSSKAAK.',
    '.KAA.KSSSSSSSSSSSSK.AAK.',
    '.KAA..KKSSSSSSSSKK..AAK.',
    '.KAA....KKKKKKKK....AAK.',
    '.KAA..KWWWWWWWWWWK..AAK.',
    '.KAA.KWWWCWWWWCWWWK.AAK.',
    '.KAAKWWWWWWWWWWWWWWKAAK.',
    '.KAaKWWWWWWWWWWWWWWKaAK.',
    '.KAA................AAK.',
  ],
};

export const CHARACTER_ART: Record<string, SpriteArt> = {
  momoi: MOMOI_ART,
  midori: MIDORI_ART,
  alice: ALICE_ART,
};
