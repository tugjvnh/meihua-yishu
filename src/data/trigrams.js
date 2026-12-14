/**
 * 先天八卦（邵雍梅花易数顺序 1–8）
 * lines: 自下而上 [初爻, 二爻, 三爻]，1 为阳爻 (—)，0 为阴爻 (-- )
 */
export const TRIGRAMS = [
  null,
  {
    id: 1,
    name: '乾',
    nature: '天',
    symbol: '☰',
    element: '金',
    direction: '西北',
    season: '秋冬之交',
    trait: '刚健中正、自强不息',
    lines: [1, 1, 1],
  },
  {
    id: 2,
    name: '兑',
    nature: '泽',
    symbol: '☱',
    element: '金',
    direction: '正西',
    season: '仲秋',
    trait: '和悦顺畅、口舌交际',
    lines: [1, 1, 0],
  },
  {
    id: 3,
    name: '离',
    nature: '火',
    symbol: '☲',
    element: '火',
    direction: '正南',
    season: '仲夏',
    trait: '光明丽泽、文书显达',
    lines: [1, 0, 1],
  },
  {
    id: 4,
    name: '震',
    nature: '雷',
    symbol: '☳',
    element: '木',
    direction: '正东',
    season: '仲春',
    trait: '奋发震动、起势决断',
    lines: [1, 0, 0],
  },
  {
    id: 5,
    name: '巽',
    nature: '风',
    symbol: '☴',
    element: '木',
    direction: '东南',
    season: '春夏之交',
    trait: '柔顺渗透、消息流动',
    lines: [0, 1, 1],
  },
  {
    id: 6,
    name: '坎',
    nature: '水',
    symbol: '☵',
    element: '水',
    direction: '正北',
    season: '仲冬',
    trait: '幽深险阻、智虑潜藏',
    lines: [0, 1, 0],
  },
  {
    id: 7,
    name: '艮',
    nature: '山',
    symbol: '☶',
    element: '土',
    direction: '东北',
    season: '冬春之交',
    trait: '笃实止定、守成沉淀',
    lines: [0, 0, 1],
  },
  {
    id: 8,
    name: '坤',
    nature: '地',
    symbol: '☷',
    element: '土',
    direction: '西南',
    season: '夏秋之交',
    trait: '厚德载物、包容顺承',
    lines: [0, 0, 0],
  },
];

export const ELEMENT_META = {
  金: { color: '#e8c47a', bg: 'rgba(232, 196, 122, 0.14)', border: 'rgba(232, 196, 122, 0.42)', label: '金' },
  木: { color: '#6ec49c', bg: 'rgba(110, 196, 156, 0.14)', border: 'rgba(110, 196, 156, 0.42)', label: '木' },
  水: { color: '#78b8e6', bg: 'rgba(120, 184, 230, 0.14)', border: 'rgba(120, 184, 230, 0.42)', label: '水' },
  火: { color: '#e67862', bg: 'rgba(230, 120, 98, 0.14)', border: 'rgba(230, 120, 98, 0.42)', label: '火' },
  土: { color: '#d4a66a', bg: 'rgba(212, 166, 106, 0.14)', border: 'rgba(212, 166, 106, 0.42)', label: '土' },
};

/** 五行相生：key 生 value */
export const GENERATES = {
  木: '火',
  火: '土',
  土: '金',
  金: '水',
  水: '木',
};

/** 五行相克：key 克 value */
export const CONTROLS = {
  木: '土',
  土: '水',
  水: '火',
  火: '金',
  金: '木',
};

/** 通过三爻数组 [bottom, mid, top] 查找先天八卦对象 */
export function getTrigramByLines(lines) {
  const key = `${lines[0]}${lines[1]}${lines[2]}`;
  for (let i = 1; i <= 8; i++) {
    const t = TRIGRAMS[i];
    if (`${t.lines[0]}${t.lines[1]}${t.lines[2]}` === key) return t;
  }
  throw new Error(`Invalid trigram lines: ${key}`);
}

/**
 * 判断体卦五行与他卦（用/互/变）五行的生克关系
 * @param {string} tiElement 体卦五行
 * @param {string} otherElement 对照卦五行
 * @param {string} otherRole 对照角色名（如 "用"、"互"、"变"）
 */
export function evaluateRelation(tiElement, otherElement, otherRole = '用') {
  if (tiElement === otherElement) {
    return {
      code: 'bihe',
      label: '比和',
      tone: 'auspicious',
      summary: `体${tiElement}与${otherRole}${otherElement}同气相求，顺遂和合、易得助力。`,
      short: '同气相扶 · 顺遂',
    };
  }
  if (GENERATES[otherElement] === tiElement) {
    return {
      code: 'shengti',
      label: `${otherRole}生体`,
      tone: 'great',
      summary: `${otherRole}${otherElement}生体${tiElement}，进益生发、有贵人或外势相助。`,
      short: '得气相生 · 大吉',
    };
  }
  if (CONTROLS[tiElement] === otherElement) {
    return {
      code: 'tikeyong',
      label: `体克${otherRole}`,
      tone: 'favorable',
      summary: `体${tiElement}克${otherRole}${otherElement}，主事在握、虽需运筹但可成事。`,
      short: '主势在握 · 可成',
    };
  }
  if (GENERATES[tiElement] === otherElement) {
    return {
      code: 'tishengyong',
      label: `体生${otherRole}`,
      tone: 'drain',
      summary: `体${tiElement}生${otherRole}${otherElement}，精力或资源有所外泄，宜量力而行。`,
      short: '泄气耗神 · 宜节',
    };
  }
  if (CONTROLS[otherElement] === tiElement) {
    return {
      code: 'yongketi',
      label: `${otherRole}克体`,
      tone: 'caution',
      summary: `${otherRole}${otherElement}克体${tiElement}，外势牵制或阻力较重，宜守静避锋。`,
      short: '受制遇阻 · 宜守',
    };
  }
  throw new Error(`Unknown element relation: ${tiElement} vs ${otherElement}`);
}
