import { ELEMENT_META } from '../data/trigrams.js';

function wrapText(ctx, text, maxWidth) {
  const lines = [];
  let line = '';
  for (const ch of text) {
    const test = line + ch;
    if (ctx.measureText(test).width > maxWidth && line) {
      lines.push(line);
      line = ch;
    } else {
      line = test;
    }
  }
  if (line) lines.push(line);
  return lines;
}

function drawPlumCorner(ctx, cx, cy, scale = 1) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(scale, scale);
  for (let i = 0; i < 5; i++) {
    ctx.save();
    ctx.rotate((i * Math.PI * 2) / 5);
    ctx.fillStyle = 'rgba(240, 184, 198, 0.72)';
    ctx.beginPath();
    ctx.ellipse(0, -14, 9, 13, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  ctx.fillStyle = '#f2cf88';
  ctx.beginPath();
  ctx.arc(0, 0, 5.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawHexCanvas(ctx, hex, cx, topY, role, movingIdx) {
  const barW = 140;
  const barH = 14;
  const gap = 22;
  const stepY = 26;
  const startX = cx - barW / 2;

  for (let row = 0; row < 6; row++) {
    const lineIdx = 5 - row;
    const isYang = hex.lines[lineIdx] === 1;
    const y = topY + row * stepY;
    const isMoving = lineIdx === movingIdx && (role === 'ben' || role === 'bian');

    ctx.save();
    if (isMoving) {
      ctx.fillStyle = role === 'ben' ? '#e85d46' : '#ffd884';
      ctx.shadowColor = role === 'ben' ? 'rgba(232, 93, 70, 0.75)' : 'rgba(255, 216, 132, 0.75)';
      ctx.shadowBlur = 12;
    } else {
      ctx.fillStyle = role === 'hu' ? '#9fd0c2' : '#e6c27b';
    }

    if (isYang) {
      ctx.fillRect(startX, y, barW, barH);
    } else {
      const segW = (barW - gap) / 2;
      ctx.fillRect(startX, y, segW, barH);
      ctx.fillRect(startX + segW + gap, y, segW, barH);
    }
    ctx.restore();

    if (isMoving && role === 'ben') {
      ctx.save();
      ctx.strokeStyle = '#ef6d56';
      ctx.lineWidth = 2.4;
      const mx = startX + barW + 22;
      const my = y + barH / 2;
      if (isYang) {
        ctx.beginPath();
        ctx.arc(mx, my, 7, 0, Math.PI * 2);
        ctx.stroke();
      } else {
        ctx.beginPath();
        ctx.moveTo(mx - 6, my - 6);
        ctx.lineTo(mx + 6, my + 6);
        ctx.moveTo(mx + 6, my - 6);
        ctx.lineTo(mx - 6, my + 6);
        ctx.stroke();
      }
      ctx.restore();
    }
  }
}

/**
 * 导出高清宋韵夜梅卦签长图（1080 × 1580 PNG）
 */
export function exportReadingCardPNG(reading) {
  const W = 1080;
  const H = 1660;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');

  // 夜墨青黛底色渐变
  const bg = ctx.createRadialGradient(W * 0.5, H * 0.25, 40, W * 0.5, H * 0.45, H * 0.85);
  bg.addColorStop(0, '#133136');
  bg.addColorStop(0.52, '#0a1c22');
  bg.addColorStop(1, '#050d11');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  // 鎏金双线边框
  ctx.strokeStyle = 'rgba(224, 186, 118, 0.72)';
  ctx.lineWidth = 3;
  ctx.strokeRect(42, 42, W - 84, H - 84);
  ctx.strokeStyle = 'rgba(224, 186, 118, 0.32)';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(56, 56, W - 112, H - 112);

  // 四角点梅
  drawPlumCorner(ctx, 92, 92, 1.0);
  drawPlumCorner(ctx, 134, 118, 0.58);
  drawPlumCorner(ctx, W - 92, 92, 1.0);
  drawPlumCorner(ctx, W - 134, 118, 0.58);
  drawPlumCorner(ctx, 92, H - 92, 0.9);
  drawPlumCorner(ctx, W - 92, H - 92, 0.9);

  // 标题
  ctx.textAlign = 'center';
  ctx.fillStyle = '#f3d9a4';
  ctx.font = '600 54px "Noto Serif SC", "Songti SC", Georgia, serif';
  ctx.fillText('寒 梅 星 仪 · 梅 花 易 数', W / 2, 148);

  const mq = reading.monthQi;
  const timeStr = new Date(reading.timestamp).toLocaleString('zh-CN', { hour12: false });
  ctx.fillStyle = 'rgba(227, 206, 168, 0.8)';
  ctx.font = '23px "Noto Serif SC", "Songti SC", serif';
  ctx.fillText(`${timeStr}  ·  ${mq.shortLabel}  ·  ${reading.method}`, W / 2, 194);

  ctx.fillStyle = 'rgba(159, 216, 200, 0.85)';
  ctx.font = '21px "Noto Serif SC", "Songti SC", serif';
  ctx.fillText(`月令五态：${mq.formula}`, W / 2, 230);

  let cursorY = 272;
  if (reading.question) {
    ctx.fillStyle = '#f8e6be';
    ctx.font = '29px "Noto Serif SC", "Songti SC", serif';
    ctx.fillText(`所问：${reading.question}`, W / 2, cursorY);
    cursorY += 42;
  }

  // 分隔金线
  const lineGrad = ctx.createLinearGradient(120, 0, W - 120, 0);
  lineGrad.addColorStop(0, 'rgba(224, 186, 118, 0)');
  lineGrad.addColorStop(0.5, 'rgba(224, 186, 118, 0.7)');
  lineGrad.addColorStop(1, 'rgba(224, 186, 118, 0)');
  ctx.strokeStyle = lineGrad;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(120, cursorY);
  ctx.lineTo(W - 120, cursorY);
  ctx.stroke();

  // 三卦区：本卦 / 互卦 / 变卦
  const panelTop = cursorY + 42;
  const cols = [
    { role: 'ben', title: '本 卦 · 始', hex: reading.ben, x: 222 },
    { role: 'hu', title: '互 卦 · 中', hex: reading.hu, x: 540 },
    { role: 'bian', title: '变 卦 · 终', hex: reading.bian, x: 858 },
  ];

  // 连接箭头
  ctx.fillStyle = 'rgba(226, 190, 124, 0.55)';
  ctx.font = '34px serif';
  ctx.fillText('→', 380, panelTop + 135);
  ctx.fillText('→', 698, panelTop + 135);

  cols.forEach((col) => {
    ctx.fillStyle = col.role === 'ben' ? '#f4d394' : col.role === 'hu' ? '#9fd0c2' : '#ffcf74';
    ctx.font = '600 26px "Noto Serif SC", "Songti SC", serif';
    ctx.fillText(col.title, col.x, panelTop + 18);

    drawHexCanvas(ctx, col.hex, col.x, panelTop + 56, col.role, reading.movingIdx);

    ctx.fillStyle = '#fbf0d8';
    ctx.font = '600 40px "Noto Serif SC", "Songti SC", serif';
    ctx.fillText(col.hex.name, col.x, panelTop + 264);

    ctx.fillStyle = 'rgba(226, 206, 170, 0.88)';
    ctx.font = '21px "Noto Serif SC", "Songti SC", serif';
    ctx.fillText(
      `上${col.hex.upper.name}${col.hex.upper.element}[${col.hex.upper.qi.label}] · 下${col.hex.lower.name}${col.hex.lower.element}[${col.hex.lower.qi.label}]`,
      col.x,
      panelTop + 302
    );
  });

  // 动爻 & 月令气数流转框
  const boxY = panelTop + 346;
  ctx.fillStyle = 'rgba(255, 240, 210, 0.045)';
  ctx.strokeStyle = 'rgba(224, 186, 118, 0.34)';
  ctx.lineWidth = 1.5;
  ctx.fillRect(96, boxY, W - 192, 314);
  ctx.strokeRect(96, boxY, W - 192, 314);

  ctx.textAlign = 'center';
  ctx.fillStyle = '#f27a63';
  ctx.font = '600 26px "Noto Serif SC", "Songti SC", serif';
  ctx.fillText(
    `动爻：${reading.movingYaoLabel}（第 ${reading.movingLine} 爻 · ${reading.movingChangeDesc}）`,
    W / 2,
    boxY + 46
  );

  const tiColor = ELEMENT_META[reading.tiTrigram.element].color;
  ctx.fillStyle = tiColor;
  ctx.font = '600 30px "Noto Serif SC", "Songti SC", serif';
  ctx.fillText(
    `体${reading.tiTrigram.name}${reading.tiTrigram.element}[${reading.tiTrigram.qi.fullLabel}] · 用${reading.yongTrigram.name}${reading.yongTrigram.element}[${reading.yongTrigram.qi.label}] ｜ ${reading.synthesis.verdict}`,
    W / 2,
    boxY + 94
  );

  ctx.fillStyle = '#eedab6';
  ctx.font = '23px "Noto Serif SC", "Songti SC", serif';
  const synthLines = wrapText(ctx, reading.synthesis.narrative, W - 252);
  synthLines.slice(0, 4).forEach((ln, i) => {
    ctx.fillText(ln, W / 2, boxY + 138 + i * 32);
  });

  ctx.fillStyle = 'rgba(159, 216, 200, 0.9)';
  ctx.font = '21px "Noto Serif SC", "Songti SC", serif';
  const timingLines = wrapText(ctx, reading.synthesis.timingHint, W - 252);
  timingLines.slice(0, 2).forEach((ln, i) => {
    ctx.fillText(ln, W / 2, boxY + 266 + i * 28);
  });

  // 卦辞与象曰
  let textY = boxY + 368;
  ctx.textAlign = 'left';
  ctx.fillStyle = '#e8c47e';
  ctx.font = '600 26px "Noto Serif SC", "Songti SC", serif';
  ctx.fillText(`【本卦 · ${reading.ben.name}】`, 104, textY);
  textY += 40;

  ctx.fillStyle = '#f7e9cc';
  ctx.font = '24px "Noto Serif SC", "Songti SC", serif';
  const guaLines = wrapText(ctx, `卦辞：${reading.ben.guaCi}`, W - 208);
  guaLines.forEach((ln) => {
    ctx.fillText(ln, 104, textY);
    textY += 36;
  });

  const xiangLines = wrapText(ctx, `象曰：${reading.ben.xiang}`, W - 208);
  xiangLines.forEach((ln) => {
    ctx.fillText(ln, 104, textY);
    textY += 36;
  });

  textY += 8;
  ctx.fillStyle = '#9fd0c2';
  ctx.font = '23px "Noto Serif SC", "Songti SC", serif';
  const huLines = wrapText(ctx, `互卦【${reading.hu.name}】：${reading.hu.hint}`, W - 208);
  huLines.forEach((ln) => {
    ctx.fillText(ln, 104, textY);
    textY += 34;
  });

  ctx.fillStyle = '#ffcf74';
  const bianLines = wrapText(ctx, `变卦【${reading.bian.name}】：${reading.bian.hint}`, W - 208);
  bianLines.forEach((ln) => {
    ctx.fillText(ln, 104, textY);
    textY += 34;
  });

  // 页脚随机熵指纹
  ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(214, 194, 158, 0.62)';
  ctx.font = '21px "Noto Serif SC", "Songti SC", serif';
  const fpText = reading.entropyMeta
    ? `真随机熵指纹 #${reading.entropyMeta.fingerprint} · CSPRNG 无偏抽卦 · 仅供文化研习参考`
    : '梅花易数推演 · 仅供传统文化研习参考';
  ctx.fillText(fpText, W / 2, H - 84);

  const link = document.createElement('a');
  link.download = `梅花易数-${reading.ben.name}-变-${reading.bian.name}.png`;
  link.href = canvas.toDataURL('image/png');
  link.click();
}
