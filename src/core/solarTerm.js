import { GENERATES, CONTROLS } from '../data/trigrams.js';

/**
 * 24 节气（按太阳视黄经每 15° 一气，从春分 0° 起算）
 */
const SOLAR_TERMS_BY_LON = [
  '春分', '清明', '谷雨', '立夏', '小满', '芒种',
  '夏至', '小暑', '大暑', '立秋', '处暑', '白露',
  '秋分', '寒露', '霜降', '立冬', '小雪', '大雪',
  '冬至', '小寒', '大寒', '立春', '雨水', '惊蛰',
];

/**
 * 十二月建（以十二节气交节时刻换月，严格遵循干支月令）
 * index = Math.floor(((lon - 315 + 360) % 360) / 30)
 * 0: 立春(315°)->寅月, 1: 惊蛰(345°)->卯月, 2: 清明(15°)->辰月 ...
 */
const MONTH_COMMANDS = [
  { branch: '寅', element: '木', season: '孟春', note: '木旺当令' },
  { branch: '卯', element: '木', season: '仲春', note: '木气极旺' },
  { branch: '辰', element: '土', season: '季春', note: '土旺（兼木余气）', residualElement: '木' },
  { branch: '巳', element: '火', season: '孟夏', note: '火旺当令' },
  { branch: '午', element: '火', season: '仲夏', note: '火气极旺' },
  { branch: '未', element: '土', season: '季夏', note: '土旺（兼火余气）', residualElement: '火' },
  { branch: '申', element: '金', season: '孟秋', note: '金旺当令' },
  { branch: '酉', element: '金', season: '仲秋', note: '金气极旺' },
  { branch: '戌', element: '土', season: '季秋', note: '土旺（兼金余气）', residualElement: '金' },
  { branch: '亥', element: '水', season: '孟冬', note: '水旺当令' },
  { branch: '子', element: '水', season: '仲冬', note: '水气极旺' },
  { branch: '丑', element: '土', season: '季冬', note: '土旺（兼水余气）', residualElement: '水' },
];

export const QI_STATE_META = {
  旺: {
    label: '旺',
    desc: '当令得权，气势最盛',
    score: 2.0,
    tier: 'strong',
    color: '#fae0a8',
    bg: 'rgba(232, 196, 126, 0.2)',
    border: 'rgba(242, 206, 138, 0.56)',
  },
  相: {
    label: '相',
    desc: '承月令所生，气势渐兴',
    score: 1.2,
    tier: 'strong',
    color: '#9ee2c8',
    bg: 'rgba(110, 196, 156, 0.16)',
    border: 'rgba(130, 212, 174, 0.48)',
  },
  休: {
    label: '休',
    desc: '功成退气，平和中庸',
    score: 0.0,
    tier: 'neutral',
    color: '#d8ccb6',
    bg: 'rgba(216, 204, 182, 0.11)',
    border: 'rgba(216, 204, 182, 0.34)',
  },
  囚: {
    label: '囚',
    desc: '失令受拘，施展不易',
    score: -0.8,
    tier: 'weak',
    color: '#d8a679',
    bg: 'rgba(212, 150, 96, 0.13)',
    border: 'rgba(216, 166, 121, 0.4)',
  },
  死: {
    label: '死',
    desc: '受月令所克，气弱无援',
    score: -1.5,
    tier: 'weak',
    color: '#d99890',
    bg: 'rgba(206, 114, 102, 0.14)',
    border: 'rgba(217, 152, 144, 0.42)',
  },
};

const DEG2RAD = Math.PI / 180;

/**
 * 基于 Meeus 天文算法计算给定时刻的太阳视黄经 λ ∈ [0°, 360°)
 * 1900–2100 年间精度约 ±0.01°（节气交节误差 < 20 分钟）
 */
export function getSolarLongitude(date = new Date()) {
  const jd = date.getTime() / 86400000 + 2440587.5;
  const T = (jd - 2451545.0) / 36525;

  const L0 = (280.46646 + T * (36000.76983 + 0.0003032 * T)) % 360;
  const M = (357.52911 + T * (35999.05029 - 0.0001537 * T)) * DEG2RAD;

  const C =
    (1.914602 - T * (0.004817 + 0.000014 * T)) * Math.sin(M) +
    (0.019993 - 0.000101 * T) * Math.sin(2 * M) +
    0.000289 * Math.sin(3 * M);

  const sunTrueLon = L0 + C;
  const omega = (125.04 - 1934.136 * T) * DEG2RAD;
  const apparentLon = sunTrueLon - 0.00569 - 0.00478 * Math.sin(omega);

  return ((apparentLon % 360) + 360) % 360;
}

/**
 * 计算某五行在给定月令五行下的「旺、相、休、囚、死」五态
 * 口诀：同我者旺，我生者相，生我者休，克我者囚，我克者死
 */
export function getElementQiState(element, monthElement, residualElement = null) {
  let state = '休';
  if (element === monthElement) state = '旺';
  else if (GENERATES[monthElement] === element) state = '相';
  else if (GENERATES[element] === monthElement) state = '休';
  else if (CONTROLS[element] === monthElement) state = '囚';
  else if (CONTROLS[monthElement] === element) state = '死';

  const meta = QI_STATE_META[state];
  const hasResidual = Boolean(residualElement && element === residualElement);
  return {
    ...meta,
    hasResidual,
    fullLabel: hasResidual ? `${state}·余气` : state,
  };
}

/**
 * 获取给定日期的完整节气月令信息（月建地支、节气、当令五行、五态全表）
 */
export function getMonthlyQiContext(date = new Date()) {
  const d = date instanceof Date ? date : new Date(date);
  const lon = getSolarLongitude(d);
  const termIdx = Math.floor(lon / 15) % 24;
  const solarTerm = SOLAR_TERMS_BY_LON[termIdx];

  // 从立春(315°)起算十二月建，每 30° 一月
  const monthIdx = Math.floor((((lon - 315) % 360) + 360) % 360 / 30);
  const cmd = MONTH_COMMANDS[monthIdx];

  const allElements = ['木', '火', '土', '金', '水'];
  const stateMap = {};
  const byState = {};
  for (const el of allElements) {
    const info = getElementQiState(el, cmd.element, cmd.residualElement);
    stateMap[el] = info;
    byState[info.label] = el;
  }

  const order = ['旺', '相', '休', '囚', '死'];
  const formula = order.map((s) => `${byState[s]}${s}`).join(' · ');

  return {
    solarLongitude: Number(lon.toFixed(2)),
    solarTerm,
    branch: cmd.branch,
    monthLabel: `${cmd.branch}月`,
    season: cmd.season,
    element: cmd.element,
    residualElement: cmd.residualElement || null,
    note: cmd.note,
    shortLabel: `${solarTerm} · ${cmd.branch}月${cmd.element}旺`,
    formula,
    stateMap,
  };
}

/**
 * 寻找通关五行：若 attackerEl 克 targetEl，返回满足 attackerEl -> bridge -> targetEl 的通关五行
 */
export function findBridgingElement(attackerEl, targetEl) {
  if (CONTROLS[attackerEl] !== targetEl) return null;
  const bridge = GENERATES[attackerEl];
  return GENERATES[bridge] === targetEl ? bridge : null;
}
