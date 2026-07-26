# 千年游戏开发部 - Millennium Rogue

碧蓝档案（Blue Archive）同人像素 Roguelike 游戏。操作千年学院游戏开发部的 **才羽桃、才羽绿、爱丽丝**，攻略被异常进程占领的《千年地下城》。

> 非官方粉丝作品，免费无盈利。Blue Archive © NEXON Games / Yostar

## 玩法

- **Isaac 式房间探索**：随机生成的三层地牢（教学楼 → 服务器室 → 游戏世界核心），清房开门、道具房、优香商店、Boss 战
- **三位可选角色，机制完全不同**：
  - 才羽桃：双枪扇形散射 / EX「弹幕扫射」
  - 才羽绿：精准射手 + 索敌无人机 / EX 召唤无人机群
  - 爱丽丝：蓄力电磁炮，满蓄穿透 / EX「光之剑」全屏光炮
- **Cost/EX 系统**：击杀回复 Cost，攒满释放 EX 技能（带 cut-in 台词演出）
- **22 种游戏开发梗道具**：祖传屎山代码、Debug 模式、首日补丁、金版母盘……
- **三层 Boss**：无人机母机 MK-II → 异常进程 VIRUS.EXE → 回转寿司机器人 Kaiten-FX Mk.0

## 操作

| 按键 | 功能 |
|---|---|
| WASD | 移动 |
| 方向键 | 四向射击（爱丽丝按住蓄力） |
| Shift | 冲刺（无敌帧） |
| 空格 | EX 技能（Cost 满时） |
| E | 交互（拾取/购买/下层） |

## 本地开发

```bash
npm install
npm run dev    # 开发服务器
npm run build  # 生产构建（输出 dist/）
```

技术栈：Phaser 3 + TypeScript + Vite。所有美术为程序内生成的像素画，音频为 WebAudio 程序化合成 8-bit 音效与 BGM，无外部素材依赖。
