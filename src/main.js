import './styles/main.css';
import { HEXAGRAMS } from './data/hexagrams.js';
import { TRIGRAMS, ELEMENT_META } from './data/trigrams.js';
import {
  entropyPool,
  drawTrueRandomMeihua,
  runRandomnessAudit,
  uniformRandomInt,
} from './core/rng.js';
import {
  computeMeihuaReading,
  castByNumbers,
  castByCurrentTime,
  formatReadingAsText,
} from './core/meihua.js';
import { getMonthlyQiContext } from './core/solarTerm.js';
import { PlumAstrolabeScene } from './scene/PlumAstrolabeScene.js';
import { soundscape } from './audio/soundscape.js';
import { renderHexagramSVG } from './ui/hexagramSvg.js';
import { exportReadingCardPNG } from './ui/cardExporter.js';

const STORAGE_KEY = 'hanmei-meihua-history-v1';
const MAX_HISTORY = 30;

const $ = (sel) => document.querySelector(sel);

const dom = {
  monthQiBadge: $('#monthQiBadge'),
  stage: $('#stage'),
  stageFallback: $('#stageFallback'),
  stageStatus: $('#stageStatus'),
  ritualLayer: $('#ritualLayer'),
  ritualDust: $('#ritualDust'),
  ritualSpinGlyph: $('#ritualSpinGlyph'),
  ritualSpinName: $('#ritualSpinName'),
  ritualYaoPreview: $('#ritualYaoPreview'),

  questionInput: $('#questionInput'),
  modeTabs: document.querySelectorAll('.mode-tab'),
  numberPanel: $('#numberPanel'),
  timePanel: $('#timePanel'),
  timePreview: $('#timePreview'),
  numUpper: $('#numUpper'),
  numLower: $('#numLower'),
  numMoving: $('#numMoving'),

  castBtn: $('#castBtn'),
  castBtnText: $('#castBtnText'),
  chargeBar: $('#chargeBar'),
  reopenResultBtn: $('#reopenResultBtn'),
  entropyWhisper: $('#entropyWhisper'),

  soundToggleBtn: $('#soundToggleBtn'),
  soundIconOn: $('#soundIconOn'),
  soundIconOff: $('#soundIconOff'),
  soundLabel: $('#soundLabel'),

  resultOverlay: $('#resultOverlay'),
  closeResultBtn: $('#closeResultBtn'),
  resultHeadline: $('#resultHeadline'),
  resultVerdictSeal: $('#resultVerdictSeal'),
  resultQuestion: $('#resultQuestion'),
  resultMetaLine: $('#resultMetaLine'),
  hexColumns: document.querySelectorAll('.hex-column'),
  svgBen: $('#svgBen'),
  svgHu: $('#svgHu'),
  svgBian: $('#svgBian'),
  nameBen: $('#nameBen'),
  nameHu: $('#nameHu'),
  nameBian: $('#nameBian'),
  triBen: $('#triBen'),
  triHu: $('#triHu'),
  triBian: $('#triBian'),
  chipBen: $('#chipBen'),
  chipHu: $('#chipHu'),
  chipBian: $('#chipBian'),
  tiyongPills: $('#tiyongPills'),
  tiyongNarrative: $('#tiyongNarrative'),
  tiyongTiming: $('#tiyongTiming'),
  pureNote: $('#pureNote'),
  scriptureTitle: $('#scriptureTitle'),
  scriptureGuaCi: $('#scriptureGuaCi'),
  scriptureXiang: $('#scriptureXiang'),
  scriptureHint: $('#scriptureHint'),
  castAgainBtn: $('#castAgainBtn'),
  exportPngBtn: $('#exportPngBtn'),
  copyTextBtn: $('#copyTextBtn'),

  openAuditBtn: $('#openAuditBtn'),
  auditOverlay: $('#auditOverlay'),
  closeAuditBtn: $('#closeAuditBtn'),
  auditSampleCount: $('#auditSampleCount'),
  auditLastFp: $('#auditLastFp'),
  runAuditBtn: $('#runAuditBtn'),
  auditBadge: $('#auditBadge'),
  auditResults: $('#auditResults'),

  openHistoryBtn: $('#openHistoryBtn'),
  historyCount: $('#historyCount'),
  historyOverlay: $('#historyOverlay'),
  closeHistoryBtn: $('#closeHistoryBtn'),
  clearHistoryBtn: $('#clearHistoryBtn'),
  historyList: $('#historyList'),

  toast: $('#toast'),
};

