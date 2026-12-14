import { TRIGRAMS, GENERATES, CONTROLS, getTrigramByLines, evaluateRelation } from '../data/trigrams.js';
import { getHexagram } from '../data/hexagrams.js';
import { getMonthlyQiContext, findBridgingElement } from './solarTerm.js';

const YAO_POSITIONS = ['初', '二', '三', '四', '五', '上'];
const DIZHI_NAMES = ['子', '丑', '寅', '卯', '辰', '巳', '午', '未', '申', '酉', '戌', '亥'];

const ELEMENT_FAVORABLE_SEASON = {
  木: '寅卯春令 / 亥子水令',
  火: '巳午夏令 / 寅卯木令',
  土: '辰戌丑未四季 / 巳午火令',
  金: '申酉秋令 / 四季土令',
  水: '亥子冬令 / 申酉金令',
};

const GENERATED_BY = {
  木: '水',
  火: '木',
  土: '火',
  金: '土',
  水: '金',
};

/** 将任意正整数规约到 1..mod（余 0 取 mod，梅花易数除八除六法） */
export function modOneBased(n, mod) {
  const num = Math.abs(Math.trunc(Number(n) || 1));
  const rem = num % mod;
  return rem === 0 ? mod : rem;
}

/** 构造六爻详细结构（自下而上 index 0..5），并附注当下月令旺衰五态 */
function buildHexDetail(upperId, lowerId, monthQi) {
  const upperBase = TRIGRAMS[upperId];
  const lowerBase = TRIGRAMS[lowerId];
  const upper = { ...upperBase, qi: monthQi.stateMap[upperBase.element] };
  const lower = { ...lowerBase, qi: monthQi.stateMap[lowerBase.element] };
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
 * 梅花易数完整排盘：
 * 结合节气月令旺衰（旺相休囚死）、本/互/变三象、互卦通关化克与体用气数流转
 */
export function computeMeihuaReading({
  upper,
  lower,
  movingLine,
  method = '心念真随机起卦',
  question = '',
  entropyMeta = null,
  castNote = '',
  timestamp = Date.now(),
}) {
  const upperId = modOneBased(upper, 8);
  const lowerId = modOneBased(lower, 8);
  const moving = modOneBased(movingLine, 6); // 1..6（初爻到上爻）
  const movingIdx = moving - 1; // 0..5

  // 0. 按排盘时刻的太阳黄经计算精确节气月令（旺相休囚死）
  const monthQi = getMonthlyQiContext(new Date(timestamp));

  // 1. 本卦
  const ben = buildHexDetail(upperId, lowerId, monthQi);

  // 2. 变卦（动爻阴阳互变）
  const bianLines = [...ben.lines];
  bianLines[movingIdx] = bianLines[movingIdx] === 1 ? 0 : 1;
  const bianLower = getTrigramByLines(bianLines.slice(0, 3));
  const bianUpper = getTrigramByLines(bianLines.slice(3, 6));
  const bian = buildHexDetail(bianUpper.id, bianLower.id, monthQi);

  // 3. 互卦（取本卦二三四爻为下互，三四五爻为上互）
  const huLower = getTrigramByLines([ben.lines[1], ben.lines[2], ben.lines[3]]);
  const huUpper = getTrigramByLines([ben.lines[2], ben.lines[3], ben.lines[4]]);
  const hu = buildHexDetail(huUpper.id, huLower.id, monthQi);

  // 乾坤纯卦特殊附注（梅花古法：乾坤无互，参看变互）
  let pureNote = '';
  let bianHu = null;
  if (ben.id === 1 || ben.id === 2) {
    const bhLower = getTrigramByLines([bian.lines[1], bian.lines[2], bian.lines[3]]);
    const bhUpper = getTrigramByLines([bian.lines[2], bian.lines[3], bian.lines[4]]);
    bianHu = buildHexDetail(bhUpper.id, bhLower.id, monthQi);
    pureNote = `本卦为${ben.name}纯卦，古法云“乾坤无互”，可兼参变卦之互【${bianHu.name}】。`;
  }

  // 4. 体用判定：动爻所在为用卦，静卦为体卦
  const yongPosition = moving <= 3 ? 'lower' : 'upper';
  const tiPosition = yongPosition === 'lower' ? 'upper' : 'lower';
  const tiTrigram = tiPosition === 'upper' ? ben.upper : ben.lower;
  const yongTrigram = yongPosition === 'upper' ? ben.upper : ben.lower;

  // 变卦中对应“用位”的变化之卦
  const bianYongTrigram = yongPosition === 'upper' ? bian.upper : bian.lower;

  // 5. 五行生克关系：本卦（起）→ 互卦（承）→ 变卦（结）
  const benRelation = evaluateRelation(tiTrigram.element, yongTrigram.element, '用');
  const huUpperRelation = evaluateRelation(tiTrigram.element, hu.upper.element, '上互');
  const huLowerRelation = evaluateRelation(tiTrigram.element, hu.lower.element, '下互');
  const bianRelation = evaluateRelation(tiTrigram.element, bianYongTrigram.element, '变');

  const movingOriginalYang = ben.lines[movingIdx] === 1;
  const movingYaoLabel = getYaoName(movingIdx, movingOriginalYang);
  const movingChangeDesc = movingOriginalYang ? '老阳变阴（○）' : '老阴变阳（×）';

  // 6. 结合月令旺衰、党众与互卦通关，生成动态气数流转推演
  const dynamics = analyzeQiDynamics({
    monthQi,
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
    id: `${timestamp.toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
    timestamp,
    method,
    question: question.trim(),
    castNote,
    entropyMeta,
    monthQi,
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
    dynamics,
    synthesis: {
      verdict: dynamics.verdict,
      narrative: dynamics.narrative,
      timingHint: dynamics.timingHint,
    },
  };
}

/**
 * 动态气数流转引擎：
 * 综合体用月令旺衰（旺相休囚死）、互卦通关化克、体党众寡与始中终走势
 */
function analyzeQiDynamics({
  monthQi,
  hu,
  tiTrigram,
  yongTrigram,
  bianYongTrigram,
  benRelation,
  huUpperRelation,
  huLowerRelation,
  bianRelation,
}) {
  const tiEl = tiTrigram.element;
  const tiQi = tiTrigram.qi;
  const yongEl = yongTrigram.element;
  const yongQi = yongTrigram.qi;
  const bianEl = bianYongTrigram.element;
  const bianQi = bianYongTrigram.qi;

  // 1. 统计外围四位（用、上互、下互、变用）的助体党众 vs 耗克力量
  const externalItems = [
    { role: '用卦', trigram: yongTrigram, rel: benRelation, weight: 1.15 },
    { role: '上互', trigram: hu.upper, rel: huUpperRelation, weight: 0.85 },
    { role: '下互', trigram: hu.lower, rel: huLowerRelation, weight: 0.85 },
    { role: '变卦', trigram: bianYongTrigram, rel: bianRelation, weight: 1.35 },
  ];

  let assistCount = 0;
  let drainCount = 0;
  let attackCount = 0;
  let controlCount = 0;

  for (const item of externalItems) {
    if (item.rel.code === 'shengti' || item.rel.code === 'bihe') assistCount++;
    else if (item.rel.code === 'tishengyong') drainCount++;
    else if (item.rel.code === 'yongketi') attackCount++;
    else if (item.rel.code === 'tikeyong') controlCount++;
  }

  // 2. 通关检测（贪生忘克 / 化克为生）
  let mediation = null;
  if (benRelation.code === 'yongketi') {
    const bridgeEl = findBridgingElement(yongEl, tiEl);
    if (bridgeEl) {
      const huBridge =
        hu.upper.element === bridgeEl
          ? hu.upper
          : hu.lower.element === bridgeEl
            ? hu.lower
            : null;
      if (huBridge) {
        const strongBridge = huBridge.qi.tier === 'strong';
        const weakBridge = huBridge.qi.tier === 'weak';
        mediation = {
          active: true,
          scope: '互卦',
          attackerEl: yongEl,
          bridgeEl,
          bridgeTrigram: huBridge,
          bridgeQi: huBridge.qi,
          strengthTier: huBridge.qi.tier,
          shortLabel: weakBridge ? `互见${huBridge.name}${bridgeEl}微通` : `互见${huBridge.name}${bridgeEl}通关`,
          detail: strongBridge
            ? `本虽用${yongEl}克体${tiEl}，妙在互卦见${huBridge.name}${bridgeEl}当令（${huBridge.qi.label}）有力通关，气机转为「${yongEl}生${bridgeEl} → ${bridgeEl}生${tiEl}」，外阻反化生机。`
            : weakBridge
              ? `本虽用${yongEl}克体${tiEl}，互卦现${huBridge.name}${bridgeEl}通关之象，然${bridgeEl}在${monthQi.monthLabel}失令（${huBridge.qi.label}），化克之力偏弱，宜借${bridgeEl}气助缘。`
              : `本虽用${yongEl}克体${tiEl}，互卦见${huBridge.name}${bridgeEl}（${huBridge.qi.label}）居中通关，气机转为「${yongEl}生${bridgeEl} → ${bridgeEl}生${tiEl}」，阻力可缓。`,
        };
      } else if (bianEl === bridgeEl) {
        mediation = {
          active: true,
          scope: '变卦',
          attackerEl: yongEl,
          bridgeEl,
          bridgeTrigram: bianYongTrigram,
          bridgeQi: bianQi,
          strengthTier: bianQi.tier,
          shortLabel: `变出${bianYongTrigram.name}${bridgeEl}化克`,
          detail: `初起用${yongEl}克体${tiEl}，终局变出${bianYongTrigram.name}${bridgeEl}（${bianQi.label}）通关化杀，气由克转生、后程渐明。`,
        };
      }
    }
  } else if (bianRelation.code === 'yongketi') {
    const bridgeEl = findBridgingElement(bianEl, tiEl);
    if (bridgeEl && (hu.upper.element === bridgeEl || hu.lower.element === bridgeEl)) {
      const huBridge = hu.upper.element === bridgeEl ? hu.upper : hu.lower;
      mediation = {
        active: true,
        scope: '互卦缓冲',
        attackerEl: bianEl,
        bridgeEl,
        bridgeTrigram: huBridge,
        bridgeQi: huBridge.qi,
        strengthTier: huBridge.qi.tier,
        shortLabel: `互含${huBridge.name}${bridgeEl}缓冲`,
        detail: `终局虽见变${bianEl}克体${tiEl}，幸互卦藏${huBridge.name}${bridgeEl}（${huBridge.qi.label}）居中调和，可借中途铺垫缓释后患。`,
      };
    }
  }

  // 3. 动态评定三段气势（起：本卦 / 承：互卦 / 结：变卦）
  const startStage = assessPairStage({
    stage: '起 · 本卦',
    rel: benRelation,
    tiEl,
    tiQi,
    otherEl: yongEl,
    otherQi: yongQi,
    roleName: '用',
    monthLabel: monthQi.monthLabel,
    mediated: Boolean(mediation && mediation.attackerEl === yongEl && mediation.strengthTier !== 'weak'),
  });

  const midStage = assessMiddleStage({
    tiEl,
    tiQi,
    hu,
    huUpperRelation,
    huLowerRelation,
    mediation,
    monthLabel: monthQi.monthLabel,
  });

  const endStage = assessPairStage({
    stage: '结 · 变卦',
    rel: bianRelation,
    tiEl,
    tiQi,
    otherEl: bianEl,
    otherQi: bianQi,
    roleName: '变',
    monthLabel: monthQi.monthLabel,
    mediated: Boolean(mediation && mediation.scope === '互卦缓冲' && mediation.strengthTier !== 'weak'),
  });

  // 4. 综合气数动态总势（融合体旺衰、起承结走势、通关与党众）
  const mediationBonus = mediation?.active
    ? mediation.strengthTier === 'strong'
      ? 1.35
      : mediation.strengthTier === 'weak'
        ? 0.35
        : 0.85
    : 0;
  const totalMomentum =
    tiQi.score * 0.65 +
    startStage.dynamicScore * 0.9 +
    midStage.dynamicScore * 0.75 +
    endStage.dynamicScore * 1.25 +
    mediationBonus;

  let verdict = '气数平流 · 相机而动';
  if (mediation?.active && mediation.strengthTier !== 'weak' && benRelation.code === 'yongketi' && endStage.dynamicScore >= 0.3) {
    verdict = '通关化克 · 先阻后畅';
  } else if (benRelation.code === 'yongketi' && tiQi.tier === 'strong' && yongQi.tier === 'weak' && endStage.dynamicScore >= 0) {
    verdict = '体旺克轻 · 化险可成';
  } else if (startStage.dynamicScore >= 1.0 && endStage.dynamicScore >= 1.0) {
    verdict = tiQi.tier === 'strong' ? '得令通达 · 气势充盈' : '始顺终吉 · 循势而进';
  } else if (startStage.dynamicScore < 0 && endStage.dynamicScore >= 0.8) {
    verdict = '先抑后扬 · 终得转机';
  } else if (startStage.dynamicScore >= 0.8 && endStage.dynamicScore < -0.2) {
    verdict = '初顺后谨 · 宜早收官';
  } else if (benRelation.code === 'tikeyong' && tiQi.tier === 'weak' && yongQi.tier === 'strong') {
    verdict = '体衰难克 · 宜缓蓄势';
  } else if (benRelation.code === 'shengti' && yongQi.tier === 'weak' && tiQi.tier === 'weak') {
    verdict = '外生力微 · 宜固根本';
  } else if (totalMomentum <= -1.2) {
    verdict = tiQi.tier === 'weak' ? '失令受制 · 静守待时' : '阻力偏重 · 慎行避锋';
  } else if (totalMomentum >= 1.6) {
    verdict = '党众助体 · 顺势可为';
  } else if (tiQi.tier === 'strong' && drainCount >= 2) {
    verdict = '体旺泄秀 · 劳有所得';
  }

  // 5. 气数流转综述（自然流畅，交代月令、起承结与动因）
  const partyDesc =
    assistCount >= 3
      ? '互变多助体党，声势相扶'
      : assistCount >= 2
        ? '局中尚有扶助之气'
        : attackCount + drainCount >= 3
          ? '局中克泄偏多，宜防精力分散'
          : '局中生克互见，进退有度';

  const narrative =
    `时值${monthQi.solarTerm}后${monthQi.monthLabel}（${monthQi.note}），体卦【${tiTrigram.name}${tiEl}】处「${tiQi.fullLabel}」态。` +
    `${startStage.sentence}；${midStage.sentence}；${endStage.sentence}。` +
    `${partyDesc}，观其气数流转，整体偏「${verdict}」。`;

  // 6. 得气与转化参考
  const genTiEl = GENERATED_BY[tiEl];
  const timingHint = mediation?.active
    ? `局含「${mediation.bridgeEl}」为通关枢纽（当令${mediation.bridgeQi.label}）；体${tiEl}亦喜${genTiEl}、${tiEl}气助旺（参考：${ELEMENT_FAVORABLE_SEASON[tiEl]}）。`
    : tiQi.tier === 'weak'
      ? `体${tiEl}当下失令（${tiQi.label}），待${genTiEl}、${tiEl}气转旺或借同气助缘时更利顺行（参考：${ELEMENT_FAVORABLE_SEASON[tiEl]}）。`
      : `体${tiEl}当下得气（${tiQi.fullLabel}），宜乘时推进并兼顾变卦走势（助气参考：${ELEMENT_FAVORABLE_SEASON[tiEl]}）。`;

  return {
    verdict,
    narrative,
    timingHint,
    mediation,
    partyStats: { assistCount, drainCount, attackCount, controlCount },
    stages: [startStage, midStage, endStage],
  };
}

function assessPairStage({ stage, rel, tiEl, tiQi, otherEl, otherQi, roleName, monthLabel, mediated }) {
  if (rel.code === 'yongketi') {
    if (mediated) {
      return {
        stage,
        tag: '遇克有化',
        tone: 'favorable',
        dynamicScore: 0.15,
        sentence: `${roleName}卦${otherEl}（${otherQi.label}）虽克体${tiEl}，幸局中有通关之气转化`,
      };
    }
    if (tiQi.tier === 'strong' && otherQi.tier === 'weak') {
      return {
        stage,
        tag: '体旺克轻',
        tone: 'favorable',
        dynamicScore: 0.25,
        sentence: `${roleName}卦${otherEl}（${otherQi.label}）虽克体，然体${tiEl}当令${tiQi.label}而对方失令，属「体旺克轻」，阻力可控`,
      };
    }
    if (tiQi.tier === 'weak' && otherQi.tier === 'strong') {
      return {
        stage,
        tag: '失令重克',
        tone: 'caution',
        dynamicScore: -2.0,
        sentence: `${roleName}卦${otherEl}当令${otherQi.label}反克失令之体${tiEl}（${tiQi.label}），锋芒正重、切忌硬碰`,
      };
    }
    return {
      stage,
      tag: `${roleName}克体`,
      tone: 'caution',
      dynamicScore: -1.1,
      sentence: `${roleName}卦${otherEl}（${otherQi.label}）克体${tiEl}（${tiQi.label}），外势有所牵制`,
    };
  }

  if (rel.code === 'tikeyong') {
    if (tiQi.tier === 'weak' && otherQi.tier === 'strong') {
      return {
        stage,
        tag: '体衰难克',
        tone: 'drain',
        dynamicScore: -0.55,
        sentence: `名虽体克${roleName}，然体${tiEl}在${monthLabel}处${tiQi.label}态、${roleName}${otherEl}反得${otherQi.label}气，恐力不从心，宜缓图`,
      };
    }
    if (tiQi.tier === 'strong') {
      return {
        stage,
        tag: '体旺克用',
        tone: 'auspicious',
        dynamicScore: 1.45,
        sentence: `体${tiEl}得令${tiQi.label}而克${roleName}${otherEl}（${otherQi.label}），主势在握、谋之易成`,
      };
    }
    return {
      stage,
      tag: `体克${roleName}`,
      tone: 'favorable',
      dynamicScore: 0.75,
      sentence: `体${tiEl}（${tiQi.label}）克${roleName}${otherEl}（${otherQi.label}），虽需费心运筹而终可掌控`,
    };
  }

  if (rel.code === 'shengti') {
    if (otherQi.tier === 'weak') {
      return {
        stage,
        tag: '外生力微',
        tone: 'favorable',
        dynamicScore: 0.7,
        sentence: `${roleName}${otherEl}（${otherQi.label}）虽来生体，但失令气弱、助力偏轻，仍须自身夯实`,
      };
    }
    return {
      stage,
      tag: '得令相生',
      tone: 'great',
      dynamicScore: 2.0,
      sentence: `${roleName}${otherEl}（${otherQi.label}）有气来生体${tiEl}，外缘得助、进益生发`,
    };
  }

  if (rel.code === 'bihe') {
    if (tiQi.tier === 'strong') {
      return {
        stage,
        tag: '旺而比和',
        tone: 'great',
        dynamicScore: 1.85,
        sentence: `体与${roleName}同属${tiEl}且得月令${tiQi.label}气，同气相求、顺势饱满`,
      };
    }
    if (tiQi.tier === 'weak') {
      return {
        stage,
        tag: '和而力平',
        tone: 'favorable',
        dynamicScore: 0.65,
        sentence: `体与${roleName}虽同气比和，然${tiEl}在${monthLabel}属${tiQi.label}，平和无碍但宜稳步推进`,
      };
    }
    return {
      stage,
      tag: '同气比和',
      tone: 'auspicious',
      dynamicScore: 1.25,
      sentence: `体与${roleName}皆为${tiEl}比和，内外契合、少见阻滞`,
    };
  }

  // 体生用（泄气）
  if (tiQi.tier === 'strong') {
    return {
      stage,
      tag: '旺而泄秀',
      tone: 'favorable',
      dynamicScore: 0.35,
      sentence: `体${tiEl}当令${tiQi.label}而生${roleName}${otherEl}，虽有付出却底气充裕，属顺势施为`,
    };
  }
  return {
    stage,
    tag: '体衰泄气',
    tone: 'drain',
    dynamicScore: -0.95,
    sentence: `体${tiEl}本属${tiQi.label}又生${roleName}${otherEl}（${otherQi.label}），气机易外泄耗神，宜量力节流`,
  };
}

function assessMiddleStage({ tiEl, tiQi, hu, huUpperRelation, huLowerRelation, mediation, monthLabel }) {
  if (mediation?.active && (mediation.scope === '互卦' || mediation.scope === '互卦缓冲')) {
    const isWeak = mediation.bridgeQi.tier === 'weak';
    const isStrong = mediation.bridgeQi.tier === 'strong';
    return {
      stage: '承 · 互卦',
      tag: mediation.shortLabel,
      tone: isWeak ? 'favorable' : 'great',
      dynamicScore: isStrong ? 1.35 : isWeak ? 0.25 : 0.85,
      sentence: isWeak
        ? `中程互卦虽藏【${mediation.bridgeTrigram.name}${mediation.bridgeEl}】通关之象，然${mediation.bridgeEl}在${monthLabel}失令（${mediation.bridgeQi.label}），化克之力偏弱、需借外缘催动`
        : `中程互卦藏【${mediation.bridgeTrigram.name}${mediation.bridgeEl}（${mediation.bridgeQi.label}）】通关，化克为生、转圜有力`,
    };
  }

  const scoreOf = (rel, trigram) => {
    const base = { shengti: 1.4, bihe: 1.1, tikeyong: 0.5, tishengyong: -0.45, yongketi: -1.2 }[rel.code] || 0;
    const qiMul = trigram.qi.tier === 'strong' ? 1.2 : trigram.qi.tier === 'weak' ? 0.72 : 1.0;
    return base * qiMul;
  };

  const midScore = (scoreOf(huUpperRelation, hu.upper) + scoreOf(huLowerRelation, hu.lower)) / 2;
  const uDesc = `上互${hu.upper.name}${hu.upper.element}(${hu.upper.qi.label})`;
  const lDesc = `下互${hu.lower.name}${hu.lower.element}(${hu.lower.qi.label})`;

  if (midScore >= 0.7) {
    return {
      stage: '承 · 互卦',
      tag: '中程得助',
      tone: 'auspicious',
      dynamicScore: midScore,
      sentence: `中程${uDesc}、${lDesc}相扶体${tiEl}，过程渐入佳境`,
    };
  }
  if (midScore <= -0.65) {
    return {
      stage: '承 · 互卦',
      tag: tiQi.tier === 'strong' ? '中程小折' : '中程受耗',
      tone: 'caution',
      dynamicScore: midScore,
      sentence: `中程${uDesc}、${lDesc}多见克泄，推进期间易有反复，需稳住节奏`,
    };
  }
  return {
    stage: '承 · 互卦',
    tag: '中程过渡',
    tone: 'favorable',
    dynamicScore: midScore,
    sentence: `中程见${uDesc}与${lDesc}交错推移，局势随行就市而变`,
  };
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
  let lunarYearBranchIdx = (date.getFullYear() - 4) % 12;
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
    timestamp: date.getTime(),
    castNote: `${lunarLabel} ${shichenName}（年${DIZHI_NAMES[lunarYearBranchIdx]}${yearNum} + ${lunarMonth}月 + ${lunarDay}日 = ${sumUpper}；加${shichenName}${hourNum} = ${sumLower}）`,
  });
}

/** 格式化为纯文本卦盘，便于一键复制 */
export function formatReadingAsText(r) {
  const timeStr = new Date(r.timestamp).toLocaleString('zh-CN', { hour12: false });
  const mq = r.monthQi;
  const lines = [
    `【寒梅星仪 · 梅花易数】`,
    r.question ? `所问之事：${r.question}` : null,
    `起卦时间：${timeStr}`,
    `节气月令：${mq.solarTerm}后 · ${mq.monthLabel}（${mq.note}｜${mq.formula}）`,
    `起卦方式：${r.method}${r.castNote ? `（${r.castNote}）` : ''}`,
    ``,
    `本卦：${r.ben.name}（上${r.ben.upper.name}${r.ben.upper.element}[${r.ben.upper.qi.label}] · 下${r.ben.lower.name}${r.ben.lower.element}[${r.ben.lower.qi.label}]）`,
    `互卦：${r.hu.name}（上互${r.hu.upper.name}${r.hu.upper.element}[${r.hu.upper.qi.label}] · 下互${r.hu.lower.name}${r.hu.lower.element}[${r.hu.lower.qi.label}]）`,
    `变卦：${r.bian.name}（上${r.bian.upper.name}${r.bian.upper.element}[${r.bian.upper.qi.label}] · 下${r.bian.lower.name}${r.bian.lower.element}[${r.bian.lower.qi.label}]）`,
    `动爻：${r.movingYaoLabel}（第 ${r.movingLine} 爻 · ${r.movingChangeDesc}）`,
    `体用：体${r.tiTrigram.name}${r.tiTrigram.element}[${r.tiTrigram.qi.fullLabel}] / 用${r.yongTrigram.name}${r.yongTrigram.element}[${r.yongTrigram.qi.label}] → 变${r.bianYongTrigram.name}${r.bianYongTrigram.element}[${r.bianYongTrigram.qi.label}]`,
    r.dynamics.mediation?.active ? `通关化解：${r.dynamics.mediation.detail}` : null,
    ``,
    `气数流转：${r.synthesis.narrative}`,
    `得气参考：${r.synthesis.timingHint}`,
    `本卦卦辞：${r.ben.guaCi}`,
    `本卦象曰：${r.ben.xiang}`,
    r.entropyMeta ? `随机指纹：#${r.entropyMeta.fingerprint}` : null,
    `注：卦象推演仅供传统文化研习参考，实断宜合参具体所问与当下机缘。`,
  ].filter(Boolean);
  return lines.join('\n');
}
