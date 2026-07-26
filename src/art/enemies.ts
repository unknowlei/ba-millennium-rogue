// 敌人像素画：主题为"游戏世界里的失控机器人/无人机"（呼应千年学院科技感）
// 16x16 基准，游戏内放大

export interface EnemyArt {
  palette: Record<string, number>;
  frames: string[][]; // 两帧动画
}

// 通用机械配色
const MECH = {
  K: 0x14181f, // 描边
  M: 0x3a4356, // 机身暗
  m: 0x525e78, // 机身亮
  W: 0x8ea0c0, // 高光
  R: 0xff5566, // 红眼
  r: 0xffb0b8, // 红眼高光
  O: 0xffa04f, // 橙
  C: 0x54c8f0, // 青
  G: 0x7ee08a, // 绿
  g: 0xc2f0c4, // 绿高光
  P: 0x9a6ad4, // 紫
  Y: 0xffd166, // 黄
};

// 追击者：圆形浮游炮，独眼
export const CHASER_ART: EnemyArt = {
  palette: MECH,
  frames: [
    [
      '.....KKKKKK.....',
      '...KKmmmmmmKK...',
      '..KmmWWmmmmmmK..',
      '.KmWWmmmmmmmmmK.',
      '.KmWmmKKKKmmmmK.',
      'KmmmKKRRRRKKmmmK',
      'KmmmKRRrrRRKmmmK',
      'KmmmKRRRRRRKmmmK',
      'KmmmKKRRRRKKmmmK',
      '.KmmmmKKKKmmmmK.',
      '.KMmmmmmmmmmMMK.',
      '..KMMmmmmmmMMK..',
      '...KKMMMMMMKK...',
      '.....KKKKKK.....',
      '....K......K....',
      '...K.K....K.K...',
    ],
    [
      '.....KKKKKK.....',
      '...KKmmmmmmKK...',
      '..KmmWWmmmmmmK..',
      '.KmWWmmmmmmmmmK.',
      '.KmWmmKKKKmmmmK.',
      'KmmmKKRRRRKKmmmK',
      'KmmmKRRrrRRKmmmK',
      'KmmmKRRRRRRKmmmK',
      'KmmmKKRRRRKKmmmK',
      '.KmmmmKKKKmmmmK.',
      '.KMmmmmmmmmmMMK.',
      '..KMMmmmmmmMMK..',
      '...KKMMMMMMKK...',
      '.....KKKKKK.....',
      '...K.K....K.K...',
      '....K......K....',
    ],
  ],
};

// 射手：炮塔机器人
export const SHOOTER_ART: EnemyArt = {
  palette: MECH,
  frames: [
    [
      '....KKKKKKKK....',
      '...KPPPPPPPPK...',
      '..KPPmPPPPmPPK..',
      '..KPPPPPPPPPPK..',
      '.KPPKKKKKKKKPPK.',
      '.KPKRRKKKKRRKPK.',
      '.KPKRrKKKKRrKPK.',
      '.KPKRRKKKKRRKPK.',
      '.KPPKKKKKKKKPPK.',
      '..KPPPPPPPPPPK..',
      '..KKPPPPPPPPKK..',
      '.KMMKKPPPPKKMMK.',
      '.KMMMKKKKKKMMMK.',
      '..KKMMMMMMMMKK..',
      '....KKKKKKKK....',
      '................',
    ],
    [
      '....KKKKKKKK....',
      '...KPPPPPPPPK...',
      '..KPPmPPPPmPPK..',
      '..KPPPPPPPPPPK..',
      '.KPPKKKKKKKKPPK.',
      '.KPKRRKKKKRRKPK.',
      '.KPKRRKKKKRRKPK.',
      '.KPKRrKKKKRrKPK.',
      '.KPPKKKKKKKKPPK.',
      '..KPPPPPPPPPPK..',
      '..KKPPPPPPPPKK..',
      '.KMMKKPPPPKKMMK.',
      '.KMMMKKKKKKMMMK.',
      '..KKMMMMMMMMKK..',
      '....KKKKKKKK....',
      '................',
    ],
  ],
};