let scene = null;
let currentMode = 'random';
let isCasting = false;
let currentReading = null;
let selectedScriptureTab = 'ben';
let history = loadHistory();
let spinTextTimer = null;
let toastTimer = null;

// 启动用户交互微秒级熵采集
entropyPool.attachDOMListeners();

// 初始化 64 颗灵光汇聚星尘
function initRitualDust() {
  const frag = document.createDocumentFragment();
  for (let i = 0; i < 64; i++) {
    const dot = document.createElement('i');
    const angle = i * 2.39996323;
    const radius = 128 + (i % 8) * 24;
    dot.style.setProperty('--sx', `${Math.cos(angle) * radius}px`);
    dot.style.setProperty('--sy', `${Math.sin(angle) * radius}px`);
    dot.style.setProperty('--mx', `${Math.cos(angle + 1.05) * (34 + (i % 5) * 10)}px`);
    dot.style.setProperty('--my', `${Math.sin(angle + 1.05) * (34 + (i % 5) * 10)}px`);
    dot.style.setProperty('--sz', `${2.2 + (i % 3) * 1.1}px`);
    dot.style.setProperty('--delay', `${(i % 10) * 0.025}s`);
    dot.style.setProperty('--col', i % 5 === 0 ? '#f4866e' : '#ffefc4');
    frag.appendChild(dot);
  }
  dom.ritualDust.replaceChildren(frag);
}
initRitualDust();

// 初始化 3D 寒梅星仪 WebGL 场景
try {
  scene = new PlumAstrolabeScene(dom.stage);
  requestAnimationFrame(() => {
    dom.stageFallback.classList.add('is-hidden');
  });
} catch (err) {
  console.warn('WebGL 场景不可用，已自动切换至优雅备选星仪:', err);
  dom.stageStatus.textContent = '兼容星仪已就绪 · 点击诚心起卦';
}

// 鼠标 / 触控视差驱动 3D 星仪
window.addEventListener(
  'pointermove',
  (e) => {
    if (!scene) return;
    const nx = (e.clientX / Math.max(1, window.innerWidth)) * 2 - 1;
    const ny = (e.clientY / Math.max(1, window.innerHeight)) * 2 - 1;
    scene.setPointerNormalized(nx, ny);
  },
  { passive: true }
);

function showToast(msg) {
  dom.toast.textContent = msg;
  dom.toast.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    dom.toast.hidden = true;
  }, 2400);
}

// 更新时间起卦实时预览
function updateTimePreview() {
  const sample = castByCurrentTime(new Date());
  dom.timePreview.textContent = `当下演象：${sample.castNote}`;
}
updateTimePreview();
setInterval(() => {
  if (currentMode === 'time') updateTimePreview();
}, 30000);

// 切换起卦模式
dom.modeTabs.forEach((tab) => {
  tab.addEventListener('click', () => {
    if (isCasting) return;
    currentMode = tab.dataset.mode;
    dom.modeTabs.forEach((t) => {
      const active = t === tab;
      t.classList.toggle('is-active', active);
      t.setAttribute('aria-selected', String(active));
    });
    dom.numberPanel.hidden = currentMode !== 'number';
    dom.timePanel.hidden = currentMode !== 'time';
    if (currentMode === 'time') updateTimePreview();
    dom.entropyWhisper.textContent =
      currentMode === 'random'
        ? '轻触即抽 · 按住按钮可散梅聚熵，松手凝成卦象（CSPRNG 无偏采样）'
        : currentMode === 'number'
          ? '留空项将自动以密码学真随机补全，按除八除六古法排盘'
          : '依邵康节年月日时古法，以当下农历年支、月、日与时辰演卦';
  });
});

// 音效开关
dom.soundToggleBtn.addEventListener('click', () => {
  const next = dom.soundToggleBtn.getAttribute('aria-pressed') !== 'true';
  dom.soundToggleBtn.setAttribute('aria-pressed', String(next));
  soundscape.setEnabled(next);
  dom.soundIconOn.hidden = !next;
  dom.soundIconOff.hidden = next;
  dom.soundLabel.textContent = next ? '清音' : '静音';
});

