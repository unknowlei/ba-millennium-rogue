import Phaser from 'phaser';
import { Player } from '../entities/Player';

/** 游戏开发部梗道具 */
export interface ItemDef {
  id: string;
  name: string;
  desc: string;
  price: number; // 商店价格
  icon: string; // 单字符图标（占位，M3 换像素图）
  iconColor: string;
  apply: (p: Player) => void;
}

export const ITEMS: ItemDef[] = [
  {
    id: 'legacy_code',
    name: '祖传屎山代码',
    desc: '没人敢动它。弹道 +1，但精度似乎变差了',
    price: 15, icon: '山', iconColor: '#b8860b',
    apply: (p) => { p.stats.extraShots += 1; },
  },
  {
    id: 'debug_mode',
    name: 'Debug 模式',
    desc: '伤害 +30%，看穿一切弱点',
    price: 20, icon: '虫', iconColor: '#7ee08a',
    apply: (p) => { p.stats.damage *= 1.3; },
  },
  {
    id: 'hotfix',
    name: '热修补丁',
    desc: '回复 2 点生命，临时修复不算修复',
    price: 8, icon: '补', iconColor: '#ff5566',
    apply: (p) => { p.heal(2); },
  },
  {
    id: 'crunch_coffee',
    name: '赶工咖啡',
    desc: '射速 +25%，代价是明天的自己',
    price: 18, icon: '咖', iconColor: '#a0764f',
    apply: (p) => { p.stats.fireRate *= 0.75; },
  },
  {
    id: 'optimization',
    name: '性能优化',
    desc: '移速 +20%，帧率就是生命',
    price: 15, icon: '速', iconColor: '#54c8f0',
    apply: (p) => { p.stats.moveSpeed *= 1.2; },
  },
  {
    id: 'dlc_pack',
    name: '大型 DLC',
    desc: '最大生命 +2 并回满，内容量惊人',
    price: 25, icon: 'DLC', iconColor: '#ffd166',
    apply: (p) => { p.maxHp += 2; p.heal(p.maxHp); },
  },
  {
    id: 'penetration_test',
    name: '穿透测试',
    desc: '子弹穿透 +1，QA 的执念',
    price: 22, icon: '穿', iconColor: '#cfd8ea',
    apply: (p) => { p.stats.pierce += 1; },
  },
  {
    id: 'gacha_ticket',
    name: '十连抽券',
    desc: '金币掉落大幅提升，欧气满满',
    price: 12, icon: '抽', iconColor: '#ffd166',
    apply: (p) => { p.stats.luck += 2; },
  },
  {
    id: 'energy_drink',
    name: '功能饮料',
    desc: '击杀回复 Cost +50%，熬夜神器',
    price: 16, icon: '能', iconColor: '#8ee5ff',
    apply: (p) => { p.stats.costGain *= 1.5; },
  },
  {
    id: 'bullet_patch',
    name: '弹速增强 Mod',
    desc: '弹速 +25%，民间高手的杰作',
    price: 14, icon: 'Mod', iconColor: '#9a6ad4',
    apply: (p) => { p.stats.bulletSpeed *= 1.25; },
  },
  {
    id: 'day_one_patch',
    name: '首日补丁',
    desc: '伤害 +15%、射速 +10%，发售即修复',
    price: 20, icon: '日', iconColor: '#ff9eb5',
    apply: (p) => { p.stats.damage *= 1.15; p.stats.fireRate *= 0.9; },
  },
  {
    id: 'spaghetti',
    name: '意大利面条代码',
    desc: '弹道 +2，没人知道为什么能跑',
    price: 28, icon: '面', iconColor: '#e8b84f',
    apply: (p) => { p.stats.extraShots += 2; },
  },
  {
    id: 'code_review',
    name: '代码评审',
    desc: '伤害 +20%，被指出问题才会成长',
    price: 18, icon: '审', iconColor: '#54c8f0',
    apply: (p) => { p.stats.damage *= 1.2; },
  },
  {
    id: 'agile_dev',
    name: '敏捷开发',
    desc: '移速 +15%、射速 +10%，快速迭代',
    price: 20, icon: '敏', iconColor: '#7ee08a',
    apply: (p) => { p.stats.moveSpeed *= 1.15; p.stats.fireRate *= 0.9; },
  },
  {
    id: 'server_upgrade',
    name: '服务器扩容',
    desc: '最大生命 +1，稳定压倒一切',
    price: 15, icon: '服', iconColor: '#5a6a8a',
    apply: (p) => { p.maxHp += 1; p.heal(1); },
  },
  {
    id: 'pixel_art',
    name: '精致像素图',
    desc: '桃画的！伤害 +10%、Cost 回复 +20%',
    price: 14, icon: '画', iconColor: '#ff9eb5',
    apply: (p) => { p.stats.damage *= 1.1; p.stats.costGain *= 1.2; },
  },
  {
    id: 'game_script',
    name: '优秀的企划书',
    desc: '绿写的！全属性小幅提升',
    price: 24, icon: '企', iconColor: '#7ee08a',
    apply: (p) => {
      p.stats.damage *= 1.08;
      p.stats.fireRate *= 0.95;
      p.stats.moveSpeed *= 1.08;
    },
  },
  {
    id: 'retro_cartridge',
    name: '复古卡带',
    desc: '爱丽丝的宝物！弹速 +15%、伤害 +12%',
    price: 22, icon: '卡', iconColor: '#cfd8ea',
    apply: (p) => { p.stats.bulletSpeed *= 1.15; p.stats.damage *= 1.12; },
  },
  {
    id: 'crowdfunding',
    name: '众筹成功',
    desc: '立即获得 30 金币，感谢金主',
    price: 5, icon: '筹', iconColor: '#ffd166',
    apply: (p) => { p.coins += 30; },
  },
  {
    id: 'overtime_pay',
    name: '加班费',
    desc: '金币 +15、回复 1 点生命，应得的',
    price: 10, icon: '加', iconColor: '#ffd166',
    apply: (p) => { p.coins += 15; p.heal(1); },
  },
  {
    id: 'ram_stick',
    name: '加根内存条',
    desc: '射速 +15%，硬件解决一切',
    price: 16, icon: '存', iconColor: '#8ee5ff',
    apply: (p) => { p.stats.fireRate *= 0.85; },
  },
  {
    id: 'gold_master',
    name: '金版母盘',
    desc: '伤害 +40%！开发完成的证明',
    price: 40, icon: '金', iconColor: '#ffd166',
    apply: (p) => { p.stats.damage *= 1.4; },
  },
];

export function randomItems(count: number, exclude: string[], rng: Phaser.Math.RandomDataGenerator): ItemDef[] {
  const pool = ITEMS.filter((i) => !exclude.includes(i.id));
  const picked: ItemDef[] = [];
  while (picked.length < count && pool.length > 0) {
    const idx = rng.between(0, pool.length - 1);
    picked.push(pool.splice(idx, 1)[0]);
  }
  return picked;
}
