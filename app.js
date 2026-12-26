'use strict';

// Stretch Flow v001 Beta — pure offline static guided stretching timer.
// Zero uploads, zero external dependencies, strict storage isolation.

const STORE_KEY = 'stretch-flow:v1';
const RING_CIRCUMFERENCE = 2 * Math.PI * 98; // r=98

const DEFAULT_PREFS = {
  schemaVersion: 1,
  lang: null,
  routine: 'morning',
  sound: true,
  transitionSec: 5,
  pace: 1,
  history: []
};

let prefs = loadPrefs();
let currentLang = resolveLanguage();
let segments = [];
let segIndex = 0;
let remainingMs = 0;
let segDurationMs = 1000;
let isRunning = false;
let hasStarted = false;
let isComplete = false;
let lastTickAt = 0;
let rafId = 0;
let lastShownSec = -1;
let lastBreathPhase = -1;
let sessionElapsedSec = 0;
let wakeLock = null;
let audioCtx = null;
let toastTimer = 0;
let undoHandler = null;
let lastResetSnapshot = null;
let lastHistorySnapshot = null;

function safeGet(key) {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

function safeSet(key, val) {
  try {
    localStorage.setItem(key, val);
    return true;
  } catch {
    return false;
  }
}

function safeRemove(key) {
  try {
    localStorage.removeItem(key);
    return true;
  } catch {
    return false;
  }
}

function normalizeHistoryEntry(item) {
  if (!item || typeof item !== 'object') return null;
  const date = typeof item.date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(item.date) ? item.date : null;
  const routine = ROUTINES.some(r => r.id === item.routine) ? item.routine : null;
  const seconds = Number(item.seconds);
  const poses = Number(item.poses);
  const ts = Number(item.ts);
  if (!date || !routine || !Number.isFinite(seconds) || seconds <= 0 || seconds > 86400) return null;
  if (!Number.isFinite(poses) || poses <= 0 || poses > 100) return null;
  return {
    date,
    routine,
    seconds: Math.round(seconds),
    poses: Math.round(poses),
    ts: Number.isFinite(ts) && ts > 0 ? Math.round(ts) : Date.now()
  };
}

function loadPrefs() {
  const raw = safeGet(STORE_KEY);
  if (!raw) return { ...DEFAULT_PREFS, history: [] };
  try {
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') return { ...DEFAULT_PREFS, history: [] };
    const routine = ROUTINES.some(r => r.id === parsed.routine) ? parsed.routine : 'morning';
    const transitionSec = [0, 5, 10].includes(Number(parsed.transitionSec)) ? Number(parsed.transitionSec) : 5;
    const pace = [0.75, 1, 1.5].includes(Number(parsed.pace)) ? Number(parsed.pace) : 1;
    const lang = typeof parsed.lang === 'string' && Object.hasOwn(messages, parsed.lang) ? parsed.lang : null;
    const history = Array.isArray(parsed.history)
      ? parsed.history.map(normalizeHistoryEntry).filter(Boolean).slice(-500)
      : [];
    return {
      schemaVersion: 1,
      lang,
      routine,
      sound: parsed.sound !== false,
      transitionSec,
      pace,
      history
    };
  } catch {
    return { ...DEFAULT_PREFS, history: [] };
  }
}

function savePrefs() {
  safeSet(STORE_KEY, JSON.stringify(prefs));
}

function resolveLanguage() {
  try {
    const q = new URLSearchParams(location.search).get('lang');
    const urlLang = q ? matchLanguage(q) : null;
    if (urlLang) return urlLang;
  } catch { /* ignore invalid search string */ }
  if (prefs.lang && Object.hasOwn(messages, prefs.lang)) return prefs.lang;
  return detectLanguage(navigator.languages, navigator.language);
}

function isSessionActive() {
  return isRunning || (hasStarted && !isComplete);
}

function localDateStr(d = new Date()) {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return y + '-' + m + '-' + day;
}

function formatClock(sec) {
  const s = Math.max(0, Math.ceil(sec));
  const m = Math.floor(s / 60);
  const rem = s % 60;
  return String(m).padStart(2, '0') + ':' + String(rem).padStart(2, '0');
}

function formatShortTime(sec) {
  const s = Math.max(0, Math.round(sec));
  const m = Math.floor(s / 60);
  const rem = s % 60;
  return m + ':' + String(rem).padStart(2, '0');
}

function scaledHoldSec(baseSec) {
  return Math.max(5, Math.round((baseSec * prefs.pace) / 5) * 5);
}

function getRoutine(id) {
  return ROUTINES.find(r => r.id === id) || ROUTINES[0];
}

function buildSegments(routine) {
  const list = [];
  const gap = prefs.transitionSec;
  routine.poses.forEach((pose, idx) => {
    const hold = scaledHoldSec(pose.duration);
    if (pose.bilateral) {
      list.push({ type: 'hold', side: 'both', poseIndex: idx, poseId: pose.id, duration: hold });
    } else {
      list.push({ type: 'hold', side: 'left', poseIndex: idx, poseId: pose.id, duration: hold });
      if (gap > 0) {
        list.push({ type: 'switch', side: 'switch', poseIndex: idx, poseId: pose.id, duration: gap });
      }
      list.push({ type: 'hold', side: 'right', poseIndex: idx, poseId: pose.id, duration: hold });
    }
    if (idx < routine.poses.length - 1 && gap > 0) {
      const nextPose = routine.poses[idx + 1];
      list.push({ type: 'rest', side: 'rest', poseIndex: idx + 1, poseId: nextPose.id, duration: gap });
    }
  });
  return list;
}

function routineTotalSec(routine) {
  return buildSegments(routine).reduce((sum, seg) => sum + seg.duration, 0);
}

// ---------- Web Audio API Chimes ----------
function ensureAudio() {
  if (!prefs.sound) return null;
  if (!audioCtx) {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return null;
    try {
      audioCtx = new Ctx();
    } catch {
      return null;
    }
  }
  if (audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

function playTone(freq, startOffset, duration, volume = 0.14, type = 'sine') {
  const ctx = ensureAudio();
  if (!ctx) return;
  try {
    const now = ctx.currentTime + startOffset;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(volume, now + 0.025);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.05);
  } catch { /* ignore blocked audio */ }
}

function playCue(kind) {
  if (!prefs.sound) return;
  if (kind === 'start') {
    playTone(523.25, 0, 0.9, 0.12);
    playTone(1046.5, 0.01, 0.55, 0.04);
  } else if (kind === 'switch') {
    playTone(440, 0, 0.42, 0.13);
    playTone(587.33, 0.18, 0.72, 0.13);
  } else if (kind === 'tick') {
    playTone(659.25, 0, 0.11, 0.045);
  } else if (kind === 'complete') {
    playTone(523.25, 0, 1.15, 0.1);
    playTone(659.25, 0.16, 1.25, 0.1);
    playTone(783.99, 0.34, 1.6, 0.12);
  }
}

// ---------- Wake Lock ----------
async function syncWakeLock() {
  if (!('wakeLock' in navigator)) return;
  try {
    if (isRunning && document.visibilityState === 'visible') {
      if (!wakeLock) {
        wakeLock = await navigator.wakeLock.request('screen');
        wakeLock.addEventListener('release', () => { wakeLock = null; }, { once: true });
      }
    } else if (wakeLock) {
      await wakeLock.release();
      wakeLock = null;
    }
  } catch {
    wakeLock = null;
  }
}

// ---------- Top-layer Toast + Undo (R098/R099) ----------
function showToast(text, undoFn = null, durationMs = 1900) {
  const toast = document.getElementById('toast');
  const toastText = document.getElementById('toastText');
  const toastUndo = document.getElementById('toastUndo');
  if (!toast || !toastText) return;
  clearTimeout(toastTimer);
  toastText.textContent = text;
  undoHandler = undoFn;
  if (toastUndo) {
    toastUndo.hidden = !undoFn;
    toastUndo.textContent = getAppCopy(currentLang).undo;
  }
  try {
    if (typeof toast.showPopover === 'function' && !toast.matches(':popover-open')) {
      toast.showPopover();
    }
  } catch { /* fallback class below */ }
  toast.classList.add('show');
  toastTimer = setTimeout(hideToast, undoFn ? 4500 : durationMs);
}

function hideToast() {
  const toast = document.getElementById('toast');
  clearTimeout(toastTimer);
  undoHandler = null;
  if (!toast) return;
  toast.classList.remove('show');
  try {
    if (typeof toast.hidePopover === 'function' && toast.matches(':popover-open')) {
      toast.hidePopover();
    }
  } catch { /* ignore */ }
}

// ---------- Stats & Streak ----------
function computeStats() {
  const today = localDateStr();
  let todaySessions = 0;
  let todaySec = 0;
  let totalSec = 0;
  const days = new Set();
  for (const item of prefs.history) {
    totalSec += item.seconds;
    days.add(item.date);
    if (item.date === today) {
      todaySessions++;
      todaySec += item.seconds;
    }
  }
  let streak = 0;
  const cursor = new Date();
  if (!days.has(localDateStr(cursor))) {
    cursor.setDate(cursor.getDate() - 1);
  }
  while (days.has(localDateStr(cursor))) {
    streak++;
    cursor.setDate(cursor.getDate() - 1);
  }
  return {
    totalSessions: prefs.history.length,
    totalMin: Math.round(totalSec / 60),
    todaySessions,
    todayMin: Math.max(0, Math.round(todaySec / 60)),
    streak
  };
}

// ---------- Rendering ----------
function applyLanguage() {
  const t = messages[currentLang] || messages.en;
  const copy = getAppCopy(currentLang);
  document.documentElement.lang = currentLang;
  document.documentElement.dir = currentLang === 'ar' ? 'rtl' : 'ltr';
  document.title = copy.appTitle;

  const desc = document.querySelector('meta[name="description"]');
  if (desc) desc.content = copy.metaDesc;
  const appleTitle = document.querySelector('meta[name="apple-mobile-web-app-title"]');
  if (appleTitle) appleTitle.content = copy.appTitle;

  document.getElementById('appTitle').textContent = copy.appTitle;
  const verEl = document.getElementById('version');
  verEl.textContent = '';
  const verText = document.createTextNode(RELEASE + ' · Beta ');
  const byline = document.createElement('span');
  byline.className = 'byline';
  byline.textContent = 'by TaiOne';
  verEl.append(verText, byline);

  for (const el of document.querySelectorAll('[data-text]')) {
    const key = el.dataset.text;
    if (t[key]) el.textContent = t[key];
  }

  document.getElementById('close').setAttribute('aria-label', t.close);
  document.getElementById('help').setAttribute('aria-label', t.help);
  document.getElementById('language').setAttribute('aria-label', t.language);
  document.getElementById('routineTabs').setAttribute('aria-label', copy.routinesLabel);
  document.getElementById('tabMorning').textContent = copy.routines.morning;
  document.getElementById('tabDesk').textContent = copy.routines.desk;
  document.getElementById('tabPostRun').textContent = copy.routines.postRun;
  document.getElementById('tabBedtime').textContent = copy.routines.bedtime;

  document.getElementById('prevBtn').setAttribute('aria-label', copy.prevAria);
  document.getElementById('nextBtn').setAttribute('aria-label', copy.nextAria);
  document.getElementById('resetBtn').setAttribute('aria-label', copy.resetAria);
  document.getElementById('soundToggle').setAttribute('aria-label', copy.soundAria);
  document.getElementById('poseSvg').setAttribute('aria-label', copy.poseDiagram);

  document.getElementById('queueTitle').textContent = copy.queueTitle;
  document.getElementById('miniTodayLabel').textContent = copy.todayLabel;
  document.getElementById('miniStreakLabel').textContent = copy.streakLabel;
  document.getElementById('miniTotalLabel').textContent = copy.sessionsLabel;

  document.getElementById('completeTitle').textContent = copy.completeTitle;
  document.getElementById('completeSub').textContent = copy.completeSub;
  document.getElementById('statTimeLabel').textContent = copy.statTime;
  document.getElementById('statPosesLabel').textContent = copy.statPoses;
  document.getElementById('statTodayLabel').textContent = copy.todayLabel;
  document.getElementById('statStreakLabel').textContent = copy.streakLabel;
  document.getElementById('repeatBtn').textContent = copy.repeatBtn;
  document.getElementById('shareSummaryBtn').textContent = copy.shareSummaryBtn;
  document.getElementById('shareBtnLabel').textContent = copy.shareBtn;

  document.getElementById('audioNotice').textContent = copy.audioNotice;
  document.getElementById('prefsHeading').textContent = copy.prefsHeading;
  document.getElementById('transitionLabel').textContent = copy.transitionLabel;
  document.getElementById('paceLabel').textContent = copy.paceLabel;
  document.getElementById('prefSoundLabel').textContent = copy.prefSoundLabel;
  document.getElementById('testSoundBtn').textContent = copy.testSound;
  document.getElementById('audioHelpNote').textContent = copy.audioHelpNote;

  document.getElementById('backupHeading').textContent = copy.backupHeading;
  document.getElementById('exportJsonBtn').textContent = copy.exportJson;
  document.getElementById('importJsonBtn').textContent = copy.importJson;
  document.getElementById('clearHistoryBtn').textContent = copy.clearHistory;

  document.getElementById('howToHeading').textContent = copy.howToHeading;
  document.getElementById('howToP1').innerHTML = copy.howToP1;
  document.getElementById('howToP2').innerHTML = copy.howToP2;
  document.getElementById('howToP3').innerHTML = copy.howToP3;

  const otherApps = document.getElementById('otherApps');
  otherApps.textContent = copy.otherApps;
  otherApps.setAttribute('aria-label', copy.otherAppsAria);

  const feedback = document.getElementById('feedback');
  if (feedback) {
    feedback.setAttribute(
      'href',
      'https://peterkuo.github.io/webApps/feedback/?app=stretch-flow&v=' +
        encodeURIComponent(RELEASE) + '&lang=' + encodeURIComponent(currentLang)
    );
  }

  document.getElementById('errorText').textContent = copy.errorText;
  document.getElementById('errorReload').textContent = copy.errorReload;
  document.getElementById('errorReset').textContent = copy.errorReset;

  const sel = document.getElementById('language');
  const autoOpt = sel.querySelector('option[value="auto"]');
  if (autoOpt) autoOpt.textContent = t.auto;
  sel.value = prefs.lang || 'auto';

  renderRoutineTimes();
  renderPrefsUI();
  renderSegmentsBar();
  renderQueue();
  renderStats();
  renderStage();
}

function populateLanguageSelect() {
  const sel = document.getElementById('language');
  sel.replaceChildren();
  const autoOpt = document.createElement('option');
  autoOpt.value = 'auto';
  autoOpt.textContent = (messages[currentLang] || messages.en).auto;
  sel.append(autoOpt);
  for (const [code, data] of Object.entries(messages)) {
    const opt = document.createElement('option');
    opt.value = code;
    opt.textContent = data.name;
    sel.append(opt);
  }
  sel.value = prefs.lang || 'auto';
}

function renderRoutineTimes() {
  const timeMap = {
    morning: 'timeMorning',
    desk: 'timeDesk',
    postRun: 'timePostRun',
    bedtime: 'timeBedtime'
  };
  for (const r of ROUTINES) {
    const el = document.getElementById(timeMap[r.id]);
    if (el) el.textContent = formatShortTime(routineTotalSec(r));
  }
  for (const btn of document.querySelectorAll('.routine-tab')) {
    const selected = btn.dataset.routine === prefs.routine;
    btn.setAttribute('aria-selected', String(selected));
  }
}

function renderPrefsUI() {
  const copy = getAppCopy(currentLang);
  const soundBtn = document.getElementById('soundToggle');
  soundBtn.setAttribute('aria-pressed', String(prefs.sound));
  document.getElementById('soundIconOn').toggleAttribute('hidden', !prefs.sound);
  document.getElementById('soundIconOff').toggleAttribute('hidden', prefs.sound);

  const prefSoundBtn = document.getElementById('prefSoundToggle');
  prefSoundBtn.setAttribute('aria-pressed', String(prefs.sound));
  prefSoundBtn.textContent = prefs.sound ? copy.soundOn : copy.soundOff;

  for (const btn of document.querySelectorAll('[data-transition]')) {
    btn.setAttribute('aria-pressed', String(Number(btn.dataset.transition) === prefs.transitionSec));
  }
  for (const btn of document.querySelectorAll('[data-pace]')) {
    btn.setAttribute('aria-pressed', String(Number(btn.dataset.pace) === prefs.pace));
  }
}

function renderSegmentsBar() {
  const bar = document.getElementById('segmentBar');
  bar.replaceChildren();
  for (const seg of segments) {
    const wrap = document.createElement('div');
    wrap.className = 'segment' + (seg.type !== 'hold' ? ' is-transition' : '');
    const fill = document.createElement('div');
    fill.className = 'segment-fill';
    wrap.append(fill);
    bar.append(wrap);
  }
}

function updateSegmentProgress() {
  const bar = document.getElementById('segmentBar');
  const children = bar.children;
  for (let i = 0; i < children.length; i++) {
    const fill = children[i].firstChild;
    if (!fill) continue;
    if (isComplete || i < segIndex) {
      fill.style.width = '100%';
    } else if (i === segIndex && segDurationMs > 0) {
      const ratio = Math.max(0, Math.min(1, 1 - remainingMs / segDurationMs));
      fill.style.width = (ratio * 100).toFixed(1) + '%';
    } else {
      fill.style.width = '0%';
    }
  }
}

function renderQueue() {
  const copy = getAppCopy(currentLang);
  const routine = getRoutine(prefs.routine);
  const list = document.getElementById('poseList');
  list.replaceChildren();
  const activePoseIdx = isComplete ? routine.poses.length : (segments[segIndex]?.poseIndex ?? 0);

  routine.poses.forEach((pose, idx) => {
    const info = copy.poses[pose.id];
    const hold = scaledHoldSec(pose.duration);
    const li = document.createElement('li');
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'pose-row-btn';
    if (idx < activePoseIdx || isComplete) btn.classList.add('is-done');
    else if (idx === activePoseIdx) btn.classList.add('is-active');

    const num = document.createElement('span');
    num.className = 'row-index';
    num.textContent = idx < activePoseIdx || isComplete ? '✓' : String(idx + 1);

    const textWrap = document.createElement('span');
    textWrap.className = 'row-info';
    const title = document.createElement('span');
    title.className = 'row-title';
    title.textContent = info.name;
    const sub = document.createElement('span');
    sub.className = 'row-sub';
    sub.textContent = info.target + ' · ' + (pose.bilateral ? copy.sideBoth : copy.sideLR);
    textWrap.append(title, sub);

    const dur = document.createElement('span');
    dur.className = 'row-dur';
    dur.dir = 'ltr';
    dur.textContent = pose.bilateral ? hold + 's' : hold + 's ×2';

    btn.append(num, textWrap, dur);
    btn.addEventListener('click', () => jumpToPose(idx));
    li.append(btn);
    list.append(li);
  });

  document.getElementById('queueMeta').textContent =
    (isComplete ? routine.poses.length : activePoseIdx + (hasStarted ? 0 : 0)) + ' / ' + routine.poses.length;
}

function renderStats() {
  const copy = getAppCopy(currentLang);
  const s = computeStats();
  document.getElementById('miniTodayVal').textContent = s.todayMin + ' ' + copy.unitMin;
  document.getElementById('miniStreakVal').textContent = s.streak + copy.unitDay;
  document.getElementById('miniTotalVal').textContent = String(s.totalSessions);
  document.getElementById('backupSummary').textContent =
    copy.backupSummary(s.totalSessions, s.totalMin, s.streak);
}

function renderStage() {
  const copy = getAppCopy(currentLang);
  const routine = getRoutine(prefs.routine);
  const card = document.getElementById('stageCard');
  const sessionView = document.getElementById('sessionView');
  const completeView = document.getElementById('completeView');
  const transport = document.getElementById('transport');

  sessionView.hidden = isComplete;
  completeView.hidden = !isComplete;
  transport.hidden = isComplete;

  card.classList.toggle('is-running', isRunning && !isComplete);

  if (isComplete) {
    card.classList.remove('is-transition');
    const s = computeStats();
    document.getElementById('statTimeVal').textContent = formatShortTime(Math.max(1, sessionElapsedSec));
    document.getElementById('statPosesVal').textContent = String(routine.poses.length);
    document.getElementById('statTodayVal').textContent = String(s.todaySessions);
    document.getElementById('statStreakVal').textContent = s.streak + copy.unitDay;
    updateSegmentProgress();
    return;
  }

  const seg = segments[segIndex] || segments[0];
  if (!seg) return;
  const poseInfo = copy.poses[seg.poseId];
  const isTransition = seg.type === 'switch' || seg.type === 'rest';
  card.classList.toggle('is-transition', isTransition);

  const badge = document.getElementById('phaseBadge');
  badge.className = 'phase-badge';
  if (!hasStarted) {
    badge.textContent = copy.phaseReady;
  } else if (!isRunning) {
    badge.textContent = copy.phasePaused;
  } else if (seg.type === 'switch') {
    badge.textContent = copy.phaseSwitch;
    badge.classList.add('is-switch');
  } else if (seg.type === 'rest') {
    badge.textContent = copy.phaseRest;
    badge.classList.add('is-rest');
  } else if (seg.side === 'left') {
    badge.textContent = copy.phaseLeft;
    badge.classList.add('is-left');
  } else if (seg.side === 'right') {
    badge.textContent = copy.phaseRight;
    badge.classList.add('is-right');
  } else {
    badge.textContent = copy.phaseBoth;
    badge.classList.add('is-both');
  }

  document.getElementById('stepCounter').textContent = (seg.poseIndex + 1) + ' / ' + routine.poses.length;
  document.getElementById('poseName').textContent = poseInfo.name;
  document.getElementById('poseTarget').textContent = poseInfo.target;
  document.getElementById('poseCue').textContent = poseInfo.cue;

  const svg = document.getElementById('poseSvg');
  svg.innerHTML = POSE_SVGS[seg.poseId] || POSE_SVGS.neckTilt;
  svg.classList.toggle('is-mirrored', seg.side === 'right' || seg.side === 'switch');

  const nextHold = segments.slice(segIndex + 1).find(s => s.type === 'hold');
  document.getElementById('nextLabel').textContent = copy.nextLabel;
  if (seg.side === 'left') {
    document.getElementById('nextName').textContent = copy.nextSwitch;
    document.getElementById('nextDur').textContent = scaledHoldSec(routine.poses[seg.poseIndex].duration) + 's';
  } else if (nextHold) {
    document.getElementById('nextName').textContent = copy.poses[nextHold.poseId].name;
    document.getElementById('nextDur').textContent = nextHold.duration + 's';
  } else {
    document.getElementById('nextName').textContent = copy.nextFinish;
    document.getElementById('nextDur').textContent = '';
  }

  const playLabel = document.getElementById('playLabel');
  playLabel.textContent = isRunning ? copy.pause : (hasStarted ? copy.resume : copy.start);
  document.getElementById('playIcon').toggleAttribute('hidden', isRunning);
  document.getElementById('pauseIcon').toggleAttribute('hidden', !isRunning);

  document.getElementById('prevBtn').disabled = segIndex === 0 && !hasStarted;
  document.getElementById('nextBtn').disabled = segIndex >= segments.length - 1;

  updateTimerVisuals(true);
  updateSegmentProgress();
}

function updateTimerVisuals(force = false) {
  const copy = getAppCopy(currentLang);
  const seg = segments[segIndex];
  if (!seg) return;
  const shownSec = Math.max(0, Math.ceil(remainingMs / 1000));
  if (force || shownSec !== lastShownSec) {
    lastShownSec = shownSec;
    document.getElementById('timerDisplay').textContent = formatClock(shownSec);
  }

  const ring = document.getElementById('ringProgress');
  ring.style.strokeDasharray = String(RING_CIRCUMFERENCE);
  const frac = segDurationMs > 0 ? Math.max(0, Math.min(1, remainingMs / segDurationMs)) : 0;
  ring.style.strokeDashoffset = String(RING_CIRCUMFERENCE * (1 - frac));

  let breathPhase = 0;
  let breathText = copy.breathReady;
  if (seg.type === 'switch') {
    breathText = copy.breathSwitch;
    breathPhase = 3;
  } else if (seg.type === 'rest') {
    breathText = copy.breathRest;
    breathPhase = 4;
  } else if (isRunning) {
    const elapsedSec = (segDurationMs - remainingMs) / 1000;
    const cycle = Math.floor(elapsedSec / 4) % 2;
    breathPhase = cycle === 0 ? 1 : 2;
    breathText = cycle === 0 ? copy.breathIn : copy.breathOut;
  } else if (hasStarted) {
    breathText = copy.breathPaused;
    breathPhase = 5;
  }
  if (force || breathPhase !== lastBreathPhase) {
    lastBreathPhase = breathPhase;
    document.getElementById('breathCue').textContent = breathText;
  }
}

// ---------- Session State Machine ----------
function loadRoutine(id, preserveScroll = false) {
  stopTimerLoop();
  prefs.routine = id;
  savePrefs();
  const routine = getRoutine(id);
  segments = buildSegments(routine);
  segIndex = 0;
  segDurationMs = (segments[0]?.duration || 25) * 1000;
  remainingMs = segDurationMs;
  isRunning = false;
  hasStarted = false;
  isComplete = false;
  sessionElapsedSec = 0;
  lastShownSec = -1;
  lastBreathPhase = -1;
  renderRoutineTimes();
  renderSegmentsBar();
  renderQueue();
  renderStage();
  syncWakeLock();
  if (!preserveScroll) {
    document.getElementById('stageCard').scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }
}

function advanceSegment(fromAuto) {
  if (segIndex < segments.length - 1) {
    segIndex++;
    const seg = segments[segIndex];
    segDurationMs = seg.duration * 1000;
    remainingMs = segDurationMs;
    lastShownSec = -1;
    lastBreathPhase = -1;
    if (fromAuto) {
      playCue(seg.type === 'switch' ? 'switch' : 'start');
    }
    renderQueue();
    renderStage();
    return true;
  }
  // Session finished!
  completeSession();
  return false;
}

function completeSession() {
  stopTimerLoop();
  isRunning = false;
  isComplete = true;
  const routine = getRoutine(prefs.routine);
  const totalSec = routineTotalSec(routine);
  if (sessionElapsedSec < 5) sessionElapsedSec = totalSec;
  prefs.history.push({
    date: localDateStr(),
    routine: routine.id,
    seconds: Math.max(5, Math.round(sessionElapsedSec)),
    poses: routine.poses.length,
    ts: Date.now()
  });
  if (prefs.history.length > 500) prefs.history = prefs.history.slice(-500);
  savePrefs();
  playCue('complete');
  renderStats();
  renderQueue();
  renderStage();
  syncWakeLock();
}

function startTimerLoop() {
  if (rafId) return;
  lastTickAt = performance.now();
  const step = now => {
    if (!isRunning) {
      rafId = 0;
      return;
    }
    const dt = Math.min(250, Math.max(0, now - lastTickAt));
    lastTickAt = now;
    const prevSec = Math.ceil(remainingMs / 1000);
    remainingMs -= dt;
    sessionElapsedSec += dt / 1000;
    const currSec = Math.ceil(remainingMs / 1000);

    if (currSec !== prevSec && currSec <= 3 && currSec >= 1) {
      playCue('tick');
    }

    if (remainingMs <= 0) {
      remainingMs = 0;
      const moved = advanceSegment(true);
      if (!moved) return;
    } else {
      updateTimerVisuals(false);
      updateSegmentProgress();
    }
    rafId = requestAnimationFrame(step);
  };
  rafId = requestAnimationFrame(step);
}

function stopTimerLoop() {
  if (rafId) {
    cancelAnimationFrame(rafId);
    rafId = 0;
  }
}

function togglePlay() {
  if (isComplete) {
    loadRoutine(prefs.routine, true);
  }
  ensureAudio();
  if (isRunning) {
    isRunning = false;
    stopTimerLoop();
  } else {
    if (!hasStarted) {
      hasStarted = true;
      playCue('start');
    }
    isRunning = true;
    startTimerLoop();
  }
  renderStage();
  syncWakeLock();
}

function stepPrev() {
  if (isComplete) {
    loadRoutine(prefs.routine, true);
    return;
  }
  const currentPose = segments[segIndex]?.poseIndex ?? 0;
  const targetSeg = segments[segIndex]?.type === 'hold' && (segDurationMs - remainingMs > 2500)
    ? segIndex
    : Math.max(0, segments.findIndex(s => s.type === 'hold' && s.poseIndex === Math.max(0, currentPose - 1)));
  segIndex = targetSeg === -1 ? 0 : targetSeg;
  segDurationMs = segments[segIndex].duration * 1000;
  remainingMs = segDurationMs;
  lastShownSec = -1;
  lastBreathPhase = -1;
  renderQueue();
  renderStage();
}

function stepNext() {
  if (isComplete) return;
  const currentPose = segments[segIndex]?.poseIndex ?? 0;
  const nextHoldIdx = segments.findIndex((s, i) => i > segIndex && s.type === 'hold' && s.poseIndex >= currentPose);
  if (nextHoldIdx !== -1) {
    segIndex = nextHoldIdx;
  } else {
    segIndex = Math.min(segments.length - 1, segIndex + 1);
  }
  segDurationMs = segments[segIndex].duration * 1000;
  remainingMs = segDurationMs;
  lastShownSec = -1;
  lastBreathPhase = -1;
  renderQueue();
  renderStage();
}

function jumpToPose(poseIdx) {
  const targetIdx = segments.findIndex(s => s.type === 'hold' && s.poseIndex === poseIdx);
  if (targetIdx === -1) return;
  isComplete = false;
  segIndex = targetIdx;
  segDurationMs = segments[segIndex].duration * 1000;
  remainingMs = segDurationMs;
  lastShownSec = -1;
  lastBreathPhase = -1;
  if (!hasStarted) hasStarted = true;
  renderQueue();
  renderStage();
}

function resetRoutineWithUndo() {
  if (!hasStarted && !isComplete && segIndex === 0) return;
  const copy = getAppCopy(currentLang);
  lastResetSnapshot = {
    segIndex,
    remainingMs,
    segDurationMs,
    hasStarted,
    isRunning,
    isComplete,
    sessionElapsedSec
  };
  stopTimerLoop();
  isRunning = false;
  hasStarted = false;
  isComplete = false;
  segIndex = 0;
  sessionElapsedSec = 0;
  segDurationMs = (segments[0]?.duration || 25) * 1000;
  remainingMs = segDurationMs;
  lastShownSec = -1;
  lastBreathPhase = -1;
  renderQueue();
  renderStage();
  syncWakeLock();

  showToast(copy.resetDone, () => {
    if (!lastResetSnapshot) return;
    const snap = lastResetSnapshot;
    lastResetSnapshot = null;
    segIndex = snap.segIndex;
    remainingMs = snap.remainingMs;
    segDurationMs = snap.segDurationMs;
    hasStarted = snap.hasStarted;
    isComplete = snap.isComplete;
    sessionElapsedSec = snap.sessionElapsedSec;
    isRunning = false;
    lastShownSec = -1;
    lastBreathPhase = -1;
    renderQueue();
    renderStage();
  });
}

// ---------- Share (R053 + R102) ----------
function getShareUrl() {
  if (location.protocol === 'https:' || location.protocol === 'http:') {
    return location.origin + location.pathname;
  }
  return 'https://peterkuo.github.io/stretch-flow/';
}

async function doShare(withSummary = false) {
  const copy = getAppCopy(currentLang);
  const routine = getRoutine(prefs.routine);
  const mins = Math.max(1, Math.round((withSummary ? sessionElapsedSec : routineTotalSec(routine)) / 60));
  const text = withSummary
    ? copy.shareSummaryText(copy.routines[routine.id], mins)
    : copy.shareText;
  const url = getShareUrl();

  if (navigator.share) {
    try {
      await navigator.share({ title: copy.shareTitle, text, url });
      return;
    } catch (err) {
      if (err && err.name === 'AbortError') return;
    }
  }
  const combined = text + '\n' + url;
  if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
    try {
      await navigator.clipboard.writeText(combined);
      showToast(copy.shareCopied);
      return;
    } catch { /* fallback below */ }
  }
  try {
    const area = document.createElement('textarea');
    area.value = combined;
    area.setAttribute('readonly', '');
    area.style.position = 'fixed';
    area.style.opacity = '0';
    document.body.append(area);
    area.select();
    const ok = document.execCommand('copy');
    area.remove();
    showToast(ok ? copy.shareCopied : copy.shareFailed);
  } catch {
    showToast(copy.shareFailed);
  }
}

// ---------- JSON Backup / Restore ----------
function exportHistoryJson() {
  const copy = getAppCopy(currentLang);
  const payload = {
    app: 'stretch-flow',
    schemaVersion: 1,
    exportedAt: new Date().toISOString(),
    preferences: {
      sound: prefs.sound,
      transitionSec: prefs.transitionSec,
      pace: prefs.pace,
      routine: prefs.routine
    },
    history: prefs.history
  };
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
  const link = document.createElement('a');
  const url = URL.createObjectURL(blob);
  link.setAttribute('href', url);
  link.download = 'stretch-flow-backup-' + localDateStr() + '.json';
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  showToast(copy.exported);
}

function importHistoryJson(file) {
  const copy = getAppCopy(currentLang);
  if (!file) return;
  const reader = new FileReader();
  reader.onload = () => {
    try {
      const data = JSON.parse(String(reader.result || ''));
      if (!data || typeof data !== 'object' || data.app !== 'stretch-flow' || !Array.isArray(data.history)) {
        showToast(copy.importInvalid);
        return;
      }
      const existingTs = new Set(prefs.history.map(h => h.ts));
      let added = 0;
      for (const raw of data.history) {
        const clean = normalizeHistoryEntry(raw);
        if (clean && !existingTs.has(clean.ts)) {
          prefs.history.push(clean);
          existingTs.add(clean.ts);
          added++;
        }
      }
      prefs.history.sort((a, b) => a.ts - b.ts);
      if (prefs.history.length > 500) prefs.history = prefs.history.slice(-500);
      if (data.preferences && typeof data.preferences === 'object') {
        if (typeof data.preferences.sound === 'boolean') prefs.sound = data.preferences.sound;
        if ([0, 5, 10].includes(Number(data.preferences.transitionSec))) {
          prefs.transitionSec = Number(data.preferences.transitionSec);
        }
        if ([0.75, 1, 1.5].includes(Number(data.preferences.pace))) {
          prefs.pace = Number(data.preferences.pace);
        }
      }
      savePrefs();
      segments = buildSegments(getRoutine(prefs.routine));
      renderRoutineTimes();
      renderPrefsUI();
      renderStats();
      renderQueue();
      renderStage();
      showToast(copy.imported(added));
    } catch {
      showToast(copy.importInvalid);
    }
  };
  reader.readAsText(file);
}

function clearHistoryWithUndo() {
  const copy = getAppCopy(currentLang);
  if (!prefs.history.length) return;
  lastHistorySnapshot = prefs.history.slice();
  prefs.history = [];
  savePrefs();
  renderStats();
  showToast(copy.historyCleared, () => {
    if (!lastHistorySnapshot) return;
    prefs.history = lastHistorySnapshot;
    lastHistorySnapshot = null;
    savePrefs();
    renderStats();
  });
}

// ---------- Error Escape Hatch ----------
function showErrorBanner() {
  const banner = document.getElementById('errorBanner');
  if (banner) banner.hidden = false;
}

window.addEventListener('error', () => showErrorBanner());
window.addEventListener('unhandledrejection', () => showErrorBanner());

// ---------- Wire Events ----------
function init() {
  populateLanguageSelect();
  segments = buildSegments(getRoutine(prefs.routine));
  segDurationMs = (segments[0]?.duration || 25) * 1000;
  remainingMs = segDurationMs;
  applyLanguage();

  const helpDialog = document.getElementById('helpDialog');

  document.getElementById('help').addEventListener('click', () => {
    if (typeof helpDialog.showModal === 'function') helpDialog.showModal();
    else helpDialog.setAttribute('open', '');
  });

  document.getElementById('close').addEventListener('click', () => {
    if (typeof helpDialog.close === 'function') helpDialog.close();
    else helpDialog.removeAttribute('open');
  });

  helpDialog.addEventListener('click', e => {
    if (e.target === helpDialog) helpDialog.close();
  });

  document.getElementById('language').addEventListener('change', e => {
    const val = e.target.value;
    prefs.lang = val === 'auto' ? null : val;
    savePrefs();
    currentLang = resolveLanguage();
    applyLanguage();
  });

  for (const btn of document.querySelectorAll('.routine-tab')) {
    btn.addEventListener('click', () => {
      if (btn.dataset.routine === prefs.routine && !hasStarted && !isComplete) return;
      loadRoutine(btn.dataset.routine, true);
    });
  }

  document.getElementById('playBtn').addEventListener('click', togglePlay);
  document.getElementById('prevBtn').addEventListener('click', stepPrev);
  document.getElementById('nextBtn').addEventListener('click', stepNext);
  document.getElementById('resetBtn').addEventListener('click', resetRoutineWithUndo);
  document.getElementById('repeatBtn').addEventListener('click', () => {
    loadRoutine(prefs.routine, true);
    togglePlay();
  });

  function toggleSound() {
    prefs.sound = !prefs.sound;
    savePrefs();
    renderPrefsUI();
    if (prefs.sound) playCue('start');
  }
  document.getElementById('soundToggle').addEventListener('click', toggleSound);
  document.getElementById('prefSoundToggle').addEventListener('click', toggleSound);

  document.getElementById('testSoundBtn').addEventListener('click', () => {
    const prev = prefs.sound;
    prefs.sound = true;
    playCue('switch');
    prefs.sound = prev;
    showToast(getAppCopy(currentLang).soundPlayed);
  });

  for (const btn of document.querySelectorAll('[data-transition]')) {
    btn.addEventListener('click', () => {
      prefs.transitionSec = Number(btn.dataset.transition);
      savePrefs();
      const poseIdx = segments[segIndex]?.poseIndex ?? 0;
      segments = buildSegments(getRoutine(prefs.routine));
      const newIdx = segments.findIndex(s => s.type === 'hold' && s.poseIndex === poseIdx);
      segIndex = newIdx === -1 ? 0 : newIdx;
      if (!isRunning) {
        segDurationMs = segments[segIndex].duration * 1000;
        remainingMs = segDurationMs;
      }
      renderRoutineTimes();
      renderPrefsUI();
      renderSegmentsBar();
      renderQueue();
      renderStage();
    });
  }

  for (const btn of document.querySelectorAll('[data-pace]')) {
    btn.addEventListener('click', () => {
      prefs.pace = Number(btn.dataset.pace);
      savePrefs();
      const poseIdx = segments[segIndex]?.poseIndex ?? 0;
      segments = buildSegments(getRoutine(prefs.routine));
      const newIdx = segments.findIndex(s => s.type === 'hold' && s.poseIndex === poseIdx);
      segIndex = newIdx === -1 ? 0 : newIdx;
      if (!isRunning) {
        segDurationMs = segments[segIndex].duration * 1000;
        remainingMs = segDurationMs;
      }
      renderRoutineTimes();
      renderPrefsUI();
      renderSegmentsBar();
      renderQueue();
      renderStage();
    });
  }

  document.getElementById('shareBtn').addEventListener('click', () => doShare(false));
  document.getElementById('shareSummaryBtn').addEventListener('click', () => doShare(true));

  document.getElementById('exportJsonBtn').addEventListener('click', exportHistoryJson);
  const importFile = document.getElementById('importFile');
  document.getElementById('importJsonBtn').addEventListener('click', () => importFile.click());
  importFile.addEventListener('change', () => {
    if (importFile.files?.[0]) {
      importHistoryJson(importFile.files[0]);
      importFile.value = '';
    }
  });
  document.getElementById('clearHistoryBtn').addEventListener('click', clearHistoryWithUndo);

  document.getElementById('toastUndo').addEventListener('click', () => {
    if (typeof undoHandler === 'function') {
      const fn = undoHandler;
      hideToast();
      fn();
    }
  });

  document.getElementById('errorReload').addEventListener('click', () => {
    const banner = document.getElementById('errorBanner');
    if (banner) banner.hidden = true;
    loadRoutine(prefs.routine, true);
  });
  document.getElementById('errorReset').addEventListener('click', () => {
    safeRemove(STORE_KEY);
    prefs = loadPrefs();
    currentLang = resolveLanguage();
    const banner = document.getElementById('errorBanner');
    if (banner) banner.hidden = true;
    populateLanguageSelect();
    applyLanguage();
    loadRoutine('morning', true);
  });

  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') syncWakeLock();
  });

  document.addEventListener('keydown', e => {
    if (e.defaultPrevented || helpDialog.open) return;
    const tag = e.target?.tagName;
    if (tag === 'INPUT' || tag === 'SELECT' || tag === 'TEXTAREA') return;
    if (e.key === '?') {
      e.preventDefault();
      helpDialog.showModal();
    } else if (e.key === ' ' && tag !== 'BUTTON' && tag !== 'A') {
      e.preventDefault();
      togglePlay();
    } else if (e.key === 'ArrowLeft' && !e.altKey && !e.ctrlKey && !e.metaKey) {
      e.preventDefault();
      stepPrev();
    } else if (e.key === 'ArrowRight' && !e.altKey && !e.ctrlKey && !e.metaKey) {
      e.preventDefault();
      stepNext();
    }
  });
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', init, { once: true });
} else {
  init();
}