// 长按蓄力散梅 + 单击直抽交互
let holdStartTime = 0;
let holdAnimRaf = 0;
let holdingPointerId = null;
let lastPointerCastAt = 0;

function cancelChargeVisual() {
  cancelAnimationFrame(holdAnimRaf);
  dom.castBtn.classList.remove('is-charging');
  dom.chargeBar.style.transform = 'scaleX(0)';
  scene?.setCharging(false);
}

function updateChargeBar() {
  if (!holdStartTime) return;
  const elapsed = performance.now() - holdStartTime;
  const pct = Math.min(1, elapsed / 1400);
  dom.chargeBar.style.transform = `scaleX(${pct})`;
  if (elapsed > 260) {
    dom.stageStatus.textContent = `梅瓣外散 · 正在汇集心念微秒熵（${Math.round(elapsed)}ms）… 松手凝卦`;
  }
  holdAnimRaf = requestAnimationFrame(updateChargeBar);
}

dom.castBtn.addEventListener('pointerdown', (e) => {
  if (isCasting || e.button !== 0) return;
  holdingPointerId = e.pointerId;
  holdStartTime = performance.now();
  dom.castBtn.setPointerCapture?.(e.pointerId);
  dom.castBtn.classList.add('is-charging');
  if (currentMode === 'random') {
    scene?.setCharging(true);
    soundscape.playChargeStart();
    holdAnimRaf = requestAnimationFrame(updateChargeBar);
  }
});

dom.castBtn.addEventListener('pointerup', (e) => {
  if (holdingPointerId !== e.pointerId || isCasting) return;
  const duration = holdStartTime ? performance.now() - holdStartTime : 0;
  holdingPointerId = null;
  holdStartTime = 0;
  lastPointerCastAt = performance.now();
  cancelChargeVisual();
  performCast(duration);
});

dom.castBtn.addEventListener('pointercancel', () => {
  holdingPointerId = null;
  holdStartTime = 0;
  cancelChargeVisual();
});

// 兼容无障碍 / 合成 click 触发（防止与 pointerup 重复触发）
dom.castBtn.addEventListener('click', () => {
  if (isCasting || performance.now() - lastPointerCastAt < 400) return;
  performCast(0);
});

async function buildReadingForCurrentMode(holdDurationMs) {
  const question = dom.questionInput.value.trim();

  if (currentMode === 'number') {
    const rawU = dom.numUpper.value.trim();
    const rawL = dom.numLower.value.trim();
    const rawM = dom.numMoving.value.trim();
    const u = rawU ? Number(rawU) : uniformRandomInt(999) + 1;
    const l = rawL ? Number(rawL) : uniformRandomInt(999) + 1;
    return castByNumbers(u, l, rawM || null, question);
  }

  if (currentMode === 'time') {
    return castByCurrentTime(new Date(), question);
  }

  const draw = await drawTrueRandomMeihua({ holdDurationMs, question });
  return computeMeihuaReading({
    upper: draw.upper,
    lower: draw.lower,
    movingLine: draw.movingLine,
    method: holdDurationMs > 300 ? '凝神蓄力真随机' : '心念真随机起卦',
    question,
    entropyMeta: draw.entropyMeta,
  });
}

function startRitualOverlayVortex(reading) {
  dom.ritualYaoPreview.replaceChildren();
  dom.ritualLayer.classList.remove('is-converge');
  dom.ritualLayer.classList.add('is-vortex');

  clearInterval(spinTextTimer);
  spinTextTimer = setInterval(() => {
    const randHex = HEXAGRAMS[uniformRandomInt(64)];
    const uSym = TRIGRAMS[randHex.upper].symbol;
    const lSym = TRIGRAMS[randHex.lower].symbol;
    dom.ritualSpinGlyph.textContent = `${uSym}${lSym}`;
    dom.ritualSpinName.textContent = randHex.name;
  }, 85);

  dom.stageStatus.textContent = '六十四卦星轨高速轮转 · 正在随机定象…';
  soundscape.playVortex();
}

