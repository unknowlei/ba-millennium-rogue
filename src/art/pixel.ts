import Phaser from 'phaser';

/** 像素字符画 → Phaser 纹理。'.' 为透明，其他字符查 palette。 */
export function registerPixelTexture(
  scene: Phaser.Scene,
  key: string,
  rows: string[],
  palette: Record<string, number>,
): void {
  const w = rows[0].length;
  const h = rows.length;
  const g = scene.add.graphics();
  for (let y = 0; y < h; y++) {
    const row = rows[y];
    if (row.length !== w) {
      throw new Error(`pixel art "${key}" row ${y} length ${row.length} != ${w}`);
    }
    for (let x = 0; x < w; x++) {
      const ch = row[x];
      if (ch === '.') continue;
      const color = palette[ch];
      if (color === undefined) {
        throw new Error(`pixel art "${key}" unknown char "${ch}" at ${x},${y}`);
      }
      g.fillStyle(color, 1).fillRect(x, y, 1, 1);
    }
  }
  g.generateTexture(key, w, h);
  g.destroy();
}
