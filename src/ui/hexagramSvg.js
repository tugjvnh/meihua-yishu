import { ELEMENT_META } from '../data/trigrams.js';

/**
 * 渲染高精度 SVG 六爻卦画
 * @param {object} hex 卦对象（含 lines: [初..上], upper, lower）
 * @param {object} opts { role: 'ben'|'hu'|'bian', movingIdx?: number, tiPosition?: 'upper'|'lower' }
 */
export function renderHexagramSVG(hex, opts = {}) {
  const { role = 'ben', movingIdx = -1, tiPosition = null } = opts;
  const width = 178;
  const height = 132;
  const barX = 44;
  const barW = 90;
  const barH = 10;
  const gap = 14;
  const lineSpacing = 20;
  const topPad = 14;

  // 自上而下绘制：row 0 对应上爻(index 5)，row 5 对应初爻(index 0)
  const yaoMarkup = [];
  for (let row = 0; row < 6; row++) {
    const lineIdx = 5 - row;
    const isYang = hex.lines[lineIdx] === 1;
    const y = topPad + row * lineSpacing;
    const isMoving = lineIdx === movingIdx && (role === 'ben' || role === 'bian');

    let fill = '#e8c47e';
    let filterAttr = '';
    if (role === 'hu') {
      fill = '#a5d3c6';
    }
    if (isMoving) {
      fill = role === 'ben' ? '#e65b45' : '#ffcf74';
      filterAttr = role === 'ben' ? ' filter="url(#glow-cinnabar)"' : ' filter="url(#glow-gold)"';
    }

    if (isYang) {
      yaoMarkup.push(
        `<rect x="${barX}" y="${y}" width="${barW}" height="${barH}" rx="2.5" fill="${fill}"${filterAttr} class="${isMoving ? 'yao-moving' : ''}" />`
      );
    } else {
      const segW = (barW - gap) / 2;
      yaoMarkup.push(
        `<g fill="${fill}"${filterAttr} class="${isMoving ? 'yao-moving' : ''}">` +
          `<rect x="${barX}" y="${y}" width="${segW}" height="${barH}" rx="2.5" />` +
          `<rect x="${barX + segW + gap}" y="${y}" width="${segW}" height="${barH}" rx="2.5" />` +
        `</g>`
      );
    }

    // 右侧动爻 / 变爻标记
    if (isMoving) {
      const cy = y + barH / 2;
      if (role === 'ben') {
        // 老阳 ○ / 老阴 ×
        if (isYang) {
          yaoMarkup.push(
            `<circle cx="${barX + barW + 17}" cy="${cy}" r="5.5" fill="none" stroke="#ef6c54" stroke-width="1.8" />`
          );
        } else {
          const cx = barX + barW + 17;
          yaoMarkup.push(
            `<path d="M${cx - 4.5} ${cy - 4.5} L${cx + 4.5} ${cy + 4.5} M${cx + 4.5} ${cy - 4.5} L${cx - 4.5} ${cy + 4.5}" stroke="#ef6c54" stroke-width="1.8" stroke-linecap="round" />`
          );
        }
        yaoMarkup.push(
          `<text x="${barX + barW + 29}" y="${cy + 4}" fill="#f27a63" font-size="11" font-family="Noto Serif SC, Songti SC, serif">动</text>`
        );
      } else {
        yaoMarkup.push(
          `<circle cx="${barX + barW + 15}" cy="${cy}" r="3.4" fill="#ffd98c" />` +
          `<text x="${barX + barW + 24}" y="${cy + 4}" fill="#ffd98c" font-size="11" font-family="Noto Serif SC, Songti SC, serif">变</text>`
        );
      }
    }
  }

  // 左侧上下卦括号与体用/五行标注
  const upperTop = topPad + 2;
  const upperBot = topPad + 2 * lineSpacing + barH - 2;
  const upperMid = (upperTop + upperBot) / 2;
  const lowerTop = topPad + 3 * lineSpacing + 2;
  const lowerBot = topPad + 5 * lineSpacing + barH - 2;
  const lowerMid = (lowerTop + lowerBot) / 2;

  const upperMeta = ELEMENT_META[hex.upper.element];
  const lowerMeta = ELEMENT_META[hex.lower.element];

  let leftLabels = '';
  if (role === 'ben' && tiPosition) {
    const upperTag = tiPosition === 'upper' ? '体' : '用';
    const lowerTag = tiPosition === 'lower' ? '体' : '用';
    const upperTagColor = tiPosition === 'upper' ? '#f5dca4' : '#f28b74';
    const lowerTagColor = tiPosition === 'lower' ? '#f5dca4' : '#f28b74';
    leftLabels = `
      <path d="M35 ${upperTop} H30 V${upperBot} H35" fill="none" stroke="${upperMeta.border}" stroke-width="1.2" />
      <text x="14" y="${upperMid + 4}" text-anchor="middle" fill="${upperTagColor}" font-size="13" font-weight="600" font-family="Noto Serif SC, Songti SC, serif">${upperTag}</text>
      <path d="M35 ${lowerTop} H30 V${lowerBot} H35" fill="none" stroke="${lowerMeta.border}" stroke-width="1.2" />
      <text x="14" y="${lowerMid + 4}" text-anchor="middle" fill="${lowerTagColor}" font-size="13" font-weight="600" font-family="Noto Serif SC, Songti SC, serif">${lowerTag}</text>
    `;
  } else {
    leftLabels = `
      <path d="M35 ${upperTop} H30 V${upperBot} H35" fill="none" stroke="${upperMeta.border}" stroke-width="1.2" />
      <text x="14" y="${upperMid + 4}" text-anchor="middle" fill="${upperMeta.color}" font-size="12" font-family="Noto Serif SC, Songti SC, serif">${hex.upper.name}</text>
      <path d="M35 ${lowerTop} H30 V${lowerBot} H35" fill="none" stroke="${lowerMeta.border}" stroke-width="1.2" />
      <text x="14" y="${lowerMid + 4}" text-anchor="middle" fill="${lowerMeta.color}" font-size="12" font-family="Noto Serif SC, Songti SC, serif">${hex.lower.name}</text>
    `;
  }

  return `
    <svg class="hex-svg" viewBox="0 0 ${width} ${height}" width="${width}" height="${height}" role="img" aria-label="${hex.name}六爻卦象">
      <defs>
        <filter id="glow-cinnabar" x="-20%" y="-80%" width="140%" height="260%">
          <feGaussianBlur stdDeviation="2.6" result="blur" />
          <feMerge>
            <feMergeNode in="blur" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
        <filter id="glow-gold" x="-20%" y="-80%" width="140%" height="260%">
          <feGaussianBlur stdDeviation="2.2" result="blur" />
          <feMerge>
            <feMergeNode in="blur" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
      </defs>
      ${leftLabels}
      ${yaoMarkup.join('')}
    </svg>
  `;
}