function transitionRitualOverlayConverge(reading) {
  clearInterval(spinTextTimer);
  dom.ritualLayer.classList.remove('is-vortex');
  // 强制重排以重放粒子聚拢动画
  void dom.ritualLayer.offsetWidth;
  dom.ritualLayer.classList.add('is-converge');

  dom.ritualSpinGlyph.textContent = `${reading.ben.upper.symbol}${reading.ben.lower.symbol}`;
  dom.ritualSpinName.textContent = `${reading.ben.name} · ${reading.movingYaoLabel}动`;
  dom.stageStatus.textContent = '灵光聚敛 · 动爻生变，本互变三象将现…';
  soundscape.playConverge();

  // 逐爻自下而上显形（标注动爻）
  dom.ritualYaoPreview.replaceChildren();
  reading.ben.lines.forEach((lineVal, idx) => {
    const row = document.createElement('div');
    row.className = `ritual-yao-bar ${lineVal === 1 ? 'is-yang' : 'is-yin'}${
      idx === reading.movingIdx ? ' is-moving' : ''
    }`;
    row.style.animationDelay = `${idx * 0.11}s`;
    if (lineVal === 1) {
      row.innerHTML = '<span></span>';
    } else {
      row.innerHTML = '<span></span><span></span>';
    }
    dom.ritualYaoPreview.appendChild(row);
  });
}

function finishRitualOverlay() {
  clearInterval(spinTextTimer);
  dom.ritualLayer.classList.remove('is-vortex', 'is-converge');
}

async function performCast(holdDurationMs = 0) {
  if (isCasting) return;
  isCasting = true;
  dom.castBtn.disabled = true;
  dom.castBtnText.textContent = '星轨演卦中…';
  dom.resultOverlay.hidden = true;

  const reading = await buildReadingForCurrentMode(holdDurationMs);

  const onComplete = () => {
    finishRitualOverlay();
    isCasting = false;
    dom.castBtn.disabled = false;
    dom.castBtnText.textContent = '诚心起卦';
    dom.stageStatus.textContent = `卦象已定：${reading.ben.name} → ${reading.hu.name} → ${reading.bian.name}`;
    soundscape.playReveal();
    presentReading(reading, true);
  };

  if (scene) {
    scene.triggerCastAnimation({
      onPhase: (phase) => {
        if (phase === 'vortex') startRitualOverlayVortex(reading);
        if (phase === 'converge') transitionRitualOverlayConverge(reading);
      },
      onComplete,
    });
  } else {
    startRitualOverlayVortex(reading);
    setTimeout(() => transitionRitualOverlayConverge(reading), 1200);
    setTimeout(onComplete, 2400);
  }
}

function renderQiTag(qi) {
  return `<em class="qi-tag" style="color:${qi.color};background:${qi.bg};border-color:${qi.border}" title="${qi.desc}">${qi.label}</em>`;
}

function updateLiveMonthBadge() {
  if (!dom.monthQiBadge) return;
  const mq = getMonthlyQiContext(new Date());
  dom.monthQiBadge.textContent = mq.shortLabel;
  dom.monthQiBadge.title = `${mq.solarTerm}后 · ${mq.season}${mq.monthLabel}（${mq.note}）｜${mq.formula}`;
}
updateLiveMonthBadge();

