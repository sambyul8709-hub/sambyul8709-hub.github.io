/* 반편성 — app.js (100% 브라우저 로컬: IndexedDB 저장, 서버 통신 없음) */
(function () {
  'use strict';

  var APP_VERSION = 1;
  var DB_NAME = 'class-group-db';
  var DB_VER = 1;

  function $(sel, root) { return (root || document).querySelector(sel); }
  function $$(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function uid(p) { return (p || 's') + Date.now().toString(36) + Math.random().toString(36).slice(2, 7); }
  function todayYMD(d) { d = d || new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function isImageFile(f) { return !!(f && /^image\//i.test(f.type || '')); }
  function initials(name) { var s = String(name || '').trim(); return s ? s.charAt(0) : '?'; }
  // v13: 사진이 없을 때 동그란 기본 아바타에는 이름 첫 글자(성) 대신 출신 반을 보여준다. (출신 반이 비었을 때만 이름 첫 글자)
  function avatarTextOf(s) {
    var fc = String(s && s.fromClass != null ? s.fromClass : '').trim();
    if (fc) return fc + '반';
    var nm = s ? initials(s.name) : '';
    return nm || '?';
  }
  function avClsName(s) {
    var fc = String(s && s.fromClass != null ? s.fromClass : '').trim();
    return fc ? (' av-cls' + (fc.length >= 2 ? ' av-cls2' : '')) : '';
  }
  // v14: 사진 없는 기본 아바타 배경색을 출신 반별 6색으로 통일 — 같은 반은 늘 같은 색(1~6반), 7반 이상은 6색 순환.
  // 출신 반이 없는 예외만 기존처럼 성별 색(남 파랑·여 핑크)으로 폴백한다.
  function fromClassColorNo(s) {
    var n = parseInt(s && s.fromClass, 10);
    if (!isFinite(n) || n <= 0) return 0;
    return ((Math.max(1, n) - 1) % 6) + 1;
  }
  function avColorClass(s) {
    var no = fromClassColorNo(s);
    return no ? (' av-c' + no) : '';
  }
  function avStyleAttr(s) {
    if (fromClassColorNo(s)) return '';
    var g = s && s.gender;
    var fb = g === '여' ? '#D14A83' : (g === '남' ? '#2C6BD1' : avatarColor(s && s.name, s && s.id));
    return ' style="--av:' + fb + '"';
  }
  function strHash(s) { var h = 0; s = String(s || ''); for (var i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0; return Math.abs(h); }
  function mulberry32(seed) {
    var a = seed >>> 0;
    return function () {
      a = (a + 0x6D2B79F5) >>> 0;
      var t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function shuffle(arr, rng) { for (var i = arr.length - 1; i > 0; i--) { var j = Math.floor(rng() * (i + 1)); var t = arr[i]; arr[i] = arr[j]; arr[j] = t; } return arr; }
  function round1(x) { return Math.round((Number(x) || 0) * 10) / 10; }

  var AV_COLORS = ['#E58B6B', '#6B9BE5', '#7FBF8E', '#D98CC0', '#E3B45C', '#7FB8C9', '#B08BD9', '#E07B8E', '#84A86B', '#5E9FC2'];
  var TRAIT_PALETTE = [
    ['#B4471A', '#FFEADC'], ['#1E4FA0', '#E4EFFF'], ['#A82F62', '#FFE8F1'], ['#125E39', '#E3F5EA'], ['#6B3FA8', '#F1E8FB'],
    ['#8A5A00', '#FFF2D6'], ['#0E6E78', '#DEF5F5'], ['#5B5F66', '#EEF0F3'], ['#B23636', '#FDECEC'], ['#3D5A1E', '#EEF6E0']
  ];

  var PRESET_TRAITS = [
    { icon: '📣', name: '학부모 민원' }, { icon: '💗', name: '정서·행동' }, { icon: '🧠', name: '경계선 지능' },
    { icon: '🚨', name: '학교폭력 관련' }, { icon: '🏥', name: '건강 관리' }, { icon: '🚪', name: '등교 거부' },
    { icon: '👑', name: '리더십' }, { icon: '🏃', name: '운동·예체능' }, { icon: '🔵', name: '기초수급' }
  ];

  function defaultTraits() {
    function mk(id, icon, name, useGrades, extra) {
      var t = { id: id, icon: icon, name: name, active: true, useGrades: !!useGrades, maxLevel: 3, balance: true, exportOn: true, headWeight: 1, w1: 1, w2: 2, w3: 3, builtin: true };
      return Object.assign(t, extra || {});
    }
    return [
      // v8: 학습우수 → 학습우수&유니콘(아주 괜찮은 친구) 0/1 · 학습부진 → 0·1·2단계
      mk('t_learn_hi', '⭐', '학습우수&유니콘', false, { desc: '아주 괜찮은 친구' }),
      mk('t_learn_lo', '📉', '학습부진', true, { maxLevel: 2 }),
      mk('t_life', '⚠️', '생활지도', true), mk('t_sped', '🧩', '특수교육'), mk('t_multi', '⚽', '여자축구부')
    ];
  }

  function defaultState() {
    return {
      v: APP_VERSION,
      meta: { lifeGradesV3: true, girlFirstV5: true, unicornSlowV8: true, soccerV9: true, scoreMode: 'rank' },
      settings: {
        grade: 5, classCount: 5, targetGrade: 6, targetClassCount: 5,
        classNames: ['1반', '2반', '3반', '4반', '5반'],
        traits: defaultTraits()
      },
      students: [],
      rules: [],
      placement: null,
      candidates: null,
      chosenCandidate: -1,
      undoStack: [],      // v16: ↩ 되돌리기 스택 (배치 ID 매핑만 가볍게)
      applied: null,
      ui: {
        tab: 0, filter: 'all', addClass: 5, order: 'girl', perRow: 'auto', showPhotos: true,
        method: 'balanced', exportOrder: 'girl', printPerRow: 'auto', printPhotos: true,
        boardFilter: 'all', originPrintClass: 'all', originPrintLayout: 'one'
      }
    };
  }

  /* ─────────── 상태 · IndexedDB ─────────── */
  var S = null;
  var photos = {};      // studentId -> {data:dataURL, zoom:number}
  var db = null;
  var saveTimer = null;
  var photoSaveTimer = null;

  function openDB() {
    return new Promise(function (resolve, reject) {
      var req = indexedDB.open(DB_NAME, DB_VER);
      req.onupgradeneeded = function () {
        var d = req.result;
        if (!d.objectStoreNames.contains('kv')) d.createObjectStore('kv');
        if (!d.objectStoreNames.contains('photos')) d.createObjectStore('photos');
      };
      req.onsuccess = function () { resolve(req.result); };
      req.onerror = function () { reject(req.error); };
    });
  }
  function idbGet(store, key) {
    return new Promise(function (res, rej) {
      var r = db.transaction(store, 'readonly').objectStore(store).get(key);
      r.onsuccess = function () { res(r.result); }; r.onerror = function () { rej(r.error); };
    });
  }
  function idbPut(store, key, val) {
    return new Promise(function (res, rej) {
      var tx = db.transaction(store, 'readwrite'); tx.objectStore(store).put(val, key);
      tx.oncomplete = function () { res(); }; tx.onerror = function () { rej(tx.error); };
    });
  }
  function idbDel(store, key) {
    return new Promise(function (res, rej) {
      var tx = db.transaction(store, 'readwrite'); tx.objectStore(store).delete(key);
      tx.oncomplete = function () { res(); }; tx.onerror = function () { rej(tx.error); };
    });
  }
  function idbClear(store) {
    return new Promise(function (res, rej) {
      var tx = db.transaction(store, 'readwrite'); tx.objectStore(store).clear();
      tx.oncomplete = function () { res(); }; tx.onerror = function () { rej(tx.error); };
    });
  }
  function loadAllPhotos() {
    return new Promise(function (res, rej) {
      var out = {}; var st = db.transaction('photos', 'readonly').objectStore('photos');
      var rk = st.getAllKeys(); var rv = st.getAll();
      var tx = st.transaction;
      tx.oncomplete = function () {
        var ks = rk.result || [], vs = rv.result || [];
        ks.forEach(function (k, i) { if (vs[i] && vs[i].data) out[k] = vs[i]; });
        res(out);
      };
      tx.onerror = function () { rej(tx.error); };
    });
  }

  function normalizeStudent(s) {
    var out = Object.assign({ id: uid('s'), num: '', name: '', gender: '', fromClass: 1, score: null, traits: {}, note: '', transfer: false }, s || {});
    out.id = String(out.id || uid('s'));
    out.num = out.num == null ? '' : String(out.num);
    out.name = String(out.name == null ? '' : out.name).trim();
    out.gender = (out.gender === '남' || out.gender === '여') ? out.gender : '';
    var fc = parseInt(out.fromClass, 10); out.fromClass = isFinite(fc) && fc > 0 ? fc : 1;
    out.score = (out.score === '' || out.score == null || !isFinite(Number(out.score))) ? null : Number(out.score);
    out.traits = (out.traits && typeof out.traits === 'object') ? out.traits : {};
    out.note = out.note == null ? '' : String(out.note);
    out.transfer = !!out.transfer;
    return out;
  }
  function normalizeState(st) {
    var d = defaultState();
    if (!st || typeof st !== 'object') return d;
    var out = Object.assign(d, st);
    out.settings = Object.assign(d.settings, st.settings || {});
    var s = out.settings;
    s.grade = clamp(parseInt(s.grade, 10) || 5, 1, 6);
    s.targetGrade = clamp(parseInt(s.targetGrade, 10) || 6, 1, 6);
    s.classCount = clamp(parseInt(s.classCount, 10) || 5, 1, 15);
    s.targetClassCount = clamp(parseInt(s.targetClassCount, 10) || 5, 2, 15);
    if (!Array.isArray(s.traits) || !s.traits.length) s.traits = defaultTraits();
    s.traits = s.traits.map(function (t) {
      var o = Object.assign({ id: uid('t'), icon: '🏷️', name: '특성', active: true, useGrades: false, maxLevel: 3, balance: true, exportOn: true, headWeight: 1, w1: 1, w2: 2, w3: 3 }, t);
      if (o.id === 't_learn_lo') o.maxLevel = 2;
      else o.maxLevel = clamp(parseInt(o.maxLevel, 10) || 3, 2, 3);
      return o;
    });
    // 생활지도(t_life) 1·2·3단계 기본 켜기 — 예전 저장 상태는 이번에 한 번만 켜 주고, 이후 사용자가 직접 끄면 그대로 존중해요.
    out.meta = (st.meta && typeof st.meta === 'object' && !Array.isArray(st.meta)) ? Object.assign({}, st.meta) : {};
    // 성적 기준 — 새 작업은 등수(1=상위)가 기본이지만, 예전 저장본(기준 없음)은 큰 숫자=상위인 '점수' 기준 그대로 두어 방향이 뒤집히지 않게 해요.
    if (out.meta.scoreMode !== 'rank' && out.meta.scoreMode !== 'score') out.meta.scoreMode = 'score';
    if (!out.meta.lifeGradesV3) {
      s.traits.forEach(function (t) {
        if (t.id === 't_life' && t.useGrades === false) t.useGrades = true;
      });
      out.meta.lifeGradesV3 = true;
    }
    // v8 1회성 이전 — 예전 저장본·백업(학습우수 / 학습부진 0·1)은 한 번만 새 특성 구분으로 옮기고,
    // 이후 사용자가 ② 설정에서 등급·활성을 바꾸면 그대로 존중해요.
    if (!out.meta.unicornSlowV8) {
      var dft = defaultTraits();
      var hiT = null, loT = null;
      s.traits.forEach(function (t) { if (t.id === 't_learn_hi') hiT = t; if (t.id === 't_learn_lo') loT = t; });
      if (!hiT) { hiT = dft[0]; s.traits.unshift(hiT); }
      if (!loT) { loT = dft[1]; s.traits.push(loT); }
      if (!hiT.name || hiT.name === '학습우수') hiT.name = '학습우수&유니콘';
      if (!hiT.desc) hiT.desc = '아주 괜찮은 친구';
      hiT.useGrades = false; hiT.maxLevel = 3;
      if (loT.useGrades === false) {
        loT.useGrades = true;
        if (!isFinite(Number(loT.w1))) loT.w1 = 1;
        if (!isFinite(Number(loT.w2))) loT.w2 = 2;
      }
      loT.maxLevel = 2;
      out.meta.unicornSlowV8 = true;
    }
    if (!Array.isArray(s.classNames)) s.classNames = [];
    while (s.classNames.length < s.targetClassCount) s.classNames.push((s.classNames.length + 1) + '반');
    s.classNames = s.classNames.slice(0, s.targetClassCount).map(function (n, i) { return String(n || '').trim() || (i + 1) + '반'; });
    out.students = (Array.isArray(st.students) ? st.students : []).map(normalizeStudent);
    var ids = {}; out.students.forEach(function (x) { ids[x.id] = true; });
    out.rules = (Array.isArray(st.rules) ? st.rules : []).filter(function (r) {
      return r && ids[r.a] && ids[r.b] && r.a !== r.b && (r.type === 'separate' || r.type === 'pair');
    }).map(function (r) { return { id: r.id || uid('r'), type: r.type, a: r.a, b: r.b, on: r.on !== false }; });
    // v9 1회성 이전 — 기본 특성 '다문화'(🌏)를 '여자축구부'(⚽)로 이름·아이콘만 바꿔요.
    // 예전 저장본·백업의 id(t_multi / t_multicultural)는 그대로 학생 특성 값을 이어 주고,
    // 사용자가 직접 다른 이름으로 바꾼 특성은 덮어쓰지 않아요.
    if (out.meta.soccerV9 !== true) {
      s.traits.forEach(function (t) {
        if (t.id !== 't_multicultural') return;
        if (!s.traits.some(function (x) { return x !== t && x.id === 't_multi'; })) t.id = 't_multi';
      });
      out.students.forEach(function (stu) {
        if (stu.traits && Object.prototype.hasOwnProperty.call(stu.traits, 't_multicultural')) {
          if (!stu.traits.t_multi) stu.traits.t_multi = stu.traits.t_multicultural;
          delete stu.traits.t_multicultural;
        }
      });
      s.traits.forEach(function (t) {
        if (t.id !== 't_multi') return;
        if (!t.name || t.name === '다문화') { t.name = '여자축구부'; t.icon = '⚽'; }
        else if (t.name === '여자축구부' && (!t.icon || t.icon === '🌏')) t.icon = '⚽';
      });
      out.meta.soccerV9 = true;
    }
    out.ui = Object.assign(d.ui, st.ui || {});
    out.ui.tab = clamp(parseInt(out.ui.tab, 10) || 0, 0, 3);
    out.ui.perRow = out.ui.perRow || 'auto';
    out.ui.order = out.ui.order || 'girl';
    out.ui.exportOrder = out.ui.exportOrder || 'girl';
    // 여학생 앞번호(가나다순) 기본 — 예전 저장 상태는 이번에 한 번만 '여자 먼저'로 맞추고, 이후 사용자가 바꾸면 그대로 존중해요.
    if (!out.meta.girlFirstV5) {
      out.ui.order = 'girl';
      out.ui.exportOrder = 'girl';
      out.meta.girlFirstV5 = true;
    }
    out.ui.printPerRow = out.ui.printPerRow || 'auto';
    out.ui.method = out.ui.method === 'snake' ? 'snake' : 'balanced';
    // v10: ③ 나누기 출신 반 필터 · 출신 반별 배정표 인쇄 선택 (화면 상태만 — 저장 스키마 변화 없음)
    out.ui.boardFilter = out.ui.boardFilter == null || out.ui.boardFilter === '' ? 'all' : String(out.ui.boardFilter);
    out.ui.originPrintClass = out.ui.originPrintClass == null || out.ui.originPrintClass === '' ? 'all' : String(out.ui.originPrintClass);
    var originSet = {};
    out.students.forEach(function (x) { if (!x.transfer) originSet[String(x.fromClass)] = true; });
    if (out.ui.boardFilter !== 'all' && !originSet[out.ui.boardFilter]) out.ui.boardFilter = 'all';
    if (out.ui.originPrintClass !== 'all' && !originSet[out.ui.originPrintClass]) out.ui.originPrintClass = 'all';
    // v15: 출신 반별 배정표 인쇄 방식 — 'one' = 전체를 한 장에(한눈에 보기) · 'pages' = 반별 1쪽씩 (화면 상태만 — 저장 스키마 변화 없음)
    out.ui.originPrintLayout = out.ui.originPrintLayout === 'pages' ? 'pages' : 'one';
    out.chosenCandidate = typeof out.chosenCandidate === 'number' ? out.chosenCandidate : -1;
    if (out.placement && out.placement.byId && typeof out.placement.byId === 'object') {
      var clean = {};
      Object.keys(out.placement.byId).forEach(function (id) {
        var ci = out.placement.byId[id];
        if (ids[id] && ci >= 0 && ci < s.targetClassCount) {
          var stu = out.students.filter(function (x) { return x.id === id; })[0];
          if (stu && !stu.transfer) clean[id] = ci;
        }
      });
      out.placement = Object.keys(clean).length ? { byId: clean, method: out.placement.method || 'balanced', at: out.placement.at || Date.now() } : null;
    } else out.placement = null;
    if (!Array.isArray(out.candidates)) out.candidates = null;
    // v16: ↩ 되돌리기 스택 — 지금 명단(전출 제외)과 반 수에 맞는 배치만 남기고 최대 20단계
    var activeIds = {};
    out.students.forEach(function (x) { if (!x.transfer) activeIds[x.id] = true; });
    out.undoStack = normalizeUndoStack(st.undoStack, activeIds, s.targetClassCount);
    return out;
  }

  function saveSoon() { clearTimeout(saveTimer); saveTimer = setTimeout(function () { saveNow(); }, 120); }
  function saveNow() {
    clearTimeout(saveTimer);
    if (!db || !S) return Promise.resolve();
    return idbPut('kv', 'state', S).catch(function (e) { console.warn('저장 실패', e); });
  }

  /* ─────────── v16: ↩ 편성 되돌리기 (자동 스냅샷 히스토리 스택) ─────────── */
  var UNDO_MAX = 20;

  function undoMapClone(m) {
    if (!m || typeof m !== 'object') return null;
    var out = {}, n = 0;
    Object.keys(m).forEach(function (k) {
      var ci = Number(m[k]);
      if (isFinite(ci) && Math.floor(ci) === ci) { out[k] = ci; n++; }
    });
    return n ? out : null;
  }

  // 지금 배치를 스냅샷 하나로 — 사진 같은 대용량은 담지 않고 배치 ID 매핑·후보 목록만 가볍게 복사해요.
  function snapshotCurrentPlacement(label) {
    var p = (S.placement && S.placement.byId) ? undoMapClone(S.placement.byId) : null;
    var placement = p ? { byId: p, method: S.placement.method || 'balanced', at: S.placement.at || Date.now() } : null;
    var cands = null;
    if (Array.isArray(S.candidates) && S.candidates.length) {
      cands = S.candidates.slice(0, 3).map(function (c) {
        var m = undoMapClone(c && c.byId);
        return m ? { byId: m, method: (c && c.method) || 'balanced' } : null;
      }).filter(Boolean);
      if (!cands.length) cands = null;
    }
    if (!placement && !cands) return null;
    var ch = (typeof S.chosenCandidate === 'number' && S.chosenCandidate >= 0 && cands && S.chosenCandidate < cands.length) ? S.chosenCandidate : -1;
    return { at: Date.now(), label: label || '', placement: placement, candidates: cands, chosenCandidate: ch };
  }

  function snapshotKey(sn) {
    if (!sn) return '';
    var pb = sn.placement && sn.placement.byId ? sn.placement.byId : null;
    var cb = sn.candidates ? sn.candidates.map(function (c) { return c.byId; }) : null;
    return JSON.stringify(pb) + '|' + JSON.stringify(cb) + '|' + sn.chosenCandidate;
  }

  // 배치를 바꾸기 직전에 현재 상태를 스택에 쌓아 둡니다. (되돌릴 것이 없으면 기록하지 않아요)
  function pushUndo(label) {
    if (!S) return false;
    if (!Array.isArray(S.undoStack)) S.undoStack = [];
    var snap = snapshotCurrentPlacement(label);
    if (!snap) return false;
    var top = S.undoStack[S.undoStack.length - 1];
    if (top && snapshotKey(top) === snapshotKey(snap)) { top.label = snap.label; top.at = snap.at; return false; }
    S.undoStack.push(snap);
    if (S.undoStack.length > UNDO_MAX) S.undoStack.splice(0, S.undoStack.length - UNDO_MAX);
    return true;
  }

  function activeStudentIdMap() {
    var m = {};
    S.students.forEach(function (s) { if (!s.transfer) m[s.id] = true; });
    return m;
  }

  // 되돌리기 직전에 지금 명단(전출 제외)·반 수에 맞는 학생/반 번호만 남깁니다. (학생이 빠지거나 설정이 바뀐 뒤에도 안전)
  function undoSnapshotValid(snap) {
    var ids = activeStudentIdMap(), K = S.settings.targetClassCount;
    if (snap.placement && snap.placement.byId) {
      var m = {};
      Object.keys(snap.placement.byId).forEach(function (id) {
        var ci = snap.placement.byId[id];
        if (ids[id] && typeof ci === 'number' && ci >= 0 && ci < K) m[id] = ci;
      });
      snap.placement.byId = m;
      if (!Object.keys(m).length) snap.placement = null;
    }
    if (snap.candidates) {
      snap.candidates = snap.candidates.map(function (c) {
        var m = {};
        Object.keys(c.byId || {}).forEach(function (id) {
          var ci = c.byId[id];
          if (ids[id] && typeof ci === 'number' && ci >= 0 && ci < K) m[id] = ci;
        });
        return { byId: m, method: c.method || 'balanced' };
      }).filter(function (c) { return Object.keys(c.byId).length > 0; });
      if (!snap.candidates.length) snap.candidates = null;
      else if (!(snap.chosenCandidate >= 0 && snap.chosenCandidate < snap.candidates.length)) snap.chosenCandidate = -1;
    } else snap.chosenCandidate = -1;
    return !!(snap.placement || snap.candidates);
  }

  function undoPlacement() {
    if (!S || !Array.isArray(S.undoStack) || !S.undoStack.length) {
      updateUndoButton();
      toast('되돌릴 편성이 없어요');
      return;
    }
    var snap = null;
    while (S.undoStack.length) {
      var cand = S.undoStack.pop();
      if (undoSnapshotValid(cand)) { snap = cand; break; }
    }
    if (!snap) {
      saveNow(); updateUndoButton();
      toast('되돌릴 수 있는 편성이 없어요');
      return;
    }
    S.placement = snap.placement ? { byId: snap.placement.byId, method: snap.placement.method || 'balanced', at: snap.placement.at || Date.now() } : null;
    S.candidates = snap.candidates || null;
    S.chosenCandidate = snap.candidates ? snap.chosenCandidate : -1;
    saveNow(); renderBoard(); renderCompare(); updateTabBadges(); updateUndoButton();
    var left = S.undoStack.length;
    toast('↩ 되돌렸어요 — ' + (snap.label ? '「' + snap.label + '」 하기 전 편성으로 돌아갔어요' : '직전 편성으로 돌아갔어요') + (left ? ' · 더 되돌리기 ' + left + '단계' : ''), 'ok');
  }

  function updateUndoButton() {
    var btn = $('#undoPlacementBtn'); if (!btn) return;
    var n = (S && Array.isArray(S.undoStack)) ? S.undoStack.length : 0;
    var num = $('#undoPlacementN');
    if (num) num.textContent = n > 0 ? String(n) : '';
    btn.disabled = n === 0;
    if (n > 0) {
      var last = S.undoStack[n - 1];
      btn.title = '직전 편성으로 되돌리기 (' + n + '단계)' + (last && last.label ? ' — ' + last.label + ' 전' : '');
      btn.setAttribute('aria-label', '직전 편성으로 되돌리기 (' + n + '단계 남음)');
    } else {
      btn.title = '되돌릴 편성이 없어요';
      btn.setAttribute('aria-label', '되돌리기 — 되돌릴 편성 없음');
    }
  }

  function normalizeUndoStack(raw, activeIds, K) {
    if (!Array.isArray(raw)) return [];
    var out = [];
    raw.forEach(function (e) {
      if (!e || typeof e !== 'object') return;
      var pm = null;
      if (e.placement && e.placement.byId && typeof e.placement.byId === 'object') {
        var clean = {};
        Object.keys(e.placement.byId).forEach(function (id) {
          var ci = Number(e.placement.byId[id]);
          if (activeIds[id] && isFinite(ci) && Math.floor(ci) === ci && ci >= 0 && ci < K) clean[id] = ci;
        });
        if (Object.keys(clean).length) pm = { byId: clean, method: e.placement.method || 'balanced', at: Number(e.placement.at) || Date.now() };
      }
      var cands = null;
      if (Array.isArray(e.candidates) && e.candidates.length) {
        cands = [];
        e.candidates.slice(0, 3).forEach(function (c) {
          if (!c || !c.byId || typeof c.byId !== 'object') return;
          var cm = {};
          Object.keys(c.byId).forEach(function (id) {
            var ci = Number(c.byId[id]);
            if (activeIds[id] && isFinite(ci) && Math.floor(ci) === ci && ci >= 0 && ci < K) cm[id] = ci;
          });
          if (Object.keys(cm).length) cands.push({ byId: cm, method: c.method || 'balanced' });
        });
        if (!cands.length) cands = null;
      }
      if (!pm && !cands) return;
      var ch = (typeof e.chosenCandidate === 'number' && e.chosenCandidate >= 0 && cands && e.chosenCandidate < cands.length) ? e.chosenCandidate : -1;
      out.push({ at: Number(e.at) || Date.now(), label: String(e.label == null ? '' : e.label).slice(0, 30), placement: pm, candidates: cands, chosenCandidate: ch });
    });
    if (out.length > UNDO_MAX) out = out.slice(out.length - UNDO_MAX);
    return out;
  }

  /* ─────────── 공통 헬퍼 ─────────── */
  function byId(id) { for (var i = 0; i < S.students.length; i++) if (S.students[i].id === id) return S.students[i]; return null; }
  function findTrait(tid) { for (var i = 0; i < S.settings.traits.length; i++) if (S.settings.traits[i].id === tid) return S.settings.traits[i]; return null; }
  function activeTraits() { return S.settings.traits.filter(function (t) { return t.active; }); }
  function classNames() {
    var out = [];
    for (var i = 0; i < S.settings.targetClassCount; i++) out.push(String(S.settings.classNames[i] || ((i + 1) + '반')));
    return out;
  }
  function traitStyle(tid) {
    var idx = -1;
    for (var i = 0; i < S.settings.traits.length; i++) if (S.settings.traits[i].id === tid) { idx = i; break; }
    var p = TRAIT_PALETTE[(idx < 0 ? 0 : idx) % TRAIT_PALETTE.length];
    return '--tc:' + p[0] + ';--tcbg:' + p[1];
  }
  function avatarColor(name, seed) { return AV_COLORS[strHash((name || '') + '|' + (seed || '')) % AV_COLORS.length]; }
  function studentLabel(s) {
    if (!s) return '(없음)';
    return (s.fromClass != null && s.fromClass !== '' ? s.fromClass + '반 ' : '') + (s.num !== '' ? s.num + ' ' : '') + (s.name || '(이름 없음)');
  }
  // v11: 성을 뺀 이름(주어진 이름) — 같은 이름(동명이인)끼리 같은 반에 몰리지 않게 비교할 때 쓴다.
  //  · '김 민수'처럼 공백이 있어도 공백을 빼고 '김민수'로 본다.
  //  · 2~4글자 한글 이름만 성을 뗀다: 대표 복성(남궁·황보·제갈…)은 앞 2글자, 그 외는 앞 1글자.
  //  · 영문·긴 이름 등 성 분리가 애매하면 전체를 소문자로 비교한다.
  //  · 1글자 이하이거나 빈 이름은 비교하지 않는다('').
  var COMPOUND_SURNAMES = ['남궁', '황보', '제갈', '사공', '선우', '서문', '독고', '동방', '어금', '망절', '황목', '장곡', '강전'];
  function givenNameOf(name) {
    var compact = String(name == null ? '' : name).trim().replace(/\s+/g, '');
    if (compact.length <= 1) return '';
    if (/^[가-힣]{2,4}$/.test(compact)) {
      for (var i = 0; i < COMPOUND_SURNAMES.length; i++) {
        if (compact.indexOf(COMPOUND_SURNAMES[i]) === 0 && compact.length >= 3) return compact.slice(2);
      }
      return compact.slice(1);
    }
    return compact.toLowerCase();
  }
  // 단계 수 — 학습부진(t_learn_lo)은 0·1·2단계(최대 2), 생활지도(t_life) 등은 1·2·3단계.
  function traitMaxLevel(t) {
    if (!t) return 1;
    if (t.id === 't_learn_lo') return 2;
    var m = parseInt(t.maxLevel, 10);
    if (!isFinite(m) || m < 2 || m > 3) m = 3;
    return m;
  }
  function traitLevels(t) {
    var out = [], maxL = t && t.useGrades ? traitMaxLevel(t) : 1;
    for (var n = 1; n <= maxL; n++) out.push(n);
    return out;
  }
  function traitWeightOf(t, level) {
    if (!t) return 0;
    var hw = Number(t.headWeight); if (!isFinite(hw)) hw = 1;
    var w;
    if (t.useGrades) {
      var maxL = traitMaxLevel(t);
      var lv = clamp(Math.round(Number(level) || 1), 1, maxL);
      w = Number(lv === 1 ? t.w1 : lv === 2 ? t.w2 : t.w3);
    } else w = Number(t.w1);
    if (!isFinite(w)) w = 0;
    return hw * w;
  }
  function studentBurden(s) {
    var b = 1;
    if (!s.transfer) {
      for (var i = 0; i < S.settings.traits.length; i++) {
        var t = S.settings.traits[i];
        if (t.active && t.balance && s.traits && s.traits[t.id]) b += traitWeightOf(t, s.traits[t.id]);
      }
    }
    return b;
  }
  function traitTitle(t, lv) {
    var lvl = t.useGrades ? clamp(Number(lv) || 1, 1, traitMaxLevel(t)) : 0;
    return t.icon + ' ' + t.name + (t.desc ? '(' + t.desc + ')' : '') + (lvl ? ' ' + lvl + '단계' : '');
  }
  function traitChipHtml(tid, level, shortMode) {
    var t = findTrait(tid); if (!t) return '';
    var lv = (t.useGrades && Number(level) > 1) ? '<b>' + Number(level) + '</b>' : '';
    var txt = shortMode ? '' : esc(t.name);
    var title = traitTitle(t, level);
    return '<span class="tchip" style="' + traitStyle(tid) + '" title="' + esc(title) + '">' + esc(t.icon) + lv + (txt ? ' ' + txt : '') + '</span>';
  }
  function traitSummaryText(s, traitList) {
    var out = [];
    (traitList || []).forEach(function (t) {
      if (s.traits && s.traits[t.id]) {
        var lv = t.useGrades ? clamp(Number(s.traits[t.id]) || 1, 1, traitMaxLevel(t)) : 0;
        out.push(t.icon + ' ' + t.name + (lv ? ' ' + lv + '단계' : ''));
      }
    });
    return out.join(', ');
  }
  function noteText(s) {
    var parts = [];
    if (s.note) parts.push(s.note);
    if (s.transfer) parts.push('전출 예정');
    return parts.join(' / ');
  }
  function genderRank(g, order) {
    if (order === 'girl') return g === '여' ? 0 : g === '남' ? 1 : 2;
    if (order === 'boy') return g === '남' ? 0 : g === '여' ? 1 : 2;
    return 0;
  }
  function numVal(s) { var n = parseInt(s.num, 10); return isFinite(n) && String(s.num).trim() !== '' ? n : 99999; }
  function byNumCmp(a, b) {
    var ac = Number(a.fromClass) || 0, bc = Number(b.fromClass) || 0;
    if (ac !== bc) return ac - bc;
    var an = numVal(a), bn = numVal(b);
    if (an !== bn) return an - bn;
    return String(a.name || '').localeCompare(String(b.name || ''), 'ko');
  }
  function sortStudents(list, order) {
    return list.slice().sort(function (a, b) {
      if (order === 'name') {
        var r = String(a.name || '').localeCompare(String(b.name || ''), 'ko');
        if (r) return r;
        return byNumCmp(a, b);
      }
      if (order === 'girl' || order === 'boy') {
        var g = genderRank(a.gender, order) - genderRank(b.gender, order);
        if (g) return g;
        var nr = String(a.name || '').localeCompare(String(b.name || ''), 'ko');
        if (nr) return nr;
        return byNumCmp(a, b);
      }
      return byNumCmp(a, b);
    });
  }
  function activeStudents() { return S.students.filter(function (s) { return !s.transfer; }); }
  // 출신 반(올해 반) 목록 — 전출 예정을 뺀 명단 기준, 오름차순 (v10)
  function originClassList() {
    var map = {}, meta = {};
    activeStudents().forEach(function (s) {
      var k = String(s.fromClass);
      map[k] = (map[k] || 0) + 1;
      meta[k] = meta[k] || { male: 0, female: 0 };
      if (s.gender === '남') meta[k].male++; else if (s.gender === '여') meta[k].female++;
    });
    return Object.keys(map).sort(function (a, b) { return (Number(a) || 0) - (Number(b) || 0); }).map(function (k) {
      return { key: k, label: k + '반', count: map[k], male: meta[k].male, female: meta[k].female };
    });
  }

  /* ─────────── 성적 기준: 등수(1=상위) ↔ 점수(큰 수=상위) ─────────── */
  function scoreMode() { return (S && S.meta && S.meta.scoreMode === 'score') ? 'score' : 'rank'; }
  function isRankMode() { return scoreMode() === 'rank'; }
  function scoreWord(mode) { return (mode || scoreMode()) === 'score' ? '점수' : '등수'; }
  function scoreWordRo(mode) { return (mode || scoreMode()) === 'score' ? '점수로' : '등수로'; }
  function hasScoreVal(s) { return !!(s && s.score != null && s.score !== '' && isFinite(Number(s.score))); }
  // v14: ③ 나누기 보드 학생 카드 — 성별 배지 바로 옆에 등수(등수 모드) 또는 점수(점수 모드)를 크게 보여 준다. 값이 없으면 생략.
  function stuRankBadgeHtml(s) {
    if (!hasScoreVal(s)) return '';
    var rank = isRankMode();
    var v = Number(s.score);
    var vs = String(Math.round(v * 100) / 100);
    return '<span class="sc-rank ' + (rank ? 'rank' : 'score') + '" title="' +
      (rank ? '등수 — 작은 숫자가 상위' : '점수 — 큰 숫자가 상위') + '">' + esc(vs + (rank ? '등' : '점')) + '</span>';
  }
  // 등수 모드: 한 성별(남·여·미정) 안에서 등수(작은 숫자가 위)를 0~1 강도로 바꿔요. 1등=1, 꼴등=0.
  function rankStrengthMap(list) {
    var out = {}, groups = { '남': [], '여': [], '': [] };
    (list || []).forEach(function (s) {
      if (!hasScoreVal(s)) return;
      groups[(s.gender === '남' || s.gender === '여') ? s.gender : ''].push(s);
    });
    Object.keys(groups).forEach(function (g) {
      var arr = groups[g].slice().sort(function (a, b) { return Number(a.score) - Number(b.score) || byNumCmp(a, b); });
      var n = arr.length; if (!n) return;
      var i = 0;
      while (i < n) {
        var j = i;
        while (j + 1 < n && Number(arr[j + 1].score) === Number(arr[i].score)) j++;
        var pos = (i + j) / 2;
        var str = n > 1 ? 1 - pos / (n - 1) : 1;
        for (var k = i; k <= j; k++) out[arr[k].id] = str;
        i = j + 1;
      }
    });
    return out;
  }
  // 점수(큰 수=상위) ↔ 등수(작은 수=상위)를 같은 성별 안에서 순서를 지키며 바꿔요.
  function convertStudentScores(list, fromMode, toMode) {
    if (!list || !list.length || fromMode === toMode) return 0;
    var groups = { '남': [], '여': [], '': [] }, count = 0;
    list.forEach(function (s) {
      if (!hasScoreVal(s)) return;
      groups[(s.gender === '남' || s.gender === '여') ? s.gender : ''].push(s);
    });
    Object.keys(groups).forEach(function (g) {
      var arr = groups[g]; var n = arr.length; if (!n) return;
      if (fromMode === 'score' && toMode === 'rank') {
        arr.sort(function (a, b) { return Number(b.score) - Number(a.score) || byNumCmp(a, b); });
        var prev = null, prevRank = 0;
        arr.forEach(function (s, i) {
          var v = Number(s.score);
          var r = (prev !== null && v === prev) ? prevRank : (i + 1);
          s.score = r; prev = v; prevRank = r; count++;
        });
      } else if (fromMode === 'rank' && toMode === 'score') {
        arr.sort(function (a, b) { return Number(a.score) - Number(b.score) || byNumCmp(a, b); });
        var prevR = null, prevScore = 0;
        arr.forEach(function (s, i) {
          var r = Number(s.score);
          var sc = (prevR !== null && r === prevR) ? prevScore : (n - i);
          s.score = sc; prevR = r; prevScore = sc; count++;
        });
      }
    });
    return count;
  }
  function backupScoreMode(data) {
    var st = data && data.state ? data.state : {};
    var m = st.meta ? st.meta.scoreMode : '';
    if (m !== 'rank' && m !== 'score') m = data ? data.scoreMode : '';
    return m === 'rank' ? 'rank' : 'score';   // 기준이 없는 예전 백업은 점수(큰 수=상위) 기준이에요.
  }
  function onRules() {
    var ids = {};
    S.students.forEach(function (s) { ids[s.id] = true; });
    return S.rules.filter(function (r) { return r.on && ids[r.a] && ids[r.b] && r.a !== r.b; });
  }
  function thumbHtml(sid, cls) {
    var s = byId(sid);
    var av = avatarColor(s && s.name, sid);
    var ph = photos[sid];
    return '<span class="rthumb ' + (cls || '') + avColorClass(s) + '"' + avStyleAttr(s) + '>' +
      (ph && ph.data ? '<img src="' + ph.data + '" alt="" style="transform:scale(' + (ph.zoom || 1) + ')">' : '<span class="ph-avatar' + avClsName(s) + '">' + esc(avatarTextOf(s)) + '</span>') + '</span>';
  }

  /* ─────────── 토스트 ─────────── */
  var toastT = null;
  var toastAction = null;
  function toast(msg, kind, opts) {
    var el = $('#toast'); if (!el) return;
    clearTimeout(toastT);
    toastAction = null;
    el.classList.remove('has-act');
    if (opts && opts.actionLabel && typeof opts.onAction === 'function') {
      el.innerHTML = '<span class="toast-msg">' + esc(msg) + '</span>' +
        '<button type="button" class="toast-act" id="toastActBtn">' + esc(opts.actionLabel) + '</button>';
      el.className = 'show has-act ' + (kind || '');
      toastAction = opts.onAction;
      toastT = setTimeout(function () {
        if (el.classList.contains('has-act')) { el.className = ''; el.innerHTML = ''; toastAction = null; }
      }, opts.ms || 8000);
    } else {
      el.textContent = msg;
      el.className = 'show ' + (kind || '');
      toastT = setTimeout(function () { el.className = ''; }, 2800);
    }
  }

  /* ─────────── 탭 · 뼈대 ─────────── */
  function updateTabBadges() {
    $('#tabBadge0').textContent = S.students.length + '명';
    $('#tabBadge1').textContent = S.settings.grade + '→' + S.settings.targetGrade;
    $('#tabBadge2').textContent = S.placement ? '✓ 나눔' : '아직';
    $('#tabBadge3').textContent = S.placement ? '준비됨' : '—';
    $$('#stepTabs .step').forEach(function (b) {
      var i = Number(b.dataset.tab);
      b.classList.toggle('on', i === (S.ui.tab || 0));
      b.setAttribute('aria-selected', i === (S.ui.tab || 0) ? 'true' : 'false');
      b.classList.toggle('done', i === 2 && !!S.placement);
    });
    updateUndoButton();
  }
  function renderTab(i) {
    if (i === 0) renderRoster();
    else if (i === 1) renderSettings();
    else if (i === 2) { renderPairSelects(); renderRules(); renderMethodRadios(); renderCompare(); renderBoard(); }
    else if (i === 3) renderExport();
  }
  function setTab(i, initial) {
    i = clamp(Number(i) || 0, 0, 3);
    S.ui.tab = i; saveSoon();
    $$('.tab-pane').forEach(function (el, idx) { el.hidden = idx !== i; });
    updateTabBadges();
    renderTab(i);
    if (!initial) { try { window.scrollTo({ top: 0, behavior: 'smooth' }); } catch (e) { window.scrollTo(0, 0); } }
  }

  /* ─────────── ① 학생 모으기 ─────────── */
  function dupInfo() {
    var numMap = {}, nameMap = {};
    S.students.forEach(function (s) {
      var n = String(s.num == null ? '' : s.num).trim();
      if (n !== '') { var k = s.fromClass + '|' + n; numMap[k] = (numMap[k] || 0) + 1; }
      var nm = String(s.name || '').trim();
      if (nm) nameMap[nm] = (nameMap[nm] || 0) + 1;
    });
    return { numMap: numMap, nameMap: nameMap };
  }
  function renderRosterFiltersAndCounts() {
    var dup = dupInfo();
    var classSet = {};
    S.students.forEach(function (s) { classSet[String(s.fromClass)] = true; });
    var classes = Object.keys(classSet).sort(function (a, b) { return (Number(a) || 0) - (Number(b) || 0); });
    if (S.ui.filter !== 'all' && classes.indexOf(String(S.ui.filter)) < 0) S.ui.filter = 'all';
    var total = S.students.length;
    var fhtml = '<button class="ftab ' + (S.ui.filter === 'all' ? 'on' : '') + '" data-act="set-filter" data-filter="all">전체<b>' + total + '</b></button>';
    classes.forEach(function (c) {
      var n = S.students.filter(function (s) { return String(s.fromClass) === c; }).length;
      fhtml += '<button class="ftab ' + (S.ui.filter === c ? 'on' : '') + '" data-act="set-filter" data-filter="' + esc(c) + '">' + esc(c) + '반<b>' + n + '</b></button>';
    });
    $('#rosterFilters').innerHTML = fhtml;

    var m = 0, f = 0, u = 0, p = 0, t = 0, dupCount = 0;
    S.students.forEach(function (s) {
      if (s.gender === '남') m++; else if (s.gender === '여') f++; else u++;
      if (photos[s.id]) p++;
      if (s.transfer) t++;
      var nk = String(s.name || '').trim(), nn = String(s.num == null ? '' : s.num).trim();
      var isDup = (nk && dup.nameMap[nk] > 1) || (nn && (dup.numMap[s.fromClass + '|' + nn] || 0) > 1);
      if (isDup) dupCount++;
    });
    var html = total + '명 · <span class="c-m">남 ' + m + '</span> · <span class="c-f">여 ' + f + '</span>';
    if (u) html += ' · 성별 미정 ' + u + '명';
    html += ' · <span class="c-p">사진 ' + p + '명</span>';
    if (t) html += ' · 전출 ' + t + '명';
    if (dupCount) html += ' · <span class="c-dup">⚠ 중복 의심 ' + dupCount + '명</span>';
    $('#rosterCounts').innerHTML = html;
    return dup;
  }
  function updateRosterCountsOnly() {
    var before = S.ui.filter;
    renderRosterFiltersAndCounts();
    if (before !== S.ui.filter) setTimeout(renderRoster, 0);
  }
  function rosterRowHtml(s, dup) {
    var ph = photos[s.id];
    var av = avatarColor(s.name, s.id);
    var nnum = String(s.num == null ? '' : s.num).trim(), nk = String(s.name || '').trim();
    var dupNum = nnum !== '' && (dup.numMap[s.fromClass + '|' + nnum] || 0) > 1;
    var dupName = nk !== '' && (dup.nameMap[nk] || 0) > 1;
    var chips = '';
    Object.keys(s.traits || {}).forEach(function (tid) {
      var t = findTrait(tid);
      if (t && t.active && s.traits[tid]) chips += traitChipHtml(tid, Number(s.traits[tid]), false);
    });
    return '<div class="stu-row' + (dupNum ? ' dup-num' : '') + (dupName ? ' dup-name' : '') + '" data-id="' + esc(s.id) + '" data-drop-photo="1">' +
      '<div class="c-photo">' +
        '<button class="photo-btn' + (ph ? ' has' : '') + '" data-act="pick-photo" data-id="' + esc(s.id) + '" title="사진 넣기/바꾸기" aria-label="' + esc((s.name || '학생') + ' 얼굴 사진') + '">' +
          (ph && ph.data ? '<img src="' + ph.data + '" alt="" style="transform:scale(' + (ph.zoom || 1) + ')">' : '<span class="ph-empty">📷</span>') +
        '</button>' +
        (ph ? '<button class="photo-x" data-act="delete-photo" data-id="' + esc(s.id) + '" title="사진 지우기" aria-label="사진 지우기">✕</button>' : '') +
      '</div>' +
      '<div class="c-num"><input class="in num" data-field="num" value="' + esc(s.num) + '" inputmode="numeric" aria-label="번호"></div>' +
      '<div class="c-name"><input class="in name" data-field="name" value="' + esc(s.name) + '" placeholder="이름" aria-label="이름"></div>' +
      '<div class="c-sex"><button class="sex-btn ' + (s.gender === '여' ? 'girl' : s.gender === '남' ? 'boy' : '') + '" data-act="toggle-gender" data-id="' + esc(s.id) + '" aria-label="성별 바꾸기">' + (s.gender || '?') + '</button></div>' +
      '<div class="c-cls"><input class="in cls" data-field="fromClass" type="number" min="1" max="15" inputmode="numeric" value="' + esc(s.fromClass) + '" aria-label="올해 반"></div>' +
      '<div class="c-score"><input class="in score" data-field="score" type="number" step="0.1" inputmode="decimal" value="' + (s.score == null ? '' : esc(s.score)) + '" placeholder="' + (isRankMode() ? '1등' : '—') + '" aria-label="' + scoreWord() + '"></div>' +
      '<div class="c-traits" data-act="open-trait-pop" data-id="' + esc(s.id) + '">' +
        (chips || '<span class="trait-empty">특성 +</span>') +
        '<button class="trait-add" data-act="open-trait-pop" data-id="' + esc(s.id) + '" aria-label="특성 고르기">＋</button>' +
      '</div>' +
      '<div class="c-memo"><input class="in note" data-field="note" value="' + esc(s.note || '') + '" placeholder="비고" aria-label="비고"></div>' +
      '<div class="c-tr"><button class="tr-btn' + (s.transfer ? ' on' : '') + '" data-act="toggle-transfer" data-id="' + esc(s.id) + '" aria-label="전출 예정">' + (s.transfer ? '전출✓' : '전출') + '</button></div>' +
      '<div class="c-del"><button class="del-btn" data-act="remove-student" data-id="' + esc(s.id) + '" title="학생 빼기" aria-label="학생 빼기">✕</button></div>' +
      '</div>';
  }
  function renderScoreModeUi() {
    var rank = isRankMode();
    var hd = $('#rosterScoreHead');
    if (hd) {
      hd.textContent = rank ? '등수' : '성적';
      hd.title = rank ? '남학생끼리 1,2,3… · 여학생끼리 1,2,3… 따로 매겨요 (작은 숫자가 상위)' : '큰 숫자가 상위예요';
    }
    var hint = $('#rankHint'); if (hint) hint.hidden = !rank;
    $$('#scoreModeCtl button[data-mode]').forEach(function (b) {
      var on = b.dataset.mode === scoreMode();
      b.classList.toggle('on', on);
      b.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
  }
  function renderRoster() {
    var addCls = $('#addClass');
    if (addCls && document.activeElement !== addCls) addCls.value = (S.ui.addClass != null ? S.ui.addClass : 5);
    renderScoreModeUi();
    var dup = renderRosterFiltersAndCounts();
    var list = S.students.filter(function (s) { return S.ui.filter === 'all' || String(s.fromClass) === String(S.ui.filter); })
      .slice().sort(byNumCmp);
    $('#rosterList').innerHTML = list.map(function (s) { return rosterRowHtml(s, dup); }).join('');
    var empty = $('#rosterEmpty');
    empty.hidden = S.students.length > 0;
    if (S.students.length === 0) empty.innerHTML = '아직 학생이 없어요.<br>위의 <b>＋ 한 명씩</b> · <b>📋 명단 붙여넣기</b> · <b>⬆ 채운 서식 올리기</b> 중 편한 방법으로 시작해 보세요.';
    else if (list.length === 0) empty.hidden = false;
  }

  function addOne() {
    var cls = clamp(parseInt($('#addClass').value, 10) || S.ui.addClass || 1, 1, 15);
    S.ui.addClass = cls;
    var nums = S.students.filter(function (s) { return String(s.fromClass) === String(cls); })
      .map(function (s) { var n = parseInt(s.num, 10); return isFinite(n) ? n : 0; });
    var next = (nums.length ? Math.max.apply(null, nums) : 0) + 1;
    var s = normalizeStudent({ id: uid('s'), num: String(next), name: '', gender: '', fromClass: cls, score: null, traits: {}, note: '', transfer: false });
    S.students.push(s);
    S.ui.filter = 'all';
    saveNow(); renderRoster(); updateTabBadges();
    var inp = document.querySelector('.stu-row[data-id="' + s.id + '"] input[data-field="name"]');
    if (inp) { inp.focus(); try { inp.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); } catch (e) {} }
    toast(cls + '반 ' + next + '번 학생을 추가했어요', 'ok');
  }

  var lastRemoved = null;
  function askRemoveStudent(id) {
    var s = byId(id); if (!s) return;
    closeTraitPop();
    var numTxt = String(s.num == null ? '' : s.num).trim();
    var who = esc(s.fromClass) + '반 ' + (numTxt !== '' ? esc(numTxt) + '번 ' : '') + esc(s.name || '(이름 없음)');
    openConfirm({
      title: '학생 빼기', confirmLabel: '빼기', danger: true,
      text: '<b>' + who + '</b> 학생을 명단에서 뺄까요?<br>사진·관계 규칙·반 배치도 함께 빠져요.',
      onConfirm: function () { removeStudent(id); }
    });
  }

  function undoRemoveStudent() {
    var snap = lastRemoved; if (!snap) return;
    lastRemoved = null;
    if (byId(snap.student.id)) return;
    var stu = JSON.parse(JSON.stringify(snap.student));
    S.students.splice(Math.max(0, Math.min(S.students.length, snap.index)), 0, stu);
    (snap.rules || []).forEach(function (rr) {
      var r = rr.rule;
      var dup = S.rules.some(function (x) { return x.id === r.id || (x.type === r.type && ((x.a === r.a && x.b === r.b) || (x.a === r.b && x.b === r.a))); });
      if (dup) return;
      S.rules.splice(Math.max(0, Math.min(S.rules.length, rr.index)), 0, JSON.parse(JSON.stringify(r)));
    });
    if (snap.placementValue !== undefined) {
      if (!S.placement || !S.placement.byId) S.placement = { byId: {}, method: snap.placementMethod || 'balanced', at: snap.placementAt || Date.now() };
      S.placement.byId[stu.id] = snap.placementValue;
    }
    if (snap.candidates) { S.candidates = snap.candidates; S.chosenCandidate = snap.chosenCandidate; }
    if (snap.photo) {
      var ph = { data: snap.photo.data, zoom: snap.photo.zoom || 1 };
      photos[stu.id] = ph;
      idbPut('photos', stu.id, ph).catch(function () {});
    }
    saveNow(); refreshCurrentTab();
    toast('되돌렸어요 — ' + (stu.name ? stu.name + ' 학생' : '학생') + '을 다시 넣었어요', 'ok');
  }

  function removeStudent(id) {
    var s = byId(id); if (!s) return;
    var removedRules = [];
    S.rules.forEach(function (r, i) { if (r.a === id || r.b === id) removedRules.push({ rule: JSON.parse(JSON.stringify(r)), index: i }); });
    var pv = (S.placement && S.placement.byId && S.placement.byId[id] !== undefined) ? S.placement.byId[id] : undefined;
    var snap = {
      student: JSON.parse(JSON.stringify(s)),
      index: S.students.indexOf(s),
      rules: removedRules,
      placementValue: pv,
      placementMethod: S.placement ? S.placement.method : null,
      placementAt: S.placement ? S.placement.at : null,
      candidates: S.candidates ? JSON.parse(JSON.stringify(S.candidates)) : null,
      chosenCandidate: S.chosenCandidate,
      photo: photos[id] ? JSON.parse(JSON.stringify(photos[id])) : null
    };
    S.students = S.students.filter(function (x) { return x.id !== id; });
    S.rules = S.rules.filter(function (r) { return r.a !== id && r.b !== id; });
    if (S.placement && S.placement.byId) { delete S.placement.byId[id]; if (!Object.keys(S.placement.byId).length) S.placement = null; }
    S.candidates = null; S.chosenCandidate = -1;
    if (photos[id]) { delete photos[id]; idbDel('photos', id).catch(function () {}); }
    lastRemoved = snap;
    saveNow(); refreshCurrentTab();
    toast((s.name ? s.name + ' 학생' : '학생') + '을 명단에서 뺐어요', null, { actionLabel: '되돌리기', onAction: undoRemoveStudent, ms: 8000 });
  }

  function compressImage(file, size, quality) {
    size = size || 240; quality = quality || 0.82;
    return new Promise(function (resolve, reject) {
      var url = URL.createObjectURL(file);
      var img = new Image();
      img.onload = function () {
        try {
          var w = img.naturalWidth || img.width, h = img.naturalHeight || img.height;
          if (!w || !h) { URL.revokeObjectURL(url); reject(new Error('empty image')); return; }
          var side = Math.min(w, h);
          var sx = (w - side) / 2, sy = (h - side) / 2;
          var c = document.createElement('canvas'); c.width = size; c.height = size;
          var ctx = c.getContext('2d');
          ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, size, size);
          ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high';
          ctx.drawImage(img, sx, sy, side, side, 0, 0, size, size);
          var out = c.toDataURL('image/jpeg', quality);
          if (out.length > 52000) out = c.toDataURL('image/jpeg', 0.66);
          URL.revokeObjectURL(url);
          resolve(out);
        } catch (e) { URL.revokeObjectURL(url); reject(e); }
      };
      img.onerror = function () { URL.revokeObjectURL(url); reject(new Error('decode')); };
      img.src = url;
    });
  }

  var photoFocusId = null;
  var singlePhotoTargetId = null;

  function handleSinglePhoto(file, id) {
    if (!byId(id)) return;
    if (!isImageFile(file)) { toast('이미지 파일만 넣을 수 있어요', 'err'); return; }
    return compressImage(file).then(function (data) {
      var prev = photos[id];
      photos[id] = { data: data, zoom: prev ? prev.zoom : 1 };
      return idbPut('photos', id, photos[id]).then(function () {
        if (modalState && modalState.type === 'quickEdit' && modalState.studentId === id) renderModal(true);
        refreshCurrentTab();
        toast('얼굴 사진을 넣었어요', 'ok');
      });
    }).catch(function (err) {
      console.warn(err);
      toast('사진을 읽지 못했어요. 다른 사진으로 해 보세요.', 'err');
    });
  }
  function deletePhoto(id) {
    if (photos[id]) { delete photos[id]; idbDel('photos', id).catch(function () {}); }
    if (modalState && modalState.type === 'quickEdit' && modalState.studentId === id) renderModal(true);
    refreshCurrentTab();
    toast('사진을 지웠어요');
  }
  function refreshCurrentTab() {
    updateTabBadges();
    if (S.ui.tab === 0) renderRoster();
    else if (S.ui.tab === 2) { renderRules(); renderBoard(); }
    else if (S.ui.tab === 3) renderExport();
    else if (S.ui.tab === 1) renderSettings();
  }

  /* ── 명단 붙여넣기 파서 ── */
  var GENDER_MAP = { '남': '남', '남자': '남', '남아': '남', '남학생': '남', 'm': '남', 'male': '남', 'boy': '남', '여': '여', '여자': '여', '여아': '여', '여학생': '여', 'f': '여', 'female': '여', 'girl': '여' };

  function parseRosterLine(raw, defaultClass) {
    var line = String(raw == null ? '' : raw).replace(/\u00a0/g, ' ').trim();
    if (!line) return null;
    var tokens = /[,\t]/.test(line) ? line.split(/[,\t]+/).map(function (t) { return t.trim(); }).filter(Boolean)
      : line.split(/\s+/).filter(Boolean);
    var num = '', gender = '', cls = '', names = [], m;
    for (var i = 0; i < tokens.length; i++) {
      var tok = tokens[i].trim();
      if (!tok) continue;
      // "1.홍길동" 처럼 붙어 있는 경우
      if ((m = tok.match(/^(\d{1,3})[.)](\D.*)$/))) {
        if (!num) num = String(parseInt(m[1], 10));
        tok = m[2].trim(); if (!tok) continue;
      }
      if ((m = tok.match(/^(\d{1,3})[.)]$/))) { if (!num) num = String(parseInt(m[1], 10)); continue; }
      var gl = GENDER_MAP[tok.toLowerCase()];
      if (gl) { if (!gender) gender = gl; continue; }
      if ((m = tok.match(/^(\d{1,2})반$/))) { cls = String(parseInt(m[1], 10)); continue; }
      if ((m = tok.match(/^(\d{1,3})번$/))) { if (!num) num = String(parseInt(m[1], 10)); continue; }
      if ((m = tok.match(/^(\d{1,2})반\s*(\d{1,3})번?$/))) { cls = String(parseInt(m[1], 10)); if (!num) num = String(parseInt(m[2], 10)); continue; }
      if ((m = tok.match(/^(\d{1,2})[-_](\d{1,3})$/))) { cls = String(parseInt(m[1], 10)); if (!num) num = String(parseInt(m[2], 10)); continue; }
      if (/^\d{1,3}$/.test(tok)) { if (!num) num = String(parseInt(tok, 10)); continue; }
      names.push(tok);
    }
    var name = names.join(' ').trim();
    if (!name) return { invalid: '이름이 없어요', line: line };
    return { num: num, name: name, gender: gender, fromClass: cls ? Number(cls) : (Number(defaultClass) || 1) };
  }

  function parseRosterText(text, defaultClass) {
    var lines = String(text || '').replace(/\r/g, '').split('\n');
    var rows = [], invalids = [], empties = 0;
    lines.forEach(function (ln) {
      var r = parseRosterLine(ln, defaultClass);
      if (!r) { empties++; return; }
      if (r.invalid) { invalids.push(r); return; }
      rows.push(r);
    });
    // 기존 명단 및 붙여넣기 내부 중복 검사
    var existName = {}, existNum = {}, seenName = {}, seenNum = {};
    S.students.forEach(function (s) {
      var nk = String(s.name || '').trim(); if (nk) existName[nk + '|' + s.fromClass] = true;
      var nn = String(s.num || '').trim(); if (nn) existNum[s.fromClass + '|' + nn] = true;
    });
    var okRows = [], dups = [];
    rows.forEach(function (r) {
      var nk = r.name + '|' + r.fromClass;
      var nn = r.num !== '' ? (r.fromClass + '|' + r.num) : '';
      var why = '';
      if (existName[nk]) why = '이미 있는 이름';
      else if (seenName[nk]) why = '붙여넣기 안에서 이름 겹침';
      else if (nn && existNum[nn]) why = '이미 있는 반·번호';
      else if (nn && seenNum[nn]) why = '붙여넣기 안에서 번호 겹침';
      if (why) { dups.push({ row: r, why: why }); return; }
      seenName[nk] = true; if (nn) seenNum[nn] = true;
      okRows.push(r);
    });
    return { rows: rows, okRows: okRows, dups: dups, invalids: invalids, empties: empties };
  }

  /* ── 성적 붙여넣기 파서 · 매칭 ── */
  var SCORE_TOKEN_RE = /^(\d+(?:\.\d+)?|\.\d+)\s*(?:점|%|등)?$/;
  var SCORE_HEADER_WORDS = { '번호': 1, '이름': 1, '성별': 1, '반': 1, '등수': 1, '순위': 1, '석차': 1, '점수': 1, '성적': 1, '남자': 1, '여자': 1, '남학생': 1, '여학생': 1, '남자등수': 1, '여자등수': 1, '남등수': 1, '여등수': 1, '남학생등수': 1, '여학생등수': 1, '비고': 1 };
  // '남자등수' · '여학생 등수'처럼 성별 목록 제목인 줄 → 그 아래 줄은 그 성별로 봐요.
  function scoreSectionGender(raw) {
    var s = String(raw || '').replace(/\s+/g, '').replace(/[:：\-–—()\[\]（）]/g, '');
    if (/^(남|남자|남학생|남학생들|남아)(등수|순위|석차|성적|점수)?$/.test(s)) return '남';
    if (/^(여|여자|여학생|여학생들|여아)(등수|순위|석차|성적|점수)?$/.test(s)) return '여';
    return '';
  }
  // '번호 이름 성별 등수' 같은 표 머리글 줄은 건너뛰어요.
  function isScoreHeaderLine(raw) {
    var toks = String(raw || '').replace(/[,\uFF0C()\[\]（）]/g, ' ').split(/\s+/).filter(Boolean);
    if (toks.length < 2) return false;
    for (var i = 0; i < toks.length; i++) {
      if (!SCORE_HEADER_WORDS[toks[i]]) return false;
    }
    return true;
  }
  function scoreNumEq(a, b) {
    var sa = String(a == null ? '' : a).trim(), sb = String(b == null ? '' : b).trim();
    if (sa === '' || sb === '') return false;
    if (/^\d+$/.test(sa) && /^\d+$/.test(sb)) return parseInt(sa, 10) === parseInt(sb, 10);
    return sa === sb;
  }
  function parseScoreLine(raw) {
    var line = String(raw == null ? '' : raw).replace(/\u00a0/g, ' ').trim();
    if (!line) return null;
    var tokens = line.replace(/[,\uFF0C\t]+/g, ' ').split(/\s+/).filter(Boolean);
    var nums = [], bad = [], nameParts = [], numLabel = null, gender = '';
    for (var i = 0; i < tokens.length; i++) {
      var tok = tokens[i].trim();
      if (!tok) continue;
      var m = tok.match(/^(\d{1,3})\s*번$/);
      if (m) { if (numLabel == null) numLabel = String(parseInt(m[1], 10)); continue; }
      if (GENDER_MAP[tok.toLowerCase()]) { if (!gender) gender = GENDER_MAP[tok.toLowerCase()]; continue; }
      if (SCORE_TOKEN_RE.test(tok)) {
        var mv = tok.match(SCORE_TOKEN_RE);
        nums.push({ raw: tok, val: Number(mv[1]), decimal: mv[1].indexOf('.') >= 0, unit: /점\s*$/.test(tok) ? '점' : /%\s*$/.test(tok) ? '%' : /등\s*$/.test(tok) ? '등' : '' });
        continue;
      }
      if (/\d/.test(tok)) { bad.push(tok); continue; }
      nameParts.push(tok);
    }
    var name = nameParts.join(' ').trim();
    var base = { line: line, name: name, gender: gender };
    if (bad.length) return Object.assign(base, { error: scoreWord() + ' 형식 오류 (' + bad[0] + ')' });
    if (!nums.length) {
      if (name || numLabel != null) return Object.assign(base, { error: scoreWord() + ' 없음' });
      return Object.assign(base, { error: '이름·번호·' + scoreWord() + '이 없어요' });
    }
    if (numLabel != null) {
      if (nums.length > 1) return Object.assign(base, { error: '숫자가 너무 많아요' });
      return Object.assign(base, { number: numLabel, score: nums[0].val });
    }
    if (nums.length === 1) {
      if (!name) return Object.assign(base, { error: '이름·번호가 없어요' });
      return Object.assign(base, { number: null, score: nums[0].val });
    }
    if (nums.length === 2) {
      if (nums[0].decimal || nums[0].unit) return Object.assign(base, { error: '번호 형식 오류 (' + nums[0].raw + ')' });
      return Object.assign(base, { number: String(Math.round(nums[0].val)), score: nums[1].val });
    }
    return Object.assign(base, { error: '숫자가 너무 많아요' });
  }
  function scoreClassList() {
    var seen = {}, out = [];
    S.students.forEach(function (s) {
      var n = parseInt(s.fromClass, 10); var c = isFinite(n) ? String(n) : String(s.fromClass || '');
      if (c !== '' && !seen[c]) { seen[c] = true; out.push(c); }
    });
    out.sort(function (a, b) { return (Number(a) || 0) - (Number(b) || 0); });
    return out;
  }
  function defaultScoreClass() {
    var list = scoreClassList();
    var f = S.ui.filter;
    if (f !== 'all' && list.indexOf(String(f)) >= 0) return String(f);
    var ac = S.ui.addClass;
    if (ac != null && list.indexOf(String(ac)) >= 0) return String(ac);
    return 'all';
  }
  function addScoreMatch(stu, p, rawLine, lineNo, out, bySid) {
    var ex = bySid[stu.id];
    if (ex) {
      ex.dupLines = (ex.dupLines || 1) + 1;
      if (!ex.prevScores) ex.prevScores = [ex.score];
      ex.prevScores.push(p.score);
      ex.score = p.score; ex.line = rawLine; ex.lineNo = lineNo;
      if (!ex.inDups) { ex.inDups = true; out.duplicates.push(ex); }
      return;
    }
    var m = { student: stu, score: p.score, line: rawLine, lineNo: lineNo, dupLines: 1, prevScores: null };
    bySid[stu.id] = m;
    out.matched.push(m);
  }
  function parseScoreText(text, clsSel) {
    var lines = String(text || '').replace(/\r/g, '').split('\n');
    var basePool = S.students.filter(function (s) { return clsSel === 'all' || String(s.fromClass) === String(clsSel); });
    var out = { total: 0, matched: [], notFound: [], ambiguous: [], badScore: [], duplicates: [] };
    var bySid = {};
    var sectionGender = '';
    lines.forEach(function (ln, idx) {
      var rawLine = ln.replace(/\u00a0/g, ' ').trim();
      if (!rawLine) return;
      var sec = scoreSectionGender(rawLine);
      if (sec) { sectionGender = sec; return; }
      if (isScoreHeaderLine(rawLine)) return;
      var p = parseScoreLine(ln);
      if (!p) return;
      out.total++;
      var lineNo = idx + 1;
      if (p.error) { out.badScore.push({ line: p.line, lineNo: lineNo, why: p.error }); return; }
      var nk = normNameKey(p.name), num = p.number != null ? String(p.number) : '';
      var gHint = p.gender || sectionGender;
      var hits;
      if (nk) {
        hits = basePool.filter(function (s) { return normNameKey(s.name) === nk; });
        if (hits.length > 1 && num !== '') {
          var narrowed = hits.filter(function (s) { return scoreNumEq(s.num, num); });
          if (narrowed.length === 1) hits = narrowed;
        }
        if (hits.length > 1 && gHint) {
          var byG = hits.filter(function (s) { return s.gender === gHint; });
          if (byG.length === 1) hits = byG;
        }
        if (hits.length === 0) { out.notFound.push({ line: p.line, lineNo: lineNo, why: '이름 「' + p.name + '」 학생을 찾지 못했어요' }); return; }
        if (hits.length > 1) { out.ambiguous.push({ line: p.line, lineNo: lineNo, why: '같은 이름 「' + p.name + '」이 ' + hits.length + '명이에요' }); return; }
        if (gHint && hits[0].gender && hits[0].gender !== gHint) {
          out.notFound.push({ line: p.line, lineNo: lineNo, why: '성별 불일치 — ' + studentLabel(hits[0]) + '은(는) ' + hits[0].gender + '학생이에요 (붙여넣기 ' + gHint + ')' });
          return;
        }
        if (num !== '' && !scoreNumEq(hits[0].num, num)) {
          out.notFound.push({ line: p.line, lineNo: lineNo, why: '번호·이름 불일치 — ' + studentLabel(hits[0]) + ' (붙여넣기 번호 ' + num + ')' });
          return;
        }
        addScoreMatch(hits[0], p, ln, lineNo, out, bySid);
        return;
      }
      if (num !== '') {
        var pool = gHint ? basePool.filter(function (s) { return s.gender === gHint; }) : basePool;
        hits = pool.filter(function (s) { return scoreNumEq(s.num, num); });
        if (hits.length === 1) { addScoreMatch(hits[0], p, ln, lineNo, out, bySid); return; }
        if (hits.length === 0) { out.notFound.push({ line: p.line, lineNo: lineNo, why: (clsSel === 'all' ? '' : clsSel + '반에 ') + (gHint ? gHint + '학생 ' : '') + num + '번 학생이 없어요' }); return; }
        out.ambiguous.push({ line: p.line, lineNo: lineNo, why: num + '번이 ' + hits.length + '명이에요 — 기준 반을 골라 주세요' });
        return;
      }
      out.notFound.push({ line: p.line, lineNo: lineNo, why: '이름도 번호도 없어요' });
    });
    return out;
  }

  /* ── 일괄 사진 파일 이름 매칭 ── */
  function extractClassNum(stem) {
    var m = stem.match(/(\d{1,2})\s*반\s*(\d{1,3})\s*번?/);
    if (m) return { c: Number(m[1]), n: Number(m[2]) };
    m = stem.match(/(?:^|[^\d])(\d{1,2})\s*[-_]\s*(\d{1,3})(?:[^\d]|$)/);
    if (m) return { c: Number(m[1]), n: Number(m[2]) };
    return null;
  }
  function normNameKey(s) { return String(s || '').replace(/\s+/g, '').toLowerCase(); }

  function matchPhotoFile(file) {
    var stem = String(file.name || '').replace(/\.[^.]+$/, '').trim();
    var flat = stem.replace(/\s+/g, '');
    var flatLower = flat.toLowerCase();
    var item = { file: file, preview: URL.createObjectURL(file), studentId: null, how: '', note: '' };
    // 1) 이름
    var hits = S.students.filter(function (s) { return s.name && normNameKey(s.name).length >= 2 && flatLower.indexOf(normNameKey(s.name)) >= 0; });
    if (hits.length) {
      var pool = hits;
      var cn0 = extractClassNum(stem);
      if (pool.length > 1 && cn0) {
        var p2 = pool.filter(function (s) { return Number(s.fromClass) === cn0.c && parseInt(s.num, 10) === cn0.n; });
        if (p2.length) pool = p2;
      }
      if (pool.length === 1) { item.studentId = pool[0].id; item.how = 'name'; return item; }
      item.how = 'ambiguous'; item.note = '이름이 여러 명과 겹쳐요'; return item;
    }
    // 2) 반-번호
    var cn = extractClassNum(stem);
    if (cn) {
      var p = S.students.filter(function (s) { return Number(s.fromClass) === cn.c && parseInt(s.num, 10) === cn.n; });
      if (p.length === 1) { item.studentId = p[0].id; item.how = 'classnum'; return item; }
      if (p.length > 1) { item.how = 'ambiguous'; item.note = '같은 반·번호가 여러 명이에요'; return item; }
    }
    // 3) 번호만
    var mm = stem.match(/^(\d{1,3})\s*번?$/);
    if (mm) {
      var n = Number(mm[1]);
      var pp = S.students.filter(function (s) { return parseInt(s.num, 10) === n; });
      if (pp.length > 1) {
        var sameCls = pp.filter(function (s) { return Number(s.fromClass) === Number(S.ui.addClass); });
        if (sameCls.length === 1) pp = sameCls;
      }
      if (pp.length === 1) { item.studentId = pp[0].id; item.how = 'num'; return item; }
      if (pp.length > 1) { item.how = 'ambiguous'; item.note = '번호가 여러 반에 있어요'; return item; }
    }
    item.how = 'none'; item.note = '맞는 학생을 찾지 못했어요';
    return item;
  }

  /* ── 엑셀 서식 내려받기 · 올리기 ── */
  function downloadBlob(blob, filename) {
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.href = url; a.download = filename; a.style.display = 'none';
    document.body.appendChild(a); a.click();
    setTimeout(function () { try { document.body.removeChild(a); } catch (e) {} URL.revokeObjectURL(url); }, 1500);
  }

  function downloadTemplate() {
    if (!window.XLSX) { toast('엑셀 라이브러리를 불러오지 못했어요', 'err'); return; }
    var sc = clamp(parseInt(S.settings.classCount, 10) || 1, 1, 15);
    var traits = activeTraits();
    var rankOn = isRankMode();
    var scoreHead = rankOn ? '등수' : '성적';
    var header = ['번호', '이름', '성별', scoreHead].concat(traits.map(function (t) { return t.icon + t.name; }), ['분리대상', '동반대상', '비고']);
    var nCol = header.length;
    var wb = XLSX.utils.book_new();

    // ── 첫 시트: 작성법 (올릴 때 parseWorkbookRoster 가 시트 이름으로 건너뜁니다) ──
    function blankRow() {
      var r = [];
      for (var i = 0; i < nCol; i++) r.push('');
      return r;
    }
    var g = [], merges = [];
    function mergeAt(r, c1, c2) { if (c2 > c1) merges.push({ s: { r: r, c: c1 }, e: { r: r, c: c2 } }); }
    function addMerged(ri, text, c1, c2) {
      var row = blankRow(); row[c1] = text;
      var idx = g.length; g.push(row);
      if (c2 > c1) mergeAt(idx, c1, c2);
      return idx;
    }
    var exampleStart = Math.max(2, nCol - 3);
    var methodEnd = exampleStart - 1;

    // 제목
    addMerged(0, '반편성 명단 서식 작성법 (이 시트는 올릴 때 자동으로 건너뜁니다)', 0, nCol - 1);
    g.push(blankRow());

    // 항목별 안내 표 (항목 | 입력 방법 | 예시)
    var gi = g.length;
    var grow = blankRow(); grow[0] = '항목'; grow[1] = '입력 방법'; grow[exampleStart] = '예시';
    g.push(grow); mergeAt(gi, 1, methodEnd); mergeAt(gi, exampleStart, nCol - 1);

    var guide = [
      ['번호', '숫자만 입력 (비워 둬도 됩니다)', '1'],
      ['이름', '학생 이름 (필수 — 이름이 비어 있는 줄은 건너뜁니다)', '홍길동'],
      ['성별', '남 또는 여', '남']
    ];
    if (rankOn) {
      guide.push(['등수', '남학생끼리 1, 2, 3… / 여학생끼리 1, 2, 3… 따로 1등부터 입력 (작은 숫자가 상위 · 비워 둬도 됩니다)', '1']);
    } else {
      guide.push(['성적', '숫자 점수 (큰 숫자가 상위권, 비워 둬도 됩니다)', '85']);
    }
    traits.forEach(function (t) {
      if (t.id === 't_learn_hi') {
        guide.push([t.icon + t.name, '0 또는 1 입력 — 1이면 학습우수&유니콘(아주 괜찮은 친구) · O, 1, 있음 입력 (비워 두면 해당 없음)', '1']);
      } else if (t.id === 't_learn_lo') {
        guide.push([t.icon + t.name, '0, 1, 2 입력 — 0=해당 없음, 1=1단계, 2=2단계 (숫자가 클수록 더 지원이 필요해요)', '1']);
      } else if (t.useGrades) {
        guide.push([t.icon + t.name, '1, 2, 3 입력 (숫자가 클수록 무거움)', '2']);
      } else {
        guide.push([t.icon + t.name, 'O, 1, 있음 입력 (비워 두면 해당 없음)', 'O']);
      }
    });
    guide.push(['분리대상', '떨어뜨려 놓을 학생 이름 또는 번호 (여러 명은 쉼표 ,로 구분. 다른 반 학생은 2반 홍길동 또는 2-5)', '홍길동, 2-5']);
    guide.push(['동반대상', '같은 반으로 묶을 학생 이름 또는 번호 (여러 명은 쉼표 ,로 구분. 다른 반 학생은 2반 홍길동 또는 2-5)', '김철수']);
    guide.push(['비고', '자유 메모 (전출을 적으면 전출 예정 학생으로 자동 표시됩니다)', '전출예정']);
    guide.forEach(function (it) {
      var row = blankRow(); row[0] = it[0]; row[1] = it[1]; row[exampleStart] = it[2];
      var ri = g.length; g.push(row);
      mergeAt(ri, 1, methodEnd); mergeAt(ri, exampleStart, nCol - 1);
    });

    // 입력 예시 (가짜 이름 · 1반 시트와 같은 칸 구성)
    g.push(blankRow());
    addMerged(g.length, '▶ 입력 예시 (실제 명단은 1반, 2반… 시트에 넣어 주세요)', 0, nCol - 1);
    g.push(header.slice());
    var exRows = rankOn ? [
      { num: 1, name: '이하늘', gender: '남', score: 1, sep: '박서준, 2반 윤하람', pair: '', note: '' },
      { num: 2, name: '박서준', gender: '남', score: 2, sep: '', pair: '', note: '' },
      { num: 3, name: '김다은', gender: '여', score: 1, sep: '', pair: '최유진, 2-5', note: '' },
      { num: 4, name: '최유진', gender: '여', score: 2, sep: '', pair: '', note: '전출예정' }
    ] : [
      { num: 1, name: '이하늘', gender: '남', score: 92, sep: '박서준, 2반 윤하람', pair: '', note: '' },
      { num: 2, name: '박서준', gender: '남', score: 71, sep: '', pair: '', note: '' },
      { num: 3, name: '김다은', gender: '여', score: 84, sep: '', pair: '최유진, 2-5', note: '' },
      { num: 4, name: '최유진', gender: '여', score: 80, sep: '', pair: '', note: '전출예정' }
    ];
    function exTraitVal(t, idx) {
      if (t.id === 't_life') return idx === 0 ? (t.useGrades ? 3 : 'O') : '';
      if (t.id === 't_learn_hi') return idx === 0 ? 1 : '';
      if (t.id === 't_learn_lo') return idx === 1 ? 1 : (idx === 2 ? 2 : '');
      if (t.id === 't_sped') return idx === 2 ? 1 : '';
      if (t.id === 't_multi') return idx === 2 ? 1 : '';
      return '';
    }
    exRows.forEach(function (ex, idx) {
      var row = [ex.num, ex.name, ex.gender, ex.score];
      traits.forEach(function (t) { row.push(exTraitVal(t, idx)); });
      row.push(ex.sep, ex.pair, ex.note);
      g.push(row);
    });

    // 올리는 방법
    g.push(blankRow());
    addMerged(g.length, '▶ 올리는 방법', 0, nCol - 1);
    addMerged(g.length, '반편성 앱 → ① 학생 모으기 → ⬆ 채운 서식 올리기', 0, nCol - 1);
    addMerged(g.length, '이 작성법 시트는 지우지 않아도 자동으로 무시됩니다. 1반, 2반… 시트에만 명단을 적어 올려 주세요.', 0, nCol - 1);

    var gws = XLSX.utils.aoa_to_sheet(g);
    gws['!merges'] = merges;
    gws['!cols'] = [{ wch: 14 }, { wch: 12 }, { wch: 7 }, { wch: 7 }]
      .concat(traits.map(function () { return { wch: 12 }; }), [{ wch: 18 }, { wch: 18 }, { wch: 16 }]);
    XLSX.utils.book_append_sheet(wb, gws, '작성법');

    for (var c = 1; c <= sc; c++) {
      var aoa = [header];
      for (var n = 1; n <= 30; n++) {
        var row = [n, '', '', ''];
        traits.forEach(function () { row.push(''); });
        row.push('', '', '');
        aoa.push(row);
      }
      var ws = XLSX.utils.aoa_to_sheet(aoa);
      ws['!cols'] = [{ wch: 5 }, { wch: 11 }, { wch: 6 }, { wch: 7 }].concat(traits.map(function () { return { wch: 12 }; }), [{ wch: 14 }, { wch: 14 }, { wch: 16 }]);
      XLSX.utils.book_append_sheet(wb, ws, c + '반');
    }
    XLSX.writeFile(wb, '반편성_명단서식_' + todayYMD() + '.xlsx');
    toast('작성법이 포함된 빈 서식 엑셀을 내려받았어요 (' + sc + '개 반)', 'ok');
  }

  function splitTokens(v) {
    return String(v == null ? '' : v).split(/[,，/·\n;]+/).map(function (s) { return s.trim(); }).filter(Boolean);
  }
  function resolveRefToken(token, fromClass, pool) {
    var t = String(token || '').trim(); if (!t) return null;
    var cls = fromClass, m;
    if ((m = t.match(/^(\d{1,2})\s*반\s*(.+)$/))) { cls = Number(m[1]); t = m[2].trim(); }
    else if ((m = t.match(/^(\d{1,2})\s*[-_]\s*(\d{1,3})$/))) {
      var cc = Number(m[1]), nn = Number(m[2]);
      var f0 = pool.filter(function (s) { return Number(s.fromClass) === cc && parseInt(s.num, 10) === nn; });
      return f0.length === 1 ? f0[0] : null;
    }
    t = t.replace(/번$/, '').trim();
    var nm = t.replace(/\s+/g, ' ');
    var hits = pool.filter(function (s) { return s.name && s.name === nm; });
    if (hits.length > 1) hits = hits.filter(function (s) { return Number(s.fromClass) === Number(cls); });
    if (hits.length === 1) return hits[0];
    if (/^\d{1,3}$/.test(t)) {
      var n = Number(t);
      var h2 = pool.filter(function (s) { return Number(s.fromClass) === Number(cls) && parseInt(s.num, 10) === n; });
      if (h2.length === 1) return h2[0];
    }
    return null;
  }

  // 엑셀 머리글에서 특성 칸 찾기 — 새 이름은 물론 예전 서식의 이름도 인식해요.
  function traitHeaderHit(t, h) {
    var keys = [String(t.name || '').replace(/\s+/g, '')];
    if (t.id === 't_learn_hi') keys.push('학습우수', '유니콘');
    if (t.id === 't_learn_lo') keys.push('학습부진');
    if (t.id === 't_multi') keys.push('다문화', '여자축구부');
    for (var i = 0; i < keys.length; i++) if (keys[i] && h.indexOf(keys[i]) >= 0) return true;
    return false;
  }

  function parseWorkbookRoster(wb) {
    var traits = activeTraits();
    var imported = [], sheetSummary = [], unresolved = [];
    wb.SheetNames.forEach(function (sheetName) {
      // 작성법·예시·안내 시트는 안에 예시 학생이 있어도 실제 명단으로 불러오지 않습니다.
      if (/^(작성법|작성법[_\s-]?예시|예시|안내|사용법)$/.test(String(sheetName || '').trim())) return;
      var ws = wb.Sheets[sheetName];
      if (!ws) return;
      var rows = XLSX.utils.sheet_to_json(ws, { header: 1, defval: '', raw: true });
      var hi = -1;
      for (var r = 0; r < Math.min(rows.length, 8); r++) {
        if ((rows[r] || []).some(function (c) { return String(c == null ? '' : c).replace(/\s+/g, '') === '이름'; })) { hi = r; break; }
      }
      if (hi < 0) return;
      var header = (rows[hi] || []).map(function (c) { return String(c == null ? '' : c).replace(/\s+/g, ''); });
      var cols = { num: -1, name: -1, gender: -1, score: -1, rank: -1, rankM: -1, rankF: -1, sep: -1, pair: -1, note: -1 };
      var traitCols = [];
      header.forEach(function (h, ci) {
        if (!h) return;
        var hk = h.replace(/[()\[\]·\/\-]/g, '');
        if (cols.name < 0 && h === '이름') cols.name = ci;
        else if (cols.num < 0 && h === '번호') cols.num = ci;
        else if (cols.gender < 0 && (h === '성별' || h === '성별(남/여)')) cols.gender = ci;
        else if (cols.rankM < 0 && /^(남자등수|남등수|남학생등수|등수남|남자순위)$/.test(hk)) cols.rankM = ci;
        else if (cols.rankF < 0 && /^(여자등수|여등수|여학생등수|등수여|여자순위)$/.test(hk)) cols.rankF = ci;
        else if (cols.rank < 0 && /^(등수|순위|석차|등수남여|남여등수|등수남여각각)$/.test(hk)) cols.rank = ci;
        else if (cols.score < 0 && (h === '성적' || h === '성적(점수)' || h === '점수' || hk === '성적점수')) cols.score = ci;
        else if (cols.sep < 0 && h.indexOf('분리') === 0) cols.sep = ci;
        else if (cols.pair < 0 && h.indexOf('동반') === 0) cols.pair = ci;
        else if (cols.note < 0 && h === '비고') cols.note = ci;
        else {
          for (var ti = 0; ti < traits.length; ti++) {
            if (traitHeaderHit(traits[ti], h)) { traitCols.push({ ci: ci, tid: traits[ti].id }); break; }
          }
        }
      });
      if (cols.name < 0) return;
      // 이 시트의 숫자가 등수 기준인지 점수 기준인지 — 머리글(등수 / 남자등수·여자등수 / 성적·점수)을 보고 정해요.
      var sheetMode = (cols.rank >= 0 || cols.rankM >= 0 || cols.rankF >= 0) ? 'rank' : (cols.score >= 0 ? 'score' : '');
      var sheetCls = parseInt(sheetName.replace(/[^\d]/g, ''), 10);
      if (!isFinite(sheetCls) || sheetCls < 1) sheetCls = clamp(parseInt(S.ui.addClass, 10) || 1, 1, 15);
      var made = 0;
      var sheetStudents = [];
      for (var ri = hi + 1; ri < rows.length; ri++) {
        var row = rows[ri] || [];
        var name = String(row[cols.name] == null ? '' : row[cols.name]).trim();
        if (!name) continue;
        var numRaw = cols.num >= 0 ? row[cols.num] : '';
        var num = numRaw === '' || numRaw == null ? '' : String(Math.trunc(Number(numRaw)) === Number(numRaw) ? Number(numRaw) : numRaw).trim();
        if (/^\d+(\.0+)?$/.test(num)) num = String(parseInt(num, 10));
        var gRaw = cols.gender >= 0 ? String(row[cols.gender] == null ? '' : row[cols.gender]).trim().toLowerCase() : '';
        var gender = GENDER_MAP[gRaw] || '';
        // 등수-남·등수-여 칸이 따로 있으면 그 학생 성별의 칸을 쓰고, 없으면 한 개짜리 등수·성적 칸을 써요.
        var scRaw = '';
        if (gender === '남' && cols.rankM >= 0) scRaw = row[cols.rankM];
        else if (gender === '여' && cols.rankF >= 0) scRaw = row[cols.rankF];
        else if (cols.rank >= 0) scRaw = row[cols.rank];
        else if (cols.score >= 0) scRaw = row[cols.score];
        else if (cols.rankM >= 0) scRaw = row[cols.rankM];
        else if (cols.rankF >= 0) scRaw = row[cols.rankF];
        var score = (scRaw === '' || scRaw == null || !isFinite(Number(scRaw))) ? null : Number(scRaw);
        var tr = {};
        traitCols.forEach(function (tc) {
          var v = row[tc.ci];
          if (v === '' || v == null || v === false) return;
          var t = findTrait(tc.tid); if (!t) return;
          var s = String(v).trim();
          if (!s) return;
          if (/^(x|X|×|-|없음|아니오|n|no|N|No)$/.test(s)) return;
          if (/^0(\.0+)?$/.test(s)) return;                    // 0 = 해당 없음
          if (t.useGrades) {
            var mm = s.match(/[0-9]+/);
            var lv = mm ? Number(mm[0]) : 1;                  // O·o·✔·✓·있음 → 1단계
            if (!isFinite(lv) || lv <= 0) return;
            lv = clamp(lv, 1, traitMaxLevel(t));              // 학습부진은 1~2, 생활지도는 1~3
            tr[tc.tid] = lv;
          } else {
            tr[tc.tid] = 1;                                   // 0/1 특성: O·o·✔·✓·1·있음 → 1
          }
        });
        var note = cols.note >= 0 ? String(row[cols.note] == null ? '' : row[cols.note]).trim() : '';
        var stu = normalizeStudent({
          id: uid('s'), num: num, name: name, gender: gender, fromClass: sheetCls, score: score, traits: tr,
          note: note, transfer: /전출/.test(note)
        });
        if (sheetMode) stu._srcMode = sheetMode;
        stu._sepTokens = cols.sep >= 0 ? splitTokens(row[cols.sep]) : [];
        stu._pairTokens = cols.pair >= 0 ? splitTokens(row[cols.pair]) : [];
        sheetStudents.push(stu); imported.push(stu); made++;
      }
      if (made) sheetSummary.push(sheetName + ' ' + made + '명');
    });

    // 규칙 해석
    var rules = [];
    function addRule(type, a, b) {
      if (!a || !b || a.id === b.id) return;
      var lo = a.id < b.id ? a.id : b.id, hi = a.id < b.id ? b.id : a.id;
      var dup = rules.some(function (r) { var x = r.a < r.b ? r.a : r.b, y = r.a < r.b ? r.b : r.a; return r.type === type && x === lo && y === hi; });
      if (!dup) rules.push({ id: uid('r'), type: type, a: a.id, b: b.id, on: true });
    }
    imported.forEach(function (s) {
      (s._sepTokens || []).forEach(function (tk) {
        var t = resolveRefToken(tk, s.fromClass, imported);
        if (t) addRule('separate', s, t); else unresolved.push(s.name + ' → ' + tk);
      });
      (s._pairTokens || []).forEach(function (tk) {
        var t = resolveRefToken(tk, s.fromClass, imported);
        if (t) addRule('pair', s, t); else unresolved.push(s.name + ' → ' + tk);
      });
      delete s._sepTokens; delete s._pairTokens;
    });
    return { students: imported, rules: rules, sheetSummary: sheetSummary, unresolved: unresolved };
  }

  function handleTemplateFile(file) {
    if (!window.XLSX) { toast('엑셀 라이브러리를 불러오지 못했어요', 'err'); return; }
    file.arrayBuffer().then(function (buf) {
      var wb;
      try { wb = XLSX.read(buf, { type: 'array' }); }
      catch (e) { console.warn(e); toast('엑셀 파일을 읽지 못했어요. .xlsx 서식으로 다시 해 보세요.', 'err'); return; }
      var parsed = parseWorkbookRoster(wb);
      if (!parsed.students.length) { toast('서식에서 학생을 찾지 못했어요. 이름 칸이 채워졌는지 확인해 주세요.', 'err'); return; }
      modalState = { type: 'importConfirm', parsed: parsed };
      renderModal();
    }).catch(function (e) { console.warn(e); toast('엑셀 파일을 읽지 못했어요.', 'err'); });
  }

  function convertParsedScores(students, cur) {
    var groups = {};
    students.forEach(function (s) { if (s._srcMode && s._srcMode !== cur) (groups[s._srcMode] = groups[s._srcMode] || []).push(s); });
    var n = 0;
    Object.keys(groups).forEach(function (m) { n += convertStudentScores(groups[m], m, cur); });
    return n;
  }
  function applyImport(mode) {
    var parsed = modalState && modalState.parsed; if (!parsed) return;
    if (mode === 'replace') {
      S.students = [];
      S.rules = [];
      S.placement = null; S.candidates = null; S.chosenCandidate = -1;
      S.undoStack = [];
      Object.keys(photos).forEach(function (k) { idbDel('photos', k).catch(function () {}); });
      photos = {};
    }
    // 서식의 숫자 기준(등수/점수)이 지금 앱과 다를 때 — 적혀 있는 학생이 없으면 서식 기준을 따라가고, 있으면 가져오는 숫자를 지금 기준에 맞춰 바꿔요.
    var srcModes = {};
    parsed.students.forEach(function (s) { if (s._srcMode) srcModes[s._srcMode] = true; });
    var ml = Object.keys(srcModes);
    var cur = scoreMode();
    var note = '';
    if (ml.length === 1 && ml[0] !== cur) {
      if (!S.students.some(hasScoreVal)) {
        S.meta.scoreMode = ml[0];
        note = ' · ' + scoreWord(ml[0]) + ' 기준으로 맞춤';
      } else {
        var nConv = convertParsedScores(parsed.students, cur);
        if (nConv) note = ' · ' + scoreWord(ml[0]) + ' → ' + scoreWordRo(cur) + ' 바꿈 ' + nConv + '명';
      }
    } else if (ml.length > 1) {
      var nConv2 = convertParsedScores(parsed.students, cur);
      if (nConv2) note = ' · ' + scoreWord(cur) + ' 기준에 맞춰 바꿈 ' + nConv2 + '명';
    }
    parsed.students.forEach(function (s) { delete s._srcMode; });
    parsed.students.forEach(function (s) { S.students.push(s); });
    parsed.rules.forEach(function (r) { S.rules.push(r); });
    S.ui.filter = 'all';
    closeModal();
    saveNow(); renderRoster(); updateTabBadges();
    toast('학생 ' + parsed.students.length + '명' + (parsed.rules.length ? ' · 규칙 ' + parsed.rules.length + '건' : '') + '을 불러왔어요' + note, 'ok');
  }

  /* ─────────── ② 설정 ─────────── */
  function recipeSummaryText() {
    var s = S.settings;
    return s.grade + '→' + s.targetGrade + '학년 · 올해 ' + s.classCount + '반 → 편성 ' + s.targetClassCount + '반 · 특성 ' + activeTraits().length + '개';
  }
  function settingsSig() {
    var s = S.settings;
    return JSON.stringify({
      g: s.grade, tg: s.targetGrade, c: s.classCount, tc: s.targetClassCount,
      n: classNames(), t: activeTraits().map(function (t) { return [t.id, t.name, t.useGrades, traitMaxLevel(t), t.balance, t.exportOn, t.headWeight, t.w1, t.w2, t.w3]; })
    });
  }
  function updateApplySummary() {
    var el = $('#applySummary'); if (!el) return;
    el.textContent = '✅ ' + recipeSummaryText();
    var pending = !S.applied || S.applied.sig !== settingsSig();
    el.classList.toggle('pending', pending);
  }
  function renderClassNameInputs() {
    var K = clamp(parseInt(S.settings.targetClassCount, 10) || 2, 2, 15);
    var html = '';
    for (var i = 0; i < K; i++) {
      var v = S.settings.classNames[i] != null ? S.settings.classNames[i] : ((i + 1) + '반');
      html += '<input data-class-name="' + i + '" value="' + esc(v) + '" maxlength="10" aria-label="' + (i + 1) + '번째 반 이름">';
    }
    $('#classNameInputs').innerHTML = html;
  }
  function renderTraitRows() {
    var html = '';
    S.settings.traits.forEach(function (t) {
      var maxL = traitMaxLevel(t);
      var wHtml = '';
      if (t.useGrades) {
        wHtml = traitLevels(t).map(function (n) {
          return '<span class="wlab">' + (n === 1 ? '1단계' : String(n)) + '</span><input type="number" step="0.5" min="0" max="10" data-trweight="w' + n + '" data-tid="' + esc(t.id) + '" value="' + esc(n === 1 ? t.w1 : n === 2 ? t.w2 : t.w3) + '" aria-label="' + esc(t.name) + ' ' + n + '단계 무게">';
        }).join('');
      } else {
        wHtml = '<span class="wlab">무게</span><input type="number" step="0.5" min="0" max="10" data-trweight="w1" data-tid="' + esc(t.id) + '" value="' + esc(t.w1) + '" aria-label="' + esc(t.name) + ' 무게">';
      }
      var fullName = t.name + (t.desc ? '(' + t.desc + ')' : '');
      var gradeTitle = maxL === 2 ? '등급(1·2단계) 사용' : '등급(1·2·3단계) 사용';
      html += '<div class="trait-row' + (t.active ? '' : ' off') + '" data-trait="' + esc(t.id) + '">' +
        '<div class="c-sw"><label class="sw" title="이 특성 쓰기"><input type="checkbox" data-trtoggle="active" data-tid="' + esc(t.id) + '"' + (t.active ? ' checked' : '') + ' aria-label="' + esc(t.name) + ' 쓰기"><span class="swbox"></span></label></div>' +
        '<div class="tr-name" title="' + esc(fullName) + '"><span class="tr-emoji">' + esc(t.icon) + '</span><span class="tr-txt">' + esc(t.name) + '</span>' + (t.desc ? '<span class="tr-desc">' + esc(t.desc) + '</span>' : '') + '</div>' +
        '<button class="tgl' + (t.useGrades ? ' on' : '') + '" data-act="tr-toggle" data-trtoggle="useGrades" data-tid="' + esc(t.id) + '" aria-pressed="' + (t.useGrades ? 'true' : 'false') + '" title="' + esc(gradeTitle) + '">등급</button>' +
        '<button class="tgl' + (t.balance ? ' on' : '') + '" data-act="tr-toggle" data-trtoggle="balance" data-tid="' + esc(t.id) + '" aria-pressed="' + (t.balance ? 'true' : 'false') + '" title="자동 배치에 반영">⚖️ 균형</button>' +
        '<button class="tgl' + (t.exportOn ? ' on' : '') + '" data-act="tr-toggle" data-trtoggle="exportOn" data-tid="' + esc(t.id) + '" aria-pressed="' + (t.exportOn ? 'true' : 'false') + '" title="엑셀 출력에 포함">📤 내보내기</button>' +
        '<div class="tr-hw"><select data-trweight="headWeight" data-tid="' + esc(t.id) + '" aria-label="' + esc(t.name) + ' 인원 가중치">' +
            [1, 1.5, 2, 3].map(function (v) { return '<option value="' + v + '"' + (Number(t.headWeight) === v ? ' selected' : '') + '>👥 ' + v + '명</option>'; }).join('') +
          '</select></div>' +
        '<div class="tr-weight">' + wHtml + '</div>' +
        (t.builtin ? '<span></span>' : '<button class="tr-del" data-act="tr-del" data-tid="' + esc(t.id) + '" title="특성 빼기" aria-label="' + esc(t.name) + ' 특성 빼기">✕</button>') +
        '</div>';
    });
    $('#traitRows').innerHTML = html;
    // 원클릭 추가 특성
    var chips = PRESET_TRAITS.map(function (p) {
      var exists = S.settings.traits.some(function (t) { return t.name === p.name; });
      return '<button class="pchip' + (exists ? ' added' : '') + '" data-act="add-preset" data-name="' + esc(p.name) + '"' + (exists ? ' aria-disabled="true"' : '') + '>' + esc(p.icon) + ' ' + esc(p.name) + (exists ? ' ✓' : '') + '</button>';
    }).join('');
    $('#presetChips').innerHTML = chips;
  }
  function renderSettings() {
    var s = S.settings;
    $('#setGrade').value = String(s.grade);
    $('#setTargetGrade').value = String(s.targetGrade);
    $('#setClassCount').value = s.classCount;
    $('#setTargetClassCount').value = s.targetClassCount;
    renderClassNameInputs();
    renderTraitRows();
    updateApplySummary();
  }
  function applySettings() {
    var s = S.settings;
    s.grade = clamp(parseInt(s.grade, 10) || 1, 1, 6);
    s.targetGrade = clamp(parseInt(s.targetGrade, 10) || 1, 1, 6);
    s.classCount = clamp(parseInt(s.classCount, 10) || 1, 1, 15);
    s.targetClassCount = clamp(parseInt(s.targetClassCount, 10) || 2, 2, 15);
    while (s.classNames.length < s.targetClassCount) s.classNames.push((s.classNames.length + 1) + '반');
    s.classNames.length = s.targetClassCount;
    s.classNames = s.classNames.map(function (n, i) { return (String(n || '').trim() || ((i + 1) + '반')).slice(0, 12); });
    if (S.placement) {
      var maxIdx = -1;
      Object.keys(S.placement.byId).forEach(function (k) { maxIdx = Math.max(maxIdx, S.placement.byId[k]); });
      var prevK = S.applied && S.applied.targetClassCount ? S.applied.targetClassCount : null;
      if (maxIdx >= s.targetClassCount || (prevK !== null && prevK !== s.targetClassCount)) {
        S.placement = null; S.candidates = null; S.chosenCandidate = -1;
        S.undoStack = [];
        S.applied = {
          grade: s.grade, targetGrade: s.targetGrade, classCount: s.classCount, targetClassCount: s.targetClassCount,
          classNames: s.classNames.slice(), sig: settingsSig(), appliedAt: Date.now()
        };
        saveNow(); renderSettings(); updateTabBadges();
        toast('반 수가 바뀌어 지금까지 나눈 결과를 비웠어요 — 설정을 적용했어요', 'ok');
        return;
      }
    }
    S.applied = {
      grade: s.grade, targetGrade: s.targetGrade, classCount: s.classCount, targetClassCount: s.targetClassCount,
      classNames: s.classNames.slice(), sig: settingsSig(), appliedAt: Date.now()
    };
    saveNow();
    renderSettings();
    updateTabBadges();
    toast('설정을 적용했어요 — ' + recipeSummaryText(), 'ok');
  }

  /* ─────────── ③ 나누기 — 규칙 ─────────── */
  var pairSelA = '', pairSelB = '';

  function studentOptionsHtml(sel) {
    var list = S.students.slice().sort(byNumCmp);
    var html = '<option value="">— 학생 고르기 —</option>';
    var groups = {};
    list.forEach(function (s) { var k = String(s.fromClass); (groups[k] = groups[k] || []).push(s); });
    Object.keys(groups).sort(function (a, b) { return (Number(a) || 0) - (Number(b) || 0); }).forEach(function (k) {
      html += '<optgroup label="' + esc(k) + '반">';
      groups[k].forEach(function (s) {
        html += '<option value="' + esc(s.id) + '"' + (sel === s.id ? ' selected' : '') + '>' + esc((s.num !== '' ? s.num + ' ' : '') + (s.name || '(이름 없음)')) + '</option>';
      });
      html += '</optgroup>';
    });
    return html;
  }
  function renderPairSelects() {
    if (pairSelA && !byId(pairSelA)) pairSelA = '';
    if (pairSelB && !byId(pairSelB)) pairSelB = '';
    $('#pairA').innerHTML = studentOptionsHtml(pairSelA);
    $('#pairB').innerHTML = studentOptionsHtml(pairSelB);
    $('#pairA').value = pairSelA; $('#pairB').value = pairSelB;
    renderPairPreviews();
  }
  function renderPairPreviews() {
    [['#pairPrevA', pairSelA], ['#pairPrevB', pairSelB]].forEach(function (pair) {
      var el = $(pair[0]); var s = pair[1] ? byId(pair[1]) : null;
      if (!s) { el.innerHTML = '<span class="hint">학생을 골라 주세요</span>'; return; }
      el.innerHTML = thumbHtml(s.id) + ' <span>' + esc(studentLabel(s)) + '</span>';
    });
  }
  function samePair(r, a, b) { return (r.a === a && r.b === b) || (r.a === b && r.b === a); }

  function ruleWarningsHtml() {
    var warns = [];
    // 없는 학생
    var ids = {}; S.students.forEach(function (s) { ids[s.id] = true; });
    var dangling = S.rules.filter(function (r) { return !ids[r.a] || !ids[r.b]; });
    if (dangling.length) warns.push({ bad: true, text: '없는 학생과 묶인 규칙 ' + dangling.length + '건이 있어요. 규칙을 지우거나 학생을 다시 넣어 주세요.' });
    // 같은 쌍에 떼어놓기+붙이기
    var on = onRules();
    var conflicts = [];
    on.filter(function (r) { return r.type === 'separate'; }).forEach(function (r) {
      on.forEach(function (r2) { if (r2.type === 'pair' && samePair(r, r2.a, r2.b)) conflicts.push(r); });
    });
    if (conflicts.length) {
      warns.push({ bad: true, text: '⚠️ 같은 학생 사이에 ‘떼어 놓기’와 ‘붙이기’가 함께 걸려 있어요: ' + conflicts.map(function (r) { return esc(studentLabel(byId(r.a))) + ' ↔ ' + esc(studentLabel(byId(r.b))); }).join(', ') });
    }
    // 붙이기 사슬 안에 떼어놓기
    var parent = {};
    on.filter(function (r) { return r.type === 'pair'; }).forEach(function (r) {
      function find(x) { while (parent[x] && parent[x] !== x) { parent[x] = parent[parent[x]]; x = parent[x]; } return x; }
      if (!parent[r.a]) parent[r.a] = r.a; if (!parent[r.b]) parent[r.b] = r.b;
      var ra = find(r.a), rb = find(r.b); if (ra !== rb) parent[rb] = ra;
    });
    function find2(x) { while (parent[x] && parent[x] !== x) { parent[x] = parent[parent[x]]; x = parent[x]; } return x; }
    var chainConf = [];
    on.filter(function (r) { return r.type === 'separate'; }).forEach(function (r) {
      if (parent[r.a] && parent[r.b] && find2(r.a) === find2(r.b)) chainConf.push(r);
    });
    if (chainConf.length && !conflicts.length) {
      warns.push({ bad: true, text: '⚠️ 붙이기로 이어진 학생들 안에 떼어 놓기 규칙이 있어 함께 놓을 수 없어요: ' + chainConf.map(function (r) { return esc(studentLabel(byId(r.a))) + ' ↔ ' + esc(studentLabel(byId(r.b))); }).join(', ') });
    }
    // 전출 예정 학생과 묶인 규칙
    var transferRule = on.filter(function (r) { var a = byId(r.a), b = byId(r.b); return (a && a.transfer) || (b && b.transfer); });
    if (transferRule.length) warns.push({ bad: false, text: '전출 예정 학생과 묶인 규칙 ' + transferRule.length + '건은 편성에서 빠져요.' });
    return warns.map(function (w) { return '<div class="rule-warn' + (w.bad ? ' bad' : '') + '">' + w.text + '</div>'; }).join('');
  }

  function renderRules() {
    var on = onRules();
    var sepOn = on.filter(function (r) { return r.type === 'separate'; }).length;
    var pairOn = on.filter(function (r) { return r.type === 'pair'; }).length;
    var offCount = S.rules.filter(function (r) { return !r.on; }).length;
    $('#ruleSummary').textContent = '떼어 놓기 ' + sepOn + '건 · 붙이기 ' + pairOn + '건' + (offCount ? ' (끈 것 ' + offCount + '건)' : '');
    var sepAllOff = S.rules.some(function (r) { return r.type === 'separate' && !r.on; });
    $('#sepAllOnBtn').disabled = !sepAllOff;
    $('#ruleWarnings').innerHTML = ruleWarningsHtml();
    var list = $('#ruleList');
    if (!S.students.length) { list.innerHTML = '<div class="rule-empty">먼저 ① 학생 모으기에서 학생을 모아 주세요.</div>'; return; }
    if (!S.rules.length) { list.innerHTML = '<div class="rule-empty">아직 걸어 둔 규칙이 없어요. 위에서 두 학생을 골라 ‘떼어 놓기’나 ‘붙이기’를 눌러 보세요.</div>'; return; }
    list.innerHTML = S.rules.map(function (r) {
      var a = byId(r.a), b = byId(r.b);
      return '<div class="rule-row ' + (r.type === 'separate' ? 'sep' : 'pair') + (r.on ? '' : ' off') + '" data-rule="' + esc(r.id) + '">' +
        '<label class="sw" title="규칙 켜기/끄기"><input type="checkbox" data-rule-toggle="' + esc(r.id) + '"' + (r.on ? ' checked' : '') + '><span class="swbox"></span></label>' +
        '<span class="rule-type">' + (r.type === 'separate' ? '↔ 떼어 놓기' : '＋ 붙이기') + '</span>' +
        thumbHtml(r.a) + '<span class="rname">' + esc(studentLabel(a)) + '</span>' +
        '<span class="rlink">' + (r.type === 'separate' ? '↔' : '＋') + '</span>' +
        thumbHtml(r.b) + '<span class="rname">' + esc(studentLabel(b)) + '</span>' +
        '<button class="del-btn" data-act="rule-del" data-rule="' + esc(r.id) + '" title="규칙 지우기" aria-label="규칙 지우기">✕</button>' +
        '</div>';
    }).join('');
  }
  function addRule(type) {
    var a = pairSelA, b = pairSelB;
    if (!a || !b) { toast('학생 A와 B를 모두 골라 주세요', 'err'); return; }
    if (a === b) { toast('서로 다른 두 학생을 골라 주세요', 'err'); return; }
    if (S.rules.some(function (r) { return r.type === type && samePair(r, a, b); })) {
      toast(type === 'separate' ? '이미 떼어 놓기 규칙이 있어요' : '이미 붙이기 규칙이 있어요', 'err'); return;
    }
    if (S.rules.some(function (r) { return r.type !== type && samePair(r, a, b) && r.on; })) {
      toast((type === 'separate' ? '이미 붙이기' : '이미 떼어 놓기') + ' 규칙이 걸려 있어요. 먼저 기존 규칙을 지우거나 꺼 주세요.', 'err'); return;
    }
    S.rules.push({ id: uid('r'), type: type, a: a, b: b, on: true });
    saveNow(); renderRules(); renderBoard();
    toast(type === 'separate' ? '↔ 떼어 놓기 규칙을 걸었어요' : '＋ 붙이기 규칙을 걸었어요', 'ok');
  }
  function renderMethodRadios() {
    $('#methodBalanced').checked = S.ui.method !== 'snake';
    $('#methodSnake').checked = S.ui.method === 'snake';
  }

  /* ─────────── ③ 나누기 — 통계 ─────────── */
  function computeStats(byIdMap) {
    var K = S.settings.targetClassCount;
    var names = classNames();
    var active = activeStudents();
    var traits = S.settings.traits.filter(function (t) { return t.active; });
    var rankOn = isRankMode();
    var strMap = rankOn ? rankStrengthMap(active) : null;
    var cls = [];
    for (var i = 0; i < K; i++) cls.push({ idx: i, name: names[i], students: [], count: 0, male: 0, female: 0, unknown: 0, burden: 0, traitCounts: {}, rankM: 0, rankF: 0, strM: 0, strF: 0 });
    var unplaced = [], placedIds = {};
    active.forEach(function (s) {
      var ci = byIdMap ? byIdMap[s.id] : undefined;
      if (ci === undefined || ci === null || ci < 0 || ci >= K) { unplaced.push(s); return; }
      var c = cls[ci]; c.students.push(s); c.count++; placedIds[s.id] = ci;
      if (s.gender === '남') c.male++; else if (s.gender === '여') c.female++; else c.unknown++;
      c.burden += studentBurden(s);
      if (strMap && hasScoreVal(s)) {
        if (s.gender === '남') { c.rankM += Number(s.score); c.strM += (strMap[s.id] || 0); }
        else if (s.gender === '여') { c.rankF += Number(s.score); c.strF += (strMap[s.id] || 0); }
      }
      traits.forEach(function (t) { if (s.traits && s.traits[t.id]) c.traitCounts[t.id] = (c.traitCounts[t.id] || 0) + 1; });
    });
    cls.forEach(function (c) { c.burden = round1(c.burden); c.strM = Math.round(c.strM * 100) / 100; c.strF = Math.round(c.strF * 100) / 100; });
    function diff(arr) { if (!arr.length) return 0; return round1(Math.max.apply(null, arr) - Math.min.apply(null, arr)); }
    function diff2(arr) { if (!arr.length) return 0; return Math.round((Math.max.apply(null, arr) - Math.min.apply(null, arr)) * 100) / 100; }
    var diffs = {
      count: diff(cls.map(function (c) { return c.count; })),
      male: diff(cls.map(function (c) { return c.male; })),
      female: diff(cls.map(function (c) { return c.female; })),
      burden: diff(cls.map(function (c) { return c.burden; }))
    };
    var rankDiffs = { m: null, f: null };
    if (rankOn) {
      if (active.some(function (s) { return s.gender === '남' && hasScoreVal(s); })) rankDiffs.m = diff2(cls.map(function (c) { return c.strM; }));
      if (active.some(function (s) { return s.gender === '여' && hasScoreVal(s); })) rankDiffs.f = diff2(cls.map(function (c) { return c.strF; }));
    }
    // v11: 출신 반별 인원 균형 — 출신 반마다 ‘가장 많이 간 새 반 − 가장 적게 간 새 반’ 중 가장 큰 값(차)
    var fromMaxDiff = null;
    var fcSet = {};
    active.forEach(function (s) { fcSet[String(s.fromClass)] = true; });
    var fcKeys = Object.keys(fcSet);
    if (fcKeys.length > 1) {
      var fcCounts = {};
      fcKeys.forEach(function (k) { fcCounts[k] = new Array(K).fill(0); });
      active.forEach(function (s) {
        var ci = byIdMap ? byIdMap[s.id] : undefined;
        if (ci === undefined || ci === null || ci < 0 || ci >= K) return;
        fcCounts[String(s.fromClass)][ci]++;
      });
      var worstFc = 0;
      fcKeys.forEach(function (k) {
        var arr = fcCounts[k], d = Math.max.apply(null, arr) - Math.min.apply(null, arr);
        if (d > worstFc) worstFc = d;
      });
      fromMaxDiff = worstFc;
    }
    // v11: 성을 뺀 이름(동명이인)이 같은 반에 있는지 — 있으면 경고 배너로 알린다.
    var nameClashes = [];
    cls.forEach(function (c) {
      var byG = {}, order = [];
      c.students.forEach(function (s) {
        var gv = givenNameOf(s.name); if (!gv) return;
        if (!byG[gv]) { byG[gv] = []; order.push(gv); }
        byG[gv].push(s);
      });
      order.forEach(function (gv) {
        if (byG[gv].length > 1) nameClashes.push({ cls: c.idx, name: gv, students: byG[gv].map(function (s) { return s.id; }) });
      });
    });
    var activeIds = {}; active.forEach(function (s) { activeIds[s.id] = true; });
    var rules = onRules().filter(function (r) { return activeIds[r.a] && activeIds[r.b]; });
    var violations = [];
    rules.forEach(function (r) {
      var a = byId(r.a), b = byId(r.b);
      var ca = placedIds[r.a], cb = placedIds[r.b];
      var aPl = ca !== undefined, bPl = cb !== undefined;
      if (!aPl || !bPl) { violations.push({ rule: r, type: 'unplaced', text: studentLabel(a) + ' ' + (r.type === 'separate' ? '↔' : '＋') + ' ' + studentLabel(b) + ' — 아직 배정되지 않았어요' }); return; }
      if (r.type === 'separate' && ca === cb) violations.push({ rule: r, type: 'separate', text: studentLabel(a) + ' ↔ ' + studentLabel(b) + ' — 둘 다 ' + names[ca] + ' (떼어 놓기)' });
      if (r.type === 'pair' && ca !== cb) violations.push({ rule: r, type: 'pair', text: studentLabel(a) + ' ＋ ' + studentLabel(b) + ' — ' + names[ca] + ' / ' + names[cb] + ' (붙이기)' });
    });
    var totals = { count: active.length - unplaced.length, male: 0, female: 0, burden: 0 };
    cls.forEach(function (c) { totals.male += c.male; totals.female += c.female; totals.burden += c.burden; });
    totals.burden = round1(totals.burden);
    return { K: K, names: names, cls: cls, diffs: diffs, rankOn: rankOn, rankDiffs: rankDiffs, hasRank: (rankDiffs.m !== null || rankDiffs.f !== null), fromMaxDiff: fromMaxDiff, nameClashes: nameClashes, violations: violations, unplaced: unplaced, rules: rules, traits: traits, totals: totals, ok: violations.length === 0 };
  }
  function ruleResultRows(stats) {
    var rows = [];
    (stats.rules || []).forEach(function (r) {
      var a = byId(r.a), b = byId(r.b); if (!a || !b) return;
      var ca = S.placement && S.placement.byId ? S.placement.byId[r.a] : undefined;
      var cb = S.placement && S.placement.byId ? S.placement.byId[r.b] : undefined;
      var res;
      if (ca === undefined || cb === undefined) res = '미배정';
      else if (r.type === 'separate') res = (ca === cb) ? ('❌ 위반 — 둘 다 ' + stats.names[ca]) : ('✅ 지킴 — ' + stats.names[ca] + ' / ' + stats.names[cb]);
      else res = (ca === cb) ? ('✅ 지킴 — ' + stats.names[ca]) : ('❌ 위반 — ' + stats.names[ca] + ' / ' + stats.names[cb]);
      rows.push({ type: r.type === 'separate' ? '떼어 놓기' : '붙이기', a: studentLabel(a), b: studentLabel(b), result: res });
    });
    return rows;
  }

  /* ─────────── ③ 나누기 — 알고리즘 ─────────── */
  // v11: 출신 반(올해 반)별 인원 균형 가중치 — 새 반마다 출신 반 아이들이 최대 1명 차로 흩어지게.
  // (우선순위: 규칙 위반 > 동명이인 같은 반 충돌 > 반 총 인원 > ⭐ 학습우수&유니콘 > 출신 반 > 남·여·등수·부담·다른 특성)
  var FROM_VAR_W = 500, FROM_RANGE_W = 1500;
  // v12: 출신 반 × 성별 균형 가중치 — 한 출신 반의 남학생·여학생이 각각 새 반마다 최대 1명 차로 흩어지게.
  // ('여 1·남 3' 같은 쏠림 방지. 범위 페널티(600)는 등수(300)보다 위에 두어 1명 차를 지키고,
  //  분산(150)은 등수 균형을 해치지 않도록 등수(300)보다 아래에 둔다.)
  var FROM_GENDER_VAR_W = 150, FROM_GENDER_RANGE_W = 600;
  // v13: 📉 학습부진(t_learn_lo) 전용 균형 가중치 — 인원 수(명수)가 반끼리 최대 1명 차,
  // 단계 무게 합(1단계 1 · 2단계 2)도 고르게 흩어지도록 따로 센다.
  // (σ: 범위 페널티를 출신 반 총인원(1500) 아래·⭐(2000) 아래로 두어 기존 균형을 해치지 않게 하고,
  //  분산(800·250)은 등수(300)·출신 반×성별(150)보다 위에 둔다.)
  var LO_VAR_W = 800, LO_RANGE_W = 1600, LO_W_VAR_W = 250;
  // v11: 성을 뺀 이름(동명이인) 같은 반 충돌 가중치 — 규칙은 1e12로 더 높고, 반 인원(100000)보다 훨씬 높다.
  // 여러 명이 같은 이름일 때는 한 반에 ceil(이름 인원 ÷ 반 수)명까지만 허용하고, 그 위로 몰릴수록 크게 올라간다.
  var SAME_NAME_W = 1e8, SAME_NAME_VAR_W = 200;
  function buildProblem() {
    var active = activeStudents();
    var K = S.settings.targetClassCount;
    var traitsBal = S.settings.traits.filter(function (t) { return t.active && t.balance; });
    var rankOn = isRankMode();
    var strMap = rankOn ? rankStrengthMap(active) : null;
    var activeIds = {}; active.forEach(function (s) { activeIds[s.id] = true; });
    var rules = onRules().filter(function (r) { return activeIds[r.a] && activeIds[r.b]; });
    var parent = {};
    active.forEach(function (s) { parent[s.id] = s.id; });
    function find(x) { while (parent[x] !== x) { parent[x] = parent[parent[x]]; x = parent[x]; } return x; }
    function union(a, b) { var ra = find(a), rb = find(b); if (ra !== rb) parent[rb] = ra; }
    rules.forEach(function (r) { if (r.type === 'pair') union(r.a, r.b); });
    var groups = {};
    active.forEach(function (s) { var rt = find(s.id); (groups[rt] = groups[rt] || []).push(s); });
    // ⭐ 학습우수&유니콘(t_learn_hi)은 인원(명수) 기준으로 반끼리 최대 1명 차가 되도록 따로 센다.
    // (무게 설정을 바꿔도 균형은 사람 수로 맞춰요.)
    var hiIdx = -1, loIdx = -1;
    for (var hi2 = 0; hi2 < traitsBal.length; hi2++) {
      if (traitsBal[hi2].id === 't_learn_hi') hiIdx = hi2;
      if (traitsBal[hi2].id === 't_learn_lo') loIdx = hi2;
    }
    var atoms = Object.keys(groups).map(function (rt, idx) {
      var members = groups[rt];
      var traitW = traitsBal.map(function (t) {
        return members.reduce(function (sum, s) { return sum + ((s.traits && s.traits[t.id]) ? traitWeightOf(t, s.traits[t.id]) : 0); }, 0);
      });
      return {
        idx: idx, members: members, count: members.length,
        male: members.filter(function (s) { return s.gender === '남'; }).length,
        female: members.filter(function (s) { return s.gender === '여'; }).length,
        strM: strMap ? members.reduce(function (sum, s) { return sum + ((s.gender === '남') ? (strMap[s.id] || 0) : 0); }, 0) : 0,
        strF: strMap ? members.reduce(function (sum, s) { return sum + ((s.gender === '여') ? (strMap[s.id] || 0) : 0); }, 0) : 0,
        traitW: traitW,
        hi: members.reduce(function (sum, s) { return sum + ((s.traits && s.traits.t_learn_hi) ? 1 : 0); }, 0),
        // v13: 📉 학습부진 — 인원 수와 단계 무게 합(1단계 1 · 2단계 2)을 따로 센다.
        lo: members.reduce(function (sum, s) { return sum + ((s.traits && s.traits.t_learn_lo) ? 1 : 0); }, 0),
        loW: loIdx >= 0 ? traitW[loIdx] : 0,
        burden: members.reduce(function (sum, s) { return sum + studentBurden(s); }, 0)
      };
    });
    // v11: 출신 반(올해 반)별 인원 균형 — 학생 묶음(붙이기 포함)마다 출신 반별 인원 수를 집계한다.
    var fcIndex = {}, fcKeys = [];
    atoms.forEach(function (a) {
      a.members.forEach(function (s) {
        var fk = String(s.fromClass);
        if (fcIndex[fk] === undefined) { fcIndex[fk] = fcKeys.length; fcKeys.push(fk); }
      });
    });
    var fromF = fcKeys.length;
    atoms.forEach(function (a) {
      var farr = new Array(fromF).fill(0), fmarr = new Array(fromF).fill(0), ffarr = new Array(fromF).fill(0);
      a.members.forEach(function (s) {
        var fi0 = fcIndex[String(s.fromClass)];
        farr[fi0]++;
        if (s.gender === '남') fmarr[fi0]++; else if (s.gender === '여') ffarr[fi0]++;
      });
      a.from = farr; a.fromM = fmarr; a.fromF = ffarr;
    });
    // 출신 반이 1개뿐이면 반 총 인원 균형과 같으므로 따로 계산하지 않는다.
    var useFrom = fromF > 1;
    // v11: 성을 뺀 이름(동명이인) 자동 분리 — 같은 이름이 2명 이상일 때 그 이름을 새 반끼리 나눠 놓는다.
    var nameIdx = {}, nameKeys = [], nameTotals = [];
    active.forEach(function (s) {
      var gv = givenNameOf(s.name);
      if (!gv) return;
      if (nameIdx[gv] === undefined) { nameIdx[gv] = nameKeys.length; nameKeys.push(gv); nameTotals.push(0); }
      nameTotals[nameIdx[gv]]++;
    });
    var nameRemap = {}, nameGroups = [];
    for (var ng0 = 0; ng0 < nameKeys.length; ng0++) {
      if (nameTotals[ng0] < 2) continue;
      nameRemap[ng0] = nameGroups.length;
      nameGroups.push({ key: nameKeys[ng0], total: nameTotals[ng0], cap: Math.ceil(nameTotals[ng0] / K) });
    }
    var nameG = nameGroups.length, useName = nameG > 0;
    var nameGroupOf = {};
    if (useName) active.forEach(function (s) {
      var gv = givenNameOf(s.name); if (!gv) return;
      var gi = nameIdx[gv];
      if (nameRemap[gi] !== undefined) nameGroupOf[s.id] = nameRemap[gi];
    });
    atoms.forEach(function (a) {
      if (!useName) return;
      var narr = new Array(nameG).fill(0);
      a.members.forEach(function (s) { if (nameGroupOf[s.id] !== undefined) narr[nameGroupOf[s.id]]++; });
      a.gn = narr;
    });
    var idToAtom = {};
    atoms.forEach(function (a) { a.members.forEach(function (s) { idToAtom[s.id] = a.idx; }); });
    var sepEdges = [], seen = {}, hardConflicts = 0;
    rules.forEach(function (r) {
      if (r.type !== 'separate') return;
      var ia = idToAtom[r.a], ib = idToAtom[r.b];
      if (ia === undefined || ib === undefined) return;
      if (ia === ib) { hardConflicts++; return; }
      var key = ia < ib ? ia + '-' + ib : ib + '-' + ia;
      if (seen[key]) return; seen[key] = true; sepEdges.push([ia, ib]);
    });
    // 등수 모드에서만 남학생·여학생의 등수 강도 합을 반별로 고르게 맞춰요 (점수 모드는 기존 그대로).
    var useRank = !!(rankOn && strMap && active.some(function (s) { return hasScoreVal(s) && (s.gender === '남' || s.gender === '여'); }));
    // v11: 출신 반 균형 항이 들어오면 등수 가중치를 300으로 올려 등수 균형도 함께 지켜지게 한다.
    // (출신 반이 1개뿐이면 예전 그대로 70 — 기존 동작 보존)
    var rankW = useFrom ? 300 : 70;
    return { active: active, atoms: atoms, idToAtom: idToAtom, sepEdges: sepEdges, hardConflicts: hardConflicts, K: K, traitsBal: traitsBal, rules: rules, useRank: useRank, rankW: rankW, hiIdx: hiIdx, hiOn: hiIdx >= 0, loIdx: loIdx, loOn: loIdx >= 0, loTrait: loIdx >= 0 ? traitsBal[loIdx] : null, fromF: fromF, fcIndex: fcIndex, useFrom: useFrom, nameG: nameG, nameGroups: nameGroups, nameGroupOf: nameGroupOf, useName: useName };
  }
  function evalProblemCost(assign, prob) {
    var K = prob.K, nA = prob.atoms.length, T = prob.traitsBal.length;
    var count = new Array(K).fill(0), male = new Array(K).fill(0), female = new Array(K).fill(0), burden = new Array(K).fill(0);
    var sm = prob.useRank ? new Array(K).fill(0) : null, sf = prob.useRank ? new Array(K).fill(0) : null;
    var tw = []; for (var t = 0; t < T; t++) tw.push(new Array(K).fill(0));
    var hiArr = prob.hiOn ? new Array(K).fill(0) : null;
    var loArr = prob.loOn ? new Array(K).fill(0) : null, loWArr = prob.loOn ? new Array(K).fill(0) : null;
    var fromArr = null, fromMArr = null, fromFArr = null;
    if (prob.useFrom) {
      fromArr = []; fromMArr = []; fromFArr = [];
      for (var f0 = 0; f0 < prob.fromF; f0++) { fromArr.push(new Array(K).fill(0)); fromMArr.push(new Array(K).fill(0)); fromFArr.push(new Array(K).fill(0)); }
    }
    var gnArr = null;
    if (prob.useName) { gnArr = []; for (var n0 = 0; n0 < prob.nameG; n0++) gnArr.push(new Array(K).fill(0)); }
    for (var i = 0; i < nA; i++) {
      var a = prob.atoms[i], c = assign[i];
      count[c] += a.count; male[c] += a.male; female[c] += a.female; burden[c] += a.burden;
      if (prob.useRank) { sm[c] += a.strM; sf[c] += a.strF; }
      for (var tt = 0; tt < T; tt++) tw[tt][c] += a.traitW[tt];
      if (hiArr) hiArr[c] += a.hi;
      if (loArr) { loArr[c] += a.lo; loWArr[c] += a.loW; }
      if (fromArr) { for (var f1 = 0; f1 < prob.fromF; f1++) { fromArr[f1][c] += a.from[f1]; fromMArr[f1][c] += a.fromM[f1]; fromFArr[f1][c] += a.fromF[f1]; } }
      if (gnArr) { for (var n1 = 0; n1 < prob.nameG; n1++) if (a.gn[n1]) gnArr[n1][c] += a.gn[n1]; }
    }
    var viol = prob.hardConflicts;
    for (var e = 0; e < prob.sepEdges.length; e++) { if (assign[prob.sepEdges[e][0]] === assign[prob.sepEdges[e][1]]) viol++; }
    function variance(arr) {
      var n = arr.length, m = 0, s = 0;
      for (var j = 0; j < n; j++) m += arr[j]; m /= n;
      for (var j2 = 0; j2 < n; j2++) { var d = arr[j2] - m; s += d * d; }
      return s;
    }
    // 비용 우선순위(높을수록 먼저): 규칙 위반 > 동명이인 같은 반 충돌 > 반 인원(명수) > ⭐ 학습우수&유니콘 인원 균형 > 출신 반별 인원 균형 > 남·여·등수·부담·다른 특성.
    // 학생 수가 150명·10반이어도 아래 간격이 유지되도록 배율을 크게 둔다. (부담 계산식 studentBurden 은 그대로)
    var cost = viol * 1e12;
    if (gnArr) {
      for (var n2 = 0; n2 < prob.nameG; n2++) {
        var ga = gnArr[n2], gcap = prob.nameGroups[n2].cap, gex = 0;
        for (var n3 = 0; n3 < K; n3++) if (ga[n3] > gcap) gex += ga[n3] - gcap;
        cost += SAME_NAME_W * gex + SAME_NAME_VAR_W * variance(ga);
      }
    }
    cost += 100000 * variance(count) + 8 * variance(male) + 8 * variance(female) + 2.5 * variance(burden);
    for (var t2 = 0; t2 < T; t2++) if (t2 !== prob.hiIdx && t2 !== prob.loIdx) cost += 3 * variance(tw[t2]);
    if (hiArr) {
      var hiMax = Math.max.apply(null, hiArr), hiMin = Math.min.apply(null, hiArr);
      cost += 1000 * variance(hiArr) + 2000 * Math.max(0, hiMax - hiMin - 1);
    }
    // v13: 📉 학습부진 인원 수 최대 1명 차 + 단계 무게 합(1·2단계) 분산 최소화.
    if (loArr) {
      var loMax = Math.max.apply(null, loArr), loMin = Math.min.apply(null, loArr);
      cost += LO_VAR_W * variance(loArr) + LO_RANGE_W * Math.max(0, loMax - loMin - 1) + LO_W_VAR_W * variance(loWArr);
    }
    if (fromArr) {
      for (var f2 = 0; f2 < prob.fromF; f2++) {
        var fa = fromArr[f2], faMax = Math.max.apply(null, fa), faMin = Math.min.apply(null, fa);
        cost += FROM_VAR_W * variance(fa) + FROM_RANGE_W * Math.max(0, faMax - faMin - 1);
        // v12: 출신 반 × 성별 — 그 출신 반 남학생·여학생이 각각 새 반마다 최대 1명 차.
        var fmA = fromMArr[f2], fmMax = Math.max.apply(null, fmA), fmMin = Math.min.apply(null, fmA);
        cost += FROM_GENDER_VAR_W * variance(fmA) + FROM_GENDER_RANGE_W * Math.max(0, fmMax - fmMin - 1);
        var ffA = fromFArr[f2], ffMax = Math.max.apply(null, ffA), ffMin = Math.min.apply(null, ffA);
        cost += FROM_GENDER_VAR_W * variance(ffA) + FROM_GENDER_RANGE_W * Math.max(0, ffMax - ffMin - 1);
      }
    }
    if (prob.useRank) cost += prob.rankW * (variance(sm) + variance(sf));
    return cost;
  }
  function optimizeBalanced(prob, seed) {
    var atoms = prob.atoms, n = atoms.length, K = prob.K;
    if (!n) return {};
    var rng = mulberry32(seed);
    function sameFromArr(a, b) {
      for (var q = 0; q < a.length; q++) if (a[q] !== b[q]) return false;
      return true;
    }
    // v13: 학습부진 구성(인원·단계 무게)을 그대로 두는 맞바꾸기인지 — 이짜리끼리(둘 다 비학습부진 또는 같은 무게의 학습부진)
    function sameLoSig(a, b) {
      if (!!a.lo !== !!b.lo) return false;
      if (a.lo && (a.lo !== b.lo || a.loW !== b.loW)) return false;
      return true;
    }
    var restarts = n <= 80 ? 16 : 6;
    var iters = n <= 60 ? 2200 : (n <= 120 ? 1400 : (n <= 180 ? 2000 : 3200));
    var patience = n <= 60 ? 800 : (n <= 180 ? 1400 : 2400);
    var bestAssign = null, bestCost = Infinity;
    for (var r = 0; r < restarts; r++) {
      var order = atoms.map(function (_, i) { return i; });
      shuffle(order, rng);
      order.sort(function (a, b) { return atoms[b].count - atoms[a].count; });
      var assign = new Array(n).fill(0), load = new Array(K).fill(0);
      for (var oi = 0; oi < order.length; oi++) {
        var ai = order[oi], minLoad = Infinity, cands = [];
        for (var c = 0; c < K; c++) {
          if (load[c] < minLoad - 1e-9) { minLoad = load[c]; cands = [c]; }
          else if (Math.abs(load[c] - minLoad) < 1e-9) cands.push(c);
        }
        var pick = cands[Math.floor(rng() * cands.length)];
        assign[ai] = pick; load[pick] += atoms[ai].count;
      }
      var cur = evalProblemCost(assign, prob);
      var sinceImp = 0;
      for (var it = 0; it < iters && sinceImp < patience; it++) {
        var cand;
        if (prob.loOn && rng() < 0.18) {
          // v13: 📉 학습부진 표적 맞바꾸기 — 인원(또는 단계 무게)이 가장 많은 반(많)과 가장 적은 반(적)을 골라,
          // '많'의 학습부진 학생과 '적'의 학습부진 아닌 학생을 맞바꿔 학습부진을 고르게 흩는다.
          var lcC = new Array(K).fill(0), lcW = new Array(K).fill(0), li;
          for (li = 0; li < n; li++) { if (atoms[li].lo) { lcC[assign[li]] += atoms[li].lo; lcW[assign[li]] += atoms[li].loW; } }
          var modeW = rng() < 0.45, lArr = modeW ? lcW : lcC;
          var lMax = 0, lMin = 0;
          for (var lc2 = 1; lc2 < K; lc2++) {
            if (lArr[lc2] > lArr[lMax]) lMax = lc2;
            if (lArr[lc2] < lArr[lMin]) lMin = lc2;
          }
          if (lMax === lMin) continue;
          var lxs = [], lys = [];
          for (li = 0; li < n; li++) {
            if (assign[li] === lMax && atoms[li].lo) lxs.push(li);
            else if (assign[li] === lMin && (modeW || !atoms[li].lo)) lys.push(li);
          }
          if (!lxs.length || !lys.length) continue;
          var lxp = lxs[Math.floor(rng() * lxs.length)], lyp = lys[Math.floor(rng() * lys.length)];
          cand = assign.slice(); var lsw = cand[lxp]; cand[lxp] = cand[lyp]; cand[lyp] = lsw;
        } else if (prob.useFrom && rng() < 0.3) {
          // v12: 출신 반 × 성별 균형을 노린 맞바꾸기 — 한 출신 반·성별이 가장 많이 간 반(많)과
          // 가장 적게 간 반(적)을 골라, ‘많’의 그 학생과 ‘적’에서 ‘많’의 분포도 좋아지는 학생을 맞바꾼다.
          // (절반은 성별 지정, 절반은 기존처럼 출신 반 총인원 기준)
          var F = prob.fromF, fcC = [], fcM = [], fcF = [], fi;
          for (fi = 0; fi < F; fi++) { fcC.push(new Array(K).fill(0)); fcM.push(new Array(K).fill(0)); fcF.push(new Array(K).fill(0)); }
          for (fi = 0; fi < n; fi++) {
            var af = atoms[fi].from, afm = atoms[fi].fromM, aff = atoms[fi].fromF, ac = assign[fi];
            for (var fk = 0; fk < F; fk++) {
              if (af[fk]) fcC[fk][ac] += af[fk];
              if (afm[fk]) fcM[fk][ac] += afm[fk];
              if (aff[fk]) fcF[fk][ac] += aff[fk];
            }
          }
          var fPick = Math.floor(rng() * F), cMax = 0, cMin = 0;
          var gSpec = rng() < 0.5 ? (rng() < 0.5 ? 1 : 2) : 0;   // 1=남, 2=여, 0=출신 반 총인원
          var pickArr = gSpec === 1 ? fcM : (gSpec === 2 ? fcF : fcC);
          for (var cc = 1; cc < K; cc++) {
            if (pickArr[fPick][cc] > pickArr[fPick][cMax]) cMax = cc;
            if (pickArr[fPick][cc] < pickArr[fPick][cMin]) cMin = cc;
          }
          if (pickArr[fPick][cMax] === pickArr[fPick][cMin]) {
            if (gSpec === 0) continue;
            gSpec = 0; cMax = 0; cMin = 0;
            for (var cc1 = 1; cc1 < K; cc1++) {
              if (fcC[fPick][cc1] > fcC[fPick][cMax]) cMax = cc1;
              if (fcC[fPick][cc1] < fcC[fPick][cMin]) cMin = cc1;
            }
            if (cMax === cMin) continue;
          }
          var xs = [];
          for (var xi = 0; xi < n; xi++) {
            if (assign[xi] !== cMax) continue;
            var xv = gSpec === 1 ? atoms[xi].fromM[fPick] : (gSpec === 2 ? atoms[xi].fromF[fPick] : atoms[xi].from[fPick]);
            if (xv > 0) xs.push(xi);
          }
          if (!xs.length) continue;
          var xPick = xs[Math.floor(rng() * xs.length)], bestY = -1, bestGain = -Infinity;
          for (var yi = 0; yi < n; yi++) {
            if (assign[yi] !== cMin) continue;
            var ay = atoms[yi].from, aym = atoms[yi].fromM, ayf = atoms[yi].fromF, gain = 0;
            for (var fk2 = 0; fk2 < F; fk2++) {
              if (ay[fk2]) gain += (fcC[fk2][cMin] - fcC[fk2][cMax]) * ay[fk2];
              if (aym[fk2]) gain += (fcM[fk2][cMin] - fcM[fk2][cMax]) * aym[fk2];
              if (ayf[fk2]) gain += (fcF[fk2][cMin] - fcF[fk2][cMax]) * ayf[fk2];
            }
            if (gain > bestGain) { bestGain = gain; bestY = yi; }
          }
          if (bestY < 0) continue;
          cand = assign.slice(); var tswap = cand[xPick]; cand[xPick] = cand[bestY]; cand[bestY] = tswap;
        } else if (prob.useRank && rng() < 0.2) {
          // v11: 등수 균형을 노린 맞바꾸기 — 등수 강도 합이 가장 높은 반(높)과 가장 낮은 반(낮)에서
          // 출신 구성이 같은 학생끼리 맞바꿔, 출신 반 균형은 그대로 두고 등수만 고친다.
          var useFem = rng() < 0.5;
          var sums = new Array(K).fill(0), kk;
          for (kk = 0; kk < n; kk++) sums[assign[kk]] += useFem ? atoms[kk].strF : atoms[kk].strM;
          var hiC = 0, loC = 0;
          for (kk = 1; kk < K; kk++) {
            if (sums[kk] > sums[hiC]) hiC = kk;
            if (sums[kk] < sums[loC]) loC = kk;
          }
          if (hiC === loC) continue;
          var rxs = [], rys = [];
          for (kk = 0; kk < n; kk++) {
            var rv = useFem ? atoms[kk].strF : atoms[kk].strM;
            if (!rv) continue;
            if (assign[kk] === hiC) rxs.push(kk);
            else if (assign[kk] === loC) rys.push(kk);
          }
          if (!rxs.length || !rys.length) continue;
          var rxp = rxs[Math.floor(rng() * rxs.length)], ryp = -1;
          var sameCand = [];
          for (kk = 0; kk < rys.length; kk++) if (sameFromArr(atoms[rxp].from, atoms[rys[kk]].from) || sameLoSig(atoms[rxp], atoms[rys[kk]])) sameCand.push(rys[kk]);
          if (sameCand.length) ryp = sameCand[Math.floor(rng() * sameCand.length)];
          else continue;
          cand = assign.slice(); var tswap2 = cand[rxp]; cand[rxp] = cand[ryp]; cand[ryp] = tswap2;
        } else if (rng() < 0.55) {
          var ai2 = Math.floor(rng() * n), from = assign[ai2];
          var to = Math.floor(rng() * K); if (to === from) to = (to + 1 + Math.floor(rng() * Math.max(1, K - 1))) % K;
          if (to === from) continue;
          cand = assign.slice(); cand[ai2] = to;
        } else {
          if (n < 2) break;
          var x = Math.floor(rng() * n), y = Math.floor(rng() * n); if (x === y) y = (y + 1) % n;
          if (assign[x] === assign[y]) continue;
          cand = assign.slice(); var tmp = cand[x]; cand[x] = cand[y]; cand[y] = tmp;
        }
        var nc = evalProblemCost(cand, prob);
        var temp = 6 * (1 - it / iters) + 0.05;
        var isImp = nc < cur - 1e-9;
        if (isImp || rng() < Math.exp(-(nc - cur) / temp)) {
          assign = cand; cur = nc;
          if (cur < bestCost - 1e-9) { bestCost = cur; bestAssign = assign.slice(); }
          if (isImp) sinceImp = 0; else sinceImp++;
        } else sinceImp++;
      }
      if (cur < bestCost - 1e-9) { bestCost = cur; bestAssign = assign.slice(); }
    }
    // v11: 마무리 다듬기 — 출신 구성이 같은 학생끼리 맞바꿔 출신 반 균형을 해치지 않고서
    // 등수·남·여·부담·다른 특성까지 더 고른다. (비용이 줄어드는 맞바꾸기만 반복)
    if (bestAssign) {
      var polishCost = evalProblemCost(bestAssign, prob), improved = true, passes = 0;
      var pairCap = n <= 80 ? 99999 : 6000;
      var tried = 0;
      while (improved && passes < 8 && tried < pairCap) {
        improved = false; passes++;
        for (var px = 0; px < n && tried < pairCap; px++) {
          for (var py = px + 1; py < n && tried < pairCap; py++) {
            if (bestAssign[px] === bestAssign[py]) continue;
            // v13: 학습부진 구성이 그대로거나(이짝끼리) 출신 구성이 같으면 맞바꿔 비용을 줄여 본다.
            if (!sameFromArr(atoms[px].from, atoms[py].from) && !sameLoSig(atoms[px], atoms[py])) continue;
            tried++;
            var c2 = bestAssign.slice(); var tt2 = c2[px]; c2[px] = c2[py]; c2[py] = tt2;
            var cc2 = evalProblemCost(c2, prob);
            if (cc2 < polishCost - 1e-9) { bestAssign = c2; polishCost = cc2; improved = true; }
          }
        }
      }
      // v13: 📉 학습부진 표적 다듬기 — 학습부진 인원(또는 단계 무게)이 가장 많은 반과 가장 적은 반에서
      // 맞바꿔 비용이 줄면 바로 반영한다.
      if (prob.loOn) {
        for (var lp = 0; lp < 400; lp++) {
          var pC = new Array(K).fill(0), pW = new Array(K).fill(0), qi;
          for (qi = 0; qi < n; qi++) if (atoms[qi].lo) { pC[bestAssign[qi]] += atoms[qi].lo; pW[bestAssign[qi]] += atoms[qi].loW; }
          var pModeW = lp % 2 === 1, pA = pModeW ? pW : pC, pMax = 0, pMin = 0;
          for (var qc = 1; qc < K; qc++) { if (pA[qc] > pA[pMax]) pMax = qc; if (pA[qc] < pA[pMin]) pMin = qc; }
          if (pA[pMax] <= pA[pMin]) break;
          var pXs = [], pYs = [];
          for (qi = 0; qi < n; qi++) {
            if (bestAssign[qi] === pMax && atoms[qi].lo) pXs.push(qi);
            else if (bestAssign[qi] === pMin && (pModeW || !atoms[qi].lo)) pYs.push(qi);
          }
          var pImproved = false;
          for (var xa = 0; xa < pXs.length && !pImproved; xa++) {
            for (var ya = 0; ya < pYs.length && !pImproved; ya++) {
              var c3 = bestAssign.slice(); var ts3 = c3[pXs[xa]]; c3[pXs[xa]] = c3[pYs[ya]]; c3[pYs[ya]] = ts3;
              var cc3 = evalProblemCost(c3, prob);
              if (cc3 < polishCost - 1e-9) { bestAssign = c3; polishCost = cc3; pImproved = true; }
            }
          }
          if (!pImproved) break;
        }
      }
    }
    var byIdMap = {};
    atoms.forEach(function (a, i) { a.members.forEach(function (s) { byIdMap[s.id] = bestAssign[i]; }); });
    return byIdMap;
  }

  function snakeDivide(prob, seed) {
    var rng = mulberry32(seed);
    var K = prob.K, active = prob.active, byIdMap = {};
    var groupsMap = {}, keyList = [];
    active.forEach(function (s) {
      var key = String(s.fromClass) + '|' + (s.gender || '');
      if (!groupsMap[key]) { groupsMap[key] = []; keyList.push(key); }
      groupsMap[key].push(s);
    });
    var gOrder = { '남': 0, '여': 1, '': 2 };
    keyList.sort(function (a, b) {
      var pa = a.split('|'), pb = b.split('|');
      var c1 = (Number(pa[0]) || 0) - (Number(pb[0]) || 0); if (c1) return c1;
      return (gOrder[pa[1]] != null ? gOrder[pa[1]] : 3) - (gOrder[pb[1]] != null ? gOrder[pb[1]] : 3);
    });
    var load = new Array(K).fill(0);
    function pickOrder(forward) {
      var arr = [];
      for (var c = 0; c < K; c++) arr.push(c);
      if (!forward) arr.reverse();
      return arr;
    }
    var rankOn = isRankMode();
    keyList.forEach(function (key) {
      var list = groupsMap[key].slice().sort(function (a, b) {
        var sa = (a.score == null || a.score === '') ? null : Number(a.score);
        var sb = (b.score == null || b.score === '') ? null : Number(b.score);
        if (sa !== sb) {
          if (sa === null) return 1;
          if (sb === null) return -1;
          return rankOn ? (sa - sb) : (sb - sa);   // 등수: 작은 숫자가 위 / 점수: 큰 숫자가 위
        }
        return byNumCmp(a, b);
      });
      // ㄹ자(한 줄에 K명씩 갔다가 되돌아오는 뱀 모양): 한 줄 = 반마다 1명씩 → 반별 인원이 고르게 유지
      var forward = rng() < 0.5;
      var idx = 0;
      while (idx < list.length) {
        var remain = list.length - idx;
        var order;
        if (remain >= K) {
          order = pickOrder(forward);
        } else {
          // 마지막 부분 줄은 지금 인원이 가장 적은 반부터 (동률은 무작위로 섞어서)
          var cand = [];
          for (var c2 = 0; c2 < K; c2++) cand.push(c2);
          shuffle(cand, rng);
          cand.sort(function (a, b) { return load[a] - load[b]; });
          order = cand.slice(0, remain);
        }
        for (var j = 0; j < order.length; j++) {
          var pos = order[j];
          byIdMap[list[idx].id] = pos;
          load[pos]++;
          idx++;
        }
        forward = !forward;
      }
    });
    repairSnake(byIdMap, prob, rng);
    return byIdMap;
  }

  function repairSnake(byIdMap, prob, rng) {
    var K = prob.K, active = prob.active, rules = prob.rules;
    if (!active.length) return;
    var idMap = {}; active.forEach(function (s) { idMap[s.id] = s; });
    var strMap = prob.useRank ? rankStrengthMap(active) : null;
    function violList(assign) {
      var out = [];
      for (var i = 0; i < rules.length; i++) {
        var r = rules[i];
        if (r.type === 'separate' && assign[r.a] === assign[r.b]) out.push(r);
        else if (r.type === 'pair' && assign[r.a] !== assign[r.b]) out.push(r);
      }
      return out;
    }
    function violCount(assign) {
      var v = 0;
      for (var i = 0; i < rules.length; i++) {
        var r = rules[i];
        if (r.type === 'separate' && assign[r.a] === assign[r.b]) v++;
        else if (r.type === 'pair' && assign[r.a] !== assign[r.b]) v++;
      }
      return v;
    }
    var assign = Object.assign({}, byIdMap);
    if (rules.length) {
      for (var iter = 0; iter < 250; iter++) {
        var v = violList(assign);
        if (!v.length) break;
        var curV = v.length;
        var bestSwap = null;
        // 현재 위반 규칙 중 하나를 골라, 위반 수를 줄이는 맞바꾸기 탐색
        for (var vi = 0; vi < v.length; vi++) {
          var r = v[vi];
          var a = r.a, b = r.b;
          var moves = [];
          if (r.type === 'pair') {
            moves.push([b, assign[a]]); moves.push([a, assign[b]]);
          } else {
            moves.push([b, null]); moves.push([a, null]);
          }
          for (var mi = 0; mi < moves.length; mi++) {
            var mover = moves[mi][0], targetC = moves[mi][1];
            var mc = assign[mover];
            for (var yi = 0; yi < active.length; yi++) {
              var y = active[yi];
              if (y.id === mover || assign[y.id] === mc) continue;
              if (targetC !== null && assign[y.id] !== targetC) continue;
              var cand = Object.assign({}, assign);
              var tmp = cand[mover]; cand[mover] = cand[y.id]; cand[y.id] = tmp;
              var vv = violCount(cand);
              if (vv > curV) continue;
              var sm = idMap[mover], sy = y;
              var dScore;
              if (strMap) {
                dScore = Math.abs((strMap[sm.id] || 0) - (strMap[sy.id] || 0)) * 2;
              } else {
                var diff = (sm.score != null && sm.score !== '' && sy.score != null && sy.score !== '') ? Math.abs(Number(sm.score) - Number(sy.score)) : 3;
                dScore = diff * 0.05;
              }
              var genderPen = (sm.gender && sy.gender && sm.gender !== sy.gender) ? 2 : 0;
              var classPen = (String(sm.fromClass) !== String(sy.fromClass)) ? 0.4 : 0;
              var d = dScore + genderPen + classPen + (vv < curV ? 0 : 5);
              if (!bestSwap || vv < bestSwap.vv || (vv === bestSwap.vv && d < bestSwap.d)) bestSwap = { cand: cand, vv: vv, d: d };
            }
          }
        }
        if (bestSwap && bestSwap.vv <= curV) {
          assign = bestSwap.cand;
          if (bestSwap.vv === curV && rng() < 0.02) break; // 평지에서 오래 맴돌지 않게
        } else {
          // 무작위 맞바꾸기로 빠져나오기
          var did = false;
          for (var t = 0; t < 120 && !did; t++) {
            var x = active[Math.floor(rng() * active.length)], y2 = active[Math.floor(rng() * active.length)];
            if (!x || !y2 || x.id === y2.id || assign[x.id] === assign[y2.id]) continue;
            var cand2 = Object.assign({}, assign);
            var tp = cand2[x.id]; cand2[x.id] = cand2[y2.id]; cand2[y2.id] = tp;
            if (violCount(cand2) <= curV) { assign = cand2; did = true; }
          }
          if (!did) break;
        }
      }
    }
    // 가벼운 균형 개선 (조건을 깨지 않는 선에서)
    var Kc = K;
    function scoreOf(asg) {
      var count = new Array(Kc).fill(0), male = new Array(Kc).fill(0), female = new Array(Kc).fill(0), burden = new Array(Kc).fill(0);
      var sm3 = strMap ? new Array(Kc).fill(0) : null, sf3 = strMap ? new Array(Kc).fill(0) : null;
      var hi3 = prob.hiOn ? new Array(Kc).fill(0) : null;
      var lo3 = prob.loOn ? new Array(Kc).fill(0) : null, loW3 = prob.loOn ? new Array(Kc).fill(0) : null;
      var from3 = null, fromM3 = null, fromF3 = null;
      if (prob.useFrom) {
        from3 = []; fromM3 = []; fromF3 = [];
        for (var f0 = 0; f0 < prob.fromF; f0++) { from3.push(new Array(Kc).fill(0)); fromM3.push(new Array(Kc).fill(0)); fromF3.push(new Array(Kc).fill(0)); }
      }
      var gn3 = null;
      if (prob.useName) { gn3 = []; for (var n0 = 0; n0 < prob.nameG; n0++) gn3.push(new Array(Kc).fill(0)); }
      active.forEach(function (s) {
        var c = asg[s.id]; count[c]++; if (s.gender === '남') male[c]++; else if (s.gender === '여') female[c]++;
        burden[c] += studentBurden(s);
        if (hi3 && s.traits && s.traits.t_learn_hi) hi3[c]++;
        if (lo3 && s.traits && s.traits.t_learn_lo) { lo3[c]++; loW3[c] += traitWeightOf(prob.loTrait, s.traits.t_learn_lo); }
        if (from3) {
          var fci3 = prob.fcIndex[String(s.fromClass)];
          from3[fci3][c]++;
          if (s.gender === '남') fromM3[fci3][c]++; else if (s.gender === '여') fromF3[fci3][c]++;
        }
        if (gn3 && prob.nameGroupOf[s.id] !== undefined) gn3[prob.nameGroupOf[s.id]][c]++;
        if (strMap && hasScoreVal(s)) { if (s.gender === '남') sm3[c] += (strMap[s.id] || 0); else if (s.gender === '여') sf3[c] += (strMap[s.id] || 0); }
      });
      function va(arr) { var m = 0, ss = 0; for (var i = 0; i < arr.length; i++) m += arr[i]; m /= arr.length; for (var j = 0; j < arr.length; j++) ss += (arr[j] - m) * (arr[j] - m); return ss; }
      var fromPen = 0;
      if (from3) {
        for (var f1 = 0; f1 < prob.fromF; f1++) {
          var fa3 = from3[f1];
          fromPen += FROM_VAR_W * va(fa3) + FROM_RANGE_W * Math.max(0, Math.max.apply(null, fa3) - Math.min.apply(null, fa3) - 1);
          // v12: 출신 반 × 성별 — 남학생·여학생 각각 새 반마다 최대 1명 차.
          var fm3 = fromM3[f1], ff3 = fromF3[f1];
          fromPen += FROM_GENDER_VAR_W * va(fm3) + FROM_GENDER_RANGE_W * Math.max(0, Math.max.apply(null, fm3) - Math.min.apply(null, fm3) - 1);
          fromPen += FROM_GENDER_VAR_W * va(ff3) + FROM_GENDER_RANGE_W * Math.max(0, Math.max.apply(null, ff3) - Math.min.apply(null, ff3) - 1);
        }
      }
      var namePen = 0;
      if (gn3) {
        for (var n1 = 0; n1 < prob.nameG; n1++) {
          var na3 = gn3[n1], ncap = prob.nameGroups[n1].cap, nex = 0;
          for (var n2 = 0; n2 < Kc; n2++) if (na3[n2] > ncap) nex += na3[n2] - ncap;
          namePen += SAME_NAME_W * nex + SAME_NAME_VAR_W * va(na3);
        }
      }
      return 10 * va(count) + 8 * va(male) + 8 * va(female) + 2 * va(burden) + (strMap ? prob.rankW * (va(sm3) + va(sf3)) : 0) +
        (hi3 ? 1000 * va(hi3) + 2000 * Math.max(0, Math.max.apply(null, hi3) - Math.min.apply(null, hi3) - 1) : 0) +
        (lo3 ? LO_VAR_W * va(lo3) + LO_RANGE_W * Math.max(0, Math.max.apply(null, lo3) - Math.min.apply(null, lo3) - 1) + LO_W_VAR_W * va(loW3) : 0) +
        fromPen + namePen;
    }
    var curS = scoreOf(assign), curViol = violCount(assign);
    var balTries = prob.useName ? 8000 : (prob.useFrom ? 5000 : (prob.hiOn ? 1200 : 450));
    for (var t2 = 0; t2 < balTries; t2++) {
      var x2, y3;
      if (prob.loOn && rng() < 0.25) {
        // v13: 📉 학습부진 표적 맞바꾸기 — 인원(또는 단계 무게)이 가장 많은 반과 가장 적은 반에서 하나씩.
        var slC = new Array(Kc).fill(0), slW = new Array(Kc).fill(0), slXs = [], slYs = [];
        for (var sli = 0; sli < active.length; sli++) {
          var slS = active[sli];
          if (!(slS.traits && slS.traits.t_learn_lo)) continue;
          var slCl0 = assign[slS.id];
          slC[slCl0]++; slW[slCl0] += traitWeightOf(prob.loTrait, slS.traits.t_learn_lo);
        }
        var slModeW = rng() < 0.45, slArr = slModeW ? slW : slC, slMx = 0, slMn = 0;
        for (var slq = 1; slq < Kc; slq++) { if (slArr[slq] > slArr[slMx]) slMx = slq; if (slArr[slq] < slArr[slMn]) slMn = slq; }
        if (slMx === slMn) continue;
        for (var sli2 = 0; sli2 < active.length; sli2++) {
          var slS2 = active[sli2], slIsLo = !!(slS2.traits && slS2.traits.t_learn_lo), slCl = assign[slS2.id];
          if (slCl === slMx && slIsLo) slXs.push(slS2);
          else if (slCl === slMn && (slModeW || !slIsLo)) slYs.push(slS2);
        }
        if (!slXs.length || !slYs.length) continue;
        x2 = slXs[Math.floor(rng() * slXs.length)];
        y3 = slYs[Math.floor(rng() * slYs.length)];
      } else if (prob.useName && rng() < 0.35) {
        // v11: 같은 이름(동명이인)을 노린 맞바꾸기 — 그 이름이 가장 많은 반과 가장 적은 반에서 하나씩 바꿔요.
        var gPick = Math.floor(rng() * prob.nameG), gcC = new Array(Kc).fill(0);
        for (var an0 = 0; an0 < active.length; an0++) {
          var anS = active[an0];
          if (prob.nameGroupOf[anS.id] === gPick) gcC[assign[anS.id]]++;
        }
        var mx = 0, mn = 0;
        for (var q2 = 1; q2 < Kc; q2++) { if (gcC[q2] > gcC[mx]) mx = q2; if (gcC[q2] < gcC[mn]) mn = q2; }
        if (mx === mn) continue;
        var xs2 = [], ys2 = [];
        for (var an1 = 0; an1 < active.length; an1++) {
          var anS2 = active[an1];
          if (assign[anS2.id] === mn && prob.nameGroupOf[anS2.id] !== gPick) ys2.push(anS2);
        }
        for (var an2 = 0; an2 < active.length; an2++) {
          var anS3 = active[an2];
          if (prob.nameGroupOf[anS3.id] === gPick && assign[anS3.id] === mx) xs2.push(anS3);
        }
        if (!xs2.length || !ys2.length) continue;
        x2 = xs2[Math.floor(rng() * xs2.length)];
        y3 = ys2[Math.floor(rng() * ys2.length)];
      } else if (prob.useFrom && rng() < 0.35) {
        // v12: 출신 반 × 성별 맞바꾸기 — 그 출신 반·성별이 가장 많은 반(많)과 가장 적은 반(적)에서 하나씩.
        var fgF = Math.floor(rng() * prob.fromF), fgG = rng() < 0.5 ? '남' : '여';
        var fgC = new Array(Kc).fill(0), fgX = [], fgY = [];
        for (var fgi = 0; fgi < active.length; fgi++) {
          var fgS = active[fgi], fgCl = assign[fgS.id];
          if (prob.fcIndex[String(fgS.fromClass)] === fgF && fgS.gender === fgG) { fgC[fgCl]++; fgX.push(fgS); }
          fgY.push(fgS);
        }
        var fgMx = 0, fgMn = 0;
        for (var fgq = 1; fgq < Kc; fgq++) { if (fgC[fgq] > fgC[fgMx]) fgMx = fgq; if (fgC[fgq] < fgC[fgMn]) fgMn = fgq; }
        if (fgMx === fgMn) continue;
        var fgXs = fgX.filter(function (s0) { return assign[s0.id] === fgMx; });
        var fgYs = fgY.filter(function (s0) { return assign[s0.id] === fgMn; });
        if (!fgXs.length || !fgYs.length) continue;
        x2 = fgXs[Math.floor(rng() * fgXs.length)];
        y3 = fgYs[Math.floor(rng() * fgYs.length)];
      } else {
        x2 = active[Math.floor(rng() * active.length)]; y3 = active[Math.floor(rng() * active.length)];
        if (!x2 || !y3 || x2.id === y3.id || assign[x2.id] === assign[y3.id]) continue;
      }
      if (!x2 || !y3 || x2.id === y3.id || assign[x2.id] === assign[y3.id]) continue;
      var cand3 = Object.assign({}, assign);
      var tp2 = cand3[x2.id]; cand3[x2.id] = cand3[y3.id]; cand3[y3.id] = tp2;
      if (violCount(cand3) > curViol) continue;
      var sc = scoreOf(cand3);
      if (sc < curS - 1e-9) { assign = cand3; curS = sc; curViol = violCount(assign); }
    }
    Object.keys(byIdMap).forEach(function (k) { delete byIdMap[k]; });
    Object.keys(assign).forEach(function (k) { byIdMap[k] = assign[k]; });
  }

  function randomSeed() { return ((Date.now() & 0x7fffffff) ^ Math.floor(Math.random() * 0x7fffffff)) >>> 0; }
  function divideOnce(method, seed) {
    var prob = buildProblem();
    if (!prob.active.length) return null;
    if (method === 'snake') return snakeDivide(prob, seed);
    return optimizeBalanced(prob, seed);
  }
  function scrollToBoard() {
    var el = document.querySelector('.board-card'); if (!el) return;
    try { var y = el.getBoundingClientRect().top + window.scrollY - 86; window.scrollTo({ top: Math.max(0, y), behavior: 'smooth' }); } catch (e) {}
  }
  function runAutoDivide() {
    if (!activeStudents().length) { toast('먼저 ① 학생 모으기에서 학생을 모아 주세요', 'err'); setTab(0); return; }
    var method = S.ui.method === 'snake' ? 'snake' : 'balanced';
    var prevKey = S.placement ? JSON.stringify(S.placement.byId) : '';
    var byIdMap = null;
    for (var attempt = 0; attempt < 4; attempt++) {
      var seed = (randomSeed() + attempt * 2654435761) >>> 0;
      byIdMap = divideOnce(method, seed);
      if (!byIdMap) break;
      if (JSON.stringify(byIdMap) !== prevKey) break;
    }
    if (!byIdMap) return;
    // v16: 덮어쓰기 직전 배치를 스택에 보관 → 실수로 눌러도 ↩ 되돌리기로 그대로 복구
    pushUndo(method === 'snake' ? '성적순 ㄹ자로 나누기' : '다시 나누기');
    S.placement = { byId: byIdMap, method: method, at: Date.now() };
    S.candidates = null; S.chosenCandidate = -1;
    saveNow(); renderBoard(); renderCompare(); updateTabBadges();
    var undoable = !!(S.undoStack && S.undoStack.length);
    var doneMsg = '반을 나눴어요 — ' + (method === 'snake' ? '성적순 ㄹ자' : '고르게 맞추기');
    if (undoable) toast(doneMsg, 'ok', { actionLabel: '↩ 되돌리기', onAction: undoPlacement, ms: 8000 });
    else toast(doneMsg, 'ok');
    scrollToBoard();
  }
  // v16: 이미 나눠 둔 결과가 있을 때만 짧게 확인 — ‘실수로 편성’ 방지 + 실행 후에도 되돌리기 가능
  function askAutoDivide() {
    if (!activeStudents().length) { toast('먼저 ① 학생 모으기에서 학생을 모아 주세요', 'err'); setTab(0); return; }
    var placedN = (S.placement && S.placement.byId) ? Object.keys(S.placement.byId).length : 0;
    if (!placedN) { runAutoDivide(); return; }
    openConfirm({
      title: '🎲 다시 나누기',
      confirmLabel: '덮어쓰고 다시 나누기',
      text: '지금 나눠 둔 <b>' + placedN + '명</b>의 반편성 결과를 덮어쓸까요?<br>실행한 뒤에도 <b>↩ 되돌리기</b> 버튼으로 지금 결과를 그대로 되돌릴 수 있어요.',
      onConfirm: runAutoDivide
    });
  }
  function makeThreeCandidates() {
    if (!activeStudents().length) { toast('먼저 ① 학생 모으기에서 학생을 모아 주세요', 'err'); setTab(0); return; }
    var method = S.ui.method === 'snake' ? 'snake' : 'balanced';
    var list = [], seen = {};
    for (var i = 0; i < 3; i++) {
      var byIdMap = null;
      for (var attempt = 0; attempt < 6; attempt++) {
        var seed = (randomSeed() + i * 7919 + attempt * 104729) >>> 0;
        byIdMap = divideOnce(method, seed);
        if (byIdMap && !seen[JSON.stringify(byIdMap)]) break;
      }
      if (!byIdMap) continue;
      seen[JSON.stringify(byIdMap)] = true;
      list.push({ byId: byIdMap, method: method });
    }
    S.candidates = list; S.chosenCandidate = -1;
    if (S.placement) {
      var pk = JSON.stringify(S.placement.byId);
      var idx = list.findIndex(function (c) { return JSON.stringify(c.byId) === pk; });
      if (idx >= 0) S.chosenCandidate = idx;
    }
    saveSoon(); renderCompare();
    toast('세 가지 안을 만들었어요 — 견줘 보고 하나를 골라 보세요', 'ok');
    var el = $('#candidateCompare'); if (el) { try { var y = el.getBoundingClientRect().top + window.scrollY - 86; window.scrollTo({ top: Math.max(0, y), behavior: 'smooth' }); } catch (e) {} }
  }
  function pickCandidate(idx) {
    if (!S.candidates || !S.candidates[idx]) return;
    var c = S.candidates[idx];
    var nm = ['가안', '나안', '다안'][idx] || ((idx + 1) + '안');
    pushUndo(nm + ' 적용');   // v16: 다른 안으로 바꾸기 전 배치를 스택에 보관
    S.placement = { byId: c.byId, method: c.method, at: Date.now() };
    S.chosenCandidate = idx;
    saveNow(); renderBoard(); renderCompare(); updateTabBadges();
    toast(nm + '으로 정했어요', 'ok', { actionLabel: '↩ 되돌리기', onAction: undoPlacement, ms: 8000 });
    scrollToBoard();
  }
  function renderCompare() {
    var el = $('#candidateCompare');
    if (!S.candidates || !S.candidates.length) { el.innerHTML = ''; return; }
    var names = ['가안', '나안', '다안'];
    el.innerHTML = '<div class="cand-wrap"><div class="cand-title">세 가지 안 견주기 — 하나를 골라 「이 안으로 정하기」를 누르면 아래 결과에 적용돼요.</div><div class="cand-grid">' +
      S.candidates.map(function (cand, i) {
        var st = computeStats(cand.byId);
        var cur = S.chosenCandidate === i;
        return '<div class="cand-card' + (cur ? ' current' : '') + '" data-cand="' + i + '">' +
          '<div class="cand-head"><span class="cand-name">' + (names[i] || ((i + 1) + '안')) + '</span>' +
            '<span class="cand-badge ' + (st.ok ? 'ok' : 'bad') + '">' + (st.ok ? '✅ 조건 충족' : '⚠ ' + st.violations.length + '건 위반') + '</span></div>' +
          '<div class="cand-stats">' +
            '<span class="cstat">인원 <b>' + st.diffs.count + '차</b></span>' +
            '<span class="cstat">남 <b>' + st.diffs.male + '차</b></span>' +
            '<span class="cstat">여 <b>' + st.diffs.female + '차</b></span>' +
            '<span class="cstat">부담 <b>' + st.diffs.burden + '차</b></span>' +
          '</div>' +
          '<div class="cand-mini">' + st.cls.map(function (c) {
            return '<div class="cm-row"><span>' + esc(c.name) + '</span><b>남 ' + c.male + ' · 여 ' + c.female + ' · ' + c.count + '명</b></div>';
          }).join('') +
          (st.unplaced.length ? '<div class="cm-row"><span>미배정</span><b>' + st.unplaced.length + '명</b></div>' : '') +
          '</div>' +
          (st.violations.length ? '<div class="cand-viol">' + st.violations.slice(0, 2).map(function (v) { return esc(v.text); }).join('<br>') + (st.violations.length > 2 ? '<br>…' : '') + '</div>' : '') +
          '<button class="btn ' + (cur ? '' : 'primary') + ' sm" data-act="pick-candidate" data-idx="' + i + '"' + (cur ? ' disabled' : '') + '>' + (cur ? '✓ 지금 적용된 안' : '이 안으로 정하기') + '</button>' +
          '</div>';
      }).join('') + '</div></div>';
  }

  /* ─────────── ③ 나누기 — 결과 보드 ─────────── */
  function genderBalanceBadge(c) {
    if (c.count === 0) return { ok: true, label: '비어 있음' };
    var known = c.male + c.female;
    if (known === 0) return { ok: true, label: '성별 미정' };
    var act = activeStudents();
    var tm = act.filter(function (s) { return s.gender === '남'; }).length;
    var tf = act.filter(function (s) { return s.gender === '여'; }).length;
    var ratio = (tm + tf) ? tm / (tm + tf) : 0.5;
    var exp = ratio * known;
    var ok = Math.abs(c.male - exp) <= Math.max(1, known * 0.2);
    return ok ? { ok: true, label: '남녀 고름' } : { ok: false, label: '남녀 차 ' + Math.abs(c.male - c.female) };
  }
  function stuCardHtml(s, viol) {
    var ph = photos[s.id];
    var av = avatarColor(s.name, s.id);
    var showPhotos = S.ui.showPhotos !== false;
    var chips = '';
    Object.keys(s.traits || {}).forEach(function (tid) {
      var t = findTrait(tid);
      if (t && t.active && s.traits[tid]) chips += traitChipHtml(tid, Number(s.traits[tid]), !showPhotos);
    });
    var gclass = s.gender === '여' ? 'girl' : s.gender === '남' ? 'boy' : 'none';
    var gtxt = s.gender === '여' ? '여' : s.gender === '남' ? '남' : '?';
    var avatar = '<span class="sc-avatar' + avColorClass(s) + '"' + avStyleAttr(s) + '>' +
      (ph && ph.data ? '<img src="' + ph.data + '" alt="" style="transform:scale(' + (ph.zoom || 1) + ')">' : '<span class="ph-avatar' + avClsName(s) + '">' + esc(avatarTextOf(s)) + '</span>') + '</span>';
    var rankBadge = stuRankBadgeHtml(s);
    return '<div class="stu-card' + (viol ? ' viol' : '') + '" draggable="true" data-id="' + esc(s.id) + '" data-class="' + (S.placement.byId[s.id] != null ? S.placement.byId[s.id] : '') + '" title="눌러서 고치기 · 끌어다 다른 반으로 옮기기">' +
      avatar +
      '<div class="sc-main">' +
        '<div class="sc-top"><span class="sc-name">' + esc(s.name || '이름 없음') + '</span><span class="sc-g ' + gclass + '">' + gtxt + '</span>' + rankBadge + '</div>' +
        '<div class="sc-meta">' + esc(s.fromClass) + '반 ' + esc(s.num) + '번</div>' +
        (chips ? '<div class="sc-traits">' + chips + '</div>' : '') +
        (s.note ? '<span class="sc-note">📝 ' + esc(s.note) + '</span>' : '') +
        (viol ? '<span class="sc-viol">⚠ 조건 위반</span>' : '') +
      '</div></div>';
  }
  function renderBoard() {
    updateUndoButton();
    var boardWrap = $('#boardWrap'), board = $('#board'), banner = $('#balanceBanner'), empty = $('#boardEmpty'), trans = $('#transferStrip');
    // 컨트롤 값을 상태와 맞춤
    if ($('#orderSelect').value !== (S.ui.order || 'num')) $('#orderSelect').value = S.ui.order || 'num';
    if ($('#perRowSelect').value !== (S.ui.perRow || 'auto')) $('#perRowSelect').value = S.ui.perRow || 'auto';
    $('#showPhotosToggle').checked = S.ui.showPhotos !== false;
    var transfers = S.students.filter(function (s) { return s.transfer; });
    if (!S.placement) {
      boardWrap.hidden = true; banner.hidden = true; empty.hidden = false; trans.hidden = true;
      var bfBar0 = $('#boardFilterBar'); if (bfBar0) bfBar0.hidden = true;
      var hasStudents = activeStudents().length > 0;
      empty.innerHTML = hasStudents
        ? '위의 <b>🎲 자동으로 나누기</b>나 <b>📊 세 가지 안 만들어 견주기</b>를 누르면 여기에 반별로 나뉜 결과가 나와요.'
        : '먼저 <b>① 학생 모으기</b>에서 학생을 모아 주세요.';
      return;
    }
    var stats = computeStats(S.placement.byId);
    var order = S.ui.order || 'num';
    stats.cls.forEach(function (c) { c.sorted = sortStudents(c.students, order); });

    // 배너
    var rankStat = '';
    if (stats.hasRank) {
      var rbits = [];
      if (stats.rankDiffs.m !== null) rbits.push('남 ' + stats.rankDiffs.m + '차');
      if (stats.rankDiffs.f !== null) rbits.push('여 ' + stats.rankDiffs.f + '차');
      rankStat = ' · <span class="b-rank">등수 ' + rbits.join(' · ') + '</span>';
    }
    var fromStat = stats.fromMaxDiff != null ? (' · 출신 반 최대 ' + stats.fromMaxDiff + '차') : '';
    var statsLine = '<span class="b-stats">인원 ' + stats.diffs.count + '차 · 남 ' + stats.diffs.male + '차 · 여 ' + stats.diffs.female + '차 · 부담 ' + stats.diffs.burden + '차' + rankStat + fromStat + '</span>';
    // v11: 같은 이름(성 뺀 이름)이 같은 반에 있는지 — 있으면 기존 경고 배너 스타일에 한눈에 보이게.
    var clashNames = [];
    (stats.nameClashes || []).forEach(function (cl) { if (clashNames.indexOf(cl.name) < 0) clashNames.push(cl.name); });
    var clashHtml = stats.nameClashes && stats.nameClashes.length
      ? '<div style="margin-top:6px">⚠️ 같은 이름(' + esc(clashNames.join(', ')) + ')이 같은 반에 있어요</div><ul>' +
        stats.nameClashes.map(function (cl) {
          return '<li>' + esc(cl.name) + ' — ' + esc(stats.names[cl.cls]) + '에 ' + cl.students.length + '명 (' +
            cl.students.map(function (sid) { var s = byId(sid); return esc(s ? s.name : ''); }).join(', ') + ')</li>';
        }).join('') + '</ul>'
      : '';
    if (stats.violations.length === 0 && !clashHtml) {
      banner.className = 'banner';
      banner.innerHTML = '✅ 걸어 둔 조건을 모두 지켰어요' + (stats.rules.length ? '' : ' <span style="font-weight:700;opacity:.85">(걸어 둔 분리·동반 조건은 없어요)</span>') + statsLine;
    } else if (stats.violations.length === 0) {
      banner.className = 'banner bad';
      banner.innerHTML = clashHtml + statsLine;
    } else {
      banner.className = 'banner bad';
      banner.innerHTML = '⚠️ 걸어 둔 조건 ' + stats.violations.length + '건을 어겼어요<ul>' + stats.violations.map(function (v) { return '<li>' + esc(v.text) + '</li>'; }).join('') + '</ul>' + clashHtml + statsLine;
    }
    if (stats.unplaced.length) {
      if (!stats.violations.length) banner.className = 'banner warn';
      banner.innerHTML += '<div style="margin-top:6px">아직 배정되지 않은 학생 ' + stats.unplaced.length + '명: ' + stats.unplaced.map(function (s) { return esc(studentLabel(s)); }).join(', ') + ' — <b>🎲 자동으로 나누기</b>를 다시 눌러 주세요.</div>';
    }
    banner.hidden = false;

    var violIds = {};
    stats.violations.forEach(function (v) { if (v.rule) { violIds[v.rule.a] = true; violIds[v.rule.b] = true; } });

    var perRow = S.ui.perRow || 'auto';
    board.style.gridTemplateColumns = perRow === 'auto' ? 'repeat(auto-fill, minmax(232px, 1fr))' : 'repeat(' + Number(perRow) + ', minmax(212px, 1fr))';
    board.classList.toggle('compact', S.ui.showPhotos === false);

    // v10: 출신 반(올해 반) 필터 — 고른 반 아이들만 새 반별 보드에 추려 보여요.
    var origins = originClassList();
    var bf = S.ui.boardFilter == null ? 'all' : String(S.ui.boardFilter);
    if (bf !== 'all' && !origins.some(function (o) { return o.key === bf; })) { bf = 'all'; S.ui.boardFilter = 'all'; }
    var filterOn = bf !== 'all';
    var bfTotal = origins.reduce(function (n, o) { return n + o.count; }, 0);
    var bfHtml = '<button class="ftab' + (bf === 'all' ? ' on' : '') + '" data-act="set-board-filter" data-filter="all" aria-pressed="' + (bf === 'all' ? 'true' : 'false') + '">전체<b>' + bfTotal + '</b></button>';
    origins.forEach(function (o) {
      bfHtml += '<button class="ftab' + (bf === o.key ? ' on' : '') + '" data-act="set-board-filter" data-filter="' + esc(o.key) + '" aria-pressed="' + (bf === o.key ? 'true' : 'false') + '">' + esc(o.label) + '<b>' + o.count + '</b></button>';
    });
    var bfFilters = $('#boardFilters'); if (bfFilters) bfFilters.innerHTML = bfHtml;
    var bfBar = $('#boardFilterBar'); if (bfBar) bfBar.hidden = false;
    var bfNote = $('#boardFilterNote'); if (bfNote) bfNote.hidden = !filterOn;
    var bfPrint = $('#boardPrintBtn');
    if (bfPrint) {
      bfPrint.textContent = filterOn ? ('🖨 ' + bf + '반 배정표 인쇄') : '🖨 출신 반 전체 한 장 인쇄';
      bfPrint.title = filterOn ? (bf + '반 아이들이 새 반 어디로 갔는지 A4 1쪽으로 인쇄해요') : '모든 출신 반 아이들이 어디로 갔는지 A4 한 장 요약표로 한 번에 인쇄해요';
    }

    board.innerHTML = stats.cls.map(function (c) {
      var gb = genderBalanceBadge(c);
      var tc = stats.traits.filter(function (t) { return c.traitCounts[t.id]; }).map(function (t) {
        return '<span class="tcount" style="' + traitStyle(t.id) + '" title="' + esc(t.name + ' ' + c.traitCounts[t.id] + '명') + '">' + esc(t.icon) + ' ' + c.traitCounts[t.id] + '</span>';
      }).join('');
      var shown = filterOn ? c.sorted.filter(function (s) { return String(s.fromClass) === bf; }) : c.sorted;
      var cards = shown.map(function (s) { return stuCardHtml(s, !!violIds[s.id]); }).join('');
      var countHtml = filterOn
        ? '<span class="cls-count cls-fcount">' + esc(bf) + '반 <b>' + shown.length + '</b>명</span><span class="cls-count cls-total">전체 남 ' + c.male + ' · 여 ' + c.female + ' · 계 ' + c.count + '</span>'
        : '<span class="cls-count">남 ' + c.male + ' · 여 ' + c.female + ' · 계 ' + c.count + '</span>';
      var emptyHint = filterOn ? '<div class="drop-hint filter-none">없음</div>' : '<div class="drop-hint">여기로 끌어다 놓아 보세요</div>';
      return '<div class="cls-col" data-class="' + c.idx + '">' +
        '<div class="cls-head">' +
          '<div class="cls-title"><span class="cls-name">' + esc(c.name) + '</span>' + countHtml + '</div>' +
          '<div class="cls-badges"' + (filterOn ? ' title="반 전체 학생 기준"' : '') + '><span class="badge ' + (gb.ok ? 'ok' : 'warn') + '">' + esc(gb.label) + '</span><span class="badge neutral">부담 ' + c.burden + '</span>' +
          (stats.hasRank ? '<span class="badge neutral rank-badge" title="그 반 남학생·여학생의 등수 균형 점수 합 (각 성별 1등=1, 꼴등=0) — 반 전체 기준">등수 남 ' + c.strM.toFixed(1) + ' · 여 ' + c.strF.toFixed(1) + '</span>' : '') + '</div>' +
          (tc ? '<div class="cls-traits">' + tc + '</div>' : '') +
        '</div>' +
        '<div class="cls-drop" data-class="' + c.idx + '">' + (cards || emptyHint) + '</div>' +
        '</div>';
    }).join('');
    boardWrap.hidden = false; empty.hidden = true;

    if (transfers.length) {
      trans.hidden = false;
      trans.innerHTML = '🚪 전출 예정 ' + transfers.length + '명 — 편성에서 빠져요: ' + transfers.map(function (s) {
        return '<span class="ts-item">' + thumbHtml(s.id) + ' ' + esc(studentLabel(s)) + '</span>';
      }).join('');
    } else trans.hidden = true;
  }

  function moveStudentToClass(id, classIdx) {
    if (!S.placement || !S.placement.byId || !byId(id)) return;
    var cur = S.placement.byId[id];
    if (cur === classIdx) return;
    var s = byId(id);
    pushUndo((s.name || '학생') + ' 옮기기');   // v16: 드래그 이동 직전 배치 보관
    S.placement.byId[id] = classIdx;
    if (S.chosenCandidate >= 0) S.chosenCandidate = -1;
    saveNow(); renderBoard(); renderCompare(); updateTabBadges();
    toast((s.name || '학생') + ' → ' + classNames()[classIdx], 'ok');
  }

  /* ─────────── 특성 팝오버 (① 명단) ─────────── */
  var popState = null;
  function closeTraitPop() {
    if (!popState) return;
    popState = null;
    var el = $('#traitPop'); el.hidden = true; el.innerHTML = '';
  }
  function openTraitPop(id, anchor) {
    var rect = anchor.getBoundingClientRect();
    popState = { studentId: id, x: rect.left, y: rect.bottom + 4, top: rect.top, openedAt: Date.now() };
    renderTraitPop();
  }
  function renderTraitPop() {
    if (!popState) return;
    var s = byId(popState.studentId); if (!s) { closeTraitPop(); return; }
    var traits = activeTraits();
    var gradedTraits = traits.filter(function (t) { return t.useGrades; });
    var anyGrades = gradedTraits.length > 0;
    var maxLvAll = 0; gradedTraits.forEach(function (t) { maxLvAll = Math.max(maxLvAll, traitMaxLevel(t)); });
    function lvTitleOf(n, maxL) {
      if (n === 1) return '1단계 (가벼움)';
      return n + '단계' + (n === maxL ? ' (가장 무거움)' : '');
    }
    var html = '<div class="pop-card"><div class="pop-title">' + esc(s.name || '이름 없음') + ' · 특성 고르기</div>' +
      (anyGrades ? '<div class="pop-hint">' + (maxLvAll >= 3 ? '1·2·3단계' : '1·2단계') + ' — 숫자가 클수록 무거움</div>' : '') +
      traits.map(function (t) {
        var lv = s.traits[t.id] ? Number(s.traits[t.id]) : 0;
        var maxL = traitMaxLevel(t);
        var btnTitle = t.useGrades ? (lv ? lvTitleOf(clamp(lv, 1, maxL), maxL) + ' · 누르면 끄기' : t.name + '') : (t.name + (t.desc ? '(' + t.desc + ')' : ''));
        return '<div class="pop-row">' +
          '<button class="pop-trait' + (lv ? ' on' : '') + '" style="' + traitStyle(t.id) + '" data-act="pop-trait" data-tid="' + esc(t.id) + '" title="' + esc(btnTitle) + '">' + esc(t.icon) + ' ' + esc(t.name) + '</button>' +
          (t.useGrades ? '<span class="lvl" role="group" aria-label="' + esc(t.name) + ' 단계">' + traitLevels(t).map(function (n) {
            return '<button class="' + (lv === n ? 'on' : '') + '" data-act="pop-level" data-tid="' + esc(t.id) + '" data-lv="' + n + '" title="' + esc(lvTitleOf(n, maxL)) + '" aria-label="' + esc(t.name) + ' ' + n + '단계" aria-pressed="' + (lv === n ? 'true' : 'false') + '">' + n + '</button>';
          }).join('') + '</span>' : '') +
          '</div>';
      }).join('') +
      (traits.length ? '' : '<div class="hint">② 설정에서 특성을 먼저 켜 주세요.</div>') +
      '<div class="pop-foot">바깥을 누르면 닫혀요</div></div>';
    var el = $('#traitPop');
    el.innerHTML = html; el.hidden = false;
    var card = el.querySelector('.pop-card');
    var vw = window.innerWidth, vh = window.innerHeight;
    var w = card.offsetWidth || 250, h = card.offsetHeight || 200;
    var left = clamp(popState.x, 8, Math.max(8, vw - w - 8));
    var top = popState.y;
    if (top + h > vh - 8) top = Math.max(8, popState.top - h - 6);
    el.style.left = left + 'px'; el.style.top = top + 'px';
  }

  /* ─────────── 학생 빠른 편집 모달 ─────────── */
  function quickEditHtml() {
    var s = byId(modalState.studentId);
    if (!s) return modalShellHtml('학생 정보', '<div class="confirm-text">학생을 찾을 수 없어요.</div>', '<button class="btn primary" data-modal-close>닫기</button>', '');
    var ph = photos[s.id];
    var av = avatarColor(s.name, s.id);
    var names = classNames();
    var curClass = (S.placement && S.placement.byId && S.placement.byId[s.id] !== undefined) ? S.placement.byId[s.id] : '';
    var traits = activeTraits();
    var body = '<div class="qm-top">' +
        '<div class="qm-photo' + avColorClass(s) + '"' + avStyleAttr(s) + '>' +
          (ph && ph.data ? '<img id="qmImg" src="' + ph.data + '" alt="" style="transform:scale(' + (ph.zoom || 1) + ')">' : '<span class="ph-avatar' + avClsName(s) + '">' + esc(avatarTextOf(s)) + '</span>') +
        '</div>' +
        '<div class="qm-who">' +
          '<div class="qm-name" id="qmName">' + esc(s.name || '이름 없음') + '</div>' +
          '<div class="qm-sub" id="qmSub">' + esc(s.fromClass) + '반 ' + esc(s.num) + '번' + (s.transfer ? ' · 전출 예정' : '') + (curClass !== '' ? ' · 편성 ' + esc(names[curClass]) : ' · 미배정') + '</div>' +
          '<div class="qm-photo-btns">' +
            '<button class="btn sm" data-act="qm-photo-pick">📷 사진 ' + (ph ? '바꾸기' : '넣기') + '</button>' +
            (ph ? '<button class="btn sm" data-act="qm-photo-view">🔍 크게 보기</button><button class="btn sm danger-ghost" data-act="qm-photo-del">🗑 지우기</button>' : '') +
          '</div>' +
          (ph ? '<label class="qm-zoom">사진 확대 <input type="range" id="qmZoom" min="100" max="200" step="5" value="' + Math.round((ph.zoom || 1) * 100) + '"> <b id="qmZoomVal">' + Math.round((ph.zoom || 1) * 100) + '%</b></label>' : '') +
          '<div class="hint">사진을 복사(Ctrl+V)해서 이 창에 붙여넣어도 돼요.</div>' +
        '</div>' +
      '</div>' +
      '<div class="qm-grid">' +
        '<label class="qm-fld">이름 <input data-qm="name" value="' + esc(s.name) + '"></label>' +
        '<label class="qm-fld">번호 <input data-qm="num" value="' + esc(s.num) + '" inputmode="numeric"></label>' +
        '<label class="qm-fld">올해 반 <input data-qm="fromClass" type="number" min="1" max="15" value="' + esc(s.fromClass) + '"></label>' +
        '<div class="qm-fld">성별<div class="qm-sex">' +
          '<button class="girl' + (s.gender === '여' ? ' on' : '') + '" data-act="qm-gender" data-g="여">여</button>' +
          '<button class="boy' + (s.gender === '남' ? ' on' : '') + '" data-act="qm-gender" data-g="남">남</button>' +
        '</div></div>' +
        '<label class="qm-fld">이동할 반<select data-qm="classIdx">' +
          '<option value=""' + (curClass === '' ? ' selected' : '') + '>— 미배정 —</option>' +
          names.map(function (n, i) { return '<option value="' + i + '"' + (curClass === i ? ' selected' : '') + '>' + esc(n) + '</option>'; }).join('') +
        '</select></label>' +
        '<label class="qm-fld">성적 <input data-qm="score" type="number" step="0.1" value="' + (s.score == null ? '' : esc(s.score)) + '" placeholder="—"></label>' +
      '</div>' +
      '<label class="qm-transfer"><input type="checkbox" id="qmTransfer"' + (s.transfer ? ' checked' : '') + '> 🚪 전출 예정 — 편성에서 빼기</label>' +
      '<div><div class="hint" style="margin-bottom:4px;font-weight:800;color:var(--ink)">특성</div><div class="qm-traits">' +
        traits.map(function (t) {
          var lv = s.traits[t.id] ? Number(s.traits[t.id]) : 0;
          var fullName = t.name + (t.desc ? '(' + t.desc + ')' : '');
          return '<div class="qm-trow' + (lv ? ' on' : '') + '" style="' + traitStyle(t.id) + '" data-tid="' + esc(t.id) + '">' +
            '<button class="qm-tgl" data-act="qm-trait" data-tid="' + esc(t.id) + '" title="' + esc(fullName) + '">' + esc(t.icon) + ' ' + esc(t.name) + '</button>' +
            (t.useGrades ? '<span class="lvl">' + traitLevels(t).map(function (n) {
              return '<button data-act="qm-level" data-tid="' + esc(t.id) + '" data-lv="' + n + '" class="' + (lv === n ? 'on' : '') + '" title="' + esc(t.name + ' ' + n + '단계') + '">' + n + '</button>';
            }).join('') + '</span>' : '') +
            '</div>';
        }).join('') +
        (traits.length ? '' : '<div class="hint">② 설정에서 특성을 켜면 여기에 나와요.</div>') +
      '</div></div>' +
      '<label class="qm-fld">비고 <input data-qm="note" value="' + esc(s.note || '') + '" placeholder="메모"></label>';
    return modalShellHtml('학생 정보 — ' + (s.name || '이름 없음'), body, '<button class="btn primary" data-modal-close>닫기</button>', 'wide');
  }
  function photoViewHtml() {
    var s = byId(modalState.studentId);
    var ph = s ? photos[s.id] : null;
    var body = '<div class="photo-view">' +
      (ph && ph.data
        ? '<div class="pv-box"><img src="' + ph.data + '" alt="" style="transform:scale(' + (ph.zoom || 1) + ')"></div>'
        : '<div class="pv-box" style="display:flex;align-items:center;justify-content:center;font-size:40px;color:#B4A794">📷</div>') +
      '<div class="qm-name">' + esc(s ? (s.name || '이름 없음') : '') + '</div>' +
      '</div>';
    return modalShellHtml('얼굴 사진 크게 보기', body, '<button class="btn" data-act="photo-view-back">← 돌아가기</button><button class="btn primary" data-modal-close>닫기</button>', '');
  }
  function openQuickEdit(id) {
    if (!byId(id)) return;
    modalState = { type: 'quickEdit', studentId: id };
    photoFocusId = id;
    renderModal();
  }

  /* ─────────── ④ 내보내기 ─────────── */
  function requirePlacement() {
    if (!S.placement || !Object.keys(S.placement.byId).length) {
      toast('먼저 ③ 나누기에서 반을 나눠 주세요', 'err');
      return false;
    }
    return true;
  }
  function safeSheetName(raw, used) {
    var n = String(raw || '반').replace(/[\\\/\?\*\[\]:]/g, ' ').trim().slice(0, 31) || '반';
    var base = n, k = 2;
    while (used[n]) { var suf = ' (' + k + ')'; n = base.slice(0, 31 - suf.length) + suf; k++; }
    used[n] = true; return n;
  }

  function exportXlsx() {
    if (!requirePlacement()) return;
    if (!window.XLSX) { toast('엑셀 라이브러리를 불러오지 못했어요', 'err'); return; }
    try {
      var wb = XLSX.utils.book_new();
      var stats = computeStats(S.placement.byId);
      var order = S.ui.exportOrder || 'num';
      var K = stats.K, names = stats.names;
      var exportTraits = S.settings.traits.filter(function (t) { return t.active && t.exportOn; });

      // 1) 반별명렬표 (반들을 옆으로 나란히)
      var per = 6, gap = 1, blockW = per + gap;
      var totalCols = K * blockW - gap;
      var titleRow = new Array(totalCols).fill('');
      var headerRow = new Array(totalCols).fill('');
      var merges = [];
      for (var i = 0; i < K; i++) {
        var start = i * blockW, c = stats.cls[i];
        titleRow[start] = c.name + ' (남 ' + c.male + ' · 여 ' + c.female + ' · 계 ' + c.count + ')';
        merges.push({ s: { r: 0, c: start }, e: { r: 0, c: start + per - 1 } });
        ['번호', '이름', '성별', '특성', '올해반번호', '비고'].forEach(function (h, j) { headerRow[start + j] = h; });
      }
      var aoa = [titleRow, headerRow];
      var sorted = stats.cls.map(function (c) { return sortStudents(c.students, order); });
      var maxLen = 0; sorted.forEach(function (arr) { if (arr.length > maxLen) maxLen = arr.length; });
      for (var r = 0; r < maxLen; r++) {
        var row = new Array(totalCols).fill('');
        for (var ci = 0; ci < K; ci++) {
          var s = sorted[ci][r]; if (!s) continue;
          var st = ci * blockW;
          row[st] = r + 1;
          row[st + 1] = s.name;
          row[st + 2] = s.gender || '';
          row[st + 3] = traitSummaryText(s, exportTraits);
          row[st + 4] = s.fromClass + '반 ' + s.num + '번';
          row[st + 5] = noteText(s);
        }
        aoa.push(row);
      }
      var transfers = S.students.filter(function (s) { return s.transfer; });
      if (transfers.length) {
        aoa.push([]);
        aoa.push(['※ 전출 예정(편성 제외): ' + transfers.map(function (s) { return studentLabel(s); }).join(', ')]);
      }
      var ws1 = XLSX.utils.aoa_to_sheet(aoa);
      ws1['!merges'] = merges;
      var cols1 = [];
      for (var cIdx = 0; cIdx < K; cIdx++) {
        cols1.push({ wch: 5 }, { wch: 11 }, { wch: 5 }, { wch: 26 }, { wch: 11 }, { wch: 16 });
        if (cIdx < K - 1) cols1.push({ wch: 2 });
      }
      ws1['!cols'] = cols1;
      XLSX.utils.book_append_sheet(wb, ws1, '반별명렬표');

      // 2) 반별 명렬표
      var usedNames = { '반별명렬표': true, '균형통계': true, '출신 반별 배정표': true };
      for (var ci2 = 0; ci2 < K; ci2++) {
        var cc = stats.cls[ci2];
        var sheetName = safeSheetName(names[ci2], usedNames);
        var srows = [];
        srows.push([S.settings.targetGrade + '학년 ' + names[ci2] + ' 명렬표 (' + todayYMD() + ')']);
        srows.push([]);
        srows.push(['번호', '이름', '성별', '특성', '올해 반·번호', '비고']);
        sorted[ci2].forEach(function (s, idx) {
          srows.push([idx + 1, s.name, s.gender || '', traitSummaryText(s, exportTraits), s.fromClass + '반 ' + s.num + '번', noteText(s)]);
        });
        srows.push([]);
        srows.push(['합계', cc.count + '명', '남 ' + cc.male + ' · 여 ' + cc.female, '', '부담 ' + cc.burden, '인원 ' + stats.diffs.count + '차']);
        var ws = XLSX.utils.aoa_to_sheet(srows);
        ws['!merges'] = [{ s: { r: 0, c: 0 }, e: { r: 0, c: 5 } }];
        ws['!cols'] = [{ wch: 5 }, { wch: 12 }, { wch: 6 }, { wch: 28 }, { wch: 12 }, { wch: 18 }];
        XLSX.utils.book_append_sheet(wb, ws, sheetName);
      }

      // 3) 균형통계
      var statAoa = [];
      statAoa.push([S.settings.targetGrade + '학년 반편성 균형 통계 (' + todayYMD() + ')']);
      statAoa.push([]);
      statAoa.push(['구분'].concat(names, ['최대', '최소', '편차']));
      function addStatRow(label, vals) {
        var nums = vals.map(function (v) { return Number(v) || 0; });
        var mx = Math.max.apply(null, nums), mn = Math.min.apply(null, nums);
        statAoa.push([label].concat(vals, [mx, mn, round1(mx - mn)]));
      }
      addStatRow('인원', stats.cls.map(function (c) { return c.count; }));
      addStatRow('남', stats.cls.map(function (c) { return c.male; }));
      addStatRow('여', stats.cls.map(function (c) { return c.female; }));
      S.settings.traits.filter(function (t) { return t.active && (t.balance || t.exportOn); }).forEach(function (t) {
        addStatRow(t.icon + ' ' + t.name, stats.cls.map(function (c) { return c.traitCounts[t.id] || 0; }));
      });
      addStatRow('부담 점수', stats.cls.map(function (c) { return c.burden; }));
      if (stats.hasRank) {
        if (stats.rankDiffs.m !== null) addStatRow('남 등수 합', stats.cls.map(function (c) { return c.rankM; }));
        if (stats.rankDiffs.f !== null) addStatRow('여 등수 합', stats.cls.map(function (c) { return c.rankF; }));
      }
      statAoa.push([]);
      statAoa.push(['조건 확인']);
      statAoa.push(['구분', '학생 1', '학생 2', '결과']);
      var rrs = ruleResultRows(stats);
      if (rrs.length) rrs.forEach(function (rr) { statAoa.push([rr.type, rr.a, rr.b, rr.result]); });
      else statAoa.push(['—', '걸어 둔 분리·동반 조건 없음', '', '']);
      statAoa.push([]);
      statAoa.push([stats.violations.length ? '⚠ 조건 ' + stats.violations.length + '건 위반' : '✅ 걸어 둔 조건을 모두 지켰어요']);
      statAoa.push(['인원 ' + stats.diffs.count + '차 · 남 ' + stats.diffs.male + '차 · 여 ' + stats.diffs.female + '차 · 부담 ' + stats.diffs.burden + '차']);
      var wsS = XLSX.utils.aoa_to_sheet(statAoa);
      wsS['!merges'] = [{ s: { r: 0, c: 0 }, e: { r: 0, c: Math.max(3, statAoa[2].length - 1) } }];
      wsS['!cols'] = [{ wch: 18 }].concat(names.map(function () { return { wch: 9 }; }), [{ wch: 7 }, { wch: 7 }, { wch: 8 }]);
      XLSX.utils.book_append_sheet(wb, wsS, '균형통계');

      // 4) 출신 반별 배정표 (v10) — 올해 반(출신 반)마다 새 반별로 누가 어디로 갔는지
      var repO = buildOriginReport();
      var oao = [], omerges = [];
      oao.push([S.settings.targetGrade + '학년 출신 반별 배정표 (' + todayYMD() + ')']);
      omerges.push({ s: { r: 0, c: 0 }, e: { r: 0, c: 4 } });
      oao.push(['출신 반(올해 반)마다 새 반별로 누가 어디로 갔는지 정리했어요.']);
      omerges.push({ s: { r: 1, c: 0 }, e: { r: 1, c: 4 } });
      oao.push([]);
      repO.groups.forEach(function (g) {
        var hdrRow = oao.length;
        var sumTxt = g.groups.filter(function (x) { return x.count > 0; }).map(function (x) { return x.name + ' ' + x.count + '명'; }).join(' · ');
        oao.push([S.settings.grade + '학년 ' + g.label + ' · ' + g.count + '명 (남 ' + g.male + ' · 여 ' + g.female + ') → 배정 ' + g.placed + '명' + (g.unplaced ? ' · 미배정 ' + g.unplaced + '명' : '') + (sumTxt ? ' — ' + sumTxt : '')]);
        omerges.push({ s: { r: hdrRow, c: 0 }, e: { r: hdrRow, c: 4 } });
        oao.push(['새 반', '번호', '이름', '성별', '비고']);
        g.groups.forEach(function (grp) {
          if (!grp.students.length) {
            oao.push([grp.name + ' (0명)', '', '없음', '', '']);
            return;
          }
          var startRow = oao.length;
          grp.students.forEach(function (s, idx) {
            oao.push([idx === 0 ? (grp.name + ' (' + grp.count + '명)') : '', s.num, s.name || '이름 없음', s.gender || '', idx === 0 ? noteText(s) : '']);
          });
          if (grp.count > 1) omerges.push({ s: { r: startRow, c: 0 }, e: { r: startRow + grp.count - 1, c: 0 } });
        });
        oao.push(['합계', g.placed + '명', '', '', g.transfers.length ? ('전출 예정(편성 제외): ' + g.transfers.map(function (s) { return s.num + '번 ' + (s.name || '이름 없음'); }).join(', ')) : '']);
        oao.push([]);
      });
      var wsO = XLSX.utils.aoa_to_sheet(oao);
      wsO['!merges'] = omerges;
      wsO['!cols'] = [{ wch: 14 }, { wch: 6 }, { wch: 12 }, { wch: 6 }, { wch: 34 }];
      XLSX.utils.book_append_sheet(wb, wsO, '출신 반별 배정표');

      XLSX.writeFile(wb, '반편성_' + S.settings.targetGrade + '학년_' + todayYMD() + '.xlsx');
      toast('엑셀 파일을 내려받았어요 — 시트 ' + wb.SheetNames.length + '개', 'ok');
    } catch (err) {
      console.warn(err);
      toast('엑셀 파일을 만들지 못했어요: ' + (err && err.message ? err.message : err), 'err');
    }
  }

  function buildHwpxData() {
    var stats = computeStats(S.placement.byId);
    var order = S.ui.exportOrder || 'num';
    var exportTraits = S.settings.traits.filter(function (t) { return t.active && t.exportOn; });
    var classes = stats.cls.map(function (c) {
      var sorted = sortStudents(c.students, order);
      return {
        name: c.name, male: c.male, female: c.female, count: c.count, burden: c.burden,
        students: sorted.map(function (s, idx) {
          return {
            num: idx + 1, name: s.name || '이름 없음', gender: s.gender || '-',
            traits: traitSummaryText(s, exportTraits) || '-',
            from: s.fromClass + '반 ' + s.num + '번', note: noteText(s)
          };
        })
      };
    });
    function mkRow(label, vals) {
      var nums = vals.map(function (v) { return Number(v) || 0; });
      var mx = Math.max.apply(null, nums), mn = Math.min.apply(null, nums);
      return { label: label, values: vals, max: mx, min: mn, diff: round1(mx - mn) };
    }
    var statsRows = [];
    statsRows.push(mkRow('인원', stats.cls.map(function (c) { return c.count; })));
    statsRows.push(mkRow('남', stats.cls.map(function (c) { return c.male; })));
    statsRows.push(mkRow('여', stats.cls.map(function (c) { return c.female; })));
    S.settings.traits.filter(function (t) { return t.active && (t.balance || t.exportOn); }).forEach(function (t) {
      statsRows.push(mkRow(t.icon + ' ' + t.name, stats.cls.map(function (c) { return c.traitCounts[t.id] || 0; })));
    });
    statsRows.push(mkRow('부담', stats.cls.map(function (c) { return c.burden; })));
    if (stats.hasRank) {
      if (stats.rankDiffs.m !== null) statsRows.push(mkRow('남 등수 합', stats.cls.map(function (c) { return c.rankM; })));
      if (stats.rankDiffs.f !== null) statsRows.push(mkRow('여 등수 합', stats.cls.map(function (c) { return c.rankF; })));
    }
    var totalM = 0, totalF = 0;
    stats.cls.forEach(function (c) { totalM += c.male; totalF += c.female; });
    var subtitle = todayYMD() + ' · 총 ' + stats.totals.count + '명 (남 ' + totalM + ' · 여 ' + totalF + ') · 인원 ' + stats.diffs.count + '차 · 남 ' + stats.diffs.male + '차 · 여 ' + stats.diffs.female + '차 · 부담 ' + stats.diffs.burden + '차';
    var condLine = stats.violations.length
      ? '⚠ 걸어 둔 조건 ' + stats.violations.length + '건을 어겼어요 — ' + stats.violations.map(function (v) { return v.text; }).join(' / ')
      : '✅ 걸어 둔 조건을 모두 지켰어요';
    var transfers = S.students.filter(function (s) { return s.transfer; });
    var notes = ['• 얼굴 사진은 이 한글 파일에 들어가지 않습니다. 사진은 앱의 「인쇄(PDF 저장)」에서 확인하세요.'];
    if (stats.rules.length) notes.push(stats.violations.length ? '• 걸어 둔 조건 ' + stats.rules.length + '건 중 ' + stats.violations.length + '건을 어겼습니다.' : '• 걸어 둔 조건 ' + stats.rules.length + '건을 모두 지켰습니다.');
    else notes.push('• 걸어 둔 분리·동반 조건은 없습니다.');
    if (transfers.length) notes.push('• 전출 예정(편성 제외): ' + transfers.map(function (s) { return studentLabel(s); }).join(', '));
    return {
      title: S.settings.targetGrade + '학년 반편성표',
      subtitle: subtitle, condLine: condLine, classes: classes, statsRows: statsRows,
      ruleRows: ruleResultRows(stats), notes: notes, footer: '반편성 웹앱 · ' + todayYMD(),
      previewText: S.settings.targetGrade + '학년 반편성표\n' + subtitle + '\n' + classes.map(function (c) { return c.name + ' ' + c.count + '명(남' + c.male + '·여' + c.female + ')'; }).join(' · ')
    };
  }
  function exportHwpx() {
    if (!requirePlacement()) return;
    if (!window.ClassGroupHWPX) { toast('한글 파일 생성기를 불러오지 못했어요', 'err'); return; }
    toast('한글 파일을 만드는 중…');
    window.ClassGroupHWPX.build(buildHwpxData()).then(function (blob) {
      downloadBlob(blob, '반편성_' + S.settings.targetGrade + '학년_' + todayYMD() + '.hwpx');
      toast('한글(.hwpx) 파일을 내려받았어요', 'ok');
    }).catch(function (err) {
      console.warn(err);
      toast('한글 파일을 만들지 못했어요: ' + (err && err.message ? err.message : err), 'err');
    });
  }

  /* ── 인쇄(PDF) ── */
  var printMode = 'class';   // 'class' = 새 반별 명단 인쇄 · 'origin' = 출신 반별 배정표 인쇄 (v10)
  function buildPrintSheetHtml() {
    if (!S.placement) return '';
    var stats = computeStats(S.placement.byId);
    var order = S.ui.exportOrder || 'num';
    var K = stats.K;
    var cols = S.ui.printPerRow === 'auto' ? Math.min(3, K) : clamp(parseInt(S.ui.printPerRow, 10) || 3, 2, 6);
    var photosOn = S.ui.printPhotos !== false;
    var violIds = {};
    stats.violations.forEach(function (v) { if (v.rule) { violIds[v.rule.a] = true; violIds[v.rule.b] = true; } });
    var tm = 0, tf = 0; stats.cls.forEach(function (c) { tm += c.male; tf += c.female; });
    var classesHtml = stats.cls.map(function (c) {
      var list = sortStudents(c.students, order).map(function (s) {
        var ph = photos[s.id];
        var av = avatarColor(s.name, s.id);
        var g = s.gender === '여' ? 'girl' : s.gender === '남' ? 'boy' : 'none';
        var gt = s.gender === '여' ? '여' : s.gender === '남' ? '남' : '?';
        var pills = '';
        Object.keys(s.traits || {}).forEach(function (tid) {
          var t = findTrait(tid);
          if (t && t.active && s.traits[tid]) {
            var lv = Number(s.traits[tid]);
            pills += '<span class="ps-pill" style="' + traitStyle(tid) + '">' + esc(t.icon) + ' ' + esc(t.name) + (t.useGrades && lv ? ' ' + lv + '단계' : '') + '</span>';
          }
        });
        return '<div class="ps-stu' + (violIds[s.id] ? ' ps-viol' : '') + '">' +
          '<div class="ps-photo' + avColorClass(s) + '"' + avStyleAttr(s) + '>' +
            (ph && ph.data ? '<img src="' + ph.data + '" alt="" style="transform:scale(' + (ph.zoom || 1) + ')">' : '<span class="ph-avatar' + avClsName(s) + '">' + esc(avatarTextOf(s)) + '</span>') +
          '</div>' +
          '<div class="ps-who">' +
            '<div class="ps-line"><span class="ps-name">' + esc(s.name || '이름 없음') + '</span><span class="ps-g ' + g + '">' + gt + '</span><span class="ps-from">' + esc(s.fromClass) + '반 ' + esc(s.num) + '번</span></div>' +
            (pills ? '<div class="ps-traits">' + pills + '</div>' : '') +
          '</div>' +
          '</div>';
      }).join('');
      return '<div class="ps-class">' +
        '<div class="ps-cls-head"><span class="ps-cls-name">' + esc(c.name) + '</span><span class="ps-cls-meta">남 ' + c.male + ' · 여 ' + c.female + ' · 계 ' + c.count + '</span></div>' +
        (list || '<div class="ps-from" style="padding:6px 0">배정된 학생이 없어요</div>') +
        '</div>';
    }).join('');
    var transfers = S.students.filter(function (s) { return s.transfer; });
    var footLeft = (photosOn ? '얼굴 사진 포함' : '얼굴 사진 없음') + ' · ' + todayYMD();
    var footRight = transfers.length ? ('전출 예정(제외): ' + transfers.map(function (s) { return studentLabel(s); }).join(', ')) : '';
    return '<div class="print-sheet' + (photosOn ? '' : ' ps-none-photo') + '">' +
      '<div class="ps-head">' +
        '<h1>' + esc(S.settings.targetGrade) + '학년 반편성표</h1>' +
        '<div class="ps-sub">' + todayYMD() + ' · ' + stats.totals.count + '명 (남 ' + tm + ' · 여 ' + tf + ') · 인원 ' + stats.diffs.count + '차 · 남 ' + stats.diffs.male + '차 · 여 ' + stats.diffs.female + '차 · 부담 ' + stats.diffs.burden + '차</div>' +
        '<div class="ps-cond ' + (stats.ok ? 'ok' : 'bad') + '">' + (stats.ok ? '✅ 걸어 둔 조건을 모두 지켰어요' : '⚠️ 걸어 둔 조건 ' + stats.violations.length + '건을 어겼어요 — ' + esc(stats.violations.map(function (v) { return v.text; }).join(' / '))) + '</div>' +
      '</div>' +
      '<div class="ps-grid" style="--cols:' + cols + '">' + classesHtml + '</div>' +
      '<div class="ps-foot"><span>' + esc(footLeft) + '</span><span>' + esc(footRight) + '</span></div>' +
      '</div>';
  }
  function renderPrintPreview() {
    var prev = $('#printPreview'); if (!prev) return;
    if (!S.placement) {
      prev.innerHTML = '<div class="print-sheet" style="min-width:0"><div style="padding:26px 10px;text-align:center;color:#7c7266;font-weight:800">③ 나누기에서 반을 나누면 여기에 인쇄 미리보기가 나와요.</div></div>';
      $('#printStage').innerHTML = '';
      return;
    }
    var html = buildPrintSheetHtml();
    prev.innerHTML = html;
    $('#printStage').innerHTML = html;
  }
  function preparePrintStage() {
    if (S.placement) $('#printStage').innerHTML = printMode === 'origin' ? buildOriginPrintSheetsHtml() : buildPrintSheetHtml();
    else $('#printStage').innerHTML = '';
  }
  function doPrint() {
    if (!requirePlacement()) return;
    printMode = 'class';
    preparePrintStage();
    setTimeout(function () { window.print(); }, 40);
  }

  /* ── 출신 반별 배정표 (v10): 출신 반 1개 = A4 1쪽, 새 1~N반별로 누가 갔는지 ── */
  function buildOriginReport() {
    var stats = computeStats(S.placement.byId);
    var order = S.ui.exportOrder || 'num';
    var origins = originClassList();
    var groups = origins.map(function (o) {
      var placed = 0;
      var newGroups = stats.cls.map(function (c) {
        var arr = c.students.filter(function (s) { return String(s.fromClass) === o.key; });
        placed += arr.length;
        return { idx: c.idx, name: c.name, count: arr.length, students: sortStudents(arr, order) };
      });
      var transfers = S.students.filter(function (s) { return s.transfer && String(s.fromClass) === o.key; });
      return { key: o.key, label: o.label, count: o.count, male: o.male, female: o.female, placed: placed, unplaced: o.count - placed, groups: newGroups, transfers: transfers };
    });
    return { stats: stats, order: order, groups: groups };
  }
  function originSheetHtml(g, stats) {
    var cols = Math.max(1, Math.min(4, stats.K));
    var blocks = g.groups.map(function (grp) {
      var rows = grp.students.map(function (s) {
        var gcls = s.gender === '여' ? 'girl' : s.gender === '남' ? 'boy' : 'none';
        var gtxt = s.gender === '여' ? '여' : s.gender === '남' ? '남' : '?';
        return '<div class="po-stu"><span class="po-num">' + esc(s.num) + '번</span><span class="po-name">' + esc(s.name || '이름 없음') + '</span><span class="ps-g po-g ' + gcls + '">' + gtxt + '</span>' + (s.note ? '<span class="po-note">' + esc(s.note) + '</span>' : '') + '</div>';
      }).join('');
      return '<div class="po-cls' + (grp.count ? '' : ' po-zero') + '" data-new-class="' + grp.idx + '">' +
        '<div class="po-cls-head"><span class="po-cls-name">' + esc(grp.name) + '</span><span class="po-cls-count">' + grp.count + '명</span></div>' +
        (rows || '<div class="po-empty">없음</div>') +
        '</div>';
    }).join('');
    var sumLine = g.groups.filter(function (x) { return x.count > 0; }).map(function (x) { return esc(x.name) + ' ' + x.count + '명'; }).join(' · ');
    return '<div class="print-sheet po-sheet" data-origin="' + esc(g.key) + '">' +
      '<div class="ps-head">' +
        '<h1>' + esc(S.settings.grade) + '학년 ' + esc(g.label) + ' → ' + esc(S.settings.targetGrade) + '학년 배정 현황</h1>' +
        '<div class="ps-sub">' + todayYMD() + ' · 우리 반 ' + g.count + '명 (남 ' + g.male + ' · 여 ' + g.female + ') · 배정 ' + g.placed + '명' + (g.unplaced ? ' · 미배정 ' + g.unplaced + '명' : '') + (sumLine ? ' — ' + sumLine : '') + '</div>' +
      '</div>' +
      '<div class="po-grid" style="--cols:' + cols + '">' + blocks + '</div>' +
      (g.transfers.length ? '<div class="po-transfer">🚪 전출 예정(편성 제외): ' + g.transfers.map(function (s) { return esc(s.num + '번 ' + (s.name || '이름 없음')); }).join(', ') + '</div>' : '') +
      '<div class="ps-foot"><span>' + esc(S.settings.grade) + '학년 ' + esc(g.label) + ' · ' + g.count + '명 중 ' + g.placed + '명 배정' + (g.transfers.length ? ' · 전출 ' + g.transfers.length + '명' : '') + '</span><span>반편성 웹앱 · ' + todayYMD() + '</span></div>' +
      '</div>';
  }
  /* ── v15: 출신 반별 배정 한눈에 보기 — 모든 출신 반을 A4 한 장 표로 (세로줄 = 출신 반, 가로줄 = 새 반, 칸 안 = 올해 번호+이름) ── */
  function originSummarySheetHtml(rep) {
    var stats = rep.stats;
    var origins = rep.groups;
    var placed = origins.reduce(function (n, g) { return n + (g.placed || 0); }, 0);
    var unplaced = origins.reduce(function (n, g) { return n + (g.unplaced || 0); }, 0);
    var head = '<tr>' +
      '<th class="po-mx-corner" scope="col"><span>새 반 ↓</span><span>출신 반 →</span></th>' +
      origins.map(function (g) {
        var no = fromClassColorNo({ fromClass: g.key });
        return '<th class="po-mx-oh" scope="col" data-origin="' + esc(g.key) + '">' +
          '<span class="po-mx-obadge' + (no ? ' av-c' + no : '') + '">' + esc(g.label) + '</span>' +
          '<span class="po-mx-oc">' + g.count + '명</span></th>';
      }).join('') + '</tr>';
    var rows = stats.cls.map(function (c) {
      var cells = origins.map(function (g) {
        var grp = null;
        g.groups.forEach(function (x) { if (x.idx === c.idx) grp = x; });
        var list = grp ? grp.students : [];
        var items = list.map(function (s) {
          return '<span class="po-mx-stu"><span class="po-mx-num">' + esc(s.num) + '</span><span class="po-mx-name">' + esc(s.name || '이름 없음') + '</span></span>';
        }).join('');
        return '<td class="po-mx-cell' + (list.length ? '' : ' po-mx-none') + '" data-origin="' + esc(g.key) + '" data-new-class="' + c.idx + '">' +
          (items || '<span class="po-mx-dash">—</span>') + '</td>';
      }).join('');
      return '<tr>' +
        '<th class="po-mx-rh" scope="row"><span class="po-mx-rname">' + esc(c.name) + '</span><span class="po-mx-rc">' + c.count + '명</span></th>' +
        cells + '</tr>';
    }).join('');
    var trans = origins.filter(function (g) { return g.transfers.length; }).map(function (g) {
      return esc(g.label) + ' ' + g.transfers.map(function (s) { return esc(s.num + '번 ' + (s.name || '이름 없음')); }).join(', ');
    });
    return '<div class="print-sheet po-sheet po-summary-sheet" data-origin="summary" data-layout="one">' +
      '<div class="ps-head">' +
        '<h1>' + esc(S.settings.grade) + '학년 → ' + esc(S.settings.targetGrade) + '학년 출신 반별 배정 한눈에 보기</h1>' +
        '<div class="ps-sub">' + todayYMD() + ' · 출신 반 ' + origins.length + '개 → ' + esc(S.settings.targetGrade) + '학년 ' + stats.K + '개 반 · ' + stats.totals.count + '명 (남 ' + stats.totals.male + ' · 여 ' + stats.totals.female + ') · 배정 ' + placed + '명' + (unplaced ? ' · 미배정 ' + unplaced + '명' : '') + '</div>' +
      '</div>' +
      '<table class="po-mx"><thead>' + head + '</thead><tbody>' + rows + '</tbody></table>' +
      (trans.length ? '<div class="po-transfer">🚪 전출 예정(편성 제외): ' + trans.join(' · ') + '</div>' : '') +
      '<div class="po-mx-legend">세로줄 = 올해(출신) 반 · 가로줄 = 새 반 · 칸 안 숫자 = 올해 번호 · 출신 반 색은 앱의 6색과 같아요</div>' +
      '<div class="ps-foot"><span>' + esc(S.settings.grade) + '학년 ' + origins.map(function (g) { return esc(g.label) + ' ' + g.placed + '명'; }).join(' · ') + '</span><span>반편성 웹앱 · ' + todayYMD() + '</span></div>' +
      '</div>';
  }
  function buildOriginPrintSheetsHtml() {
    if (!S.placement) return '';
    var rep = buildOriginReport();
    var key = S.ui.originPrintClass == null ? 'all' : String(S.ui.originPrintClass);
    var layout = S.ui.originPrintLayout === 'pages' ? 'pages' : 'one';
    if (key === 'all' && layout === 'one') return originSummarySheetHtml(rep);   // v15: 전체 = 한 장에 한눈에
    var list = rep.groups;
    if (key !== 'all') list = list.filter(function (g) { return g.key === key; });
    if (!list.length) {
      return '<div class="print-sheet po-sheet" data-origin="none"><div style="padding:26px 10px;text-align:center;color:#7c7266;font-weight:800">③ 나누기에서 반을 나누면 출신 반별 배정표가 여기에 나와요.</div></div>';
    }
    return list.map(function (g) { return originSheetHtml(g, rep.stats); }).join('');
  }
  function renderOriginPrintPreview() {
    var prev = $('#originPrintPreview'); if (!prev) return;
    var sel = $('#originPrintClassSelect');
    var origins = originClassList();
    var cur = S.ui.originPrintClass == null ? 'all' : String(S.ui.originPrintClass);
    if (cur !== 'all' && !origins.some(function (o) { return o.key === cur; })) { cur = 'all'; S.ui.originPrintClass = 'all'; }
    var layout = S.ui.originPrintLayout === 'pages' ? 'pages' : 'one';
    if (sel) {
      sel.innerHTML = '<option value="all">전체 — 한 장에 한눈에</option>' +
        '<option value="all:pages">전체 — 반별 1쪽씩 (' + origins.length + '쪽)</option>' +
        origins.map(function (o) {
          return '<option value="' + esc(o.key) + '">' + esc(o.label) + ' (' + o.count + '명)</option>';
        }).join('');
      sel.value = cur === 'all' ? (layout === 'pages' ? 'all:pages' : 'all') : cur;
    }
    var ready = !!S.placement && Object.keys(S.placement.byId || {}).length > 0;
    var btn = $('#originPrintBtn'); if (btn) btn.disabled = !ready;
    if (!ready) {
      prev.innerHTML = '<div class="print-sheet" style="min-width:0"><div style="padding:26px 10px;text-align:center;color:#7c7266;font-weight:800">③ 나누기에서 반을 나누면 출신 반별 배정표 미리보기가 여기에 나와요.</div></div>';
      return;
    }
    prev.innerHTML = buildOriginPrintSheetsHtml();
  }
  function doOriginPrint() {
    if (!requirePlacement()) return;
    printMode = 'origin';
    preparePrintStage();
    setTimeout(function () { window.print(); }, 40);
  }
  function printOriginFromBoard() {
    if (!requirePlacement()) return;
    var bf = S.ui.boardFilter == null ? 'all' : String(S.ui.boardFilter);
    S.ui.originPrintClass = bf;
    if (bf === 'all') S.ui.originPrintLayout = 'one';   // v15: 필터 '전체'에서 인쇄 버튼 → 출신 반 전체를 한 장에
    saveSoon();
    renderOriginPrintPreview();
    doOriginPrint();
  }

  function renderExport() {
    var sum = $('#exportSummary');
    $('#exportOrderSelect').value = S.ui.exportOrder || 'num';
    $('#printPerRowSelect').value = S.ui.printPerRow || 'auto';
    $('#printPhotosToggle').checked = S.ui.printPhotos !== false;
    var ready = !!S.placement && Object.keys(S.placement.byId || {}).length > 0;
    ['#exportXlsxBtn', '#exportHwpxBtn', '#printBtn', '#originPrintBtn'].forEach(function (sel) { var b = $(sel); if (b) b.disabled = !ready; });
    if (!ready) {
      sum.innerHTML = '아직 나눈 결과가 없어요. <b>③ 나누기</b>에서 <b>🎲 자동으로 나누기</b>를 먼저 눌러 주세요.';
    } else {
      var st = computeStats(S.placement.byId);
      var names = st.names;
      var transfers = S.students.filter(function (s) { return s.transfer; }).length;
      sum.innerHTML = '<b>' + esc(S.settings.targetGrade) + '학년</b> · ' + esc(names[0]) + (st.K > 1 ? '~' + esc(names[st.K - 1]) : '') + ' (' + st.K + '반) · <b>' + st.totals.count + '명</b> (남 ' + st.totals.male + ' · 여 ' + st.totals.female + ')' + (transfers ? ' · 전출 제외 ' + transfers + '명' : '') +
        '<br>인원 ' + st.diffs.count + '차 · 남 ' + st.diffs.male + '차 · 여 ' + st.diffs.female + '차 · 부담 ' + st.diffs.burden + '차 · ' +
        (st.ok ? '✅ 걸어 둔 조건 모두 지킴' : '⚠️ 조건 ' + st.violations.length + '건 위반') +
        (st.unplaced.length ? ' · 미배정 ' + st.unplaced.length + '명' : '');
    }
    renderPrintPreview();
    renderOriginPrintPreview();
  }

  /* ── 백업(JSON, 사진 포함) ── */
  function backupDownload() {
    var st = JSON.parse(JSON.stringify(S));
    delete st.candidates; st.chosenCandidate = -1;
    delete st.undoStack;   // v16: 되돌리기 스택은 이 기기 전용이라 백업에 담지 않아요
    var data = { app: 'class-group', version: 1, exportedAt: new Date().toISOString(), scoreMode: scoreMode(), state: st, photos: photos };
    var blob = new Blob([JSON.stringify(data)], { type: 'application/json' });
    downloadBlob(blob, '반편성_백업_' + todayYMD() + '.json');
    toast('백업 파일을 내려받았어요 (학생 ' + S.students.length + '명 · 사진 ' + Object.keys(photos).length + '장 · ' + scoreWord() + ' 기준)', 'ok');
  }
  function handleBackupFile(file) {
    file.text().then(function (txt) {
      var data;
      try { data = JSON.parse(txt); } catch (e) { toast('백업 파일을 읽지 못했어요 (백업 파일 형식이 아니에요)', 'err'); return; }
      if (!data || data.app !== 'class-group' || !data.state) { toast('이 앱의 백업 파일이 아니에요', 'err'); return; }
      modalState = { type: 'backupConfirm', data: data };
      renderModal();
    }).catch(function (e) { console.warn(e); toast('백업 파일을 읽지 못했어요', 'err'); });
  }
  function backupConfirmHtml() {
    var d = modalState.data;
    var st = d.state || {};
    var ns = (st.students || []).length;
    var nph = d.photos && typeof d.photos === 'object' ? Object.keys(d.photos).length : 0;
    var sset = st.settings || {};
    var bMode = backupScoreMode(d);
    var body = '<div class="confirm-text">백업 파일에서 학생 <b>' + ns + '명</b> · 사진 <b>' + nph + '장</b> · 규칙 <b>' + ((st.rules || []).length) + '건</b>' +
      ' · 설정 (' + esc(sset.grade || '?') + '→' + esc(sset.targetGrade || '?') + '학년, ' + esc(sset.targetClassCount || '?') + '반)' + (st.placement && st.placement.byId && Object.keys(st.placement.byId).length ? ' · 나눈 결과' : '') + '을 찾았어요.<br><br>' +
      '지금 이 브라우저에 있는 <b>학생 ' + S.students.length + '명 · 사진 ' + Object.keys(photos).length + '장</b>은 지워지고 백업 내용으로 바뀝니다. 불러올까요?<br><br>' +
      '<span class="hint">이 백업의 성적 기준: <b>' + scoreWord(bMode) + '</b> (' + (bMode === 'rank' ? '1등=상위' : '큰 숫자=상위') + ')' + (bMode !== scoreMode() ? ' — 불러오면 이 앱도 ' + scoreWord(bMode) + ' 기준으로 바뀌어요.' : '') + '</span><br>' +
      '<span class="hint">여러 반 파일을 이어 합치려면 ④ 내보내기의 <b>➕ 다른 반 파일 이어 합치기</b>를 눌러 주세요.</span></div>';
    return modalShellHtml('⬆ 백업 불러오기 (덮어쓰기)', body, '<button class="btn" data-modal-close>취소</button><button class="btn primary" data-act="backup-confirm">⬆ 덮어쓰기</button>', '');
  }
  function applyBackupRestore() {
    if (!modalState || modalState.type !== 'backupConfirm') return;
    var curTab = S.ui.tab;
    var data = modalState.data;
    // 예전 백업(state.meta.scoreMode 없음)은 파일의 scoreMode 또는 '점수' 기준 그대로 복원해요.
    var rawState = data.state;
    if (rawState && typeof rawState === 'object') {
      var hasMetaMode = rawState.meta && (rawState.meta.scoreMode === 'rank' || rawState.meta.scoreMode === 'score');
      if (!hasMetaMode) {
        var bm = (data.scoreMode === 'rank' || data.scoreMode === 'score') ? data.scoreMode : 'score';
        rawState = Object.assign({}, rawState, { meta: Object.assign({}, rawState.meta || {}, { scoreMode: bm }) });
      }
    }
    var ns = normalizeState(rawState);
    ns.ui.tab = curTab;
    ns.undoStack = [];   // v16: 덮어쓴 백업 기준으로는 이전 되돌리기 기록을 쓰지 않아요
    S = ns;
    var newPhotos = {};
    if (data.photos && typeof data.photos === 'object') {
      Object.keys(data.photos).forEach(function (id) {
        var p = data.photos[id];
        if (p && typeof p.data === 'string' && p.data.indexOf('data:image/') === 0 && ns.students.some(function (s) { return s.id === id; })) {
          newPhotos[id] = { data: p.data, zoom: clamp(Number(p.zoom) || 1, 1, 2) };
        }
      });
    }
    photos = newPhotos;
    Promise.all([idbClear('photos'), idbClear('kv')]).then(function () {
      var jobs = [idbPut('kv', 'state', S)];
      Object.keys(photos).forEach(function (id) { jobs.push(idbPut('photos', id, photos[id])); });
      return Promise.all(jobs);
    }).then(function () {
      closeModal();
      setTab(curTab, true);
      refreshCurrentTab();
      updateTabBadges();
      toast('백업을 불러왔어요 — 학생 ' + S.students.length + '명 · 사진 ' + Object.keys(photos).length + '장', 'ok');
    }).catch(function (e) { console.warn(e); toast('백업을 저장하지 못했어요', 'err'); });
  }

  /* ── 다른 반 파일 이어 합치기 (병합 · 기존 자료 유지 · 배치 유지 선택) ── */
  function normMergeText(v) { return String(v == null ? '' : v).replace(/\s+/g, ' ').trim(); }
  function normMergeName(v) { return String(v == null ? '' : v).replace(/\s+/g, '').toLowerCase(); }
  function normMergeNum(v) { return String(v == null ? '' : v).replace(/\s+/g, '').trim(); }
  function mergeIdxAdd(idx, s) {
    var nm = normMergeName(s.name), num = normMergeNum(s.num), cls = Number(s.fromClass) || 1;
    if (!nm) return;
    var nk = cls + '|' + nm;
    (idx.byName[nk] = idx.byName[nk] || []).push(s.id);
    if (num !== '') {
      var fk = cls + '|' + num + '|' + nm;
      (idx.full[fk] = idx.full[fk] || []).push(s.id);
    }
  }
  function makeMergeIndex() {
    var idx = { full: {}, byName: {} };
    S.students.forEach(function (s) { mergeIdxAdd(idx, s); });
    return idx;
  }
  function findMergeDup(idx, s) {
    var nm = normMergeName(s.name), num = normMergeNum(s.num), cls = Number(s.fromClass) || 1;
    if (!nm) return null;
    if (num !== '') {
      var fk = cls + '|' + num + '|' + nm;
      if (idx.full[fk] && idx.full[fk].length) return idx.full[fk][0];
    }
    var nk = cls + '|' + nm;
    if (idx.byName[nk] && idx.byName[nk].length) return idx.byName[nk][0];
    return null;
  }
  function mergePlacementMap(st) {
    return (st && st.placement && typeof st.placement === 'object' && st.placement.byId && typeof st.placement.byId === 'object') ? st.placement.byId : null;
  }
  function mergePlacementInfo(data) {
    var st = data && data.state ? data.state : {};
    var students = Array.isArray(st.students) ? st.students : [];
    var pl = mergePlacementMap(st);
    if (!pl) return { count: 0, minIdx: -1, maxIdx: -1, k: 0 };
    var byOld = {};
    students.forEach(function (s) { if (s && typeof s === 'object' && s.id != null) byOld[String(s.id)] = s; });
    var count = 0, minIdx = 99, maxIdx = -1;
    Object.keys(pl).forEach(function (oid) {
      var s = byOld[oid];
      if (!s || s.transfer) return;
      var idx = parseInt(pl[oid], 10);
      if (!isFinite(idx) || idx < 0 || idx >= 15) return;
      count++;
      if (idx < minIdx) minIdx = idx;
      if (idx > maxIdx) maxIdx = idx;
    });
    if (!count) return { count: 0, minIdx: -1, maxIdx: -1, k: 0 };
    var k = Math.max(maxIdx + 1, parseInt((st.settings || {}).targetClassCount, 10) || 0);
    return { count: count, minIdx: minIdx, maxIdx: maxIdx, k: clamp(k, 0, 15) };
  }
  function mergeRangeText(minIdx, maxIdx) {
    if (minIdx < 0 || maxIdx < 0) return '';
    return minIdx === maxIdx ? ((minIdx + 1) + '반') : ((minIdx + 1) + '~' + (maxIdx + 1) + '반');
  }
  function handleMergeFiles(fileList) {
    var files = Array.prototype.slice.call(fileList || []);
    if (!files.length) { toast('합칠 백업 파일(.json)을 골라 주세요', 'err'); return; }
    clearTimeout(saveTimer);
    Promise.all(files.map(function (f) {
      return f.text().then(function (txt) { return { name: f.name, txt: txt }; })
        .catch(function () { return { name: f.name, err: '파일을 읽지 못했어요' }; });
    })).then(function (read) {
      var pv = {
        files: [], okFiles: 0, badFiles: 0, hasPlacement: false, placedTotal: 0, needK: 0,
        studentsTotal: 0, photosTotal: 0, rulesTotal: 0, newTraitsTotal: 0, newTraitNames: []
      };
      var seenTraitKeys = {};
      S.settings.traits.forEach(function (t) { seenTraitKeys['id:' + t.id] = true; seenTraitKeys['nm:' + normMergeName(t.name)] = true; });
      read.forEach(function (rd) {
        var fr = { name: rd.name, ok: false, err: rd.err || '', data: null, students: 0, photos: 0, rules: 0, newTraits: [], placed: 0, plMin: -1, plMax: -1, fileK: 0, srcMode: '', convCount: 0 };
        if (!fr.err) {
          var data = null;
          try { data = JSON.parse(rd.txt); } catch (e) { fr.err = 'JSON 형식이 아니에요'; }
          if (!fr.err && (!data || typeof data !== 'object' || data.app !== 'class-group' || !data.state || typeof data.state !== 'object')) fr.err = '이 앱의 반편성 백업 파일이 아니에요';
          if (!fr.err && !Array.isArray(data.state.students)) fr.err = '학생 목록이 없는 파일이에요';
          if (!fr.err) {
            fr.ok = true; fr.data = data;
            var st = data.state;
            var impStudents = st.students.filter(function (x) { return x && typeof x === 'object'; });
            var impPhotos = (data.photos && typeof data.photos === 'object') ? data.photos : {};
            fr.students = impStudents.length;
            // 파일의 성적 기준(등수/점수)이 지금 앱과 다르면 몇 명을 바꿔야 하는지 미리 알려 줘요.
            fr.srcMode = backupScoreMode(data);
            if (fr.srcMode !== scoreMode()) fr.convCount = impStudents.filter(hasScoreVal).length;
            fr.photos = impStudents.filter(function (x) { var p = impPhotos[String(x.id)]; return p && typeof p.data === 'string' && p.data.indexOf('data:image/') === 0; }).length;
            fr.rules = (Array.isArray(st.rules) ? st.rules : []).filter(function (r) { return r && (r.type === 'separate' || r.type === 'pair'); }).length;
            var impTraits = (st.settings && Array.isArray(st.settings.traits)) ? st.settings.traits : [];
            impTraits.forEach(function (t) {
              if (!t || typeof t !== 'object') return;
              var nm = normMergeText(t.name);
              if (!nm) return;
              var oldId = String(t.id == null ? '' : t.id);
              if (seenTraitKeys['id:' + oldId] || seenTraitKeys['nm:' + normMergeName(nm)]) return;
              seenTraitKeys['id:' + oldId] = true; seenTraitKeys['nm:' + normMergeName(nm)] = true;
              fr.newTraits.push({ icon: String(t.icon || '🏷️'), name: nm });
            });
            var pi = mergePlacementInfo(data);
            fr.placed = pi.count; fr.plMin = pi.minIdx; fr.plMax = pi.maxIdx; fr.fileK = pi.k;
            if (pi.count > 0) {
              pv.hasPlacement = true; pv.placedTotal += pi.count;
              if (pi.k > pv.needK) pv.needK = pi.k;
            }
            pv.okFiles++; pv.studentsTotal += fr.students; pv.photosTotal += fr.photos; pv.rulesTotal += fr.rules;
            pv.newTraitsTotal += fr.newTraits.length;
            fr.newTraits.forEach(function (t) { pv.newTraitNames.push(t.icon + ' ' + t.name); });
          } else pv.badFiles++;
        } else pv.badFiles++;
        pv.files.push(fr);
      });
      if (!pv.okFiles) {
        var badOut = { files: pv.files, okFiles: 0, badFiles: pv.badFiles, added: 0, photos: 0, rules: 0, skipped: 0, ruleDup: 0, ruleUnresolved: 0, traits: [], photoFilled: 0, memoFilled: 0, classBefore: S.settings.classCount, classAfter: S.settings.classCount, targetBefore: S.settings.targetClassCount, targetAfter: S.settings.targetClassCount, hadPlacement: !!S.placement, total: S.students.length, placementApplied: 0, placementSkipped: 0, placementRange: '', placementSkippedByChoice: 0, unplacedNew: 0, hasPlacementNow: !!S.placement };
        modalState = { type: 'mergeResult', report: badOut };
        renderModal();
        toast(mergeToastText(badOut), 'err');
        return;
      }
      modalState = { type: 'mergeConfirm', preview: pv, keepPlacement: !!pv.hasPlacement };
      renderModal();
    }).catch(function (e) { console.warn(e); toast('백업 파일을 읽지 못했어요', 'err'); });
  }
  function mergeOneBackup(data, idx, photoJobs, opts) {
    opts = opts || {};
    var stats = { added: 0, addedIds: [], photos: 0, photoFilled: 0, memoFilled: 0, rules: 0, ruleDup: 0, ruleUnresolved: 0, skipped: 0, traits: [], maxClass: 0, placed: 0, placedSkipped: 0, rawPlaced: 0, fileK: 0, plMin: -1, plMax: -1, scoreFrom: '', scoreConverted: 0 };
    var st = data.state || {};
    var impStudents = Array.isArray(st.students) ? st.students : [];
    var impRules = Array.isArray(st.rules) ? st.rules : [];
    var impTraits = (st.settings && Array.isArray(st.settings.traits)) ? st.settings.traits : [];
    var impPhotos = (data.photos && typeof data.photos === 'object') ? data.photos : {};
    var impPlMap = mergePlacementMap(st);
    // 파일의 성적 기준이 지금 앱과 다르면(점수 파일 ↔ 등수 앱) 방향이 뒤집히지 않게 같은 성별 안에서 순서를 지키며 바꿔요.
    var srcMode = backupScoreMode(data), dstMode = scoreMode();
    var convMap = null;
    if (srcMode !== dstMode) {
      var tmpS = [];
      impStudents.forEach(function (raw) {
        if (!raw || typeof raw !== 'object' || !hasScoreVal(raw)) return;
        tmpS.push({ id: String(raw.id == null ? '' : raw.id), num: raw.num, gender: (raw.gender === '남' || raw.gender === '여') ? raw.gender : '', fromClass: raw.fromClass, score: Number(raw.score) });
      });
      convertStudentScores(tmpS, srcMode, dstMode);
      convMap = {};
      tmpS.forEach(function (t) { convMap[t.id] = t.score; });
    }

    // 1) 특성: id 또는 이름이 같은 기존 특성에 맞추고(기존 설정은 그대로), 없던 특성만 새로 더해요.
    var traitMap = {};
    impTraits.forEach(function (t) {
      if (!t || typeof t !== 'object') return;
      var oldId = String(t.id == null ? '' : t.id);
      var nmKey = normMergeName(t.name);
      var hit = null;
      if (oldId) { for (var i = 0; i < S.settings.traits.length; i++) { if (S.settings.traits[i].id === oldId) { hit = S.settings.traits[i]; break; } } }
      if (!hit && nmKey) { for (var j = 0; j < S.settings.traits.length; j++) { if (normMergeName(S.settings.traits[j].name) === nmKey) { hit = S.settings.traits[j]; break; } } }
      // 예전 백업의 이름(학습우수 · 학습부진)은 지금 기본 특성으로 이어 붙여요.
      if (!hit && (oldId === 't_learn_hi' || nmKey === '학습우수' || nmKey === '유니콘')) {
        for (var a1 = 0; a1 < S.settings.traits.length; a1++) if (S.settings.traits[a1].id === 't_learn_hi') { hit = S.settings.traits[a1]; break; }
      }
      if (!hit && (oldId === 't_learn_lo' || nmKey === '학습부진')) {
        for (var a2 = 0; a2 < S.settings.traits.length; a2++) if (S.settings.traits[a2].id === 't_learn_lo') { hit = S.settings.traits[a2]; break; }
      }
      // 예전 백업의 이름(다문화)은 지금 기본 특성(여자축구부)으로 이어 붙여요.
      if (!hit && (oldId === 't_multi' || oldId === 't_multicultural' || nmKey === '다문화' || nmKey === '여자축구부')) {
        for (var a3 = 0; a3 < S.settings.traits.length; a3++) if (S.settings.traits[a3].id === 't_multi') { hit = S.settings.traits[a3]; break; }
      }
      if (hit) {
        if (oldId) traitMap[oldId] = hit.id;
        return;
      }
      var nt = {
        id: uid('t'), icon: String(t.icon || '🏷️').slice(0, 4) || '🏷️', name: normMergeText(t.name).slice(0, 16) || '특성',
        active: t.active !== false, useGrades: !!t.useGrades, maxLevel: Number(t.maxLevel) === 2 ? 2 : 3, balance: t.balance !== false, exportOn: t.exportOn !== false,
        desc: normMergeText(t.desc || ''), headWeight: isFinite(Number(t.headWeight)) && Number(t.headWeight) > 0 ? Number(t.headWeight) : 1,
        w1: isFinite(Number(t.w1)) ? Number(t.w1) : 1, w2: isFinite(Number(t.w2)) ? Number(t.w2) : 2, w3: isFinite(Number(t.w3)) ? Number(t.w3) : 3,
        builtin: false
      };
      while (findTrait(nt.id)) nt.id = uid('t');
      S.settings.traits.push(nt);
      if (oldId) traitMap[oldId] = nt.id;
      stats.traits.push(nt);
    });

    // 2) 학생 + 얼굴 사진: 새 ID 를 만들고(파일마다 oldId → newId) 중복은 기존 학생을 살려요.
    var idMap = {};
    impStudents.forEach(function (raw) {
      if (!raw || typeof raw !== 'object') return;
      var ns0 = normalizeStudent(raw);
      var trOut = {};
      var rawTraits = (raw.traits && typeof raw.traits === 'object') ? raw.traits : {};
      Object.keys(rawTraits).forEach(function (oldTid) {
        var lv = rawTraits[oldTid];
        if (lv === '' || lv == null) return;
        var newTid = traitMap[oldTid] || (findTrait(oldTid) ? oldTid : null);
        if (newTid) { var dstT = findTrait(newTid); trOut[newTid] = clamp(Math.round(Number(lv)) || 1, 1, dstT ? traitMaxLevel(dstT) : 3); }
      });
      var oldId = String(raw.id == null ? '' : raw.id);
      var convScore = (convMap && oldId && Object.prototype.hasOwnProperty.call(convMap, oldId)) ? convMap[oldId] : ns0.score;
      var dupId = findMergeDup(idx, ns0);
      var impPh = (oldId && impPhotos[oldId] && typeof impPhotos[oldId].data === 'string' && impPhotos[oldId].data.indexOf('data:image/') === 0) ? impPhotos[oldId] : null;
      var fc = parseInt(ns0.fromClass, 10);
      if (isFinite(fc) && fc > stats.maxClass) stats.maxClass = fc;
      var finalId = null;
      if (dupId) {
        // 중복: 기존 학생 유지. 비어 있던 사진·비고만 살짝 채워요.
        if (impPh && !photos[dupId]) {
          var ph0 = { data: impPh.data, zoom: clamp(Number(impPh.zoom) || 1, 1, 2) };
          photos[dupId] = ph0;
          photoJobs.push({ id: dupId, photo: ph0 });
          stats.photos++; stats.photoFilled++;
        }
        var ex = byId(dupId);
        if (ex && !normMergeText(ex.note) && normMergeText(raw.note)) { ex.note = String(raw.note); stats.memoFilled++; }
        stats.skipped++;
        if (oldId) idMap[oldId] = dupId;
        finalId = dupId;
      } else {
        var newId = uid('s');
        while (byId(newId)) newId = uid('s');
        var ns = {
          id: newId, num: ns0.num, name: ns0.name, gender: ns0.gender, fromClass: ns0.fromClass,
          score: convScore, traits: trOut, note: ns0.note, transfer: !!ns0.transfer
        };
        S.students.push(ns);
        mergeIdxAdd(idx, ns);
        if (oldId) idMap[oldId] = newId;
        if (convMap && hasScoreVal(ns)) { stats.scoreConverted++; stats.scoreFrom = srcMode; }
        if (impPh) {
          var ph1 = { data: impPh.data, zoom: clamp(Number(impPh.zoom) || 1, 1, 2) };
          photos[newId] = ph1;
          photoJobs.push({ id: newId, photo: ph1 });
          stats.photos++;
        }
        stats.added++; stats.addedIds.push(newId);
        finalId = newId;
      }
      // 2-1) 나눈 반(그룹) 배치: 가져온 파일의 반 번호를 그대로 써서 지금 배치에 이어 붙여요.
      if (oldId && impPlMap && impPlMap[oldId] !== undefined && impPlMap[oldId] !== null && impPlMap[oldId] !== '') {
        var pidx = parseInt(impPlMap[oldId], 10);
        var finStu = finalId ? byId(finalId) : null;
        if (isFinite(pidx) && pidx >= 0 && pidx < 15 && finStu && !finStu.transfer) {
          stats.rawPlaced++;
          if (pidx > stats.plMax) stats.plMax = pidx;
          if (stats.plMin < 0 || pidx < stats.plMin) stats.plMin = pidx;
          if (opts.keepPlacement) {
            if (!S.placement) S.placement = { byId: {}, method: 'merged', at: Date.now() };
            if (!S.placement.byId) S.placement.byId = {};
            if (S.placement.byId[finalId] === undefined) { S.placement.byId[finalId] = pidx; stats.placed++; }
            else stats.placedSkipped++;
          }
        }
      }
    });

    // 3) 떼어 놓기 / 붙이기 규칙: oldId → newId 로 다시 이어 붙이고, 같은 쌍+종류는 건너뛰어요.
    impRules.forEach(function (r) {
      if (!r || (r.type !== 'separate' && r.type !== 'pair')) return;
      var na = idMap[String(r.a == null ? '' : r.a)];
      var nb = idMap[String(r.b == null ? '' : r.b)];
      if (!na || !nb || na === nb) { stats.ruleUnresolved++; return; }
      var lo = na < nb ? na : nb, hi = na < nb ? nb : na;
      var dup = S.rules.some(function (x) { var xa = x.a < x.b ? x.a : x.b, xb = x.a < x.b ? x.b : x.a; return x.type === r.type && xa === lo && xb === hi; });
      if (dup) { stats.ruleDup++; return; }
      S.rules.push({ id: uid('r'), type: r.type, a: na, b: nb, on: r.on !== false });
      stats.rules++;
    });
    if (stats.rawPlaced > 0) stats.fileK = clamp(Math.max(stats.plMax + 1, parseInt(((st.settings || {}).targetClassCount), 10) || 0), 0, 15);
    return stats;
  }
  function mergeToastText(out) {
    if (!out.okFiles) return '⚠️ 합칠 수 있는 백업 파일이 없어요 — 기존 자료 ' + out.total + '명은 그대로예요';
    var bad = out.badFiles ? ' · ⚠️ 못 읽은 파일 ' + out.badFiles + '개' : '';
    var s = '✅ ' + out.okFiles + '개 파일 합치기 완료: 학생 +' + out.added + '명 · 사진 +' + out.photos + '장 · 조건 +' + out.rules + '건';
    if (out.placementApplied > 0) {
      s += ' · 기존 그룹 배치 유지(' + out.placementRange + '에 그대로 합쳐짐 · 배치 +' + out.placementApplied + '명)';
      if (out.skipped) s += ' (중복 건너뜀 ' + out.skipped + '명)';
    } else {
      s += ' 추가 (중복 건너뜀 ' + out.skipped + '명)';
    }
    return s + ' · 전체 ' + out.total + '명' + bad;
  }
  function applyMergeFromPreview() {
    if (!modalState || modalState.type !== 'mergeConfirm') return;
    var pv = modalState.preview;
    var keepPlacement = !!modalState.keepPlacement && !!pv.hasPlacement;
    var idx = makeMergeIndex();
    var photoJobs = [];
    var out = {
      files: [], okFiles: 0, badFiles: pv.badFiles, added: 0, photos: 0, rules: 0, skipped: 0, ruleDup: 0, ruleUnresolved: 0,
      photoFilled: 0, memoFilled: 0, traits: [], maxClass: 0,
      classBefore: S.settings.classCount, classAfter: S.settings.classCount,
      targetBefore: S.settings.targetClassCount, targetAfter: S.settings.targetClassCount,
      hadPlacement: !!S.placement, total: S.students.length,
      placementApplied: 0, placementSkipped: 0, placementNeededK: 0, placementRange: '', placementSkippedByChoice: 0,
      unplacedNew: 0, hasPlacementNow: false
    };
    var addedIds = [], rawPlacedTotal = 0, plMin = 99, plMax = -1;
    pv.files.forEach(function (pf) {
      var fr = { name: pf.name, ok: false, err: pf.err || '', added: 0, photos: 0, rules: 0, skipped: 0, ruleDup: 0, ruleUnresolved: 0, photoFilled: 0, memoFilled: 0, traits: [], placed: 0, scoreFrom: '', scoreConverted: 0 };
      if (!pf.ok) { out.files.push(fr); return; }
      var stt = mergeOneBackup(pf.data, idx, photoJobs, { keepPlacement: keepPlacement });
      fr.ok = true; fr.added = stt.added; fr.photos = stt.photos; fr.rules = stt.rules; fr.skipped = stt.skipped;
      fr.ruleDup = stt.ruleDup; fr.ruleUnresolved = stt.ruleUnresolved; fr.photoFilled = stt.photoFilled; fr.memoFilled = stt.memoFilled;
      fr.traits = stt.traits; fr.placed = stt.placed;
      fr.scoreFrom = stt.scoreFrom; fr.scoreConverted = stt.scoreConverted;
      out.okFiles++; out.added += stt.added; out.photos += stt.photos; out.rules += stt.rules; out.skipped += stt.skipped;
      out.ruleDup += stt.ruleDup; out.ruleUnresolved += stt.ruleUnresolved; out.photoFilled += stt.photoFilled; out.memoFilled += stt.memoFilled;
      out.traits = out.traits.concat(stt.traits);
      if (stt.maxClass > out.maxClass) out.maxClass = stt.maxClass;
      out.placementApplied += stt.placed; out.placementSkipped += stt.placedSkipped; rawPlacedTotal += stt.rawPlaced;
      if (stt.fileK > out.placementNeededK) out.placementNeededK = stt.fileK;
      if (stt.placed > 0) {
        if (stt.plMin >= 0 && stt.plMin < plMin) plMin = stt.plMin;
        if (stt.plMax > plMax) plMax = stt.plMax;
      }
      addedIds = addedIds.concat(stt.addedIds);
      out.files.push(fr);
    });
    // 올해 반 수: 들어온 학생의 올해 반이 더 높으면 자동으로 늘려요.
    if (out.maxClass > S.settings.classCount) S.settings.classCount = clamp(out.maxClass, 1, 15);
    out.classAfter = S.settings.classCount;
    // 편성할 반 수: 가져온 배치가 더 많은 반(그룹)을 쓰면 자동으로 늘리고 반 이름도 채워요.
    if (keepPlacement && out.placementNeededK > S.settings.targetClassCount) {
      S.settings.targetClassCount = clamp(out.placementNeededK, 2, 15);
      while (S.settings.classNames.length < S.settings.targetClassCount) S.settings.classNames.push((S.settings.classNames.length + 1) + '반');
    }
    out.targetAfter = S.settings.targetClassCount;
    if (!keepPlacement) out.placementSkippedByChoice = rawPlacedTotal;
    if (out.placementApplied > 0 && plMin !== 99) out.placementRange = mergeRangeText(plMin, plMax);
    if (S.placement && !Object.keys(S.placement.byId || {}).length) S.placement = null;
    out.hasPlacementNow = !!S.placement;
    out.unplacedNew = addedIds.filter(function (id) { return !(S.placement && S.placement.byId && S.placement.byId[id] !== undefined); }).length;
    out.total = S.students.length;
    if (out.added > 0 || out.placementApplied > 0) { S.candidates = null; S.chosenCandidate = -1; }
    S.ui.filter = 'all';
    updateTabBadges();
    var jobs = [idbPut('kv', 'state', S)];
    photoJobs.forEach(function (j) { jobs.push(idbPut('photos', j.id, j.photo)); });
    return Promise.all(jobs).then(function () {
      modalState = { type: 'mergeResult', report: out };
      renderModal();
      refreshCurrentTab();
      updateTabBadges();
      toast(mergeToastText(out), out.okFiles ? 'ok' : 'err');
    }).catch(function (e) { console.warn(e); toast('합친 내용을 저장하지 못했어요', 'err'); });
  }
  function mergeConfirmHtml() {
    var pv = modalState.preview;
    var keep = !!modalState.keepPlacement && !!pv.hasPlacement;
    var body = '<div class="confirm-text">아래 파일을 <b>기존 학생·사진·조건은 그대로 두고</b> 이어 합쳐요.</div>' +
      '<div class="merge-files">' + pv.files.map(function (f) {
        if (!f.ok) return '<div class="merge-file bad"><b>' + esc(f.name) + '</b><span>⚠️ ' + esc(f.err || '합치지 못했어요') + ' — 건너뜀</span></div>';
        var bits = ['학생 ' + f.students + '명', '사진 ' + f.photos + '장', '규칙 ' + f.rules + '건'];
        if (f.newTraits.length) bits.push('새 특성 +' + f.newTraits.length + '개 (' + f.newTraits.map(function (t) { return t.icon + ' ' + t.name; }).join(', ') + ')');
        if (f.placed > 0) bits.push('나눈 배치 ' + f.placed + '명 (' + mergeRangeText(f.plMin, f.plMax) + ')');
        if (f.srcMode && f.srcMode !== scoreMode()) bits.push('성적 기준 ' + scoreWord(f.srcMode) + ' → ' + scoreWordRo() + ' 바꿔 합침' + (f.convCount ? ' (' + f.convCount + '명)' : ' (숫자 없음)'));
        return '<div class="merge-file ok"><b>' + esc(f.name) + '</b><span>✅ ' + esc(bits.join(' · ')) + '</span></div>';
      }).join('') + '</div>';
    if (pv.hasPlacement) {
      body += '<label class="switch-ctl merge-keep"><input type="checkbox" id="mergeKeepPlacement"' + (keep ? ' checked' : '') + '> 나눈 반(그룹) 배치도 그대로 합치기</label>' +
        '<div class="hint">가져온 파일의 반(그룹) 번호를 그대로 써서 지금 배치에 이어 붙여요. 체크를 끄면 학생·사진·규칙만 합치고 배치는 건드리지 않아요.</div>';
      if (keep && pv.needK > S.settings.targetClassCount) {
        body += '<div class="parse-warn">지금 편성할 반 수는 ' + S.settings.targetClassCount + '반이에요. 가져온 배치는 ' + pv.needK + '반까지 있어서 <b>' + pv.needK + '반</b>으로 늘려요 (' + (S.settings.targetClassCount + 1) + '반~' + pv.needK + '반 이름 자동 추가).</div>';
      }
      if (keep && S.placement) {
        body += '<div class="hint">지금 나눈 결과는 그대로 두고, 새로 들어오는 학생만 가져온 그룹 자리에 넣어요.</div>';
      }
    }
    return modalShellHtml('➕ 다른 반 파일 이어 합치기', body,
      '<button class="btn" data-modal-close>취소</button><button class="btn primary" data-act="merge-confirm" id="mergeConfirmBtn">➕ 이어 합치기</button>', '');
  }
  function mergeResultHtml() {
    var r = modalState.report;
    var html = '';
    if (r.okFiles) {
      html += '<div class="merge-hero ok">✅ ' + r.okFiles + '개 파일 합치기 완료</div>' +
        '<div class="merge-total"><b>학생 +' + r.added + '명</b> · <b>사진 +' + r.photos + '장</b> · <b>조건 +' + r.rules + '건</b> 추가 · 중복 건너뜀 ' + r.skipped + '명' +
        (r.ruleDup ? ' · 중복 조건 건너뜀 ' + r.ruleDup + '건' : '') +
        (r.ruleUnresolved ? ' · 학생을 못 찾은 조건 ' + r.ruleUnresolved + '건' : '') +
        '<br>전체 <b>' + r.total + '명</b>' +
        (r.classAfter > r.classBefore ? ' · 올해 반 수 ' + r.classBefore + '→' + r.classAfter + '반으로 늘림' : '') +
        (r.targetAfter > r.targetBefore ? ' · 편성할 반 수 ' + r.targetBefore + '→' + r.targetAfter + '반으로 늘림' : '') +
        (r.traits.length ? '<br>특성 ＋' + r.traits.length + '개 추가: ' + r.traits.map(function (t) { return esc(t.icon + ' ' + t.name); }).join(', ') : '') +
        (r.photoFilled || r.memoFilled ? '<br>기존 학생 빈칸 보완: 사진 ' + r.photoFilled + '장 · 비고 ' + r.memoFilled + '건' : '') +
        (r.placementApplied > 0 ? '<br><b>기존 그룹 배치 유지</b>: ' + esc(r.placementRange) + '에 그대로 합쳐짐 (배치 +' + r.placementApplied + '명' + (r.placementSkipped ? ' · 이미 배치가 있어 그대로 둔 ' + r.placementSkipped + '명' : '') + ')' : '') +
        (r.placementSkippedByChoice > 0 ? '<br>가져온 파일의 나눈 배치 ' + r.placementSkippedByChoice + '명은 체크를 꺼서 건너뛰었어요' : '') + '</div>';
      if (r.unplacedNew > 0 && r.hasPlacementNow) {
        html += '<div class="parse-warn">⚠️ 새로 추가된 학생 중 ' + r.unplacedNew + '명은 아직 반이 정해지지 않았어요. <b>③ 나누기</b>에서 다시 나눠 주세요.</div>';
      } else if (r.added > 0 && r.hadPlacement && r.placementApplied === 0) {
        html += '<div class="parse-warn">⚠️ 새 학생 ' + r.added + '명이 추가됐어요. 지금 나눈 결과는 그대로 두었으니 <b>③ 나누기</b>에서 다시 나눠 주세요.</div>';
      }
    } else {
      html += '<div class="merge-hero bad">⚠️ 합칠 수 있는 백업 파일이 없어요</div>' +
        '<div class="confirm-text">기존 학생 <b>' + r.total + '명</b>과 사진·조건은 하나도 바꾸지 않았어요. ④ 내보내기에서 내려받은 <b>반편성 백업(.json)</b> 파일인지 확인해 주세요.</div>';
    }
    html += '<div class="merge-files">' + r.files.map(function (f) {
      if (!f.ok) return '<div class="merge-file bad"><b>' + esc(f.name) + '</b><span>⚠️ ' + esc(f.err || '합치지 못했어요') + ' — 건너뜀</span></div>';
      var bits = ['학생 +' + f.added + '명', '사진 +' + f.photos + '장', '조건 +' + f.rules + '건'];
      if (f.skipped) bits.push('중복 건너뜀 ' + f.skipped + '명');
      if (f.ruleDup) bits.push('중복 조건 건너뜀 ' + f.ruleDup + '건');
      if (f.traits.length) bits.push('특성 ＋' + f.traits.length + '개 (' + f.traits.map(function (t) { return t.icon + ' ' + t.name; }).join(', ') + ')');
      if (f.placed) bits.push('배치 +' + f.placed + '명');
      if (f.scoreConverted) bits.push(scoreWord(f.scoreFrom || (scoreMode() === 'rank' ? 'score' : 'rank')) + ' → ' + scoreWordRo() + ' 바꿈 ' + f.scoreConverted + '명');
      return '<div class="merge-file ok"><b>' + esc(f.name) + '</b><span>✅ ' + esc(bits.join(' · ')) + '</span></div>';
    }).join('') + '</div>';
    return modalShellHtml('➕ 반 파일 합치기 결과', html, '<button class="btn primary" data-modal-close>확인</button>', '');
  }

  /* ─────────── 모달 ─────────── */
  var modalState = null;
  function modalShellHtml(title, bodyHtml, footHtml, cls) {
    return '<div class="modal-backdrop"><div class="modal ' + (cls || '') + '" role="dialog" aria-modal="true" aria-label="' + esc(title) + '">' +
      '<div class="modal-head"><h3>' + esc(title) + '</h3><button class="modal-close" data-modal-close aria-label="닫기">✕</button></div>' +
      '<div class="modal-body">' + bodyHtml + '</div>' +
      (footHtml ? '<div class="modal-foot">' + footHtml + '</div>' : '') + '</div></div>';
  }
  function pasteBodyHtml() {
    var cls = modalState.cls || 5;
    return '<div class="ta-note">한 줄에 한 명씩 넣어요. <b>「1 홍길동 남」</b>, <b>「2,김영희,여」</b>, 이름만 <b>「홍길동」</b> 도 돼요. <b>「5반 1번 홍길동 남」</b>처럼 반·번호를 함께 적어도 돼요.</div>' +
      '<label class="fld">올해 반 <input id="pasteClass" type="number" min="1" max="15" value="' + cls + '" style="width:64px;height:32px;border:1px solid var(--line);border-radius:8px;text-align:center;font-weight:800" aria-label="붙여넣을 학생들의 올해 반"></label>' +
      '<textarea id="pasteText" placeholder="1 홍길동 남&#10;2, 김영희, 여&#10;3 박지민" aria-label="학생 명단 붙여넣기">' + esc(modalState.text || '') + '</textarea>' +
      '<div id="pasteInfo"></div><div id="pastePrev" class="parse-prev" hidden></div>';
  }
  function updatePastePreview() {
    if (!modalState || modalState.type !== 'paste') return;
    var res = parseRosterText(modalState.text || '', modalState.cls || 5);
    var info = $('#pasteInfo'), prev = $('#pastePrev'), btn = $('#pasteConfirm');
    if (!info || !btn) return;
    var parts = [];
    if (res.okRows.length) parts.push('<span class="parse-ok">✅ 넣을 수 있는 학생 ' + res.okRows.length + '명</span>');
    else parts.push('<span class="hint">학생을 알아보지 못했어요.</span>');
    if (res.dups.length) parts.push('<div class="parse-warn">⚠️ 중복 ' + res.dups.length + '줄은 건너뛰어요: ' + res.dups.slice(0, 4).map(function (d) { return esc(d.row.name + ' (' + d.why + ')'); }).join(', ') + (res.dups.length > 4 ? ' …' : '') + '</div>');
    if (res.invalids.length) parts.push('<div class="parse-warn">⚠️ ' + res.invalids.length + '줄은 이름이 없어 건너뛰어요: ' + res.invalids.slice(0, 3).map(function (d) { return esc(d.line); }).join(' / ') + (res.invalids.length > 3 ? ' …' : '') + '</div>');
    info.innerHTML = parts.join('');
    if (res.rows.length) {
      prev.hidden = false;
      var show = res.okRows.slice(0, 8);
      prev.innerHTML = '<div class="pp-row"><span>번호</span><span>이름</span><span>성별</span><span>반</span></div>' +
        show.map(function (r) {
          return '<div class="pp-row"><span>' + esc(r.num || '자동') + '</span><span>' + esc(r.name) + '</span><span>' + esc(r.gender || '—') + '</span><span>' + esc(r.fromClass) + '반</span></div>';
        }).join('') +
        (res.okRows.length > 8 ? '<div class="pp-row"><span></span><span>… 외 ' + (res.okRows.length - 8) + '명</span><span></span><span></span></div>' : '');
    } else prev.hidden = true;
    btn.disabled = res.okRows.length === 0;
    btn.textContent = res.okRows.length ? ('명단 ' + res.okRows.length + '명 넣기') : '명단 넣기';
  }
  function pasteConfirm() {
    if (!modalState || modalState.type !== 'paste') return;
    var res = parseRosterText(modalState.text || '', modalState.cls || 5);
    var rows = res.okRows;
    if (!rows.length) { toast('넣을 학생이 없어요', 'err'); return; }
    var maxNum = {};
    S.students.forEach(function (s) { var n = parseInt(s.num, 10); if (isFinite(n)) maxNum[s.fromClass] = Math.max(maxNum[s.fromClass] || 0, n); });
    rows.forEach(function (r) {
      var num = r.num;
      if (num === '') { maxNum[r.fromClass] = (maxNum[r.fromClass] || 0) + 1; num = String(maxNum[r.fromClass]); }
      else { var n2 = parseInt(num, 10); if (isFinite(n2)) maxNum[r.fromClass] = Math.max(maxNum[r.fromClass] || 0, n2); }
      S.students.push(normalizeStudent({ id: uid('s'), num: num, name: r.name, gender: r.gender, fromClass: r.fromClass, score: null, traits: {}, note: '', transfer: false }));
    });
    S.ui.filter = 'all';
    closeModal();
    saveNow(); renderRoster(); updateTabBadges();
    toast('학생 ' + rows.length + '명을 넣었어요' + (res.dups.length ? ' (중복 ' + res.dups.length + '줄 건너뜀)' : ''), 'ok');
  }

  /* ── 📊 성적 붙여넣기 모달 ── */
  function fmtScoreVal(v) { return (v === null || v === undefined || v === '') ? '—' : String(v); }
  function openScorePasteModal() {
    if (!S.students.length) { toast('먼저 ① 학생 모으기에서 학생을 추가해 주세요', 'err'); return; }
    closeTraitPop();
    modalState = { type: 'scorePaste', text: '', cls: defaultScoreClass() };
    renderModal();
  }
  function scoreBodyHtml() {
    var sel = modalState.cls || 'all';
    var list = scoreClassList();
    var rank = isRankMode();
    var w = scoreWord();
    var opts = '<option value="all"' + (sel === 'all' ? ' selected' : '') + '>전체(이름 우선)</option>' +
      list.map(function (c) { return '<option value="' + esc(c) + '"' + (String(sel) === String(c) ? ' selected' : '') + '>' + esc(c) + '반</option>'; }).join('');
    var basis = rank
      ? '<div class="score-basis rank">지금 기준: <b>등수</b> — 작은 숫자가 상위예요 (1등이 가장 잘함) · 남학생끼리 1,2,3… / 여학생끼리 1,2,3… 따로 적어도 돼요</div>'
      : '<div class="score-basis">지금 기준: <b>점수</b> — 큰 숫자가 상위예요</div>';
    var note = rank
      ? '<div class="ta-note">한 줄에 한 명씩 붙여넣어요.<br>• <b>번호 등수</b> — <b>1 3</b>, <b>1번 2등</b><br>• <b>이름 등수</b> — <b>김다은 1</b>, <b>이하늘 2등</b><br>• <b>성별 등수 이름</b> — <b>여 1 김다은</b>, <b>남 1 이하늘</b><br>• <b>번호 이름 등수</b> — <b>1 김다은 1</b><br>「남자등수」·「여자등수」 줄을 넣어 남·여를 나눠 붙여넣어도 돼요. 쉼표(,)·탭·공백 모두 되고 <b>3등</b>처럼 붙어도 숫자만 읽어요. <b>이미 있는 학생의 등수만</b> 바꾸고 사진·특성·비고·전출·관계 규칙·반 배치는 그대로 둬요.</div>'
      : '<div class="ta-note">한 줄에 한 명씩 붙여넣어요.<br>• <b>번호 점수</b> — <b>1 85</b>, <b>1번 92.5</b><br>• <b>이름 점수</b> — <b>김서준 85</b>, <b>이하은 91.0</b><br>• <b>번호 이름 점수</b> — <b>1 김서준 85</b>, <b>1 김서준 남 85</b><br>쉼표(,)·탭·공백 모두 되고 <b>85점</b>·<b>93.3%</b>처럼 붙어도 숫자만 읽어요. <b>이미 있는 학생의 성적만</b> 바꾸고 사진·특성·비고·전출·관계 규칙·반 배치는 그대로 둬요.</div>';
    var ph = rank ? '1 3&#10;김다은 1&#10;여 1 김다은&#10;1 이하늘 2등' : '1 85&#10;2 이하은 91.0&#10;3, 박시우, 남, 93.3%';
    return basis + note +
      '<label class="fld">기준 반 <select id="scoreClass" class="score-class-sel" aria-label="성적을 붙여넣을 기준 반">' + opts + '</select></label>' +
      '<textarea id="scoreText" placeholder="' + ph + '" aria-label="성적 붙여넣기">' + esc(modalState.text || '') + '</textarea>' +
      '<div id="scoreInfo"></div><div id="scorePrev" class="parse-prev score-prev" hidden></div>';
  }
  function updateScorePreview() {
    if (!modalState || modalState.type !== 'scorePaste') return;
    var res = parseScoreText(modalState.text || '', modalState.cls || 'all');
    var info = $('#scoreInfo'), prev = $('#scorePrev'), btn = $('#scoreConfirm');
    if (!info || !prev || !btn) return;
    var parts = [];
    var sw = scoreWord();
    if (res.total === 0) {
      parts.push('<span class="hint">' + (isRankMode() ? '등수를' : '점수를') + ' 붙여넣으면 여기에 바로 미리보기가 나와요.</span>');
    } else {
      parts.push('<div class="score-stats">' +
        '<span class="parse-ok">✅ 성적 반영 대상 ' + res.matched.length + '명</span>' +
        '<span class="score-stat">찾지 못함 <b>' + res.notFound.length + '</b></span>' +
        '<span class="score-stat">같은 이름·번호 겹침 <b>' + res.ambiguous.length + '</b></span>' +
        '<span class="score-stat">' + sw + ' 형식 오류 <b>' + res.badScore.length + '</b></span>' +
        '</div>');
      var bads = [];
      res.notFound.slice(0, 4).forEach(function (x) { bads.push('찾지 못함 — ' + esc(x.line) + ' (' + esc(x.why) + ')'); });
      res.ambiguous.slice(0, 4).forEach(function (x) { bads.push('겹침 — ' + esc(x.line) + ' (' + esc(x.why) + ')'); });
      res.badScore.slice(0, 4).forEach(function (x) { bads.push('형식 오류 — ' + esc(x.line) + ' (' + esc(x.why) + ')'); });
      var badTotal = res.notFound.length + res.ambiguous.length + res.badScore.length;
      if (badTotal) parts.push('<div class="parse-warn">⚠️ 반영하지 않는 줄 ' + badTotal + '개<br>' + bads.join('<br>') + (badTotal > bads.length ? '<br>…' : '') + '</div>');
      if (res.duplicates.length) {
        parts.push('<div class="parse-warn">⚠️ 같은 학생이 여러 줄 — 마지막 값으로 반영해요 (' + res.duplicates.length + '명): ' +
          res.duplicates.map(function (m) { return esc(studentLabel(m.student)) + ' (' + m.prevScores.map(fmtScoreVal).join(' → ') + ')'; }).join(', ') + '</div>');
      }
    }
    info.innerHTML = parts.join('');
    if (res.matched.length) {
      prev.hidden = false;
      var show = res.matched.slice(0, 40);
      prev.innerHTML = '<div class="sp-row sp-head"><span>학생</span><span>기존 ' + sw + '</span><span></span><span>새 ' + sw + '</span></div>' +
        show.map(function (m) {
          return '<div class="sp-row" data-sid="' + esc(m.student.id) + '"><span class="sp-who">' + esc(studentLabel(m.student)) + (m.dupLines > 1 ? ' <span class="sp-dup">중복 ' + m.dupLines + '줄</span>' : '') + '</span>' +
            '<span class="sp-old">' + esc(fmtScoreVal(m.student.score)) + '</span><span class="sp-arrow" aria-hidden="true">→</span>' +
            '<span class="sp-new">' + esc(m.score) + '</span></div>';
        }).join('') +
        (res.matched.length > show.length ? '<div class="sp-row"><span class="sp-who">… 외 ' + (res.matched.length - show.length) + '명</span><span></span><span></span><span></span></div>' : '');
    } else prev.hidden = true;
    btn.disabled = res.matched.length === 0;
    btn.textContent = '성적 반영 (' + res.matched.length + '명)';
  }
  var lastScoreUndo = null;
  function scorePasteConfirm() {
    if (!modalState || modalState.type !== 'scorePaste') return;
    var res = parseScoreText(modalState.text || '', modalState.cls || 'all');
    if (!res.matched.length) { toast('반영할 성적이 없어요', 'err'); return; }
    var snap = {
      before: res.matched.map(function (m) { return { id: m.student.id, score: m.student.score }; }),
      candidates: S.candidates ? JSON.parse(JSON.stringify(S.candidates)) : null,
      chosenCandidate: S.chosenCandidate
    };
    res.matched.forEach(function (m) { m.student.score = Number(m.score); });
    // 성적이 바뀌면 예전 성적으로 만든 후보 비교는 의미가 없어 비워요. 반 배치(placement)는 그대로 둬요.
    if (S.candidates) { S.candidates = null; S.chosenCandidate = -1; }
    lastScoreUndo = snap;
    closeModal();
    saveNow(); renderRoster(); updateTabBadges();
    toast('성적 ' + res.matched.length + '명을 반영했어요', 'ok', { actionLabel: '되돌리기', onAction: undoScorePaste, ms: 8000 });
  }
  function undoScorePaste() {
    var snap = lastScoreUndo; if (!snap) return;
    lastScoreUndo = null;
    snap.before.forEach(function (b) { var s = byId(b.id); if (s) s.score = b.score; });
    S.candidates = snap.candidates; S.chosenCandidate = snap.chosenCandidate;
    saveNow(); refreshCurrentTab(); updateTabBadges();
    toast('되돌렸어요 — 성적 ' + snap.before.length + '명을 이전 값으로 돌렸어요', 'ok');
  }

  function bulkSummary() {
    var items = modalState.items || [];
    var assigned = {};
    items.forEach(function (it) { if (it.studentId) assigned[it.studentId] = (assigned[it.studentId] || 0) + 1; });
    var auto = 0, manual = 0, none = 0;
    items.forEach(function (it) {
      if (!it.studentId) none++;
      else if (it.how === 'manual') manual++; else auto++;
    });
    var dupIds = Object.keys(assigned).filter(function (k) { return assigned[k] > 1; });
    var willSave = items.filter(function (it) { return it.studentId && !(modalState.skipExisting && photos[it.studentId]); }).length;
    var skippedExisting = items.filter(function (it) { return it.studentId && modalState.skipExisting && photos[it.studentId]; }).length;
    return { auto: auto, manual: manual, none: none, dupIds: dupIds, willSave: willSave, skippedExisting: skippedExisting, assigned: assigned };
  }
  function bulkBodyHtml() {
    var items = modalState.items || [];
    var sm = bulkSummary();
    var html = '<div class="bulk-summary">자동 매칭 ' + sm.auto + '장 · 직접 고른 사진 ' + sm.manual + '장 · 못 찾은 사진 ' + sm.none + '장' + (sm.skippedExisting ? ' · 이미 사진 있어 건너뜀 ' + sm.skippedExisting + '장' : '') + '</div>';
    if (sm.dupIds.length) html += '<div class="parse-warn">⚠️ 같은 학생에게 사진이 2장 이상 배정됐어요 — 하나를 ‘선택 안 함’으로 바꿔 주세요.</div>';
    html += '<label class="switch-ctl"><input type="checkbox" id="bulkSkipExisting"' + (modalState.skipExisting ? ' checked' : '') + '> 사진이 이미 있는 학생은 건너뛰기</label>';
    html += '<div class="bulk-list">' + items.map(function (it, i) {
      var status, cls = '';
      if (it.studentId) {
        if (it.how === 'manual') status = '✏️ 직접 선택';
        else status = '✅ 자동 매칭' + (it.how === 'name' ? ' (이름)' : it.how === 'classnum' ? ' (반·번호)' : ' (번호)');
      } else { status = (it.how === 'ambiguous' ? '⚠️ ' : '❓ ') + (it.note || '학생을 골라 주세요'); cls = ' unmatched'; }
      if (it.studentId && sm.assigned[it.studentId] > 1) cls += ' dup';
      return '<div class="bulk-row' + cls + '" data-idx="' + i + '">' +
        '<img src="' + it.preview + '" alt="">' +
        '<div class="b-file"><b>' + esc(it.file.name) + '</b><span>' + esc(status) + '</span></div>' +
        '<span aria-hidden="true">→</span>' +
        '<select class="bulk-select" data-idx="' + i + '" aria-label="' + esc(it.file.name) + ' 학생 고르기">' + studentOptionsHtml(it.studentId || '') + '</select>' +
        '</div>';
    }).join('') + '</div>';
    return html;
  }
  function bulkFootHtml() {
    var sm = bulkSummary();
    var dis = (sm.willSave === 0 || sm.dupIds.length > 0) ? ' disabled' : '';
    return '<button class="btn" data-modal-close>취소</button><button class="btn primary" id="bulkConfirm" data-act="bulk-confirm"' + dis + '>사진 ' + sm.willSave + '장 저장</button>';
  }
  function bulkConfirm() {
    if (!modalState || modalState.type !== 'bulkPhoto') return;
    var items = modalState.items, skip = modalState.skipExisting;
    var jobs = items.filter(function (it) { return it.studentId; });
    var done = 0, skipped = 0, failed = 0;
    var chain = Promise.resolve();
    jobs.forEach(function (it) {
      chain = chain.then(function () {
        if (skip && photos[it.studentId]) { skipped++; return; }
        return compressImage(it.file).then(function (data) {
          var prev = photos[it.studentId];
          photos[it.studentId] = { data: data, zoom: prev ? prev.zoom : 1 };
          return idbPut('photos', it.studentId, photos[it.studentId]).then(function () { done++; });
        }).catch(function (e) { console.warn(e); failed++; });
      });
    });
    return chain.then(function () {
      closeModal();
      refreshCurrentTab();
      toast(done + '명 사진 저장 완료' + (skipped ? ' · 건너뜀 ' + skipped + '명' : '') + (failed ? ' · 실패 ' + failed + '장' : ''), (done || skipped) ? 'ok' : 'err');
    });
  }
  function openBulkFromFiles(fileList) {
    var files = Array.prototype.slice.call(fileList || []).filter(isImageFile);
    if (!files.length) { toast('이미지 파일을 골라 주세요', 'err'); return; }
    if (!S.students.length) { toast('먼저 ① 학생 모으기에서 학생 명단을 만들어 주세요', 'err'); return; }
    modalState = { type: 'bulkPhoto', items: files.map(matchPhotoFile), skipExisting: false };
    renderModal();
  }

  function importConfirmHtml() {
    var p = modalState.parsed;
    var text = '엑셀에서 학생 <b>' + p.students.length + '명</b>' + (p.sheetSummary.length ? ' (' + esc(p.sheetSummary.join(', ')) + ')' : '') +
      (p.rules.length ? '과 규칙 <b>' + p.rules.length + '건</b>' : '') + '을 찾았어요.<br>지금 명단은 <b>' + S.students.length + '명</b>이에요. 어떻게 넣을까요?';
    if (p.unresolved.length) text += '<br><span class="parse-warn" style="display:inline-block;margin-top:8px">규칙 대상을 찾지 못한 칸 ' + p.unresolved.length + '개: ' + esc(p.unresolved.slice(0, 5).join(', ')) + (p.unresolved.length > 5 ? ' …' : '') + '</span>';
    // 서식의 숫자가 지금 앱과 다른 기준(등수↔점수)일 때 안내해요.
    var srcModes = {};
    p.students.forEach(function (s) { if (s._srcMode) srcModes[s._srcMode] = true; });
    var ml = Object.keys(srcModes);
    var curMode = scoreMode();
    if (ml.length === 1 && ml[0] !== curMode) {
      var wSrc = scoreWord(ml[0]), wCur = scoreWord(curMode);
      var msg = '서식 기준은 <b>' + wSrc + '</b>이에요 (지금 앱 기준: ' + wCur + ').';
      if (S.students.some(hasScoreVal)) msg += ' ‘기존 명단에 추가’는 가져오는 학생의 숫자를 ' + scoreWordRo(curMode) + ' 바꿔 합치고, ‘기존 명단 바꾸기’는 ' + wSrc + ' 기준으로 바꿔요.';
      else msg += ' 이 앱도 ' + wSrc + ' 기준으로 맞춰서 불러와요.';
      text += '<br><span class="parse-warn" style="display:inline-block;margin-top:8px">' + msg + '</span>';
    } else if (ml.length > 1) {
      text += '<br><span class="parse-warn" style="display:inline-block;margin-top:8px">서식에 등수 칸과 점수 칸이 섞여 있어요 — 지금 앱 기준(' + scoreWord(curMode) + ')에 맞춰 바꿔서 불러와요.</span>';
    }
    return modalShellHtml('⬆ 엑셀 서식 불러오기', '<div class="confirm-text">' + text + '</div>',
      '<button class="btn" data-modal-close>취소</button><button class="btn" data-act="import-append">기존 명단에 추가</button><button class="btn primary" data-act="import-replace">기존 명단 바꾸기</button>', '');
  }
  function qmSubText(s) {
    var names = classNames();
    var cur = (S.placement && S.placement.byId && S.placement.byId[s.id] !== undefined) ? S.placement.byId[s.id] : '';
    return s.fromClass + '반 ' + s.num + '번' + (s.transfer ? ' · 전출 예정' : '') + (cur !== '' ? ' · 편성 ' + names[cur] : ' · 미배정');
  }
  function updateBulkState() {
    if (!modalState || modalState.type !== 'bulkPhoto') return;
    var foot = $('#modalRoot .modal-foot');
    var sm = bulkSummary();
    if (foot) foot.innerHTML = bulkFootHtml();
  }
  function renderModal(preserveScroll) {
    var root = $('#modalRoot');
    if (!modalState) { root.hidden = true; root.innerHTML = ''; document.body.classList.remove('lock'); return; }
    var prevBody = root.querySelector('.modal-body'); var st = preserveScroll && prevBody ? prevBody.scrollTop : 0;
    var html = '';
    if (modalState.type === 'paste') {
      html = modalShellHtml('📋 명단 붙여넣기', pasteBodyHtml(), '<button class="btn" data-modal-close>취소</button><button class="btn primary" id="pasteConfirm" data-act="paste-confirm" disabled>명단 넣기</button>', 'wide');
    } else if (modalState.type === 'scorePaste') {
      html = modalShellHtml('📊 성적 붙여넣기', scoreBodyHtml(), '<button class="btn" data-modal-close>취소</button><button class="btn primary" id="scoreConfirm" data-act="score-confirm" disabled>성적 반영 (0명)</button>', 'wide');
    } else if (modalState.type === 'bulkPhoto') {
      html = modalShellHtml('🖼 일괄 사진 올리기', bulkBodyHtml(), bulkFootHtml(), 'wide');
    } else if (modalState.type === 'confirm') {
      html = modalShellHtml(modalState.title || '확인', '<div class="confirm-text">' + (modalState.text || '') + '</div>',
        '<button class="btn" data-modal-close>취소</button><button class="btn ' + (modalState.danger ? 'danger-ghost' : 'primary') + '" data-act="confirm-ok">' + esc(modalState.confirmLabel || '확인') + '</button>', '');
    } else if (modalState.type === 'importConfirm') {
      html = importConfirmHtml();
    } else if (modalState.type === 'backupConfirm') {
      html = backupConfirmHtml();
    } else if (modalState.type === 'mergeConfirm') {
      html = mergeConfirmHtml();
    } else if (modalState.type === 'mergeResult') {
      html = mergeResultHtml();
    } else if (modalState.type === 'quickEdit') {
      html = quickEditHtml();
    } else if (modalState.type === 'photoView') {
      html = photoViewHtml();
    }
    root.innerHTML = html; root.hidden = false;
    document.body.classList.add('lock');
    if (modalState.type === 'paste') {
      updatePastePreview();
      var ta = $('#pasteText'); if (ta) { try { ta.focus(); } catch (e) {} }
    } else if (modalState.type === 'scorePaste') {
      updateScorePreview();
      var sta = $('#scoreText'); if (sta) { try { sta.focus(); } catch (e) {} }
    }
    if (preserveScroll) { var b = root.querySelector('.modal-body'); if (b) b.scrollTop = st; }
  }
  function closeModal() {
    if (modalState && modalState.type === 'bulkPhoto') {
      (modalState.items || []).forEach(function (it) { try { URL.revokeObjectURL(it.preview); } catch (e) {} });
    }
    modalState = null;
    renderModal();
    refreshCurrentTab();
  }
  function openConfirm(opts) {
    modalState = Object.assign({ type: 'confirm' }, opts);
    renderModal();
  }
  function openClearConfirm() {
    if (!S.students.length) { toast('이미 명단이 비어 있어요'); return; }
    var pcount = Object.keys(photos).length;
    openConfirm({
      title: '모두 빼기', confirmLabel: '모두 빼기', danger: true,
      text: '학생 <b>' + S.students.length + '명</b>' + (pcount ? '과 얼굴 사진 <b>' + pcount + '장</b>' : '') + ', 분리·동반 규칙, 나눈 결과가 모두 지워져요.<br>되돌릴 수 없어요.',
      onConfirm: doClearAll
    });
  }
  function doClearAll() {
    S.students = []; S.rules = []; S.placement = null; S.candidates = null; S.chosenCandidate = -1;
    S.undoStack = [];
    S.ui.filter = 'all';
    photos = {};
    idbClear('photos').catch(function () {});
    saveNow(); renderRoster(); updateTabBadges();
    toast('명단을 모두 비웠어요');
  }

  /* ─────────── 성적 기준 바꾸기 (① 학생 모으기) ─────────── */
  function askScoreMode(mode) {
    if (mode !== 'rank' && mode !== 'score') return;
    if (mode === scoreMode()) return;
    var n = S.students.filter(hasScoreVal).length;
    var toRank = mode === 'rank';
    var txt = toRank
      ? ('앞으로 숫자를 <b>등수</b>로 읽어요 — <b>작은 숫자가 상위</b>(1등이 가장 잘함)이고, 남학생끼리 1,2,3… / 여학생끼리 1,2,3… 따로 매겨요.' +
         (n ? '<br>지금 적힌 숫자 <b>' + n + '개</b>는 그대로 두니, 필요하면 <b>📊 성적 붙여넣기</b>로 등수를 다시 넣어 주세요.' : ''))
      : ('앞으로 숫자를 <b>점수</b>로 읽어요 — <b>큰 숫자가 상위</b>예요.' +
         (n ? '<br>지금 적힌 숫자 <b>' + n + '개</b>는 그대로 두니, 필요하면 <b>📊 성적 붙여넣기</b>로 점수를 다시 넣어 주세요.' : ''));
    openConfirm({ title: '성적 기준 바꾸기', confirmLabel: toRank ? '등수로 바꾸기' : '점수로 바꾸기', text: txt, onConfirm: function () { applyScoreMode(mode); } });
  }
  function applyScoreMode(mode) {
    S.meta.scoreMode = mode === 'score' ? 'score' : 'rank';
    if (S.candidates) { S.candidates = null; S.chosenCandidate = -1; }
    saveNow(); renderRoster(); renderBoard(); updateTabBadges();
    toast(mode === 'rank' ? '성적 기준을 등수(1=상위)로 바꿨어요' : '성적 기준을 점수(큰 수=상위)로 바꿨어요', 'ok');
  }

  /* ─────────── 이벤트 처리 ─────────── */
  var dragStuId = null, lastDragAt = 0;

  function handleAct(act, el) {
    var id, s, tid, t;
    switch (act) {
      case 'set-filter': S.ui.filter = el.dataset.filter || 'all'; saveSoon(); renderRoster(); break;
      case 'set-board-filter': S.ui.boardFilter = el.dataset.filter || 'all'; saveSoon(); renderBoard(); break;
      case 'set-score-mode': askScoreMode(el.dataset.mode); break;
      case 'kakao-banner-close': hideKakaoBanner(true); break;
      case 'add-one': addOne(); break;
      case 'open-paste': modalState = { type: 'paste', text: '', cls: clamp(parseInt($('#addClass').value, 10) || 5, 1, 15) }; renderModal(); break;
      case 'open-score-paste': openScorePasteModal(); break;
      case 'open-bulk-photo': $('#bulkPhotoInput').value = ''; $('#bulkPhotoInput').click(); break;
      case 'download-template': downloadTemplate(); break;
      case 'upload-template': $('#templateInput').value = ''; $('#templateInput').click(); break;
      case 'clear-all': openClearConfirm(); break;
      case 'pick-photo':
        id = el.dataset.id; photoFocusId = id; singlePhotoTargetId = id;
        $('#singlePhotoInput').value = ''; $('#singlePhotoInput').click(); break;
      case 'delete-photo': deletePhoto(el.dataset.id); break;
      case 'toggle-gender':
        s = byId(el.dataset.id);
        if (s) { s.gender = s.gender === '여' ? '남' : s.gender === '남' ? '여' : '여'; saveSoon(); renderRoster(); updateTabBadges(); }
        break;
      case 'toggle-transfer':
        s = byId(el.dataset.id);
        if (s) {
          s.transfer = !s.transfer;
          if (s.transfer) {
            if (S.placement && S.placement.byId && S.placement.byId[s.id] !== undefined) {
              s._prevClass = S.placement.byId[s.id];
              delete S.placement.byId[s.id];
              if (!Object.keys(S.placement.byId).length) S.placement = null;
            }
          } else if (S.placement && S.placement.byId && S.placement.byId[s.id] === undefined && s._prevClass != null && s._prevClass < S.settings.targetClassCount) {
            S.placement.byId[s.id] = s._prevClass;
            delete s._prevClass;
          } else delete s._prevClass;
          if (S.placement && S.chosenCandidate >= 0) S.chosenCandidate = -1;
          saveSoon(); renderRoster(); updateTabBadges();
        }
        break;
      case 'remove-student': askRemoveStudent(el.dataset.id); break;
      case 'open-trait-pop': openTraitPop(el.dataset.id, el); break;
      case 'pop-trait':
        if (popState) {
          s = byId(popState.studentId); tid = el.dataset.tid;
          if (s) {
            if (s.traits[tid]) delete s.traits[tid]; else s.traits[tid] = 1;
            saveSoon(); renderRoster(); renderTraitPop();
          }
        }
        break;
      case 'pop-level':
        if (popState) {
          s = byId(popState.studentId); tid = el.dataset.tid;
          if (s) { s.traits[tid] = Number(el.dataset.lv) || 1; saveSoon(); renderRoster(); renderTraitPop(); }
        }
        break;
      case 'tr-toggle':
        t = findTrait(el.dataset.tid);
        if (t) { t[el.dataset.trtoggle] = !t[el.dataset.trtoggle]; saveSoon(); renderTraitRows(); updateApplySummary(); }
        break;
      case 'tr-del':
        tid = el.dataset.tid; t = findTrait(tid);
        if (t && !t.builtin) {
          S.settings.traits = S.settings.traits.filter(function (x) { return x.id !== tid; });
          S.students.forEach(function (st) { if (st.traits) delete st.traits[tid]; });
          saveSoon(); renderTraitRows(); updateApplySummary();
        }
        break;
      case 'add-preset': {
        var p = PRESET_TRAITS.filter(function (x) { return x.name === el.dataset.name; })[0]; if (!p) break;
        if (S.settings.traits.some(function (x) { return x.name === p.name; })) { toast('이미 있는 특성이에요'); break; }
        S.settings.traits.push({ id: uid('t'), icon: p.icon, name: p.name, active: true, useGrades: false, balance: true, exportOn: true, headWeight: 1, w1: 1, w2: 2, w3: 3 });
        saveSoon(); renderTraitRows(); updateApplySummary();
        toast(p.icon + ' ' + p.name + ' 특성을 추가했어요', 'ok');
        break;
      }
      case 'add-custom-trait': {
        var nmEl = $('#customTraitName'), icEl = $('#customTraitIcon');
        var nm = (nmEl.value || '').trim(), ic = (icEl.value || '').trim() || '🏷️';
        if (!nm) { toast('특성 이름을 적어 주세요', 'err'); nmEl.focus(); break; }
        if (S.settings.traits.some(function (x) { return x.name === nm; })) { toast('같은 이름의 특성이 이미 있어요', 'err'); break; }
        S.settings.traits.push({ id: uid('t'), icon: ic, name: nm.slice(0, 16), active: true, useGrades: false, balance: true, exportOn: true, headWeight: 1, w1: 1, w2: 2, w3: 3 });
        nmEl.value = ''; saveSoon(); renderTraitRows(); updateApplySummary();
        toast(ic + ' ' + nm + ' 특성을 추가했어요', 'ok');
        break;
      }
      case 'apply-settings': applySettings(); break;
      case 'add-separate': addRule('separate'); break;
      case 'add-pair': addRule('pair'); break;
      case 'separate-all-on':
        S.rules.forEach(function (r) { if (r.type === 'separate') r.on = true; });
        saveNow(); renderRules(); renderBoard(); toast('떼어 놓기 규칙을 모두 켰어요', 'ok'); break;
      case 'rule-del':
        S.rules = S.rules.filter(function (r) { return r.id !== el.dataset.rule; });
        saveNow(); renderRules(); renderBoard(); break;
      case 'auto-divide': askAutoDivide(); break;
      case 'compare-three': makeThreeCandidates(); break;
      case 'pick-candidate': pickCandidate(Number(el.dataset.idx)); break;
      case 'undo-placement': undoPlacement(); break;
      case 'export-xlsx': exportXlsx(); break;
      case 'export-hwpx': exportHwpx(); break;
      case 'backup-download': backupDownload(); break;
      case 'backup-upload': $('#backupInput').value = ''; $('#backupInput').click(); break;
      case 'merge-upload': $('#mergeInput').value = ''; $('#mergeInput').click(); break;
      case 'merge-confirm': applyMergeFromPreview(); break;
      case 'open-print': doPrint(); break;
      case 'open-origin-print': doOriginPrint(); break;
      case 'print-origin': printOriginFromBoard(); break;
      case 'paste-confirm': pasteConfirm(); break;
      case 'score-confirm': scorePasteConfirm(); break;
      case 'bulk-confirm': bulkConfirm(); break;
      case 'confirm-ok': {
        var fn = modalState && modalState.onConfirm;
        closeModal();
        if (typeof fn === 'function') fn();
        break;
      }
      case 'import-append': applyImport('append'); break;
      case 'import-replace': applyImport('replace'); break;
      case 'backup-confirm': applyBackupRestore(); break;
      case 'photo-view-back':
        if (modalState && modalState.type === 'photoView') { modalState = { type: 'quickEdit', studentId: modalState.studentId }; renderModal(); }
        break;
      case 'qm-photo-pick':
        if (modalState && modalState.studentId) { id = modalState.studentId; photoFocusId = id; singlePhotoTargetId = id; $('#singlePhotoInput').value = ''; $('#singlePhotoInput').click(); }
        break;
      case 'qm-photo-view':
        if (modalState && modalState.type === 'quickEdit') { modalState = { type: 'photoView', studentId: modalState.studentId }; renderModal(); }
        break;
      case 'qm-photo-del': if (modalState && modalState.studentId) deletePhoto(modalState.studentId); break;
      case 'qm-gender':
        s = modalState && byId(modalState.studentId);
        if (s) { s.gender = el.dataset.g; saveNow(); renderModal(true); renderBoard(); updateTabBadges(); }
        break;
      case 'qm-trait':
        s = modalState && byId(modalState.studentId);
        if (s) { tid = el.dataset.tid; if (s.traits[tid]) delete s.traits[tid]; else s.traits[tid] = 1; saveNow(); renderModal(true); renderBoard(); }
        break;
      case 'qm-level':
        s = modalState && byId(modalState.studentId);
        if (s) { s.traits[el.dataset.tid] = Number(el.dataset.lv) || 1; saveNow(); renderModal(true); renderBoard(); }
        break;
      default: break;
    }
  }

  function bindEvents() {
    // 단계 탭
    $('#stepTabs').addEventListener('click', function (e) {
      var b = e.target.closest ? e.target.closest('.step') : null; if (!b) return;
      setTab(Number(b.dataset.tab));
    });

    // 전역 클릭: 모달 바깥 · data-modal-close · data-act · 특성 팝오버 바깥
    document.addEventListener('click', function (e) {
      var tgt = e.target;
      if (!tgt || !tgt.closest) return;
      if (tgt.classList && tgt.classList.contains('modal-backdrop')) { closeModal(); return; }
      var closeEl = tgt.closest('[data-modal-close]');
      if (closeEl) {
        if (modalState && modalState.type === 'photoView') { modalState = { type: 'quickEdit', studentId: modalState.studentId }; photoFocusId = modalState.studentId; renderModal(); }
        else closeModal();
        return;
      }
      var actEl = tgt.closest('[data-act]');
      if (actEl) {
        if (actEl.tagName === 'A') e.preventDefault();
        handleAct(actEl.dataset.act, actEl, e);
        return;
      }
      if (popState && !tgt.closest('#traitPop')) closeTraitPop();
    });

    // 올해 반 입력
    $('#addClass').addEventListener('input', function () { S.ui.addClass = clamp(parseInt(this.value, 10) || 1, 1, 15); saveSoon(); });

    // ② 설정 입력
    $('#setGrade').addEventListener('change', function () { S.settings.grade = clamp(parseInt(this.value, 10) || 1, 1, 6); saveSoon(); updateApplySummary(); });
    $('#setTargetGrade').addEventListener('change', function () { S.settings.targetGrade = clamp(parseInt(this.value, 10) || 1, 1, 6); saveSoon(); updateApplySummary(); });
    $('#setClassCount').addEventListener('input', function () { S.settings.classCount = clamp(parseInt(this.value, 10) || 1, 1, 15); saveSoon(); updateApplySummary(); });
    $('#setTargetClassCount').addEventListener('input', function () {
      var v = clamp(parseInt(this.value, 10) || 2, 2, 15);
      S.settings.targetClassCount = v;
      while (S.settings.classNames.length < v) S.settings.classNames.push((S.settings.classNames.length + 1) + '반');
      S.settings.classNames.length = v;
      renderClassNameInputs(); saveSoon(); updateApplySummary();
    });
    $('#tab1').addEventListener('input', function (e) {
      var t = e.target;
      if (t.matches && t.matches('input[data-class-name]')) {
        S.settings.classNames[Number(t.dataset.className)] = t.value; saveSoon(); updateApplySummary();
      } else if (t.matches && t.matches('input[data-trweight]')) {
        var tr = findTrait(t.dataset.tid), f = t.dataset.trweight;
        if (tr && (f === 'w1' || f === 'w2' || f === 'w3')) { tr[f] = t.value === '' ? 0 : Number(t.value); saveSoon(); updateApplySummary(); }
      }
    });
    $('#tab1').addEventListener('change', function (e) {
      var t = e.target;
      if (t.matches && t.matches('input[data-trtoggle="active"]')) {
        var tr = findTrait(t.dataset.tid);
        if (tr) { tr.active = t.checked; saveSoon(); renderTraitRows(); updateApplySummary(); }
      } else if (t.matches && t.matches('select[data-trweight="headWeight"]')) {
        var tr2 = findTrait(t.dataset.tid);
        if (tr2) { tr2.headWeight = Number(t.value) || 1; saveSoon(); updateApplySummary(); }
      }
    });

    // ① 명단 입력
    var rosterList = $('#rosterList');
    rosterList.addEventListener('input', function (e) {
      var inp = e.target.closest ? e.target.closest('input[data-field]') : null; if (!inp) return;
      var row = inp.closest('.stu-row'); var s = row ? byId(row.dataset.id) : null; if (!s) return;
      var f = inp.dataset.field;
      if (f === 'score') s.score = inp.value.trim() === '' ? null : Number(inp.value);
      else if (f === 'fromClass') s.fromClass = inp.value.trim() === '' ? (s.fromClass || 1) : (parseInt(inp.value, 10) || s.fromClass || 1);
      else if (f === 'num') s.num = inp.value;
      else s[f] = inp.value;
      saveSoon(); updateRosterCountsOnly(); updateTabBadges();
    });
    rosterList.addEventListener('change', function (e) {
      var inp = e.target.closest ? e.target.closest('input[data-field]') : null; if (!inp) return;
      updateRosterCountsOnly();
    });

    // 사진 끌어다 놓기 (명단 줄)
    rosterList.addEventListener('dragover', function (e) {
      var row = e.target.closest ? e.target.closest('.stu-row') : null; if (!row) return;
      var dt = e.dataTransfer;
      var hasFiles = dt && dt.types && Array.prototype.indexOf.call(dt.types, 'Files') >= 0;
      if (hasFiles) { e.preventDefault(); row.classList.add('drag-photo-over'); }
    });
    rosterList.addEventListener('dragleave', function (e) {
      var row = e.target.closest ? e.target.closest('.stu-row') : null; if (row) row.classList.remove('drag-photo-over');
    });
    rosterList.addEventListener('drop', function (e) {
      var row = e.target.closest ? e.target.closest('.stu-row') : null; if (!row) return;
      var files = e.dataTransfer ? Array.prototype.slice.call(e.dataTransfer.files || []) : [];
      var img = files.filter(isImageFile)[0]; if (!img) return;
      e.preventDefault(); row.classList.remove('drag-photo-over');
      handleSinglePhoto(img, row.dataset.id);
    });

    // 숨은 파일 입력들
    $('#singlePhotoInput').addEventListener('change', function () {
      var file = this.files && this.files[0]; var target = singlePhotoTargetId; this.value = '';
      if (file && target) handleSinglePhoto(file, target);
    });
    $('#bulkPhotoInput').addEventListener('change', function () {
      var files = Array.prototype.slice.call(this.files || []); this.value = '';
      if (files.length) openBulkFromFiles(files);
    });
    $('#templateInput').addEventListener('change', function () {
      var file = this.files && this.files[0]; this.value = '';
      if (file) handleTemplateFile(file);
    });
    $('#backupInput').addEventListener('change', function () {
      var file = this.files && this.files[0]; this.value = '';
      if (file) handleBackupFile(file);
    });
    $('#mergeInput').addEventListener('change', function () {
      var files = Array.prototype.slice.call(this.files || []); this.value = '';
      if (files.length) handleMergeFiles(files);
    });

    // ③ 규칙 선택
    $('#pairA').addEventListener('change', function () { pairSelA = this.value; renderPairPreviews(); });
    $('#pairB').addEventListener('change', function () { pairSelB = this.value; renderPairPreviews(); });
    $$('input[name="method"]').forEach(function (r) {
      r.addEventListener('change', function () { if (this.checked) { S.ui.method = this.value; saveSoon(); } });
    });
    $('#ruleList').addEventListener('change', function (e) {
      var cb = e.target.closest ? e.target.closest('input[data-rule-toggle]') : null; if (!cb) return;
      var r = null; for (var i = 0; i < S.rules.length; i++) if (S.rules[i].id === cb.dataset.ruleToggle) { r = S.rules[i]; break; }
      if (!r) return;
      r.on = cb.checked; saveNow(); renderRules(); renderBoard();
    });

    // ③ 보드 컨트롤
    $('#orderSelect').addEventListener('change', function () { S.ui.order = this.value; saveSoon(); renderBoard(); });
    $('#perRowSelect').addEventListener('change', function () { S.ui.perRow = this.value; saveSoon(); renderBoard(); });
    $('#showPhotosToggle').addEventListener('change', function () { S.ui.showPhotos = this.checked; saveSoon(); renderBoard(); });

    // ③ 보드 끌어다 옮기기
    var board = $('#board'), boardWrapEl = $('#boardWrap');
    board.addEventListener('dragstart', function (e) {
      var card = e.target.closest ? e.target.closest('.stu-card') : null; if (!card) return;
      dragStuId = card.dataset.id; lastDragAt = Date.now();
      try { e.dataTransfer.effectAllowed = 'move'; e.dataTransfer.setData('text/plain', dragStuId); } catch (err) {}
      setTimeout(function () { card.classList.add('dragging'); }, 0);
    });
    board.addEventListener('dragend', function (e) {
      var card = e.target.closest ? e.target.closest('.stu-card') : null; if (card) card.classList.remove('dragging');
      $$('.cls-col.dragover').forEach(function (c) { c.classList.remove('dragover'); });
      dragStuId = null;
    });
    boardWrapEl.addEventListener('dragover', function (e) {
      var col = e.target.closest ? e.target.closest('.cls-col') : null; if (!col || !dragStuId) return;
      e.preventDefault();
      try { e.dataTransfer.dropEffect = 'move'; } catch (err) {}
      $$('.cls-col.dragover', boardWrapEl).forEach(function (c) { if (c !== col) c.classList.remove('dragover'); });
      col.classList.add('dragover');
    });
    boardWrapEl.addEventListener('dragleave', function (e) {
      var col = e.target.closest ? e.target.closest('.cls-col') : null;
      if (col && !(e.relatedTarget && col.contains(e.relatedTarget))) col.classList.remove('dragover');
    });
    boardWrapEl.addEventListener('drop', function (e) {
      var col = e.target.closest ? e.target.closest('.cls-col') : null; if (!col) return;
      e.preventDefault();
      var id = dragStuId;
      if (!id) { try { id = e.dataTransfer.getData('text/plain'); } catch (err) {} }
      col.classList.remove('dragover');
      if (!id) return;
      lastDragAt = Date.now();
      moveStudentToClass(id, Number(col.dataset.class));
    });
    boardWrapEl.addEventListener('click', function (e) {
      var card = e.target.closest ? e.target.closest('.stu-card') : null; if (!card) return;
      if (Date.now() - lastDragAt < 350) return;
      openQuickEdit(card.dataset.id);
    });

    // ④ 내보내기 컨트롤
    $('#exportOrderSelect').addEventListener('change', function () { S.ui.exportOrder = this.value; saveSoon(); renderPrintPreview(); renderOriginPrintPreview(); });
    $('#printPerRowSelect').addEventListener('change', function () { S.ui.printPerRow = this.value; saveSoon(); renderPrintPreview(); });
    $('#printPhotosToggle').addEventListener('change', function () { S.ui.printPhotos = this.checked; saveSoon(); renderPrintPreview(); });
    $('#originPrintClassSelect').addEventListener('change', function () {
      var v = this.value || 'all';
      if (v === 'all:pages') { S.ui.originPrintClass = 'all'; S.ui.originPrintLayout = 'pages'; }
      else if (v === 'all') { S.ui.originPrintClass = 'all'; S.ui.originPrintLayout = 'one'; }
      else { S.ui.originPrintClass = v; }
      saveSoon(); renderOriginPrintPreview();
    });

    // 모달 안 입력
    var modalRoot = $('#modalRoot');
    modalRoot.addEventListener('input', function (e) {
      if (!modalState) return;
      var t = e.target;
      if (modalState.type === 'paste') {
        if (t.id === 'pasteText') { modalState.text = t.value; updatePastePreview(); }
        else if (t.id === 'pasteClass') { modalState.cls = clamp(parseInt(t.value, 10) || 1, 1, 15); updatePastePreview(); }
      } else if (modalState.type === 'scorePaste') {
        if (t.id === 'scoreText') { modalState.text = t.value; updateScorePreview(); }
      } else if (modalState.type === 'quickEdit') {
        var s = byId(modalState.studentId); if (!s) return;
        if (t.id === 'qmZoom') {
          var ph = photos[s.id];
          if (ph) {
            ph.zoom = clamp((Number(t.value) || 100) / 100, 1, 2);
            clearTimeout(photoSaveTimer);
            photoSaveTimer = setTimeout(function () { idbPut('photos', s.id, ph).catch(function () {}); }, 150);
            var img = $('#qmImg'); if (img) img.style.transform = 'scale(' + ph.zoom + ')';
            var zv = $('#qmZoomVal'); if (zv) zv.textContent = Math.round(ph.zoom * 100) + '%';
          }
          return;
        }
        if (t.matches && t.matches('[data-qm]') && t.dataset.qm !== 'classIdx') {
          var f = t.dataset.qm;
          if (f === 'score') s.score = t.value.trim() === '' ? null : Number(t.value);
          else if (f === 'fromClass') s.fromClass = parseInt(t.value, 10) || s.fromClass || 1;
          else if (f === 'num') s.num = t.value;
          else s[f] = t.value;
          saveSoon();
          var nmEl = $('#qmName'), sbEl = $('#qmSub');
          if (nmEl) nmEl.textContent = s.name || '이름 없음';
          if (sbEl) sbEl.textContent = qmSubText(s);
        }
      }
    });
    modalRoot.addEventListener('change', function (e) {
      if (!modalState) return;
      var t = e.target;
      if (modalState.type === 'scorePaste') {
        if (t.id === 'scoreClass') { modalState.cls = t.value; updateScorePreview(); }
        return;
      }
      if (modalState.type === 'bulkPhoto') {
        if (t.classList && t.classList.contains('bulk-select')) {
          var idx = Number(t.dataset.idx), it = modalState.items[idx];
          if (it) { it.studentId = t.value || null; it.how = t.value ? 'manual' : ''; it.note = ''; }
          renderModal(true); return;
        }
        if (t.id === 'bulkSkipExisting') { modalState.skipExisting = t.checked; renderModal(true); return; }
      } else if (modalState.type === 'mergeConfirm') {
        if (t.id === 'mergeKeepPlacement') { modalState.keepPlacement = t.checked; renderModal(true); return; }
      } else if (modalState.type === 'quickEdit') {
        var s = byId(modalState.studentId); if (!s) return;
        if (t.id === 'qmTransfer') {
          s.transfer = t.checked;
          if (s.transfer) {
            if (S.placement && S.placement.byId && S.placement.byId[s.id] !== undefined) {
              s._prevClass = S.placement.byId[s.id];
              delete S.placement.byId[s.id];
              if (!Object.keys(S.placement.byId).length) S.placement = null;
            }
          } else if (S.placement && S.placement.byId && S.placement.byId[s.id] === undefined && s._prevClass != null && s._prevClass < S.settings.targetClassCount) {
            S.placement.byId[s.id] = s._prevClass;
            delete s._prevClass;
          } else delete s._prevClass;
          saveNow(); renderModal(true); renderBoard(); updateTabBadges(); return;
        }
        if (t.id === 'qmZoom') {
          var ph = photos[s.id];
          if (ph) { ph.zoom = clamp((Number(t.value) || 100) / 100, 1, 2); idbPut('photos', s.id, ph).catch(function () {}); renderBoard(); }
          return;
        }
        if (t.matches && t.matches('[data-qm="classIdx"]')) {
          var v = t.value;
          var prevCi = (S.placement && S.placement.byId) ? S.placement.byId[s.id] : undefined;
          if (v === '') {
            if (S.placement && S.placement.byId) {
              if (prevCi !== undefined) pushUndo('배정 비우기');   // v16
              delete S.placement.byId[s.id]; if (!Object.keys(S.placement.byId).length) S.placement = null;
            }
          } else {
            if (prevCi !== Number(v)) pushUndo('반 바꾸기');   // v16
            if (s.transfer) s.transfer = false;
            delete s._prevClass;
            if (!S.placement) S.placement = { byId: {}, method: 'manual', at: Date.now() };
            S.placement.byId[s.id] = Number(v);
            if (S.chosenCandidate >= 0) S.chosenCandidate = -1;
          }
          saveNow(); renderModal(true); renderBoard(); renderCompare(); updateTabBadges(); return;
        }
        if (t.matches && t.matches('[data-qm]')) {
          var sbEl = $('#qmSub'); if (sbEl) sbEl.textContent = qmSubText(s);
          renderBoard(); updateTabBadges();
        }
      }
    });

    // 클립보드 사진 붙여넣기 (Ctrl+V)
    document.addEventListener('paste', function (e) {
      var cd = e.clipboardData; if (!cd || !cd.items) return;
      var it = null;
      for (var i = 0; i < cd.items.length; i++) { if (/^image\//.test(cd.items[i].type)) { it = cd.items[i]; break; } }
      if (!it) return;
      var file = it.getAsFile(); if (!file) return;
      e.preventDefault();
      var target = null;
      if (modalState && modalState.type === 'quickEdit') target = modalState.studentId;
      else if (photoFocusId && byId(photoFocusId)) target = photoFocusId;
      if (!target) { toast('사진을 넣을 학생의 사진 칸을 먼저 누른 뒤 붙여넣어 주세요.', 'err'); return; }
      handleSinglePhoto(file, target);
    });

    // 토스트의 [되돌리기] 같은 버튼
    var toastEl = $('#toast');
    if (toastEl) toastEl.addEventListener('click', function (e) {
      var btn = e.target.closest ? e.target.closest('.toast-act') : null;
      if (!btn || typeof toastAction !== 'function') return;
      var fn = toastAction; toastAction = null;
      clearTimeout(toastT);
      toastEl.className = ''; toastEl.innerHTML = '';
      fn();
    });

    // ESC 닫기 · Ctrl/Cmd+Z 편성 되돌리기 · 스크롤 시 팝오버 닫기
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') {
        if (popState) closeTraitPop();
        else if (modalState) { if (modalState.type === 'photoView') { modalState = { type: 'quickEdit', studentId: modalState.studentId }; renderModal(); } else closeModal(); }
        return;
      }
      // v16: Ctrl+Z / Cmd+Z — 입력 칸·모달 밖, ③ 나누기 화면에서만 편성 되돌리기
      if ((e.ctrlKey || e.metaKey) && !e.shiftKey && !e.altKey && (e.key === 'z' || e.key === 'Z')) {
        var kt = e.target;
        if (kt && (kt.tagName === 'INPUT' || kt.tagName === 'TEXTAREA' || kt.tagName === 'SELECT' || kt.isContentEditable)) return;
        if (modalState || (S.ui.tab || 0) !== 2) return;
        if (!S.undoStack || !S.undoStack.length) return;
        e.preventDefault();
        undoPlacement();
      }
    });
    window.addEventListener('scroll', function () { if (popState && Date.now() - popState.openedAt > 400) closeTraitPop(); }, true);
    window.addEventListener('resize', function () { if (popState) closeTraitPop(); });

    window.addEventListener('beforeprint', preparePrintStage);
    window.addEventListener('pagehide', function () { if (db && S) { try { idbPut('kv', 'state', S); } catch (e) {} } });
    document.addEventListener('visibilitychange', function () { if (document.visibilityState === 'hidden' && db && S) { try { idbPut('kv', 'state', S); } catch (e) {} } });
  }

  /* ─────────── 카카오톡 인앱브라우저 안내 ─────────── */
  var KAKAO_KEY = 'class-group-kakao-banner-dismissed';
  function hideKakaoBanner(remember) {
    var el = $('#kakaoBanner'); if (el) el.hidden = true;
    if (remember) { try { localStorage.setItem(KAKAO_KEY, '1'); } catch (e) {} }
  }
  function initKakaoBanner() {
    var ua = (navigator.userAgent || '');
    if (!/KAKAOTALK/i.test(ua)) return;
    var el = $('#kakaoBanner'); if (!el) return;
    try { if (localStorage.getItem(KAKAO_KEY) === '1') return; } catch (e) {}
    el.hidden = false;
  }

  /* ─────────── 설치 · 서비스 워커 · 시작 ─────────── */
  var deferredPrompt = null;
  function initInstallPrompt() {
    window.addEventListener('beforeinstallprompt', function (e) {
      e.preventDefault(); deferredPrompt = e;
      var b = $('#installBtn'); if (b) b.hidden = false;
    });
    var b = $('#installBtn');
    if (b) b.addEventListener('click', function () {
      if (!deferredPrompt) return;
      deferredPrompt.prompt();
      deferredPrompt.userChoice.then(function () { deferredPrompt = null; b.hidden = true; }).catch(function () { deferredPrompt = null; b.hidden = true; });
    });
  }
  function registerSW() {
    if ('serviceWorker' in navigator) {
      window.addEventListener('load', function () {
        navigator.serviceWorker.register('./sw.js').catch(function (e) { console.warn('SW 등록 실패', e); });
      });
    }
  }
  function boot() {
    initInstallPrompt();
    registerSW();
    initKakaoBanner();
    openDB().then(function (d) {
      db = d;
      return Promise.all([idbGet('kv', 'state'), loadAllPhotos()]);
    }).then(function (res) {
      var rawState = res[0];
      S = normalizeState(rawState);
      if (rawState && (!rawState.meta || !rawState.meta.girlFirstV5 || !rawState.meta.scoreMode || !rawState.meta.unicornSlowV8 || !rawState.meta.soccerV9)) saveNow();
      photos = res[1] || {};
      Object.keys(photos).forEach(function (id) {
        var p = photos[id];
        if (!p || typeof p.data !== 'string' || p.data.indexOf('data:image/') !== 0 || !byId(id)) delete photos[id];
        else p.zoom = clamp(Number(p.zoom) || 1, 1, 2);
      });
      bindEvents();
      var tab = clamp(S.ui.tab || 0, 0, 3);
      $$('.tab-pane').forEach(function (el, idx) { el.hidden = idx !== tab; });
      updateTabBadges();
      renderTab(tab);
    }).catch(function (err) {
      console.warn('초기화 실패', err);
      S = defaultState();
      try { bindEvents(); updateTabBadges(); renderTab(0); } catch (e) {}
      toast('저장소를 열지 못했어요. 페이지를 새로고침해 보세요.', 'err');
    });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();

})();
