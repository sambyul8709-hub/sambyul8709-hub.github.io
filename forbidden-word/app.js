/* 🚫 금지어 게임 — 교실 TV용 앱 */
(() => {
'use strict';

/* ================= 주제 & 단어 은행 ================= */
const TOPICS = {
  all:    { emoji: '🎲', label: '전체 랜덤' },
  winter: { emoji: '🎄', label: '크리스마스·겨울' },
  school: { emoji: '🏫', label: '학교생활' },
  habits: { emoji: '💬', label: '일상 말버릇' },
  food:   { emoji: '🍕', label: '음식·취미' },
  custom: { emoji: '✨', label: '기타' },
};

const WORDS = [
  /* ---------- 💬 일상 말버릇 (25) ---------- */
  { id: 'h01', topic: 'habits', word: '진짜',     hint: '방금 한 말 거짓말이지?' },
  { id: 'h02', topic: 'habits', word: '아니',     hint: '너 어제 숙제 안 했지?' },
  { id: 'h03', topic: 'habits', word: '근데',     hint: '숙제 어떻게 다 했는지 설명해 봐' },
  { id: 'h04', topic: 'habits', word: '그냥',     hint: '왜 그렇게 대답했어?' },
  { id: 'h05', topic: 'habits', word: '엄마',     hint: '어제 집에서 누구랑 밥 먹었어?' },
  { id: 'h06', topic: 'habits', word: '몰라',     hint: '내일 급식 반찬 뭐야?' },
  { id: 'h07', topic: 'habits', word: '응 / 어',  hint: '너 어제 양치했어?' },
  { id: 'h08', topic: 'habits', word: '네 / 예',  hint: '오늘 아침 밥 먹었어?' },
  { id: 'h09', topic: 'habits', word: '나',       hint: '오늘 제일 피곤한 사람 누구야?' },
  { id: 'h10', topic: 'habits', word: '너',       hint: '오늘 제일 장난꾸러기 누구야?' },
  { id: 'h11', topic: 'habits', word: '왜',       hint: '어젯밤 3시에 잤대, 뭐라고 할래?' },
  { id: 'h12', topic: 'habits', word: '뭐',       hint: '이거 뭔지 맞혀 봐! (수수께끼 내기)' },
  { id: 'h13', topic: 'habits', word: '완전',     hint: '그 영화 어땠어?' },
  { id: 'h14', topic: 'habits', word: '대박',     hint: '나 어제 용돈 10만 원 받았어!' },
  { id: 'h15', topic: 'habits', word: '헐',       hint: '나 오늘 숙제 다 잊어버렸어!' },
  { id: 'h16', topic: 'habits', word: '있잖아',   hint: '주말에 있었던 일 얘기해 봐' },
  { id: 'h17', topic: 'habits', word: '그러니까', hint: '오늘 숙제 진짜 많지?' },
  { id: 'h18', topic: 'habits', word: '그래서',   hint: '나 어제 큰일 났어. 궁금하지?' },
  { id: 'h19', topic: 'habits', word: '아무튼',   hint: '어제 놀이터 얘기는 그만하고, 우리 뭐 할까?' },
  { id: 'h20', topic: 'habits', word: '솔직히',   hint: '내 그림 어때? 진심으로 평가해 줘' },
  { id: 'h21', topic: 'habits', word: '좋아',     hint: '같이 배드민턴 칠래?' },
  { id: 'h22', topic: 'habits', word: '싫어',     hint: '수학 숙제 두 배로 내는 거 어때?' },
  { id: 'h23', topic: 'habits', word: '안 돼',    hint: '친구가 내 간식 빼앗으려 해. 괜찮아?' },
  { id: 'h24', topic: 'habits', word: '알아',     hint: '이거 할 수 있어? 자신 있게 대답해 봐' },
  { id: 'h25', topic: 'habits', word: '맞아',     hint: '오늘 수요일이지?' },

  /* ---------- 🏫 학교생활 (20) ---------- */
  { id: 's01', topic: 'school', word: '선생님',    hint: '우리 반에서 제일 무서운 사람 누구야?' },
  { id: 's02', topic: 'school', word: '숙제',      hint: '집에 가서 제일 먼저 할 일 뭐야?' },
  { id: 's03', topic: 'school', word: '급식',      hint: '점심시간에 제일 기다려지는 거 뭐야?' },
  { id: 's04', topic: 'school', word: '쉬는 시간', hint: '학교에서 제일 좋은 시간 언제야?' },
  { id: 's05', topic: 'school', word: '시험',      hint: '이번 주에 제일 무서운 거 뭐야?' },
  { id: 's06', topic: 'school', word: '화장실',    hint: '쉬는 시간에 제일 먼저 가는 곳은 어디야?' },
  { id: 's07', topic: 'school', word: '짝꿍',      hint: '옆자리에 앉은 친구를 뭐라고 불러?' },
  { id: 's08', topic: 'school', word: '교실',      hint: '지금 우리가 있는 곳은 어디야?' },
  { id: 's09', topic: 'school', word: '책상',      hint: '학교에서 네 물건을 제일 많이 올려놓는 곳은?' },
  { id: 's10', topic: 'school', word: '연필',      hint: '숙제할 때 글씨 쓸 때 뭐로 써?' },
  { id: 's11', topic: 'school', word: '방학',      hint: '학교에서 제일 기다려지는 날은?' },
  { id: 's12', topic: 'school', word: '성적',      hint: '시험 본 다음에 제일 궁금한 게 뭐야?' },
  { id: 's13', topic: 'school', word: '지각',      hint: '아침에 늦게 오면 뭐라고 하지?' },
  { id: 's14', topic: 'school', word: '청소',      hint: '쉬는 시간 끝나고 제일 하기 싫은 일은?' },
  { id: 's15', topic: 'school', word: '체육',      hint: '오늘 제일 신나는 수업은 뭐야?' },
  { id: 's16', topic: 'school', word: '수학',      hint: '오늘 제일 어렵게 느껴지는 과목은 뭐야?' },
  { id: 's17', topic: 'school', word: '영어',      hint: "오늘 'Hello!' 하고 시작한 수업은 뭐야?" },
  { id: 's18', topic: 'school', word: '친구',      hint: '학교에 가면 제일 보고 싶은 사람은 누구야?' },
  { id: 's19', topic: 'school', word: '5학년',     hint: '너는 몇 학년이야?' },
  { id: 's20', topic: 'school', word: '핸드폰',    hint: '학교 끝나고 집에 가서 제일 먼저 찾는 건 뭐야?' },

  /* ---------- 🎄 크리스마스·겨울 (18) ---------- */
  { id: 'w01', topic: 'winter', word: '산타',       hint: '크리스마스에 선물 주러 오는 할아버지는 누구야?' },
  { id: 'w02', topic: 'winter', word: '선물',       hint: '크리스마스에 받고 싶은 거 뭐야?' },
  { id: 'w03', topic: 'winter', word: '눈',         hint: '겨울에 하늘에서 내리는 하얀 건 뭐야?' },
  { id: 'w04', topic: 'winter', word: '루돌프',     hint: '산타를 이끄는 빨간 코 사슴 이름이 뭐야?' },
  { id: 'w05', topic: 'winter', word: '트리',       hint: '크리스마스에 집에 세우는 나무는 뭐야?' },
  { id: 'w06', topic: 'winter', word: '겨울',       hint: '12월, 1월, 2월은 무슨 계절이야?' },
  { id: 'w07', topic: 'winter', word: '춥다',       hint: '오늘 바람 부는데 밖에 나가면 어때?' },
  { id: 'w08', topic: 'winter', word: '이불',       hint: '겨울 밤에 제일 따뜻한 곳은?' },
  { id: 'w09', topic: 'winter', word: '붕어빵',     hint: '겨울에 길거리에서 파는 잉어 모양 간식은?' },
  { id: 'w10', topic: 'winter', word: '호빵',       hint: '겨울철 편의점에서 파는 하얀 찐빵은?' },
  { id: 'w11', topic: 'winter', word: '양말',       hint: '발에 신는 건 뭐야?' },
  { id: 'w12', topic: 'winter', word: '장갑',       hint: '손이 시릴 때 끼는 건?' },
  { id: 'w13', topic: 'winter', word: '썰매',       hint: '눈 쌓인 언덕에서 타고 내려오는 것?' },
  { id: 'w14', topic: 'winter', word: '패딩',       hint: '추울 때 입는 두꺼운 겉옷 뭐야?' },
  { id: 'w15', topic: 'winter', word: '귤',         hint: '겨울에 가장 많이 먹는, 껍질 벗기는 주황색 과일은?' },
  { id: 'w16', topic: 'winter', word: '크리스마스', hint: '12월 25일은 무슨 날이야?' },
  { id: 'w17', topic: 'winter', word: '새해',       hint: '1월 1일, 해가 바뀐 날은 무슨 날이야?' },
  { id: 'w18', topic: 'winter', word: '떡국',       hint: '새해 첫날 먹는 국은?' },

  /* ---------- 🍕 음식·취미 (18) ---------- */
  { id: 'f01', topic: 'food', word: '치킨',       hint: '오늘 저녁에 뭐 먹고 싶어?' },
  { id: 'f02', topic: 'food', word: '피자',       hint: '둥글게 잘라서 먹는, 치즈가 듬뿍 든 음식은?' },
  { id: 'f03', topic: 'food', word: '라면',       hint: '김치랑 같이 끓여 먹는, 봉지에 든 국수는?' },
  { id: 'f04', topic: 'food', word: '떡볶이',     hint: '매콤하고 빨간, 떡이 들어간 분식은?' },
  { id: 'f05', topic: 'food', word: '게임',       hint: '쉬는 시간에 친구랑 제일 하고 싶은 건 뭐야?' },
  { id: 'f06', topic: 'food', word: '유튜브',     hint: '집에서 영상 볼 때 제일 먼저 여는 건 뭐야?' },
  { id: 'f07', topic: 'food', word: '축구',       hint: '둥근 공을 발로 차는 운동은?' },
  { id: 'f08', topic: 'food', word: '노래',       hint: '기분이 좋을 때 흥얼흥얼 부르는 건?' },
  { id: 'f09', topic: 'food', word: '잠',         hint: '아침에 제일 깨기 힘든 건 뭐야?' },
  { id: 'f10', topic: 'food', word: '돈',         hint: '크리스마스에 선물 말고 제일 받고 싶은 거는?' },
  { id: 'f11', topic: 'food', word: '아이돌',     hint: '무대에서 노래하고 춤추는 연예인을 뭐라고 해?' },
  { id: 'f12', topic: 'food', word: '배고파',     hint: '아침 밥 안 먹었어. 지금 기분이 어때?' },
  { id: 'f13', topic: 'food', word: '맛있다',     hint: '이거 한 입 먹어 봐. 어때?' },
  { id: 'f14', topic: 'food', word: '재밌다',     hint: '이 게임 한번 해 봐. 어때?' },
  { id: 'f15', topic: 'food', word: '콜라',       hint: '치킨 먹을 때 같이 마시는 거품 나는 탄산음료는?' },
  { id: 'f16', topic: 'food', word: '아이스크림', hint: '겨울에도 먹고 싶은 차가운 디저트는?' },
  { id: 'f17', topic: 'food', word: '마라탕',     hint: '얼얼하고 매운 중국식 요리, 요즘 유행하는 건?' },
  { id: 'f18', topic: 'food', word: '탕후루',     hint: '과일에 설탕 옷을 입힌 달콤한 간식, 요즘 유행하는 건?' },
];

/* ================= 저장 키 ================= */
const SETTINGS_KEY = 'fw_settings_v1';
const SCORES_KEY   = 'fw_scores_v1';
const CUSTOM_KEY   = 'fw_custom_v1';

const DEFAULT_SETTINGS = {
  topic: 'all',
  wordMode: 1,
  sound: true,
  duration: 10,
  showHint: true,
};

/* ================= DOM ================= */
const $ = (id) => document.getElementById(id);
const els = {
  topicPills: $('topicPills'),
  modeSeg: $('modeSeg'),
  durSeg: $('durSeg'),
  teamCountSeg: $('teamCountSeg'),
  hideBtn: $('hideBtn'),
  soundBtn: $('soundBtn'),
  addBtn: $('addBtn'),
  topicBadge: $('topicBadge'),
  deckInfo: $('deckInfo'),
  wordWrap: $('wordWrap'),
  words: $('words'),
  hideCurtain: $('hideCurtain'),
  hintRow: $('hintRow'),
  hints: $('hints'),
  hintToggle: $('hintToggle'),
  ringWrap: $('ringWrap'),
  ringFg: $('ringFg'),
  timerNum: $('timerNum'),
  timerUnit: $('timerUnit'),
  startBtn: $('startBtn'),
  resetBtn: $('resetBtn'),
  prevBtn: $('prevBtn'),
  passBtn: $('passBtn'),
  outBtn: $('outBtn'),
  nextBtn: $('nextBtn'),
  teams: $('teams'),
  resetScoresBtn: $('resetScoresBtn'),
  outOverlay: $('outOverlay'),
  toast: $('toast'),
  customModal: $('customModal'),
  customWord: $('customWord'),
  customHint: $('customHint'),
  customTopic: $('customTopic'),
  customList: $('customList'),
  customCount: $('customCount'),
  customClose: $('customClose'),
  customSave: $('customSave'),
  confirmModal: $('confirmModal'),
  confirmCancel: $('confirmCancel'),
  confirmOk: $('confirmOk'),
};

/* ================= 유틸 ================= */
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' }[c]));
const norm = (s) => String(s).replace(/\s+/g, '').replace(/\//g, '');
const clampInt = (v, min, max) => Math.min(max, Math.max(min, v));

function readJSON(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    const val = JSON.parse(raw);
    return val == null ? fallback : val;
  } catch (e) { return fallback; }
}
function writeJSON(key, value) {
  try { localStorage.setItem(key, JSON.stringify(value)); } catch (e) { /* 저장소를 못 쓰는 환경 */ }
}

function shuffle(arr) {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/* ================= 상태 ================= */
let settings = { ...DEFAULT_SETTINGS };
let customWords = [];
let scoresState = { count: 5, scores: [0, 0, 0, 0, 0, 0, 0], active: 0 };

let deck = [];          // 아직 안 나온 단어들
let history = [];       // 라운드 기록 (단어 객체 배열)
let histIndex = -1;     // 현재 라운드 위치
let hidden = false;     // 단어 가림 여부

const timer = {
  duration: 10,         // 0 = 무제한
  remaining: 10000,
  running: false,
  endAt: 0,
  raf: 0,
  lastBeepSec: null,
};

/* ================= 불러오기 ================= */
function loadSettings() {
  const s = readJSON(SETTINGS_KEY, null);
  settings = { ...DEFAULT_SETTINGS };
  if (s && typeof s === 'object') {
    if (Object.prototype.hasOwnProperty.call(TOPICS, s.topic) && s.topic !== 'custom') settings.topic = s.topic;
    if (s.wordMode === 1 || s.wordMode === 2) settings.wordMode = s.wordMode;
    if (typeof s.sound === 'boolean') settings.sound = s.sound;
    if (s.duration === 10 || s.duration === 15 || s.duration === 0) settings.duration = s.duration;
    if (typeof s.showHint === 'boolean') settings.showHint = s.showHint;
  }
}
function saveSettings() { writeJSON(SETTINGS_KEY, settings); }

function loadCustom() {
  const list = readJSON(CUSTOM_KEY, []);
  customWords = [];
  if (Array.isArray(list)) {
    for (const it of list) {
      if (!it || typeof it.word !== 'string') continue;
      const word = it.word.trim().slice(0, 12);
      if (!word) continue;
      const topic = Object.prototype.hasOwnProperty.call(TOPICS, it.topic) && it.topic !== 'all' ? it.topic : 'custom';
      customWords.push({
        id: typeof it.id === 'string' ? it.id : 'c' + Math.random().toString(36).slice(2, 9),
        topic,
        word,
        hint: typeof it.hint === 'string' ? it.hint.trim().slice(0, 40) : '',
      });
    }
  }
}
function saveCustom() { writeJSON(CUSTOM_KEY, customWords); }

function loadScores() {
  const s = readJSON(SCORES_KEY, null);
  scoresState = { count: 5, scores: [0, 0, 0, 0, 0, 0, 0], active: 0 };
  if (s && typeof s === 'object') {
    const c = Number(s.count);
    if (c === 4 || c === 5 || c === 6 || c === 7) scoresState.count = c;
    const arr = Array.isArray(s.scores) ? s.scores : [];
    scoresState.scores = Array.from({ length: 7 }, (_, i) => {
      const n = Number(arr[i]);
      return Number.isFinite(n) ? Math.max(0, Math.trunc(n)) : 0;
    });
    const a = Number(s.active);
    if (Number.isInteger(a) && a >= 0 && a < scoresState.count) scoresState.active = a;
  }
}
function saveScores() { writeJSON(SCORES_KEY, scoresState); }

/* ================= 단어 덱 ================= */
function allWords() { return WORDS.concat(customWords); }

function pool() {
  const all = allWords();
  if (settings.topic === 'all') return all;
  return all.filter((w) => w.topic === settings.topic);
}

function refillDeck(excludeIds) {
  const ex = excludeIds || new Set();
  deck = shuffle(pool().filter((w) => !ex.has(w.id)));
}

function compatible(a, b) {
  const aw = norm(a.word), bw = norm(b.word);
  const ah = norm(a.hint || ''), bh = norm(b.hint || '');
  if (!ah && !bh) return true;
  return !ah.includes(bw) && !bh.includes(aw);
}

/** 덱에서 다음 라운드(1개 또는 2개)를 뽑는다. 덱이 비면 새로 섞는다. */
function drawRound() {
  const k = settings.wordMode;
  const picked = [];
  const current = history[histIndex] || [];
  const exclude = new Set(current.map((w) => w.id));
  let guard = 0;

  while (picked.length < k && guard++ < 20) {
    if (deck.length === 0) {
      const ex = new Set([...exclude, ...picked.map((w) => w.id)]);
      refillDeck(ex);
    }
    if (deck.length === 0) break;

    if (k === 2 && picked.length === 1) {
      // 두 번째 단어: 서로의 힌트에 금지어가 들어가지 않는 짝을 우선 고른다
      let idx = -1;
      for (let i = deck.length - 1; i >= 0; i--) {
        if (compatible(picked[0], deck[i])) { idx = i; break; }
      }
      if (idx === -1) idx = deck.length - 1;
      picked.push(deck.splice(idx, 1)[0]);
    } else {
      picked.push(deck.pop());
    }
  }
  return picked;
}

function resetDeckAndDraw(playSound) {
  deck = [];
  history = [];
  histIndex = -1;
  refillDeck(new Set());
  nextRound(playSound);
}

/** 단어를 추가/삭제했을 때: 지금 단어는 그대로 두고 덱만 새로 구성 */
function refreshBankKeepCurrent() {
  const cur = history[histIndex] || null;
  deck = [];
  if (cur) {
    const ex = new Set(cur.map((w) => w.id));
    refillDeck(ex);
    history = [cur];
    histIndex = 0;
  } else {
    history = [];
    histIndex = -1;
    nextRound(false);
  }
  updatePrevBtn();
  renderDeckInfo();
}

/* ================= 라운드 표시 ================= */
function topicBadgeInfo(round) {
  const topics = [...new Set(round.map((w) => w.topic))];
  if (topics.length === 1) {
    const t = topics[0];
    const info = TOPICS[t] || TOPICS.custom;
    return { key: t, text: `${info.emoji} ${info.label}` };
  }
  return { key: 'all', text: '🎲 전체 랜덤' };
}

function renderRound() {
  const round = history[histIndex];
  if (!round || !round.length) return;

  els.words.innerHTML = round
    .map((w) => `<span class="word">${esc(w.word)}</span>`)
    .join('<span class="sep" aria-hidden="true">·</span>');

  const badge = topicBadgeInfo(round);
  els.topicBadge.dataset.topic = badge.key;
  els.topicBadge.textContent = badge.text;

  const hintHtml = round.map((w) => {
    const h = (w.hint || '').trim();
    return h ? `<span class="hq">“${esc(h)}”</span>` : '<span class="none">자유롭게 질문해 보세요!</span>';
  }).join('<span class="hsep" aria-hidden="true">·</span>');
  els.hints.innerHTML = hintHtml;

  els.hintRow.classList.toggle('off', !settings.showHint);
  els.hintToggle.textContent = settings.showHint ? '숨기기' : '💡 힌트 보기';
  els.hintToggle.setAttribute('aria-pressed', String(settings.showHint));

  syncHide();
  renderDeckInfo();
  updatePrevBtn();
  requestAnimationFrame(fitWords);
}

function renderDeckInfo() {
  const left = deck.length;
  const total = pool().length;
  els.deckInfo.textContent = left > 0 ? `남은 단어 ${left} / ${total}` : (total ? `다음엔 새 덱! (${total}개)` : '');
}

function updatePrevBtn() {
  els.prevBtn.disabled = histIndex <= 0;
}

function fitWords() {
  const round = history[histIndex];
  if (!round || !round.length) return;
  const n = round.length;
  const availW = Math.max(60, els.wordWrap.clientWidth - 10);
  const availH = Math.max(40, els.wordWrap.clientHeight - 6);
  const base = n === 1
    ? Math.min(window.innerHeight * 0.4, window.innerWidth * 0.34, 420)
    : Math.min(window.innerHeight * 0.3, window.innerWidth * 0.22, 320);
  let size = Math.max(26, base);
  els.words.style.fontSize = size + 'px';
  let guard = 0;
  while ((els.words.scrollWidth > availW || els.words.scrollHeight > availH) && size > 22 && guard++ < 120) {
    size *= 0.95;
    els.words.style.fontSize = size + 'px';
  }
}

/* ================= 가리기 ================= */
function toggleHide() {
  hidden = !hidden;
  syncHide();
  playPop();
}
function syncHide() {
  els.words.classList.toggle('hidden', hidden);
  els.hideCurtain.hidden = !hidden;
  els.hideBtn.textContent = hidden ? '👁 보이기' : '👁 가리기';
  els.hideBtn.classList.toggle('active', hidden);
  els.hideBtn.setAttribute('aria-pressed', String(hidden));
}

/* ================= 라운드 이동 ================= */
function nextRound(playSound = true) {
  if (histIndex < history.length - 1) {
    histIndex++;
  } else {
    const picked = drawRound();
    if (picked.length) {
      history.push(picked);
      histIndex = history.length - 1;
      if (history.length > 400) {
        history = history.slice(-200);
        histIndex = history.length - 1;
      }
    }
  }
  hidden = false;
  resetTimer();
  renderRound();
  if (playSound) playPop();
}

function prevRound() {
  if (histIndex <= 0) return;
  histIndex--;
  hidden = false;
  resetTimer();
  renderRound();
  playPop();
}

/* ================= Web Audio 사운드 ================= */
let audioCtx = null;
function ensureAudio() {
  try {
    if (!audioCtx) {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (!Ctx) return null;
      audioCtx = new Ctx();
    }
    if (audioCtx.state === 'suspended') audioCtx.resume();
    return audioCtx;
  } catch (e) { return null; }
}

function tone({ freq = 880, dur = 0.12, type = 'sine', vol = 0.14, slideTo = null, delay = 0 }) {
  if (!settings.sound) return;
  const ctx = ensureAudio();
  if (!ctx) return;
  try {
    const t = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.exponentialRampToValueAtTime(vol, t + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(gain).connect(ctx.destination);
    osc.start(t);
    osc.stop(t + dur + 0.03);
  } catch (e) { /* 소리를 못 내도 게임은 계속 */ }
}
const playBeep = () => tone({ freq: 880, dur: 0.13, type: 'sine', vol: 0.16 });
const playPop  = () => tone({ freq: 520, dur: 0.07, type: 'triangle', vol: 0.08, slideTo: 780 });
const playDing = () => { tone({ freq: 880, dur: 0.12, type: 'sine', vol: 0.16 }); tone({ freq: 1318, dur: 0.22, type: 'sine', vol: 0.16, delay: 0.11 }); };
const playBuzz = () => {
  tone({ freq: 170, dur: 0.55, type: 'sawtooth', vol: 0.17, slideTo: 72 });
  tone({ freq: 120, dur: 0.42, type: 'square', vol: 0.08, slideTo: 60, delay: 0.12 });
};

/* ================= 타이머 ================= */
const RING_C = 2 * Math.PI * 86;

function setDuration(sec) {
  timer.duration = sec;
  settings.duration = sec;
  saveSettings();
  syncDurSeg();
  resetTimer();
  playPop();
}

function syncDurSeg() {
  els.durSeg.querySelectorAll('.segbtn').forEach((b) => {
    const on = Number(b.dataset.dur) === settings.duration;
    b.classList.toggle('active', on);
    b.setAttribute('aria-pressed', String(on));
  });
}

function renderTimer() {
  if (timer.duration === 0) {
    els.ringWrap.classList.remove('warn', 'done');
    els.ringWrap.classList.add('unlimited');
    els.ringFg.style.strokeDasharray = String(RING_C);
    els.ringFg.style.strokeDashoffset = '0';
    els.timerNum.textContent = '∞';
    els.timerUnit.textContent = '무제한';
    return;
  }
  els.ringWrap.classList.remove('unlimited');
  const total = timer.duration * 1000;
  const remaining = Math.max(0, Math.min(total, timer.remaining));
  const sec = Math.max(0, Math.ceil(remaining / 1000));
  els.timerNum.textContent = String(sec);
  els.timerUnit.textContent = '초';
  els.ringFg.style.strokeDasharray = String(RING_C);
  els.ringFg.style.strokeDashoffset = String(RING_C * (1 - remaining / total));
  els.ringWrap.classList.toggle('warn', remaining > 0 && remaining <= 3000);
  els.ringWrap.classList.toggle('done', remaining <= 0);
}

function updateStartBtn() {
  if (timer.duration === 0) {
    els.startBtn.disabled = true;
    els.startBtn.textContent = '∞ 무제한';
    return;
  }
  els.startBtn.disabled = false;
  if (timer.running) {
    els.startBtn.textContent = '⏸ 일시정지';
  } else if (timer.remaining > 0 && timer.remaining < timer.duration * 1000) {
    els.startBtn.textContent = '▶ 계속';
  } else {
    els.startBtn.textContent = '▶ 시작';
  }
}

function resetTimer() {
  cancelAnimationFrame(timer.raf);
  timer.running = false;
  timer.endAt = 0;
  timer.lastBeepSec = null;
  timer.remaining = timer.duration === 0 ? 0 : timer.duration * 1000;
  renderTimer();
  updateStartBtn();
}

function pauseTimer() {
  if (!timer.running) return;
  timer.running = false;
  cancelAnimationFrame(timer.raf);
  timer.remaining = Math.max(0, timer.endAt - performance.now());
  renderTimer();
  updateStartBtn();
}

function startTimer() {
  if (timer.duration === 0) return;
  if (timer.running) { pauseTimer(); return; }
  if (timer.remaining <= 0) {
    timer.remaining = timer.duration * 1000;
    timer.lastBeepSec = null;
  }
  ensureAudio();
  timer.running = true;
  timer.endAt = performance.now() + timer.remaining;
  timer.lastBeepSec = null;
  updateStartBtn();
  timer.raf = requestAnimationFrame(tickTimer);
}

function tickTimer() {
  if (!timer.running) return;
  const now = performance.now();
  timer.remaining = Math.max(0, timer.endAt - now);

  if (timer.remaining <= 3000 && timer.remaining > 0) {
    const sec = Math.ceil(timer.remaining / 1000);
    if (sec !== timer.lastBeepSec) {
      timer.lastBeepSec = sec;
      playBeep();
    }
  }

  renderTimer();

  if (timer.remaining <= 0) {
    timer.running = false;
    timer.lastBeepSec = null;
    updateStartBtn();
    playBuzz();
    triggerOut(false);
    return;
  }
  timer.raf = requestAnimationFrame(tickTimer);
}

/* ================= 아웃 ================= */
let outTimeout = 0;
function triggerOut(withSound = true) {
  if (withSound) playBuzz();
  els.outOverlay.classList.remove('show');
  els.outOverlay.setAttribute('aria-hidden', 'false');
  void els.outOverlay.offsetWidth; // 애니메이션 재시작
  els.outOverlay.classList.add('show');

  document.body.classList.remove('shake');
  void document.body.offsetWidth;
  document.body.classList.add('shake');

  clearTimeout(outTimeout);
  outTimeout = setTimeout(() => {
    els.outOverlay.classList.remove('show');
    els.outOverlay.setAttribute('aria-hidden', 'true');
    document.body.classList.remove('shake');
  }, 1600);
}

function handleOut() {
  if (timer.running) pauseTimer();
  triggerOut(true);
}

/* ================= 점수판 ================= */
function renderTeams() {
  els.teams.style.setProperty('--team-count', String(scoresState.count));
  els.teamCountSeg.querySelectorAll('.segbtn').forEach((b) => {
    const on = Number(b.dataset.count) === scoresState.count;
    b.classList.toggle('active', on);
    b.setAttribute('aria-pressed', String(on));
  });

  const html = [];
  for (let i = 0; i < scoresState.count; i++) {
    const active = i === scoresState.active;
    html.push(`
      <div class="team${active ? ' active' : ''}" data-i="${i}" role="button" tabindex="0" aria-pressed="${active}" aria-label="${i + 1}모둠, ${scoresState.scores[i]}점${active ? ', 현재 차례' : ''}">
        <div class="teamTop">
          <span class="teamName">${i + 1}모둠</span>
          <span class="turnChip">차례</span>
        </div>
        <div class="teamRow">
          <span class="teamScore" data-score="${i}">${scoresState.scores[i]}</span>
          <span class="teamCtrl">
            <button type="button" class="sbtn minus" data-act="minus" data-i="${i}" aria-label="${i + 1}모둠 점수 빼기">−</button>
            <button type="button" class="sbtn plus" data-act="plus" data-i="${i}" aria-label="${i + 1}모둠 점수 더하기">＋</button>
          </span>
        </div>
      </div>`);
  }
  els.teams.innerHTML = html.join('');
}

function selectTeam(i) {
  if (i < 0 || i >= scoresState.count) return;
  scoresState.active = i;
  saveScores();
  renderTeams();
  playPop();
}

function changeScore(i, delta) {
  if (i < 0 || i >= scoresState.count) return;
  const next = clampInt(scoresState.scores[i] + delta, 0, 999);
  if (next === scoresState.scores[i]) return;
  scoresState.scores[i] = next;
  saveScores();
  renderTeams();
  const scoreEl = els.teams.querySelector(`[data-score="${i}"]`);
  if (scoreEl) {
    scoreEl.classList.remove('bump');
    void scoreEl.offsetWidth;
    scoreEl.classList.add('bump');
  }
}

function passRound() {
  if (timer.running) pauseTimer();
  const i = scoresState.active;
  scoresState.scores[i] = clampInt(scoresState.scores[i] + 1, 0, 999);
  saveScores();
  renderTeams();
  const scoreEl = els.teams.querySelector(`[data-score="${i}"]`);
  if (scoreEl) scoreEl.classList.add('bump');
  playDing();
  toast(`✅ ${i + 1}모둠 통과! +1점`);
}

function setTeamCount(n) {
  if (![4, 5, 6, 7].includes(n)) return;
  scoresState.count = n;
  if (scoresState.active >= n) scoresState.active = n - 1;
  saveScores();
  renderTeams();
  playPop();
}

/* ================= 토스트 ================= */
let toastTimeout = 0;
function toast(msg) {
  els.toast.textContent = msg;
  els.toast.classList.add('show');
  clearTimeout(toastTimeout);
  toastTimeout = setTimeout(() => els.toast.classList.remove('show'), 1600);
}

/* ================= 설정 UI ================= */
function syncSettingsUI() {
  els.topicPills.querySelectorAll('.pill').forEach((b) => {
    const on = b.dataset.topic === settings.topic;
    b.classList.toggle('active', on);
    b.setAttribute('aria-pressed', String(on));
  });
  els.modeSeg.querySelectorAll('.segbtn').forEach((b) => {
    const on = Number(b.dataset.mode) === settings.wordMode;
    b.classList.toggle('active', on);
    b.setAttribute('aria-pressed', String(on));
  });
  syncDurSeg();
  els.soundBtn.textContent = settings.sound ? '🔊' : '🔇';
  els.soundBtn.classList.toggle('off', !settings.sound);
  els.soundBtn.setAttribute('aria-label', settings.sound ? '소리 끄기' : '소리 켜기');
  els.soundBtn.title = settings.sound ? '소리 끄기' : '소리 켜기';
  els.hintRow.classList.toggle('off', !settings.showHint);
  els.hintToggle.textContent = settings.showHint ? '숨기기' : '💡 힌트 보기';
  els.hintToggle.setAttribute('aria-pressed', String(settings.showHint));
}

function setTopic(topic) {
  if (!Object.prototype.hasOwnProperty.call(TOPICS, topic) || topic === 'custom') return;
  if (settings.topic === topic) return;
  settings.topic = topic;
  saveSettings();
  syncSettingsUI();
  hidden = false;
  resetDeckAndDraw(true);
}

function setMode(mode) {
  if (mode !== 1 && mode !== 2) return;
  if (settings.wordMode === mode) return;
  settings.wordMode = mode;
  saveSettings();
  syncSettingsUI();
  hidden = false;
  resetDeckAndDraw(true);
}

function toggleSound() {
  settings.sound = !settings.sound;
  saveSettings();
  syncSettingsUI();
  if (settings.sound) { ensureAudio(); playPop(); }
}

function toggleHint() {
  settings.showHint = !settings.showHint;
  saveSettings();
  els.hintRow.classList.toggle('off', !settings.showHint);
  els.hintToggle.textContent = settings.showHint ? '숨기기' : '💡 힌트 보기';
  els.hintToggle.setAttribute('aria-pressed', String(settings.showHint));
  requestAnimationFrame(fitWords);
}

/* ================= 모달 ================= */
function anyModalOpen() {
  return els.customModal.classList.contains('open') || els.confirmModal.classList.contains('open');
}
function closeModals() {
  els.customModal.classList.remove('open');
  els.customModal.setAttribute('aria-hidden', 'true');
  els.confirmModal.classList.remove('open');
  els.confirmModal.setAttribute('aria-hidden', 'true');
}

function renderCustomList() {
  els.customCount.textContent = customWords.length ? `(${customWords.length}개)` : '';
  if (!customWords.length) {
    els.customList.innerHTML = '<div class="empty">아직 추가한 단어가 없어요.</div>';
    return;
  }
  els.customList.innerHTML = customWords.map((w) => {
    const info = TOPICS[w.topic] || TOPICS.custom;
    return `<div class="cItem">
      <span class="cTopic" title="${esc(info.label)}">${info.emoji}</span>
      <span class="cWord">${esc(w.word)}</span>
      <span class="cHint">${esc(w.hint || '')}</span>
      <button type="button" class="cDel" data-id="${esc(w.id)}" aria-label="${esc(w.word)} 삭제" title="삭제">✕</button>
    </div>`;
  }).join('');
}

function openCustomModal() {
  // 현재 주제가 있으면 그 주제를 기본으로 골라 둔다
  if (settings.topic !== 'all' && settings.topic !== 'custom' && TOPICS[settings.topic]) {
    els.customTopic.value = settings.topic;
  }
  renderCustomList();
  els.customModal.classList.add('open');
  els.customModal.setAttribute('aria-hidden', 'false');
  setTimeout(() => els.customWord.focus(), 40);
}

function addCustomWord() {
  const word = els.customWord.value.trim().replace(/\s+/g, ' ').slice(0, 12);
  if (!word) {
    toast('금지어를 입력해 주세요');
    els.customWord.focus();
    return;
  }
  const dup = allWords().some((w) => norm(w.word).toLowerCase() === norm(word).toLowerCase());
  if (dup) {
    toast(`'${word}'는 이미 있는 단어예요!`);
    els.customWord.focus();
    return;
  }
  const topicSel = els.customTopic.value;
  const topic = Object.prototype.hasOwnProperty.call(TOPICS, topicSel) && topicSel !== 'all' ? topicSel : 'custom';
  const hint = els.customHint.value.trim().slice(0, 40);
  customWords.push({
    id: 'c' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
    topic,
    word,
    hint,
  });
  saveCustom();
  refreshBankKeepCurrent();
  renderCustomList();
  els.customWord.value = '';
  els.customHint.value = '';
  els.customWord.focus();
  toast(`'${word}' 단어를 추가했어요!`);
  playPop();
}

function deleteCustomWord(id) {
  const target = customWords.find((w) => w.id === id);
  if (!target) return;
  customWords = customWords.filter((w) => w.id !== id);
  saveCustom();
  refreshBankKeepCurrent();
  renderCustomList();
  toast(`'${target.word}' 단어를 삭제했어요`);
}

function openConfirmModal() {
  els.confirmModal.classList.add('open');
  els.confirmModal.setAttribute('aria-hidden', 'false');
  setTimeout(() => els.confirmCancel.focus(), 40);
}

function doResetScores() {
  scoresState.scores = [0, 0, 0, 0, 0, 0, 0];
  scoresState.active = 0;
  saveScores();
  renderTeams();
  closeModals();
  toast('모둠 점수를 모두 0으로 초기화했어요');
}

/* ================= 이벤트 연결 ================= */
els.topicPills.addEventListener('click', (e) => {
  const b = e.target.closest('.pill');
  if (b) setTopic(b.dataset.topic);
});

els.modeSeg.addEventListener('click', (e) => {
  const b = e.target.closest('.segbtn');
  if (b) setMode(Number(b.dataset.mode));
});

els.durSeg.addEventListener('click', (e) => {
  const b = e.target.closest('.segbtn');
  if (b) setDuration(Number(b.dataset.dur));
});

els.teamCountSeg.addEventListener('click', (e) => {
  const b = e.target.closest('.segbtn');
  if (b) setTeamCount(Number(b.dataset.count));
});

els.hideBtn.addEventListener('click', () => { toggleHide(); });
els.soundBtn.addEventListener('click', () => { toggleSound(); });
els.addBtn.addEventListener('click', () => { openCustomModal(); });
els.hintToggle.addEventListener('click', () => { toggleHint(); });

els.startBtn.addEventListener('click', () => { startTimer(); });
els.resetBtn.addEventListener('click', () => { resetTimer(); });
els.prevBtn.addEventListener('click', () => { prevRound(); });
els.nextBtn.addEventListener('click', () => { nextRound(true); });
els.passBtn.addEventListener('click', () => { passRound(); });
els.outBtn.addEventListener('click', () => { handleOut(); });

els.teams.addEventListener('click', (e) => {
  const sbtn = e.target.closest('.sbtn');
  if (sbtn) {
    const i = Number(sbtn.dataset.i);
    changeScore(i, sbtn.dataset.act === 'plus' ? 1 : -1);
    playPop();
    return;
  }
  const card = e.target.closest('.team');
  if (card) selectTeam(Number(card.dataset.i));
});
els.teams.addEventListener('keydown', (e) => {
  if (e.key !== 'Enter' && e.key !== ' ') return;
  const card = e.target.closest('.team');
  if (card && e.target === card) {
    e.preventDefault();
    selectTeam(Number(card.dataset.i));
  }
});

els.resetScoresBtn.addEventListener('click', () => { openConfirmModal(); });
els.confirmCancel.addEventListener('click', () => { closeModals(); });
els.confirmOk.addEventListener('click', () => { doResetScores(); });
els.confirmModal.addEventListener('click', (e) => { if (e.target === els.confirmModal) closeModals(); });

els.customClose.addEventListener('click', () => { closeModals(); });
els.customSave.addEventListener('click', () => { addCustomWord(); });
els.customModal.addEventListener('click', (e) => { if (e.target === els.customModal) closeModals(); });
els.customWord.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); addCustomWord(); } });
els.customHint.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); addCustomWord(); } });
els.customList.addEventListener('click', (e) => {
  const del = e.target.closest('.cDel');
  if (del) deleteCustomWord(del.dataset.id);
});

