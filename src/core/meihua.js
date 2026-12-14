import { TRIGRAMS, getTrigramByLines, evaluateRelation } from '../data/trigrams.js';
import { getHexagram } from '../data/hexagrams.js';

const YAO_POSITIONS = ['初', '二', '三', '四', '五', '上'];
const DIZHI_NAMES = ['子', '丑', '寅', '卯', '辰', '巳', '午', '未', '申', '酉', '戌', '亥'];

/** 将任意正整数规约到 1..mod（余 0 取 mod，梅花易数除八除六法） */
export function modOneBased(n, mod) {
  const num = Math.abs(Math.trunc(Number(n) || 1));
  const rem = num % mod;
  return rem === 0 ? mod : rem;
}

/** 构造六爻详细结构（自下而上 index 0..5） */
function buildHexDetail(upperId, lowerId) {
  const upper = TRIGRAMS[upperId];
  const lower = TRIGRAMS[lowerId];
  const hex = getHexagram(upperId, lowerId);
  const lines = [...lower.lines, ...upper.lines]; // [初, 二, 三, 四, 五, 上]
  return {
    ...hex,
    upper,
    lower,
    lines,
  };
}

/** 爻名（如初九、六二、九五、上六） */
export function getYaoName(lineIndexZeroBased, isYang) {
  const yinYang = isYang ? '九' : '六';
  const pos = YAO_POSITIONS[lineIndexZeroBased];
  if (lineIndexZeroBased === 0) return `初${yinYang}`;
  if (lineIndexZeroBased === 5) return `上${yinYang}`;
  return `${yinYang}${pos}`;
}

/**
 * 梅花易数完整排盘：计算 本卦、互卦、变卦、动爻、体用与五行生克流转
 * @param {{ upper: number, lower: number, movingLine: number, method?: string, question?: string, entropyMeta?: object, castNote?: string }} input
 */