// 坦克：重装步行机甲
export const TANK_ART: EnemyArt = {
  palette: MECH,
  frames: [
    [
      '..KKKKKKKKKKKK..',
      '.KOOOOOOOOOOOOK.',
      'KOOmmOOOOOOmmOOK',
      'KOOOOOOOOOOOOOOK',
      'KOKKKKKKKKKKKKOK',
      'KOKRRRKKKKRRRKOK',
      'KOKRrRKKKKRrRKOK',
      'KOKRRRKKKKRRRKOK',
      'KOKKKKKKKKKKKKOK',
      'KOOOOOOOOOOOOOOK',
      'KOOOKKOOOOKKOOOK',
      'KMMMMMMMMMMMMMMK',
      'KMKKMMMKKMMMKKMK',
      'KMKKMMMKKMMMKKMK',
      '.KKKKKKKKKKKKKK.',
      '..KK..KKKK..KK..',
    ],
    [
      '..KKKKKKKKKKKK..',
      '.KOOOOOOOOOOOOK.',
      'KOOmmOOOOOOmmOOK',
      'KOOOOOOOOOOOOOOK',
      'KOKKKKKKKKKKKKOK',
      'KOKRRRKKKKRRRKOK',
      'KOKRrRKKKKRrRKOK',
      'KOKRRRKKKKRRRKOK',
      'KOKKKKKKKKKKKKOK',
      'KOOOOOOOOOOOOOOK',
      'KOOOKKOOOOKKOOOK',
      'KMMMMMMMMMMMMMMK',
      'KMKKMMMKKMMMKKMK',
      'KMKKMMMKKMMMKKMK',
      '.KKKKKKKKKKKKKK.',
      '.KK..KKKK..KK...',
    ],
  ],
};

// 突进者：箭头型高速机
export const DASHER_ART: EnemyArt = {
  palette: MECH,
  frames: [
    [
      '.......KK.......',
      '......KOOK......',
      '.....KOOOOK.....',
      '....KOOmmOOK....',
      '...KOOmOOmOOK...',
      '..KOOOOOOOOOOK..',
      '..KOKKRRRRKKOK..',
      '.KOOKRRrrRRKOOK.',
      '.KOOKRRRRRRKOOK.',
      'KOOOOKKRRKKOOOOK',
      'KOMMOOKKKKOOMMOK',
      'KMKKMMMMMMMMKKMK',
      '.KK.KMMMMMMK.KK.',
      '....KKMMMMKK....',
      '.....KKKKKK.....',
      '................',
    ],
    [
      '.......KK.......',
      '......KOOK......',
      '.....KOOOOK.....',
      '....KOOmmOOK....',
      '...KOOmOOmOOK...',
      '..KOOOOOOOOOOK..',
      '..KOKKRRRRKKOK..',
      '.KOOKRRrrRRKOOK.',
      '.KOOKRRRRRRKOOK.',
      'KOOOOKKRRKKOOOOK',
      'KOMMOOKKKKOOMMOK',
      'KMKKMMMMMMMMKKMK',
      '.KK.KMMMMMMK.KK.',
      '....KKMMMMKK....',
      '....KK....KK....',
      '................',
    ],
  ],
};

// 召唤师：天线指挥机
export const SUMMONER_ART: EnemyArt = {
  palette: MECH,
  frames: [
    [
      '...K..KKKK..K...',
      '...CK.KCCK.KC...',
      '....K.KCCK.K....',
      '..KKKKKKKKKKKK..',
      '.KCCCCCCCCCCCCK.',
      'KCCmmCCCCCCmmCCK',
      'KCCCKKKKKKKKCCCK',
      'KCCKGGGKKGGGKCCK',
      'KCCKGgGKKGgGKCCK',
      'KCCKGGGKKGGGKCCK',
      'KCCCKKKKKKKKCCCK',
      'KCCCCCCCCCCCCCCK',
      '.KCCMMMMMMMMCCK.',
      '..KKMMMMMMMMKK..',
      '...KKKKKKKKKK...',
      '................',
    ],
    [
      '...K..KKKK..K...',
      '...CK.KCCK.KC...',
      '....KCKCCKCK....',
      '..KKKKKKKKKKKK..',
      '.KCCCCCCCCCCCCK.',
      'KCCmmCCCCCCmmCCK',
      'KCCCKKKKKKKKCCCK',
      'KCCKGGGKKGGGKCCK',
      'KCCKGgGKKGgGKCCK',
      'KCCKGGGKKGGGKCCK',
      'KCCCKKKKKKKKCCCK',
      'KCCCCCCCCCCCCCCK',
      '.KCCMMMMMMMMCCK.',
      '..KKMMMMMMMMKK..',
      '...KKKKKKKKKK...',
      '................',
    ],
  ],
};