/* ---------- 키보드 단축키 ---------- */
document.addEventListener('keydown', (e) => {
  const t = e.target;
  if (t && t.closest && t.closest('input, textarea, select')) {
    if (e.key === 'Escape') closeModals();
    return;
  }
  if (anyModalOpen()) {
    if (e.key === 'Escape') { e.preventDefault(); closeModals(); }
    return;
  }
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  if (e.repeat) return;
  const k = e.key;
  if (k === ' ') {
    e.preventDefault();
    startTimer();
  } else if (k === 'ArrowRight' || k === 'n' || k === 'N') {
    e.preventDefault();
    nextRound(true);
  } else if (k === 'ArrowLeft') {
    e.preventDefault();
    prevRound();
  } else if (k === 'h' || k === 'H') {
    e.preventDefault();
    toggleHide();
  } else if (k === 'x' || k === 'X') {
    e.preventDefault();
    handleOut();
  } else if (k === 'r' || k === 'R') {
    e.preventDefault();
    resetTimer();
  }
});

/* ---------- 창 크기 변경 ---------- */
let resizeRaf = 0;
window.addEventListener('resize', () => {
  cancelAnimationFrame(resizeRaf);
  resizeRaf = requestAnimationFrame(fitWords);
});
if (window.visualViewport) {
  window.visualViewport.addEventListener('resize', () => {
    cancelAnimationFrame(resizeRaf);
    resizeRaf = requestAnimationFrame(fitWords);
  });
}

/* ================= 시작 ================= */
function init() {
  loadSettings();
  loadCustom();
  loadScores();

  timer.duration = settings.duration;
  resetTimer();
  syncSettingsUI();
  renderTeams();

  refillDeck(new Set());
  nextRound(false);

  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(() => requestAnimationFrame(fitWords));
  }
  setTimeout(fitWords, 120);
}
init();

})();