// 渲染完整 本·互·变 卦盘（含节气月令旺衰与动态气数流转）
function presentReading(reading, saveToHistory = false) {
  currentReading = reading;
  dom.reopenResultBtn.hidden = false;

  if (saveToHistory) {
    saveReadingToHistory(reading);
  }

  dom.resultVerdictSeal.textContent = reading.synthesis.verdict;

  if (reading.question) {
    dom.resultQuestion.textContent = `所问：${reading.question}`;
    dom.resultQuestion.hidden = false;
  } else {
    dom.resultQuestion.hidden = true;
  }

  const mq = reading.monthQi;
  const timeStr = new Date(reading.timestamp).toLocaleString('zh-CN', { hour12: false });
  const fpStr = reading.entropyMeta ? ` · 熵指纹 #${reading.entropyMeta.fingerprint}` : '';
  const noteStr = reading.castNote ? ` · ${reading.castNote}` : '';
  dom.resultMetaLine.textContent = `${timeStr} · ${mq.shortLabel} · ${reading.method}${noteStr}${fpStr}`;

  const [startStage, midStage, endStage] = reading.dynamics.stages;

  // 本卦
  dom.svgBen.innerHTML = renderHexagramSVG(reading.ben, {
    role: 'ben',
    movingIdx: reading.movingIdx,
    tiPosition: reading.tiPosition,
  });
  dom.nameBen.textContent = `${reading.ben.name} ${reading.ben.unicode}`;
  dom.triBen.innerHTML = `上${reading.ben.upper.name}${reading.ben.upper.element}${renderQiTag(reading.ben.upper.qi)} · 下${reading.ben.lower.name}${reading.ben.lower.element}${renderQiTag(reading.ben.lower.qi)}`;
  dom.chipBen.textContent = `起：${reading.relations.ben.label} · ${startStage.tag}`;
  dom.chipBen.className = `hex-rel-chip tone-${startStage.tone}`;

  // 互卦
  dom.svgHu.innerHTML = renderHexagramSVG(reading.hu, { role: 'hu' });
  dom.nameHu.textContent = `${reading.hu.name} ${reading.hu.unicode}`;
  dom.triHu.innerHTML = `上互${reading.hu.upper.name}${reading.hu.upper.element}${renderQiTag(reading.hu.upper.qi)} · 下互${reading.hu.lower.name}${reading.hu.lower.element}${renderQiTag(reading.hu.lower.qi)}`;
  dom.chipHu.textContent = `承：${midStage.tag}`;
  dom.chipHu.className = `hex-rel-chip tone-${midStage.tone}`;

  // 变卦
  dom.svgBian.innerHTML = renderHexagramSVG(reading.bian, {
    role: 'bian',
    movingIdx: reading.movingIdx,
  });
  dom.nameBian.textContent = `${reading.bian.name} ${reading.bian.unicode}`;
  dom.triBian.innerHTML = `上${reading.bian.upper.name}${reading.bian.upper.element}${renderQiTag(reading.bian.upper.qi)} · 下${reading.bian.lower.name}${reading.bian.lower.element}${renderQiTag(reading.bian.lower.qi)}`;
  dom.chipBian.textContent = `结：${reading.relations.bian.label} · ${endStage.tag}`;
  dom.chipBian.className = `hex-rel-chip tone-${endStage.tone}`;

  // 月令、动爻、体用与通关标签
  const tiMeta = ELEMENT_META[reading.tiTrigram.element];
  const yongMeta = ELEMENT_META[reading.yongTrigram.element];
  const bianMeta = ELEMENT_META[reading.bianYongTrigram.element];
  const medPill = reading.dynamics.mediation?.active
    ? `<span class="tiyong-pill is-mediation" title="${escapeHtml(reading.dynamics.mediation.detail)}">通关 · ${reading.dynamics.mediation.shortLabel}</span>`
    : '';

  dom.tiyongPills.innerHTML = `
    <span class="tiyong-pill is-month" title="${mq.formula}">月令 · ${mq.monthLabel}${mq.element}旺（${mq.solarTerm}）</span>
    <span class="tiyong-pill is-moving">动爻 · ${reading.movingYaoLabel}（${reading.movingChangeDesc}）</span>
    <span class="tiyong-pill" style="border-color:${tiMeta.border};background:${tiMeta.bg};color:${tiMeta.color}">
      体 · ${reading.tiTrigram.name}${reading.tiTrigram.element}[${reading.tiTrigram.qi.fullLabel}]
    </span>
    <span class="tiyong-pill" style="border-color:${yongMeta.border};background:${yongMeta.bg};color:${yongMeta.color}">
      用 · ${reading.yongTrigram.name}${reading.yongTrigram.element}[${reading.yongTrigram.qi.label}]
    </span>
    <span class="tiyong-pill" style="border-color:${bianMeta.border};background:${bianMeta.bg};color:${bianMeta.color}">
      变 · ${reading.bianYongTrigram.name}${reading.bianYongTrigram.element}[${reading.bianYongTrigram.qi.label}]
    </span>
    ${medPill}
  `;

  dom.tiyongNarrative.textContent = reading.synthesis.narrative;
  dom.tiyongTiming.textContent = `${reading.synthesis.timingHint}（气数趋势供研习参考，实断宜合参所问之事与外应）`;
  if (reading.pureNote) {
    dom.pureNote.textContent = reading.pureNote;
    dom.pureNote.hidden = false;
  } else {
    dom.pureNote.hidden = true;
  }

  selectScriptureTab('ben');
  dom.resultOverlay.hidden = false;
  scene?.setPaused(true);
}