// 小兵：迷你浮游球
export const MINION_ART: EnemyArt = {
  palette: MECH,
  frames: [
    [
      '....KKKK....',
      '..KKmmmmKK..',
      '.KmWmmmmmmK.',
      '.KmmKKKKmmK.',
      'KmmKRRRRKmmK',
      'KmmKRrRRKmmK',
      'KmmKKKKKKmmK',
      '.KMmmmmmMMK.',
      '..KKMMMMKK..',
      '....KKKK....',
      '...K....K...',
      '............',
    ],
    [
      '....KKKK....',
      '..KKmmmmKK..',
      '.KmWmmmmmmK.',
      '.KmmKKKKmmK.',
      'KmmKRRRRKmmK',
      'KmmKRrRRKmmK',
      'KmmKKKKKKmmK',
      '.KMmmmmmMMK.',
      '..KKMMMMKK..',
      '....KKKK....',
      '..K......K..',
      '............',
    ],
  ],
};

// 环绕者：环形悬浮机
export const ORBITER_ART: EnemyArt = {
  palette: { ...MECH, T: 0x50c8a8, t: 0x8ee8d0 },
  frames: [
    [
      '....KKKKKKKK....',
      '..KKTTTTTTTTKK..',
      '.KTTtKKKKKKtTTK.',
      '.KTtK......KtTK.',
      'KTTK..KKKK..KTTK',
      'KTTK.KRRRRK.KTTK',
      'KTTK.KRrRRK.KTTK',
      'KTTK.KRRRRK.KTTK',
      'KTTK..KKKK..KTTK',
      '.KTtK......KtTK.',
      '.KTTtKKKKKKtTTK.',
      '..KKTTTTTTTTKK..',
      '....KKKKKKKK....',
      '................',
      '................',
      '................',
    ],
    [
      '....KKKKKKKK....',
      '..KKTTTTTTTTKK..',
      '.KTTtKKKKKKtTTK.',
      '.KTtK......KtTK.',
      'KTTK..KKKK..KTTK',
      'KTTK.KRRRRK.KTTK',
      'KTTK.KRRrRK.KTTK',
      'KTTK.KRRRRK.KTTK',
      'KTTK..KKKK..KTTK',
      '.KTtK......KtTK.',
      '.KTTtKKKKKKtTTK.',
      '..KKTTTTTTTTKK..',
      '....KKKKKKKK....',
      '................',
      '................',
      '................',
    ],
  ],
};

export const ENEMY_ART: Record<string, EnemyArt> = {
  e_chaser: CHASER_ART,
  e_shooter: SHOOTER_ART,
  e_tank: TANK_ART,
  e_dasher: DASHER_ART,
  e_summoner: SUMMONER_ART,
  e_minion: MINION_ART,
  e_orbiter: ORBITER_ART,
};

// 优香（商店 NPC）：紫发双马尾 + 制服
export const YUUKA_ART = {
  palette: {
    K: 0x241e30,
    V: 0x9a8ae8, // 紫发
    v: 0xc4b8f8, // 紫发高光
    S: 0xffe8dc,
    E: 0x5470e8, // 蓝眼
    e: 0xffffff,
    M: 0xd98a8a,
    W: 0xf2f5ff,
    C: 0x4d7dd8,
    D: 0x35426e,
    H: 0xffd94f,
  } as Record<string, number>,
  sprite: [
    '......HHHHHHHH......',
    '....................',
    '.....KKKKKKKKKK.....',
    '....KVVVVVVVVVVK....',
    '..KKVVVVVVVVVVVVKK..',
    '.KVVKVVVVVVVVVVKVVK.',
    '.KVvKVVvVVVVvVVKvVK.',
    '.KVVKSSSSSSSSSSKVVK.',
    '.KVVSSEESSSSEESSVVK.',
    '.KVVSSEeSSSSEeSSVVK.',
    '.KVVKSSSSMMSSSSKVVK.',
    '.KVVKSSSSSSSSSSKVVK.',
    '.KVV..KKKKKKKK..VVK.',
    '.KVV.KWWWWWWWWK.VVK.',
    '.KVVKWWCWWWWCWWKVVK.',
    '.KVvKWWWWWWWWWWKvVK.',
    '....KSWWWWWWWWSK....',
    '.....KDDDDDDDDK.....',
    '....KDDDDDDDDDDK....',
    '.....KKKKKKKKKK.....',
  ],
};