export function computeMeihuaReading({
  upper,
  lower,
  movingLine,
  method = '心念真随机起卦',
  question = '',
  entropyMeta = null,
  castNote = '',
}) {
  const upperId = modOneBased(upper, 8);
  const lowerId = modOneBased(lower, 8);
  const moving = modOneBased(movingLine, 6); // 1..6（初爻到上爻）
  const movingIdx = moving - 1; // 0..5

  // 1. 本卦
  const ben = buildHexDetail(upperId, lowerId);

  // 2. 变卦（动爻阴阳互变）
  const bianLines = [...ben.lines];
  bianLines[movingIdx] = bianLines[movingIdx] === 1 ? 0 : 1;
  const bianLower = getTrigramByLines(bianLines.slice(0, 3));
  const bianUpper = getTrigramByLines(bianLines.slice(3, 6));
  const bian = buildHexDetail(bianUpper.id, bianLower.id);

  // 3. 互卦（取本卦二三四爻为下互，三四五爻为上互）
  const huLower = getTrigramByLines([ben.lines[1], ben.lines[2], ben.lines[3]]);
  const huUpper = getTrigramByLines([ben.lines[2], ben.lines[3], ben.lines[4]]);
  const hu = buildHexDetail(huUpper.id, huLower.id);

  // 乾坤纯卦特殊附注（梅花古法：乾坤无互，参看变互）
  let pureNote = '';
  let bianHu = null;
  if (ben.id === 1 || ben.id === 2) {
    const bhLower = getTrigramByLines([bian.lines[1], bian.lines[2], bian.lines[3]]);
    const bhUpper = getTrigramByLines([bian.lines[2], bian.lines[3], bian.lines[4]]);
    bianHu = buildHexDetail(bhUpper.id, bhLower.id);
    pureNote = `本卦为${ben.name}纯卦，古法云“乾坤无互”，可兼参变卦之互【${bianHu.name}】。`;
  }

  // 4. 体用判定：动爻所在为用卦，静卦为体卦
  const yongPosition = moving <= 3 ? 'lower' : 'upper';
  const tiPosition = yongPosition === 'lower' ? 'upper' : 'lower';
  const tiTrigram = tiPosition === 'upper' ? ben.upper : ben.lower;
  const yongTrigram = yongPosition === 'upper' ? ben.upper : ben.lower;

  // 变卦中对应“用位”的变化之卦
  const bianYongTrigram = yongPosition === 'upper' ? bian.upper : bian.lower;

  // 5. 五行生克流转：本卦（起）→ 互卦（承）→ 变卦（结）
  const benRelation = evaluateRelation(tiTrigram.element, yongTrigram.element, '用');
  const huUpperRelation = evaluateRelation(tiTrigram.element, hu.upper.element, '上互');
  const huLowerRelation = evaluateRelation(tiTrigram.element, hu.lower.element, '下互');
  const bianRelation = evaluateRelation(tiTrigram.element, bianYongTrigram.element, '变');

  const movingOriginalYang = ben.lines[movingIdx] === 1;
  const movingYaoLabel = getYaoName(movingIdx, movingOriginalYang);
  const movingChangeDesc = movingOriginalYang ? '老阳变阴（○）' : '老阴变阳（×）';

  // 6. 综合体用格局简断
  const synthesis = buildSynthesis({
    ben,
    hu,
    bian,
    tiTrigram,
    yongTrigram,
    bianYongTrigram,
    benRelation,
    huUpperRelation,
    huLowerRelation,
    bianRelation,
  });

  return {
    id: `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
    timestamp: Date.now(),
    method,
    question: question.trim(),
    castNote,
    entropyMeta,
    movingLine: moving,
    movingIdx,
    movingYaoLabel,
    movingOriginalYang,
    movingChangeDesc,
    tiPosition,
    yongPosition,
    tiTrigram,
    yongTrigram,
    bianYongTrigram,
    ben,
    hu,
    bian,
    bianHu,
    pureNote,
    relations: {
      ben: benRelation,
      huUpper: huUpperRelation,
      huLower: huLowerRelation,
      bian: bianRelation,
    },
    synthesis,
  };
}

function buildSynthesis({
  tiTrigram,
  yongTrigram,
  bianYongTrigram,
  benRelation,
  huUpperRelation,
  huLowerRelation,
  bianRelation,
}) {
  const scoreMap = { great: 2, auspicious: 1.5, favorable: 1, drain: -0.5, caution: -1.5 };
  const sBen = scoreMap[benRelation.tone];
  const sHu = (scoreMap[huUpperRelation.tone] + scoreMap[huLowerRelation.tone]) / 2;
  const sBian = scoreMap[bianRelation.tone];

  let verdict = '平中见机';
  if (sBen >= 1 && sBian >= 1) verdict = '始顺终吉';
  else if (sBen < 0 && sBian >= 1) verdict = '先抑后扬 · 终得转机';
  else if (sBen >= 1 && sBian < 0) verdict = '初顺后谨 · 宜早收官';
  else if (sBen < 0 && sBian < 0) verdict = '守静蓄势 · 不宜强求';
  else if (sHu >= 1) verdict = '过程得助 · 稳步可成';
  else if (sHu < 0) verdict = '中途有折 · 贵在坚持';

  const narrative = `体卦为【${tiTrigram.name}${tiTrigram.element}】，起势本卦【${benRelation.label}】（${benRelation.short}）；` +
    `中途互卦呈【${huUpperRelation.label} / ${huLowerRelation.label}】之象；` +
    `终局变出【${bianYongTrigram.name}${bianYongTrigram.element}】为【${bianRelation.label}】（${bianRelation.short}）。` +
    `动爻落于用卦【${yongTrigram.name}${yongTrigram.element}】，观其始中终三象，总势「${verdict}」。`;

  return { verdict, narrative };
}

/**
 * 经典报数起卦法
 * 两数：上数除8为上卦，下数除8为下卦，两数之和除6为动爻
 * 三数：第一数为上卦，第二数为下卦，第三数除6为动爻
 */
export function castByNumbers(n1, n2, n3 = null, question = '') {
  const a = Math.max(1, Math.abs(Math.trunc(Number(n1) || 1)));
  const b = Math.max(1, Math.abs(Math.trunc(Number(n2) || 1)));
  const hasThird = n3 !== null && n3 !== '' && !Number.isNaN(Number(n3));
  const c = hasThird ? Math.max(1, Math.abs(Math.trunc(Number(n3)))) : a + b;

  return computeMeihuaReading({
    upper: modOneBased(a, 8),
    lower: modOneBased(b, 8),
    movingLine: modOneBased(c, 6),
    method: hasThird ? '三数起卦' : '两数起卦',
    question,
    castNote: hasThird
      ? `取数 ${a}、${b}、${c} → 上卦 ${modOneBased(a, 8)}、下卦 ${modOneBased(b, 8)}、动爻 ${modOneBased(c, 6)}`
      : `取数 ${a}、${b} → 上卦 ${modOneBased(a, 8)}、下卦 ${modOneBased(b, 8)}、和数 ${a + b} 动第 ${modOneBased(c, 6)} 爻`,
  });
}

/**
 * 经典年月日时起卦法（按农历年支数、农历月、农历日、时辰地支数）
 * 年支数：子1 丑2 寅3 卯4 辰5 巳6 午7 未8 申9 酉10 戌11 亥12
 */
export function castByCurrentTime(date = new Date(), question = '') {
  let lunarYearBranchIdx = (date.getFullYear() - 4) % 12; // 1984 甲子年，(year - 4) % 12 === 0 -> 子
  if (lunarYearBranchIdx < 0) lunarYearBranchIdx += 12;
  let lunarMonth = date.getMonth() + 1;
  let lunarDay = date.getDate();
  let lunarLabel = '';

  try {
    const fmt = new Intl.DateTimeFormat('zh-CN-u-ca-chinese', {
      year: 'numeric',
      month: 'numeric',
      day: 'numeric',
    });
    const parts = fmt.formatToParts(date);
    const yearName = parts.find((p) => p.type === 'yearName')?.value || '';
    const monthStr = parts.find((p) => p.type === 'month')?.value || '';
    const dayStr = parts.find((p) => p.type === 'day')?.value || '';

    if (yearName.length >= 2) {
      const zhi = yearName.slice(-1);
      const idx = DIZHI_NAMES.indexOf(zhi);
      if (idx !== -1) lunarYearBranchIdx = idx;
    }

    const monthMap = {
      正: 1, 一: 1, 二: 2, 三: 3, 四: 4, 五: 5, 六: 6, 七: 7, 八: 8, 九: 9, 十: 10, 冬: 11, 十一: 11, 腊: 12, 十二: 12,
    };
    const cleanedMonth = monthStr.replace(/[闰月]/g, '');
    if (monthMap[cleanedMonth]) {
      lunarMonth = monthMap[cleanedMonth];
    } else if (/^\d+$/.test(cleanedMonth)) {
      lunarMonth = parseInt(cleanedMonth, 10);
    }

    if (/^\d+$/.test(dayStr)) {
      lunarDay = parseInt(dayStr, 10);
    }
    lunarLabel = `${yearName || DIZHI_NAMES[lunarYearBranchIdx] + '年'} ${monthStr} ${dayStr}日`;
  } catch {
    lunarLabel = `${date.getFullYear()}年${lunarMonth}月${lunarDay}日`;
  }

  const yearNum = lunarYearBranchIdx + 1;
  // 时辰地支：23:00-00:59 为子时(1)，01:00-02:59 为丑时(2)...
  const hour = date.getHours();
  const shichenIdx = Math.floor(((hour + 1) % 24) / 2);
  const hourNum = shichenIdx + 1;
  const shichenName = `${DIZHI_NAMES[shichenIdx]}时`;

  const sumUpper = yearNum + lunarMonth + lunarDay;
  const sumLower = sumUpper + hourNum;

  return computeMeihuaReading({
    upper: modOneBased(sumUpper, 8),
    lower: modOneBased(sumLower, 8),
    movingLine: modOneBased(sumLower, 6),
    method: '时间起卦',
    question,
    castNote: `${lunarLabel} ${shichenName}（年${DIZHI_NAMES[lunarYearBranchIdx]}${yearNum} + ${lunarMonth}月 + ${lunarDay}日 = ${sumUpper}；加${shichenName}${hourNum} = ${sumLower}）`,
  });
}

/** 格式化为纯文本卦盘，便于一键复制 */
export function formatReadingAsText(r) {
  const timeStr = new Date(r.timestamp).toLocaleString('zh-CN', { hour12: false });
  const lines = [
    `【寒梅星仪 · 梅花易数】`,
    r.question ? `所问之事：${r.question}` : null,
    `起卦时间：${timeStr}`,
    `起卦方式：${r.method}${r.castNote ? `（${r.castNote}）` : ''}`,
    ``,
    `本卦：${r.ben.name}（上${r.ben.upper.name}${r.ben.upper.element} · 下${r.ben.lower.name}${r.ben.lower.element}）`,
    `互卦：${r.hu.name}（上${r.hu.upper.name}${r.hu.upper.element} · 下${r.hu.lower.name}${r.hu.lower.element}）`,
    `变卦：${r.bian.name}（上${r.bian.upper.name}${r.bian.upper.element} · 下${r.bian.lower.name}${r.bian.lower.element}）`,
    `动爻：${r.movingYaoLabel}（第 ${r.movingLine} 爻 · ${r.movingChangeDesc}）`,
    `体用：体${r.tiTrigram.name}${r.tiTrigram.element} / 用${r.yongTrigram.name}${r.yongTrigram.element} → 本【${r.relations.ben.label}】· 变【${r.relations.bian.label}】`,
    ``,
    `体用简断：${r.synthesis.narrative}`,
    `本卦卦辞：${r.ben.guaCi}`,
    `本卦象曰：${r.ben.xiang}`,
    r.entropyMeta ? `随机指纹：#${r.entropyMeta.fingerprint}` : null,
  ].filter(Boolean);
  return lines.join('\n');
}