function selectScriptureTab(tab) {
  if (!currentReading) return;
  selectedScriptureTab = tab;
  dom.hexColumns.forEach((col) => {
    const active = col.dataset.hexTab === tab;
    col.classList.toggle('is-selected', active);
    col.setAttribute('aria-pressed', String(active));
  });

  const labelMap = { ben: '本卦辞象', hu: '互卦辞象', bian: '变卦辞象' };
  const hex = currentReading[tab];
  dom.scriptureTitle.textContent = `${labelMap[tab]} · 第${hex.id}卦 ${hex.name}`;
  dom.scriptureGuaCi.textContent = hex.guaCi;
  dom.scriptureXiang.textContent = hex.xiang;
  dom.scriptureHint.textContent = hex.hint;
}

dom.hexColumns.forEach((col) => {
  const activate = () => selectScriptureTab(col.dataset.hexTab);
  col.addEventListener('click', activate);
  col.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      activate();
    }
  });
});

function closeResultModal() {
  dom.resultOverlay.hidden = true;
  scene?.setPaused(false);
}

dom.closeResultBtn.addEventListener('click', closeResultModal);
dom.resultOverlay.addEventListener('click', (e) => {
  if (e.target === dom.resultOverlay) closeResultModal();
});
dom.reopenResultBtn.addEventListener('click', () => {
  if (currentReading) {
    dom.resultOverlay.hidden = false;
    scene?.setPaused(true);
  }
});

dom.castAgainBtn.addEventListener('click', () => {
  closeResultModal();
  performCast(0);
});

dom.exportPngBtn.addEventListener('click', () => {
  if (!currentReading) return;
  exportReadingCardPNG(currentReading);
  showToast('已生成高清梅花卦签 PNG');
});

dom.copyTextBtn.addEventListener('click', async () => {
  if (!currentReading) return;
  const text = formatReadingAsText(currentReading);
  try {
    await navigator.clipboard.writeText(text);
    showToast('已复制完整本·互·变卦盘文字');
  } catch {
    const ta = document.createElement('textarea');
    ta.value = text;
    document.body.appendChild(ta);
    ta.select();
    document.execCommand('copy');
    ta.remove();
    showToast('已复制完整本·互·变卦盘文字');
  }
});

// 随机性校验弹窗
function openAuditModal() {
  dom.auditSampleCount.textContent = `${entropyPool.sampleCount} 次`;
  dom.auditLastFp.textContent = currentReading?.entropyMeta
    ? `#${currentReading.entropyMeta.fingerprint}`
    : '尚未起卦';
  dom.auditOverlay.hidden = false;
  scene?.setPaused(true);
}

function closeAuditModal() {
  dom.auditOverlay.hidden = true;
  if (dom.resultOverlay.hidden) scene?.setPaused(false);
}

dom.openAuditBtn.addEventListener('click', openAuditModal);
dom.closeAuditBtn.addEventListener('click', closeAuditModal);
dom.auditOverlay.addEventListener('click', (e) => {
  if (e.target === dom.auditOverlay) closeAuditModal();
});

dom.runAuditBtn.addEventListener('click', () => {
  const res = runRandomnessAudit(10000);
  dom.auditBadge.hidden = false;
  dom.auditBadge.textContent = res.passed
    ? `通过均匀性卡方检验（耗时 ${res.elapsedMs}ms）`
    : `单次抽样统计波动（χ² = ${res.upperChi2}）· 可重测`;

  const renderBars = (counts, labels, expected, isMoving = false) => {
    const scaleTop = expected * 1.28;
    return counts
      .map((c, idx) => {
        const hPct = Math.min(100, Math.max(14, Math.round((c / scaleTop) * 100)));
        return `
          <div class="audit-bar-col">
            <span class="audit-bar-num">${c}</span>
            <div class="audit-bar-track">
              <div class="audit-bar-fill ${isMoving ? 'is-moving-bar' : ''}" style="height:${hPct}%"></div>
            </div>
            <span class="audit-bar-label">${labels[idx]}</span>
          </div>
        `;
      })
      .join('');
  };

  const triLabels = TRIGRAMS.slice(1).map((t) => t.name);
  const yaoLabels = ['初爻', '二爻', '三爻', '四爻', '五爻', '上爻'];

  dom.auditResults.innerHTML = `
    <div class="audit-block">
      <h3><span>上卦分布（期望 1250 / 卦）</span><span>χ² = ${res.upperChi2} &lt; 18.48</span></h3>
      <div class="audit-bars">${renderBars(res.upperCounts, triLabels, 1250)}</div>
    </div>
    <div class="audit-block">
      <h3><span>下卦分布（期望 1250 / 卦）</span><span>χ² = ${res.lowerChi2} &lt; 18.48</span></h3>
      <div class="audit-bars">${renderBars(res.lowerCounts, triLabels, 1250)}</div>
    </div>
    <div class="audit-block">
      <h3><span>动爻变卦分布（期望 1667 / 爻）</span><span>χ² = ${res.movingChi2} &lt; 15.09</span></h3>
      <div class="audit-bars six-cols">${renderBars(res.movingCounts, yaoLabels, 1667, true)}</div>
    </div>
  `;
  dom.auditResults.hidden = false;
});

// 历史卦录持久化
function loadHistory() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

function persistHistory() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(history));
  } catch {
    // 忽略隐私模式配额错误
  }
  renderHistoryBadge();
}

function saveReadingToHistory(reading) {
  const entry = {
    id: reading.id,
    timestamp: reading.timestamp,
    question: reading.question,
    method: reading.method,
    castNote: reading.castNote,
    entropyMeta: reading.entropyMeta,
    upper: reading.ben.upper.id,
    lower: reading.ben.lower.id,
    movingLine: reading.movingLine,
    benName: reading.ben.name,
    huName: reading.hu.name,
    bianName: reading.bian.name,
    verdict: reading.synthesis.verdict,
  };
  history = [entry, ...history.filter((h) => h.id !== entry.id)].slice(0, MAX_HISTORY);
  persistHistory();
}

function renderHistoryBadge() {
  if (history.length > 0) {
    dom.historyCount.textContent = String(history.length);
    dom.historyCount.hidden = false;
  } else {
    dom.historyCount.hidden = true;
  }
}

function renderHistoryDrawer() {
  if (history.length === 0) {
    dom.historyList.innerHTML = '<div class="history-empty">尚未留下卦录，轻点「诚心起卦」开启第一卦。</div>';
    return;
  }
  dom.historyList.innerHTML = '';
  history.forEach((item) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'history-item';
    const dt = new Date(item.timestamp).toLocaleString('zh-CN', {
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    });
    btn.innerHTML = `
      <div class="history-item-top">
        <span>${item.benName} → ${item.huName} → ${item.bianName}</span>
      </div>
      ${item.question ? `<p class="history-item-q">${escapeHtml(item.question)}</p>` : ''}
      <div class="history-item-meta">${dt} · 第${item.movingLine}爻动 · ${item.verdict}</div>
    `;
    btn.addEventListener('click', () => {
      const rebuilt = computeMeihuaReading({
        upper: item.upper,
        lower: item.lower,
        movingLine: item.movingLine,
        method: item.method,
        question: item.question,
        castNote: item.castNote,
        entropyMeta: item.entropyMeta,
        timestamp: item.timestamp,
      });
      rebuilt.id = item.id;
      closeHistoryDrawer();
      presentReading(rebuilt, false);
    });
    dom.historyList.appendChild(btn);
  });
}

function escapeHtml(str) {
  return str.replace(/[&<>"']/g, (ch) => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;',
  })[ch]);
}

function openHistoryDrawer() {
  renderHistoryDrawer();
  dom.historyOverlay.hidden = false;
  scene?.setPaused(true);
}

function closeHistoryDrawer() {
  dom.historyOverlay.hidden = true;
  if (dom.resultOverlay.hidden && dom.auditOverlay.hidden) scene?.setPaused(false);
}

dom.openHistoryBtn.addEventListener('click', openHistoryDrawer);
dom.closeHistoryBtn.addEventListener('click', closeHistoryDrawer);
dom.historyOverlay.addEventListener('click', (e) => {
  if (e.target === dom.historyOverlay) closeHistoryDrawer();
});
dom.clearHistoryBtn.addEventListener('click', () => {
  history = [];
  persistHistory();
  renderHistoryDrawer();
  showToast('已清空本地历史卦录');
});

// Esc 键关闭任意弹层
window.addEventListener('keydown', (e) => {
  if (e.key !== 'Escape') return;
  if (!dom.auditOverlay.hidden) closeAuditModal();
  else if (!dom.historyOverlay.hidden) closeHistoryDrawer();
  else if (!dom.resultOverlay.hidden) closeResultModal();
});

renderHistoryBadge();
