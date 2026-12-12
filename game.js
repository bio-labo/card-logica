// ============================================================================
// 🃏 カード・ロジカ (CARD LOGICA) - メインゲーム＆PC/スマホ両対応バトルエンジン
// ============================================================================
(function () {
  'use strict';

  const DATA = window.CARD_LOGICA_DATA;
  const ART = window.CARD_LOGICA_ART;
  const SAVE_KEY = 'card_logica_save_v2';
  const MAX_COPIES = 3;
  const DECK_SIZE = 30;
  const MAX_BENCH = 3;
  const MAX_DECK_SLOTS = 5;
  const PITY_UR_LIMIT = 100;
  const PITY_LR_LIMIT = 300;
  const PLAYER_NAME_KEY = 'card_logica_player_name_v1';

  const FIREBASE_CONFIG = {
    apiKey: 'AIzaSyCRiEB--5NajI_tBBJfgQeQTrneYyoiZkI',
    authDomain: 'card-logica.firebaseapp.com',
    projectId: 'card-logica',
    storageBucket: 'card-logica.firebasestorage.app',
    messagingSenderId: '563132444981',
    appId: '1:563132444981:web:7c88a401f119a7b0231c7c'
  };

  const OL = {
    app: null,
    auth: null,
    db: null,
    uid: null,
    friendCode: null,
    roomCode: null,
    role: null,
    isPublic: false,
    unsubscribe: null,
    friendsUnsub: null,
    invitesUnsub: null,
    friendships: [],
    pendingInvite: null,
    activeTab: 'random',
    lastRev: -1
  };

  const $ = (id) => document.getElementById(id);

  // ============================================================================
  // 🔊 Web Audio API 効果音（SE）エンジン
  // ============================================================================
  const SFX = (() => {
    let ctx = null;
    function getCtx() {
      if (saveData && saveData.soundMuted) return null;
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      if (!ctx) {
        try { ctx = new AC(); } catch (e) { return null; }
      }
      if (ctx.state === 'suspended') {
        ctx.resume().catch(() => {});
      }
      return ctx;
    }

    function tone(freq, dur, type, vol, delay, slideTo) {
      const c = getCtx();
      if (!c) return;
      try {
        const now = c.currentTime + (delay || 0);
        const osc = c.createOscillator();
        const gain = c.createGain();
        osc.type = type || 'sine';
        osc.frequency.setValueAtTime(freq, now);
        if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(40, slideTo), now + dur);
        gain.gain.setValueAtTime(0.0001, now);
        gain.gain.linearRampToValueAtTime(vol || 0.12, now + 0.012);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);
        osc.connect(gain);
        gain.connect(c.destination);
        osc.start(now);
        osc.stop(now + dur + 0.02);
      } catch (e) {
        // ignore audio context errors
      }
    }

    function play(kind) {
      if (saveData && saveData.soundMuted) return;
      if (kind === 'tap') {
        tone(560, 0.055, 'triangle', 0.07, 0);
      } else if (kind === 'atp') {
        tone(587, 0.09, 'sine', 0.12, 0);
        tone(880, 0.14, 'sine', 0.13, 0.06);
      } else if (kind === 'summon') {
        tone(330, 0.1, 'triangle', 0.12, 0, 520);
        tone(660, 0.14, 'sine', 0.11, 0.07);
      } else if (kind === 'evolve') {
        tone(440, 0.11, 'sawtooth', 0.08, 0);
        tone(554, 0.11, 'sawtooth', 0.08, 0.08);
        tone(659, 0.12, 'triangle', 0.1, 0.16);
        tone(880, 0.24, 'triangle', 0.12, 0.24);
      } else if (kind === 'hit') {
        tone(170, 0.14, 'sawtooth', 0.15, 0, 55);
        tone(95, 0.16, 'square', 0.1, 0.03, 45);
      } else if (kind === 'shield') {
        tone(420, 0.09, 'square', 0.12, 0, 180);
        tone(820, 0.16, 'triangle', 0.13, 0.05, 1200);
      } else if (kind === 'quizOk') {
        tone(659, 0.1, 'sine', 0.13, 0);
        tone(880, 0.2, 'sine', 0.14, 0.09);
      } else if (kind === 'quizNg') {
        tone(220, 0.16, 'sawtooth', 0.1, 0, 140);
      } else if (kind === 'leader') {
        tone(392, 0.1, 'triangle', 0.12, 0);
        tone(523, 0.1, 'triangle', 0.12, 0.08);
        tone(659, 0.1, 'triangle', 0.12, 0.16);
        tone(784, 0.28, 'triangle', 0.14, 0.24);
      } else if (kind === 'gachaN') {
        tone(523, 0.08, 'sine', 0.1, 0);
        tone(659, 0.12, 'sine', 0.11, 0.06);
      } else if (kind === 'gachaSr') {
        tone(523, 0.09, 'triangle', 0.12, 0);
        tone(659, 0.09, 'triangle', 0.12, 0.07);
        tone(784, 0.1, 'triangle', 0.12, 0.14);
        tone(1046, 0.22, 'sine', 0.13, 0.21);
      } else if (kind === 'gachaLr') {
        [523, 659, 784, 1046, 1318, 1568].forEach((f, idx) => {
          tone(f, idx === 5 ? 0.38 : 0.11, 'triangle', 0.13, idx * 0.07);
        });
      } else if (kind === 'win') {
        [523, 659, 784, 1046].forEach((f, idx) => tone(f, idx === 3 ? 0.36 : 0.12, 'triangle', 0.13, idx * 0.09));
      } else if (kind === 'lose') {
        [330, 293, 247, 196].forEach((f, idx) => tone(f, 0.18, 'sine', 0.11, idx * 0.11));
      }
    }

    return { play };
  })();

  function isPcLayout() {
    return window.innerWidth >= 960;
  }

  function esc(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function shuffle(arr) {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      const tmp = a[i];
      a[i] = a[j];
      a[j] = tmp;
    }
    return a;
  }

  function sleep(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
  }

  function bindPhotoFallbacks(root) {
    if (!root) return;
    root.querySelectorAll('img[data-photo-overlay="1"]').forEach(img => {
      if (img.dataset.boundErr === '1') return;
      img.dataset.boundErr = '1';
      img.addEventListener('error', () => {
        img.style.display = 'none';
      });
    });
  }

  let toastTimer = null;
  function showToast(msg) {
    const el = $('toast');
    if (!el) return;
    el.textContent = msg;
    el.classList.remove('hidden');
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.add('hidden'), 2400);
  }

  // ============================================================================
  // 💾 セーブデータ管理
  // ============================================================================
  let saveData = null;

  function createDefaultDecks(starterDeck, starterLeader) {
    const base = (starterDeck || DATA.STARTER_DECK).slice();
    const ldr = starterLeader || DATA.STARTER_LEADER;
    return [
      { name: 'メインデッキ', cards: base.slice(), leaderId: ldr },
      { name: 'デッキ 2', cards: base.slice(), leaderId: 'l_helper' },
      { name: 'デッキ 3', cards: base.slice(), leaderId: 'l_pandemic' },
      { name: 'デッキ 4', cards: [], leaderId: ldr },
      { name: 'デッキ 5', cards: [], leaderId: ldr }
    ];
  }

  function createInitialSave() {
    const owned = {};
    const addOwned = (id, count, rank) => {
      if (!DATA.CARD_MAP[id]) return;
      if (!owned[id]) {
        owned[id] = { count: 0, unlockedRanks: [rank], selectedRank: rank };
      }
      owned[id].count = Math.min(99, owned[id].count + count);
      if (!owned[id].unlockedRanks.includes(rank)) {
        owned[id].unlockedRanks.push(rank);
        owned[id].unlockedRanks.sort((a, b) => a - b);
      }
      if (rank > owned[id].selectedRank) owned[id].selectedRank = rank;
    };

    DATA.STARTER_DECK.forEach((id, idx) => {
      const initRank = (idx % 10 === 0) ? 2 : (idx % 4 === 0 ? 1 : 0);
      addOwned(id, 1, initRank);
    });
    DATA.STARTER_OWNED_EXTRA.forEach((id, idx) => {
      const initRank = id === DATA.STARTER_LEADER ? 2 : (idx % 3 === 0 ? 1 : 0);
      addOwned(id, 1, initRank);
    });

    const decks = createDefaultDecks(DATA.STARTER_DECK, DATA.STARTER_LEADER);
    return {
      coins: 1500,
      owned,
      decks,
      activeDeckIdx: 0,
      deck: decks[0].cards.slice(),
      leaderId: decks[0].leaderId,
      clearedStages: [],
      gachaPityUR: 0,
      gachaPityLR: 0,
      soundMuted: false
    };
  }

  function normalizeSaveObject(parsed) {
    const owned = (parsed && parsed.owned && typeof parsed.owned === 'object') ? parsed.owned : {};
    const legacyDeck = Array.isArray(parsed.deck)
      ? parsed.deck.filter(id => DATA.CARD_MAP[id] && DATA.CARD_MAP[id].type !== 'leader')
      : DATA.STARTER_DECK.slice();
    const legacyLeader = DATA.CARD_MAP[parsed.leaderId] && DATA.CARD_MAP[parsed.leaderId].type === 'leader'
      ? parsed.leaderId
      : DATA.STARTER_LEADER;

    let decks;
    if (Array.isArray(parsed.decks) && parsed.decks.length > 0) {
      decks = [];
      for (let i = 0; i < MAX_DECK_SLOTS; i++) {
        const d = parsed.decks[i];
        if (d && typeof d === 'object') {
          decks.push({
            name: String(d.name || `デッキ ${i + 1}`).slice(0, 18),
            cards: Array.isArray(d.cards) ? d.cards.filter(id => DATA.CARD_MAP[id] && DATA.CARD_MAP[id].type !== 'leader') : [],
            leaderId: DATA.CARD_MAP[d.leaderId] && DATA.CARD_MAP[d.leaderId].type === 'leader' ? d.leaderId : DATA.STARTER_LEADER
          });
        } else {
          decks.push({ name: `デッキ ${i + 1}`, cards: [], leaderId: DATA.STARTER_LEADER });
        }
      }
    } else {
      decks = createDefaultDecks(legacyDeck, legacyLeader);
    }

    const activeIdx = Number.isInteger(parsed.activeDeckIdx) && parsed.activeDeckIdx >= 0 && parsed.activeDeckIdx < MAX_DECK_SLOTS
      ? parsed.activeDeckIdx
      : 0;

    return {
      coins: Number.isFinite(parsed.coins) ? Math.max(0, Math.floor(parsed.coins)) : 1500,
      owned,
      decks,
      activeDeckIdx: activeIdx,
      deck: decks[activeIdx].cards.slice(),
      leaderId: decks[activeIdx].leaderId,
      clearedStages: Array.isArray(parsed.clearedStages) ? parsed.clearedStages : [],
      gachaPityUR: Number.isFinite(parsed.gachaPityUR) ? Math.max(0, Math.floor(parsed.gachaPityUR)) : 0,
      gachaPityLR: Number.isFinite(parsed.gachaPityLR) ? Math.max(0, Math.floor(parsed.gachaPityLR)) : 0,
      soundMuted: !!parsed.soundMuted
    };
  }

  function loadSave() {
    try {
      const raw = localStorage.getItem(SAVE_KEY);
      if (!raw) {
        saveData = createInitialSave();
        persistSave();
        return;
      }
      const parsed = JSON.parse(raw);
      if (!parsed || typeof parsed !== 'object' || !parsed.owned) {
        saveData = createInitialSave();
        persistSave();
        return;
      }
      saveData = normalizeSaveObject(parsed);
    } catch (e) {
      saveData = createInitialSave();
      persistSave();
    }
  }

  function syncActiveDeckSlot() {
    if (!saveData || !saveData.decks) return;
    const slot = saveData.decks[saveData.activeDeckIdx];
    if (slot) {
      slot.cards = saveData.deck.slice();
      slot.leaderId = saveData.leaderId;
    }
  }

  function persistSave() {
    syncActiveDeckSlot();
    try {
      localStorage.setItem(SAVE_KEY, JSON.stringify(saveData));
    } catch (e) {
      // ignore storage quota errors
    }
  }

  function getOwnedRarity(cardId) {
    const entry = saveData.owned[cardId];
    if (!entry) return 'N';
    const idx = Math.max(0, Math.min(4, entry.selectedRank || 0));
    return DATA.RARITIES[idx];
  }

  function getOwnedCount(cardId) {
    return saveData.owned[cardId] ? saveData.owned[cardId].count : 0;
  }

  function getDeckCountOf(cardId) {
    let n = 0;
    for (let i = 0; i < saveData.deck.length; i++) {
      if (saveData.deck[i] === cardId) n++;
    }
    return n;
  }

  function isDeckValid() {
    if (saveData.deck.length !== DECK_SIZE) return { ok: false, reason: `デッキが${saveData.deck.length}/${DECK_SIZE}枚です（ちょうど30枚必要）` };
    const hasBasicUnit = saveData.deck.some(id => DATA.CARD_MAP[id] && DATA.CARD_MAP[id].type === 'unit');
    if (!hasBasicUnit) return { ok: false, reason: '基本ユニットを最低1枚入れてください' };
    if (!saveData.leaderId || !DATA.CARD_MAP[saveData.leaderId]) return { ok: false, reason: 'リーダーカードを1枚選んでください' };
    return { ok: true, reason: '' };
  }

  function calcDeckCoinBonus() {
    let bonus = 0;
    saveData.deck.forEach(id => {
      const r = getOwnedRarity(id);
      bonus += (DATA.RARITY_META[r] ? DATA.RARITY_META[r].coinBonus : 0);
    });
    const lr = getOwnedRarity(saveData.leaderId);
    bonus += (DATA.RARITY_META[lr] ? DATA.RARITY_META[lr].coinBonus : 0);
    return Math.min(0.6, bonus);
  }

  // ============================================================================
  // 🧭 画面遷移＆ヘッダー更新
  // ============================================================================
  let deckEditMode = false;

  function showScreen(name) {
    document.querySelectorAll('.screen').forEach(s => s.classList.remove('active'));
    const target = $(`screen-${name}`);
    if (target) target.classList.add('active');
    updateAllCounters();
    if (name === 'stages') renderStages();
    if (name === 'friends') renderFriendsScreen();
    if (name === 'deck') {
      deckEditMode = false;
      renderDeckScreen();
    }
    if (name === 'gacha') renderGachaHeader();
    if (name === 'rules') renderRulesCombos();
  }

  function updateAllCounters() {
    const ownedKinds = Object.keys(saveData.owned).filter(id => saveData.owned[id].count > 0 && DATA.CARD_MAP[id]).length;
    if ($('title-coins')) $('title-coins').textContent = saveData.coins.toLocaleString();
    if ($('title-collection')) $('title-collection').textContent = `${ownedKinds}/${DATA.CARDS.length}`;
    if ($('stages-coins')) $('stages-coins').textContent = saveData.coins.toLocaleString();
    if ($('friends-coins')) $('friends-coins').textContent = saveData.coins.toLocaleString();
    if ($('gacha-coins')) $('gacha-coins').textContent = saveData.coins.toLocaleString();

    const check = isDeckValid();
    const banner = $('title-deck-summary');
    if (banner) {
      const leader = DATA.CARD_MAP[saveData.leaderId];
      const slotName = saveData.decks[saveData.activeDeckIdx] ? saveData.decks[saveData.activeDeckIdx].name : 'デッキ';
      if (check.ok) {
        banner.className = 'deck-ready-banner';
        banner.textContent = `✅ [${slotName}] ${saveData.deck.length}/30枚 ｜ 👑 ${leader ? leader.name : ''}`;
      } else {
        banner.className = 'deck-ready-banner warn';
        banner.textContent = `⚠️ [${slotName}] ${check.reason}`;
      }
    }
    const soundBtn = $('btn-sound-toggle');
    if (soundBtn) {
      soundBtn.textContent = saveData.soundMuted ? '🔇 音OFF' : '🔊 音ON';
      soundBtn.classList.toggle('muted', !!saveData.soundMuted);
    }
  }

  // ============================================================================
  // 📖 ルール画面：系統コンボ一覧
  // ============================================================================
  function renderRulesCombos() {
    const list = $('rules-combo-list');
    if (!list || list.dataset.rendered === '1') return;
    list.dataset.rendered = '1';
    let html = '';
    Object.values(DATA.SERIES_META).forEach(s => {
      if (!s.combo2) return;
      html += `
        <div class="rule-combo-item" style="border-left-color:${esc(s.color)}">
          <strong>${esc(s.icon)} ${esc(s.name)}</strong><br>
          ・2体：${esc(s.combo2.desc)}<br>
          ・3体以上：${esc(s.combo3.desc)}
        </div>
      `;
    });
    list.innerHTML = html;
  }

  // ============================================================================
  // ⚔️ ステージ選択画面
  // ============================================================================
  function renderStages() {
    const check = isDeckValid();
    const banner = $('stages-deck-check');
    const leader = DATA.CARD_MAP[saveData.leaderId];
    const bonusPct = Math.round(calcDeckCoinBonus() * 100);
    if (check.ok) {
      banner.innerHTML = `✅ 使用デッキ：30枚 ／ 👑 <strong>${esc(leader.name)}</strong>（高レア報酬ボーナス <strong>+${bonusPct}%</strong>）`;
    } else {
      banner.innerHTML = `⚠️ ${esc(check.reason)} — 「デッキ編成」で整えてから挑戦してください。`;
    }

    const list = $('stage-list');
    let html = '';
    DATA.AI_STAGES.forEach(st => {
      const cleared = saveData.clearedStages.includes(st.id);
      const rankClass = st.rank === '超級' ? 'rank-boss' : st.rank === '上級' ? 'rank-high' : st.rank === '中級' ? 'rank-mid' : '';
      html += `
        <button class="stage-card" type="button" data-stage-id="${esc(st.id)}">
          <div class="stage-icon">${esc(st.icon)}</div>
          <div class="stage-info">
            <div class="stage-top-row">
              <span class="stage-rank ${rankClass}">${esc(st.rank)}</span>
              <span class="stage-title">${esc(st.title)}</span>
              ${cleared ? '<span class="mini-tag tag-block">CLEAR ✓</span>' : ''}
            </div>
            <div class="stage-desc">${esc(st.desc)}</div>
            <div class="stage-reward">勝利報酬：🪙 ${st.rewardWin}（敗北でも🪙 ${st.rewardLose}）</div>
          </div>
        </button>
      `;
    });
    list.innerHTML = html;
    list.querySelectorAll('.stage-card').forEach(btn => {
      btn.addEventListener('click', () => {
        const chk = isDeckValid();
        if (!chk.ok) {
          showToast(chk.reason);
          return;
        }
        startBattle(btn.dataset.stageId);
      });
    });
  }

  // ============================================================================
  // 🃏 デッキ編成＆カード図鑑＆昇格画面
  // ============================================================================
  function renderDeckScreen() {
    const editControls = $('deck-edit-controls');
    const toggleBtn = $('btn-toggle-deck-edit');
    const titleEl = $('deck-screen-title');
    if (editControls) editControls.classList.toggle('hidden', !deckEditMode);
    if (toggleBtn) {
      toggleBtn.textContent = deckEditMode ? '✅ 編成完了' : '✏️ デッキ編成';
      toggleBtn.classList.toggle('editing', deckEditMode);
    }
    if (titleEl) {
      titleEl.textContent = deckEditMode ? '✏️ デッキ編成' : '🃏 カード一覧';
    }

    const tabsEl = $('deck-slot-tabs');
    if (tabsEl) {
      let tHtml = '';
      saveData.decks.forEach((slot, idx) => {
        const active = idx === saveData.activeDeckIdx;
        tHtml += `<button type="button" class="deck-slot-tab ${active ? 'active' : ''}" data-slot-idx="${idx}">${esc(slot.name)} (${slot.cards.length})</button>`;
      });
      tabsEl.innerHTML = tHtml;
      tabsEl.querySelectorAll('.deck-slot-tab').forEach(btn => {
        btn.addEventListener('click', () => {
          SFX.play('tap');
          const nextIdx = Number(btn.dataset.slotIdx);
          saveData.activeDeckIdx = nextIdx;
          saveData.deck = saveData.decks[nextIdx].cards.slice();
          saveData.leaderId = saveData.decks[nextIdx].leaderId;
          persistSave();
          renderDeckScreen();
          updateAllCounters();
        });
      });
    }

    const leader = DATA.CARD_MAP[saveData.leaderId];
    $('deck-current-leader').textContent = leader
      ? `👑 リーダー: ${leader.name} (${getOwnedRarity(leader.id)})`
      : '👑 リーダー未選択';
    const pill = $('deck-count-pill');
    pill.textContent = `${saveData.deck.length} / ${DECK_SIZE}枚`;
    pill.classList.toggle('invalid', saveData.deck.length !== DECK_SIZE);

    const typeFilter = $('filter-type').value;
    const seriesFilter = $('filter-series').value;
    const ownedOnly = $('filter-owned-only').checked;

    const filtered = DATA.CARDS.filter(c => {
      if (typeFilter !== 'all' && c.type !== typeFilter) return false;
      if (seriesFilter !== 'all' && c.series !== seriesFilter) return false;
      if (ownedOnly && getOwnedCount(c.id) <= 0) return false;
      return true;
    });

    const grid = $('deck-card-grid');
    if (filtered.length === 0) {
      grid.innerHTML = '<div style="grid-column:1/-1;text-align:center;color:#94a3b8;padding:24px;font-size:0.85rem;">該当するカードがありません</div>';
      return;
    }

    let html = '';
    if (!deckEditMode) {
      // 🃏 カード一覧モード：ポケポケ風にレアリティ別で所持カードをすべて並べる
      let shownItems = 0;
      filtered.forEach(c => {
        const entry = saveData.owned[c.id];
        const cnt = entry ? entry.count : 0;
        const unlocked = entry ? entry.unlockedRanks : [];
        const sMeta = DATA.SERIES_META[c.series];
        const tMeta = DATA.TYPE_META[c.type];
        const ranksToShow = ownedOnly ? unlocked : [0, 1, 2, 3, 4];

        ranksToShow.forEach(rIdx => {
          const rarity = DATA.RARITIES[rIdx];
          const hasRank = cnt > 0 && unlocked.includes(rIdx);
          const visualHtml = ART.buildCardVisualHtml(c, rarity, c.name);
          shownItems++;
          html += `
            <div class="tcg-card grid-card rarity-${esc(rarity)} ${!hasRank ? 'unowned' : ''}" data-card-id="${esc(c.id)}" data-card-rarity="${esc(rarity)}">
              <span class="card-rarity-tag r-${esc(rarity)}">${esc(rarity)}</span>
              ${visualHtml}
              <div class="grid-card-info">
                <div class="grid-card-name">${esc(c.name)}</div>
                <div class="grid-card-sub">
                  <span>${esc(sMeta.icon)}${esc(tMeta.label)}</span>
                  <span>${hasRank ? `所持${cnt}` : '未入手'}</span>
                </div>
              </div>
            </div>
          `;
        });
      });
      if (shownItems === 0) {
        grid.innerHTML = '<div style="grid-column:1/-1;text-align:center;color:#94a3b8;padding:24px;font-size:0.85rem;">該当するカードがありません</div>';
        return;
      }
    } else {
      // ✏️ デッキ編成モード：1キャラ1枠でスッキリ素早く30枚編成
      filtered.forEach(c => {
        const cnt = getOwnedCount(c.id);
        const rarity = cnt > 0 ? getOwnedRarity(c.id) : 'N';
        const inDeck = c.type === 'leader' ? (saveData.leaderId === c.id ? 1 : 0) : getDeckCountOf(c.id);
        const visualHtml = ART.buildCardVisualHtml(c, rarity, c.name);
        const sMeta = DATA.SERIES_META[c.series];
        const tMeta = DATA.TYPE_META[c.type];
        html += `
          <div class="tcg-card grid-card rarity-${esc(rarity)} ${cnt <= 0 ? 'unowned' : ''}" data-card-id="${esc(c.id)}">
            <span class="card-rarity-tag r-${esc(rarity)}">${esc(rarity)}</span>
            ${inDeck > 0 ? `<span class="deck-in-badge ${c.type === 'leader' ? 'leader-eq' : ''}">${c.type === 'leader' ? '👑使用中' : `${inDeck}枚`}</span>` : ''}
            ${visualHtml}
            <div class="grid-card-info">
              <div class="grid-card-name">${esc(c.name)}</div>
              <div class="grid-card-sub">
                <span>${esc(sMeta.icon)}${esc(tMeta.label)}</span>
                <span>${cnt > 0 ? `所持${cnt}` : '未所持'}</span>
              </div>
            </div>
          </div>
        `;
      });
    }
    grid.innerHTML = html;
    bindPhotoFallbacks(grid);
    grid.querySelectorAll('.grid-card').forEach(el => {
      el.addEventListener('click', () => openDeckCardModal(el.dataset.cardId, el.dataset.cardRarity || undefined));
    });
  }

  function autoBuildDeck(theme) {
    const ownedUnits = DATA.CARDS.filter(c => c.type === 'unit' && getOwnedCount(c.id) > 0);
    const ownedEvos = DATA.CARDS.filter(c => c.type === 'evo' && getOwnedCount(c.id) > 0);
    const ownedSupport = DATA.CARDS.filter(c => (c.type === 'spell' || c.type === 'equip' || c.type === 'field') && getOwnedCount(c.id) > 0);
    const ownedLeaders = DATA.CARDS.filter(c => c.type === 'leader' && getOwnedCount(c.id) > 0);

    const themeLeader = ownedLeaders.find(l => theme !== 'all' && l.series === theme) || ownedLeaders[0];
    if (themeLeader) saveData.leaderId = themeLeader.id;

    const scoreCard = (c) => {
      let s = 10;
      if (theme !== 'all' && c.series === theme) s += 55;
      const rRank = DATA.RARITIES.indexOf(getOwnedRarity(c.id));
      s += rRank * 4;
      if (c.passive === 'block') s += 8;
      if (c.counter) s += 10;
      return s + Math.random() * 5;
    };

    const sortedUnits = ownedUnits.slice().sort((a, b) => scoreCard(b) - scoreCard(a));
    const sortedSupport = ownedSupport.slice().sort((a, b) => scoreCard(b) - scoreCard(a));

    const newDeck = [];
    const counts = {};
    const tryAdd = (id, limit) => {
      const own = getOwnedCount(id);
      const cur = counts[id] || 0;
      const maxAllowed = Math.min(MAX_COPIES, own, limit || MAX_COPIES);
      if (cur < maxAllowed && newDeck.length < DECK_SIZE) {
        newDeck.push(id);
        counts[id] = cur + 1;
        return true;
      }
      return false;
    };

    for (let pass = 0; pass < 3 && newDeck.length < 16; pass++) {
      for (const u of sortedUnits) {
        if (newDeck.length >= 16) break;
        tryAdd(u.id, 2);
      }
    }
    for (const ev of ownedEvos) {
      if (newDeck.length >= 22) break;
      if (counts[ev.evolvesFrom] > 0) tryAdd(ev.id, 2);
    }
    for (let pass = 0; pass < 3 && newDeck.length < DECK_SIZE; pass++) {
      for (const sp of sortedSupport) {
        if (newDeck.length >= DECK_SIZE) break;
        tryAdd(sp.id, 2);
      }
    }
    const allOwnedNonLeader = DATA.CARDS.filter(c => c.type !== 'leader' && getOwnedCount(c.id) > 0);
    for (let pass = 0; pass < 3 && newDeck.length < DECK_SIZE; pass++) {
      for (const c of allOwnedNonLeader) {
        if (newDeck.length >= DECK_SIZE) break;
        tryAdd(c.id, MAX_COPIES);
      }
    }

    saveData.deck = newDeck;
    persistSave();
    renderDeckScreen();
    updateAllCounters();
    showToast(`自動編成しました（${newDeck.length}/30枚）`);
  }

  function openDeckCardModal(cardId, previewRarity) {
    const card = DATA.CARD_MAP[cardId];
    if (!card) return;
    const entry = saveData.owned[cardId];
    const ownedCnt = entry ? entry.count : 0;
    const activeRarity = previewRarity || (ownedCnt > 0 ? getOwnedRarity(cardId) : 'N');
    const unlockedRanks = entry ? entry.unlockedRanks : [];
    const activeRankIdx = DATA.RARITIES.indexOf(activeRarity);
    const visualHtml = ART.buildCardVisualHtml(card, activeRarity, card.name);
    const sMeta = DATA.SERIES_META[card.series];
    const tMeta = DATA.TYPE_META[card.type];
    const inDeck = card.type === 'leader' ? (saveData.leaderId === card.id ? 1 : 0) : getDeckCountOf(card.id);

    let rarityTabs = '<div class="rarity-switcher">';
    DATA.RARITIES.forEach((r, idx) => {
      const hasIt = unlockedRanks.includes(idx);
      const sel = idx === activeRankIdx;
      rarityTabs += `<button type="button" class="btn-rarity-tab r-${r} ${sel ? 'selected' : ''} ${!hasIt ? 'locked' : ''}" data-preview-r="${r}">${r}${hasIt ? '✓' : '🔒'}</button>`;
    });
    rarityTabs += '</div>';

    let actionsHtml = '';
    if (ownedCnt > 0) {
      if (deckEditMode) {
        if (card.type === 'leader') {
          actionsHtml += saveData.leaderId === card.id
            ? '<button type="button" class="btn-secondary" disabled>👑 現在のリーダーに設定中</button>'
            : '<button type="button" class="btn-primary" id="btn-set-leader">👑 このカードをリーダーに設定</button>';
        } else {
          actionsHtml += `
            <div class="action-row-2">
              <button type="button" class="btn-primary" id="btn-add-deck" ${(inDeck >= Math.min(MAX_COPIES, ownedCnt) || saveData.deck.length >= DECK_SIZE) ? 'disabled' : ''}>＋ デッキに追加 (${inDeck}/${Math.min(MAX_COPIES, ownedCnt)})</button>
              <button type="button" class="btn-secondary" id="btn-rem-deck" ${inDeck <= 0 ? 'disabled' : ''}>－ デッキから外す</button>
            </div>
          `;
        }
      }

      if (unlockedRanks.includes(activeRankIdx) && entry.selectedRank !== activeRankIdx) {
        actionsHtml += `<button type="button" class="btn-secondary" id="btn-apply-rarity">🎨 この「${activeRarity}」絵柄をメイン表示に設定</button>`;
      }
    } else {
      actionsHtml += '<div style="text-align:center;font-size:0.8rem;color:#94a3b8;">ガチャで入手すると所持カードに加わります（上のボタンでN〜LRの絵柄変化をプレビュー可能！）</div>';
    }

    const bodyEl = $('modal-card-body');
    bodyEl.innerHTML = `
      <div class="tcg-card detail-card-hero rarity-${esc(activeRarity)}">
        <span class="card-rarity-tag r-${esc(activeRarity)}">${esc(activeRarity)}</span>
        ${visualHtml}
      </div>
      ${rarityTabs}
      <h3 class="detail-title">${esc(card.name)}</h3>
      <div class="detail-meta-row">
        <span class="detail-pill">${esc(sMeta.icon)} ${esc(sMeta.name)}</span>
        <span class="detail-pill">${esc(tMeta.icon)} ${esc(tMeta.label)}</span>
        <span class="detail-pill">出典: ${esc(card.origin)}</span>
        ${card.hp ? `<span class="detail-pill">❤️ HP ${card.hp}</span>` : ''}
      </div>
      ${buildCardDetailBodyHtml(card)}
      ${card.flavor ? `<div class="detail-flavor">「${esc(card.flavor)}」</div>` : ''}
      <div class="detail-actions">${actionsHtml}</div>
    `;
    bindPhotoFallbacks(bodyEl);
    $('modal-card').classList.remove('hidden');

    bodyEl.querySelectorAll('[data-preview-r]').forEach(btn => {
      btn.addEventListener('click', () => openDeckCardModal(cardId, btn.dataset.previewR));
    });
    const setLeaderBtn = $('btn-set-leader');
    if (setLeaderBtn) {
      setLeaderBtn.addEventListener('click', () => {
        saveData.leaderId = card.id;
        persistSave();
        renderDeckScreen();
        updateAllCounters();
        showToast(`👑 リーダーを「${card.name}」に変更！`);
        openDeckCardModal(cardId, activeRarity);
      });
    }
    const addBtn = $('btn-add-deck');
    if (addBtn) {
      addBtn.addEventListener('click', () => {
        if (saveData.deck.length < DECK_SIZE && getDeckCountOf(card.id) < Math.min(MAX_COPIES, getOwnedCount(card.id))) {
          saveData.deck.push(card.id);
          persistSave();
          renderDeckScreen();
          updateAllCounters();
          openDeckCardModal(cardId, activeRarity);
        }
      });
    }
    const remBtn = $('btn-rem-deck');
    if (remBtn) {
      remBtn.addEventListener('click', () => {
        const idx = saveData.deck.indexOf(card.id);
        if (idx >= 0) {
          saveData.deck.splice(idx, 1);
          persistSave();
          renderDeckScreen();
          updateAllCounters();
          openDeckCardModal(cardId, activeRarity);
        }
      });
    }
    const applyRBtn = $('btn-apply-rarity');
    if (applyRBtn) {
      applyRBtn.addEventListener('click', () => {
        saveData.owned[cardId].selectedRank = activeRankIdx;
        persistSave();
        renderDeckScreen();
        showToast(`${card.name}の絵柄を ${activeRarity} に設定しました！`);
        openDeckCardModal(cardId, activeRarity);
      });
    }
  }

  function buildCardDetailBodyHtml(card) {
    let html = '<div class="detail-box">';
    if (card.type === 'unit' || card.type === 'evo') {
      if (card.type === 'evo' && card.evolvesFrom && DATA.CARD_MAP[card.evolvesFrom]) {
        html += `<div style="color:#fde047;font-weight:800;margin-bottom:5px;">⚡ 進化元：${esc(DATA.CARD_MAP[card.evolvesFrom].name)}</div>`;
      }
      if (card.passive) {
        const pMap = {
          block: '🛡️ ブロック（前衛にいる間、相手はシールドを狙えない）',
          survive1: '🐻 極限耐久（倒されるダメージを1度だけHP10で耐える）',
          thorns10: '🌵 反射トゲ（相手から攻撃を受けた時、10ダメージ反撃）',
          regen10: '🌿 自己再生（自分のターン終了時にHP10回復）'
        };
        html += `<div style="color:#a7f3d0;font-weight:800;margin-bottom:6px;">特性：${esc(pMap[card.passive] || card.passive)}</div>`;
      }
      (card.skills || []).forEach(sk => {
        html += `
          <div class="detail-skill-item">
            <div class="detail-skill-head">
              <span>⚡×${sk.cost} ${esc(sk.name)}</span>
              <span>威力 ${sk.dmg}</span>
            </div>
            <div>${esc(sk.desc)}</div>
          </div>
        `;
      });
    } else if (card.type === 'leader') {
      html += `
        <div style="color:#fde047;font-weight:900;margin-bottom:4px;">👑 発動条件：${esc(card.condText)}</div>
        <div style="color:#7dd3fc;font-weight:900;margin-bottom:4px;">スキル：${esc(card.skillName)}</div>
        <div>${esc(card.desc)}</div>
      `;
    } else {
      if (card.counter) {
        html += '<div style="color:#facc15;font-weight:900;margin-bottom:4px;">⚡ シールドカウンター対応（シールドから割られた瞬間にタダで発動！）</div>';
      }
      html += `<div>${esc(card.desc)}</div>`;
    }
    html += '</div>';
    return html;
  }

  // 🔧 ユニットに装着中の装備を詳しく表示するボックス
  function buildEquippedBoxHtml(unit) {
    if (!unit || !unit.equip) return '';
    const eq = unit.equip;
    const visualHtml = ART.buildCardVisualHtml(eq.def, eq.rarity, eq.def.name);
    return `
      <div class="equipped-detail-card">
        <div class="tcg-card equipped-thumb rarity-${esc(eq.rarity)}">
          <span class="card-rarity-tag r-${esc(eq.rarity)}">${esc(eq.rarity)}</span>
          ${visualHtml}
        </div>
        <div class="equipped-info">
          <strong>🔧 装着中の装備：${esc(eq.def.name)}</strong>
          <div>${esc(eq.def.desc)}</div>
        </div>
      </div>
    `;
  }

  // ============================================================================
  // ✨ ガチャシステム
  // ============================================================================
  function renderGachaHeader() {
    $('gacha-coins').textContent = saveData.coins.toLocaleString();
    const curUR = Math.min(PITY_UR_LIMIT, saveData.gachaPityUR || 0);
    const curLR = Math.min(PITY_LR_LIMIT, saveData.gachaPityLR || 0);
    const remUR = Math.max(1, PITY_UR_LIMIT - curUR);
    const remLR = Math.max(1, PITY_LR_LIMIT - curLR);
    if ($('pity-ur-text')) $('pity-ur-text').textContent = `${curUR} / ${PITY_UR_LIMIT}（あと${remUR}回）`;
    if ($('pity-lr-text')) $('pity-lr-text').textContent = `${curLR} / ${PITY_LR_LIMIT}（あと${remLR}回）`;
    if ($('pity-ur-fill')) $('pity-ur-fill').style.width = `${Math.round((curUR / PITY_UR_LIMIT) * 100)}%`;
    if ($('pity-lr-fill')) $('pity-lr-fill').style.width = `${Math.round((curLR / PITY_LR_LIMIT) * 100)}%`;
  }

  function rollRarity(minRank) {
    const floor = minRank || 0;
    let totalWeight = 0;
    for (let i = floor; i < DATA.RARITIES.length; i++) {
      totalWeight += DATA.RARITY_META[DATA.RARITIES[i]].rate;
    }
    const r = Math.random() * totalWeight;
    let acc = 0;
    for (let i = DATA.RARITIES.length - 1; i >= floor; i--) {
      acc += DATA.RARITY_META[DATA.RARITIES[i]].rate;
      if (r <= acc) return i;
    }
    return floor;
  }

  function pullGacha(times) {
    const cost = times === 10 ? 1200 : 150;
    if (saveData.coins < cost) {
      showToast(`コインが足りません（必要：🪙${cost}）`);
      return;
    }
    saveData.coins -= cost;

    const results = [];

    for (let i = 0; i < times; i++) {
      const card = DATA.CARDS[Math.floor(Math.random() * DATA.CARDS.length)];
      saveData.gachaPityUR = (saveData.gachaPityUR || 0) + 1;
      saveData.gachaPityLR = (saveData.gachaPityLR || 0) + 1;

      let minRank = (times === 10 && i === times - 1) ? 2 : 0;
      if (saveData.gachaPityLR >= PITY_LR_LIMIT) {
        minRank = 4; // LR天井確定
      } else if (saveData.gachaPityUR >= PITY_UR_LIMIT) {
        minRank = Math.max(minRank, 3); // UR以上天井確定
      }

      const rankIdx = rollRarity(minRank);
      const rarity = DATA.RARITIES[rankIdx];

      if (rankIdx >= 3) saveData.gachaPityUR = 0;
      if (rankIdx === 4) saveData.gachaPityLR = 0;

      let isNewCard = false;
      let isNewRarity = false;
      let isDupMax = false;

      if (!saveData.owned[card.id]) {
        saveData.owned[card.id] = { count: 1, unlockedRanks: [rankIdx], selectedRank: rankIdx };
        isNewCard = true;
      } else {
        const e = saveData.owned[card.id];
        const prevMaxRank = e.unlockedRanks.length ? Math.max(...e.unlockedRanks) : -1;
        if (!e.unlockedRanks.includes(rankIdx)) {
          e.unlockedRanks.push(rankIdx);
          e.unlockedRanks.sort((a, b) => a - b);
          if (rankIdx > prevMaxRank) {
            isNewRarity = true;
          }
          if (rankIdx > e.selectedRank) e.selectedRank = rankIdx;
        }
        if (e.count < MAX_COPIES && card.type !== 'leader') {
          e.count += 1;
        } else {
          isDupMax = true;
        }
      }

      results.push({ card, rarity, isNewCard, isNewRarity, isDupMax });
    }

    persistSave();
    updateAllCounters();
    renderGachaHeader();

    const wrap = $('gacha-results-wrap');
    const grid = $('gacha-results-grid');
    wrap.classList.remove('hidden');
    const bestLR = results.some(x => x.rarity === 'LR');
    const bestUR = results.some(x => x.rarity === 'UR');
    const bestSR = results.some(x => x.rarity === 'SR');
    if (bestLR || bestUR) SFX.play('gachaLr');
    else if (bestSR) SFX.play('gachaSr');
    else SFX.play('gachaN');
    $('gacha-results-title').textContent = bestLR
      ? '🌈 神引き！！LR降臨！！'
      : bestUR
        ? '🌟 超大当たり！UR獲得！'
        : '✨ ガチャ開封結果';

    let html = '';
    results.forEach(res => {
      const visualHtml = ART.buildCardVisualHtml(res.card, res.rarity, res.card.name);
      html += `
        <div class="tcg-card grid-card rarity-${esc(res.rarity)}" data-res-id="${esc(res.card.id)}" data-res-r="${esc(res.rarity)}">
          <span class="card-rarity-tag r-${esc(res.rarity)}">${esc(res.rarity)}</span>
          ${res.isNewCard ? '<span class="new-badge">NEW!</span>' : (res.isNewRarity ? '<span class="new-badge">絵柄UP!</span>' : '')}
          ${visualHtml}
          <div class="grid-card-info">
            <div class="grid-card-name">${esc(res.card.name)}</div>
            <div class="grid-card-sub">
              <span>${esc(DATA.TYPE_META[res.card.type].label)}</span>
              <span>${res.isDupMax ? '上限済み' : 'GET!'}</span>
            </div>
          </div>
        </div>
      `;
    });
    grid.innerHTML = html;
    bindPhotoFallbacks(grid);
    grid.querySelectorAll('.grid-card').forEach(el => {
      el.addEventListener('click', () => openDeckCardModal(el.dataset.resId, el.dataset.resR));
    });
  }

  // ============================================================================
  // ⚔️ バトルエンジン本体
  // ============================================================================
  let B = null;
  let uidCounter = 1;

  function makeCardInstance(cardId, rarity) {
    const def = DATA.CARD_MAP[cardId];
    return {
      uid: `c_${uidCounter++}`,
      id: cardId,
      rarity: rarity || 'N',
      def
    };
  }

  function makeBoardUnit(cardInst, summonedTurn) {
    return {
      uid: cardInst.uid,
      id: cardInst.id,
      rarity: cardInst.rarity,
      def: cardInst.def,
      hp: cardInst.def.hp,
      baseMaxHp: cardInst.def.hp,
      atp: 0,
      summonedTurn: summonedTurn,
      equip: null,
      poisoned: false,
      atkDebuffNext: 0,
      atkBuffTurn: 0,
      surviveUsed: false
    };
  }

  function createSideState(deckIds, leaderId, rarityResolver, name) {
    let shuffled = shuffle(deckIds).map(id => makeCardInstance(id, rarityResolver(id)));
    let guard = 0;
    while (guard < 12) {
      const top4 = shuffled.slice(0, 4);
      if (top4.some(c => c.def.type === 'unit')) break;
      shuffled = shuffle(shuffled);
      guard++;
    }

    const hand = shuffled.splice(0, 4);
    const shields = shuffled.splice(0, 4);

    let front = null;
    const uIdx = hand.findIndex(c => c.def.type === 'unit');
    if (uIdx >= 0) {
      const chosen = hand.splice(uIdx, 1)[0];
      front = makeBoardUnit(chosen, 0);
    }

    const leaderDef = DATA.CARD_MAP[leaderId] || DATA.CARD_MAP[DATA.STARTER_LEADER];
    return {
      name,
      deck: shuffled,
      hand,
      shields,
      front,
      bench: [],
      leader: {
        id: leaderDef.id,
        rarity: rarityResolver(leaderDef.id),
        def: leaderDef,
        state: 'waiting'
      },
      stats: {
        spellsUsed: 0,
        koCount: 0,
        attacksMade: 0,
        myUnitsLost: 0
      },
      atpLeft: 1,
      attackedThisTurn: false,
      freeRetreatTurn: false
    };
  }

  // 4大系統セットコンボ＋🌈ハイブリッド・リンク計算
  function getSideCombos(side) {
    const units = [];
    if (side.front) units.push(side.front);
    side.bench.forEach(u => units.push(u));

    const counts = {};
    units.forEach(u => {
      const s = u.def.series;
      counts[s] = (counts[s] || 0) + 1;
    });

    const active = [];
    let maxHpBonus = 0;
    let atkAllBonus = 0;
    let enemyAtkDebuff = 0;
    let dmgReduce = 0;
    let endHealAll = 0;
    let startHealFront = 0;
    let breakDraw = false;

    Object.keys(counts).forEach(s => {
      const cnt = counts[s];
      const meta = DATA.SERIES_META[s];
      if (!meta || !meta.combo2 || cnt < 2) return;
      const lv = cnt >= 3 ? 2 : 1;
      const cInfo = lv === 2 ? meta.combo3 : meta.combo2;
      active.push({ label: `${meta.icon}${meta.short}×${cnt}`, desc: cInfo.desc, lv });

      if (s === 'immune') {
        maxHpBonus += lv === 2 ? 40 : 20;
        if (lv === 2) endHealAll += 10;
      } else if (s === 'proto') {
        atkAllBonus += lv === 2 ? 20 : 10;
      } else if (s === 'microbe') {
        dmgReduce += 10;
        if (lv === 2) startHealFront += 10;
      } else if (s === 'enemy') {
        enemyAtkDebuff += lv === 2 ? 20 : 10;
        if (lv === 2) breakDraw = true;
      } else if (s === 'hist') {
        atkAllBonus += lv === 2 ? 20 : 10;
      }
    });

    // 🌈 ハイブリッド・リンク（3系統以上混成）
    const distinctSeries = Object.keys(counts).filter(s => s !== 'support').length;
    if (distinctSeries >= 3) {
      active.push({ label: '🌈ハイブリッド', desc: '3系統以上混成：全員攻撃+10＆最大HP+10', lv: 2 });
      atkAllBonus += 10;
      maxHpBonus += 10;
    }

    return {
      active, maxHpBonus, atkAllBonus,
      enemyAtkDebuff, dmgReduce, endHealAll, startHealFront, breakDraw
    };
  }

  function getUnitMaxHp(sideKey, unit) {
    if (!unit) return 0;
    const side = B[sideKey];
    const combos = getSideCombos(side);
    let maxHp = unit.baseMaxHp + combos.maxHpBonus;
    if (unit.equip && unit.equip.def.equipEffect && unit.equip.def.equipEffect.hpBonus) {
      maxHp += unit.equip.def.equipEffect.hpBonus;
    }
    if (B.field && B.field.def.fieldEffect && B.field.def.fieldEffect.series === unit.def.series) {
      maxHp += (B.field.def.fieldEffect.hp || 0);
    }
    if (side.leader.state === 'active' && side.leader.id === 'l_helper') {
      maxHp += 30;
    }
    return maxHp;
  }

  function hasBlock(unit) {
    if (!unit) return false;
    if (unit.def.passive === 'block') return true;
    if (unit.equip && unit.equip.def.equipEffect && unit.equip.def.equipEffect.grantBlock) return true;
    return false;
  }

  function getSkillCost(unit, skill) {
    let cost = skill.cost;
    if (unit.equip && unit.equip.def.equipEffect && unit.equip.def.equipEffect.costReduce) {
      cost = Math.max(1, cost - unit.equip.def.equipEffect.costReduce);
    }
    return cost;
  }

  function checkLeaderReady(sideKey) {
    const side = B[sideKey];
    const L = side.leader;
    if (L.state !== 'waiting') return;
    const def = L.def;
    let ok = false;
    const boardCount = (side.front ? 1 : 0) + side.bench.length;
    const totalAtp = (side.front ? side.front.atp : 0) + side.bench.reduce((acc, u) => acc + u.atp, 0);

    if (def.condType === 'spellsUsed') ok = side.stats.spellsUsed >= def.condTarget;
    else if (def.condType === 'koCount') ok = side.stats.koCount >= def.condTarget || side.shields.length <= 2;
    else if (def.condType === 'boardCount') ok = boardCount >= def.condTarget;
    else if (def.condType === 'attacksMade') ok = side.stats.attacksMade >= def.condTarget;
    else if (def.condType === 'shieldsLeftMax') ok = side.shields.length <= def.condTarget;
    else if (def.condType === 'turnMin') ok = B.turn >= def.condTarget;
    else if (def.condType === 'totalAtp') ok = totalAtp >= def.condTarget;
    else if (def.condType === 'myUnitsLost') ok = side.stats.myUnitsLost >= def.condTarget;

    if (ok) {
      L.state = 'ready';
      if (sideKey === 'player') {
        logBattle(`👑 リーダー「${def.name}」の覚醒条件を達成！専用枠をクリックして発動可能！`);
      }
    }
  }

  function logBattle(msg) {
    if (!B) return;
    B.lastLog = msg;
    B.logs.unshift(`T${B.turn} ${msg}`);
    if (B.logs.length > 24) B.logs.pop();
    const ticker = $('b-log-ticker');
    if (ticker) ticker.textContent = msg;
    renderPcLogs();
  }

  function renderPcLogs() {
    const box = $('pc-log-history');
    if (!box || !B) return;
    box.innerHTML = B.logs.map(l => `<div class="pc-log-line">${esc(l)}</div>`).join('');
  }

  function drawCards(sideKey, num) {
    const side = B[sideKey];
    let drawn = 0;
    for (let i = 0; i < num; i++) {
      if (side.deck.length === 0) break;
      if (side.hand.length >= 9) break;
      side.hand.push(side.deck.shift());
      drawn++;
    }
    return drawn;
  }

  // 💥 バトル演出ヘルパー（カード揺れ・踏み込み・ダメージ/回復数字ポップ）
  function triggerSlotAnim(elId, animClass) {
    const el = $(elId);
    if (!el) return;
    el.classList.remove('anim-lunge-up', 'anim-lunge-down', 'anim-hit-shake', 'anim-atp-glow');
    void el.offsetWidth;
    el.classList.add(animClass);
  }

  function spawnFloatPop(targetEl, text, popClass) {
    const pane = document.querySelector('.battle-main-pane');
    if (!pane || !targetEl) return;
    const pRect = pane.getBoundingClientRect();
    const tRect = targetEl.getBoundingClientRect();
    if (tRect.width === 0 || tRect.height === 0) return;

    const pop = document.createElement('div');
    pop.className = `float-pop ${popClass || 'pop-dmg'}`;
    pop.textContent = text;
    pop.style.left = `${tRect.left - pRect.left + tRect.width * 0.5}px`;
    pop.style.top = `${tRect.top - pRect.top + tRect.height * 0.42}px`;
    pane.appendChild(pop);
    setTimeout(() => { if (pop.parentNode) pop.remove(); }, 920);
  }

  function getUnitSlotElement(sideKey, unit) {
    if (!B || !unit) return null;
    if (B[sideKey].front && B[sideKey].front.uid === unit.uid) {
      return $(sideKey === 'player' ? 'b-my-front' : 'b-opp-front');
    }
    const bIdx = B[sideKey].bench.findIndex(u => u && u.uid === unit.uid);
    if (bIdx >= 0) {
      const row = $(sideKey === 'player' ? 'b-my-bench' : 'b-opp-bench');
      return row ? row.children[bIdx] : null;
    }
    return null;
  }

  function healUnit(sideKey, unit, amount) {
    if (!unit || amount <= 0) return;
    const prev = unit.hp;
    const maxHp = getUnitMaxHp(sideKey, unit);
    unit.hp = Math.min(maxHp, unit.hp + amount);
    const healed = unit.hp - prev;
    if (healed > 0) {
      const slotEl = getUnitSlotElement(sideKey, unit);
      spawnFloatPop(slotEl, `+${healed}`, 'pop-heal');
    }
  }

  function startBattle(stageId) {
    const stage = DATA.AI_STAGES.find(s => s.id === stageId) || DATA.AI_STAGES[0];
    uidCounter = 1;

    const playerSide = createSideState(saveData.deck, saveData.leaderId, getOwnedRarity, 'あなた');
    const enemySide = createSideState(stage.deck, stage.leaderId, () => stage.cardRarity, stage.title.split('：')[1] || stage.title);

    B = {
      stage,
      turn: 1,
      activeSide: 'player',
      player: playerSide,
      enemy: enemySide,
      field: null,
      atpMode: false,
      busy: false,
      finished: false,
      needsFrontPick: false,
      isOnline: false,
      rev: 0,
      awaitingPickRole: null,
      lastLog: '',
      logs: [],
      pcSelection: { kind: 'unit', side: 'player', pos: 'front', idx: 0 }
    };

    showScreen('battle');
    logBattle(`バトル開始！VS ${stage.title}（先攻1ターン目は準備ターン）`);
    beginTurn('player');
  }

  async function beginTurn(sideKey) {
    if (!B || B.finished) return;
    B.activeSide = sideKey;
    B.atpMode = false;
    const side = B[sideKey];
    side.atpLeft = 1;
    side.attackedThisTurn = false;
    side.freeRetreatTurn = false;

    if (side.front) {
      side.front.atkBuffTurn = 0;
    }

    drawCards(sideKey, 1);

    if (B.field && B.field.def.fieldEffect) {
      const fe = B.field.def.fieldEffect;
      if (fe.turnHealFront && side.front) {
        healUnit(sideKey, side.front, fe.turnHealFront);
      }
      if (fe.chanceBonusAtp && side.front && Math.random() < fe.chanceBonusAtp) {
        side.front.atp += 1;
        logBattle(`🎰 VIPルーム効果！${side.front.def.name}にボーナスATP+1！`);
      }
    }

    const combos = getSideCombos(side);
    if (combos.startHealFront > 0 && side.front) {
      healUnit(sideKey, side.front, combos.startHealFront);
    }

    if (side.leader.state === 'active') {
      if (side.leader.id === 'l_locker') {
        drawCards(sideKey, 1);
      } else if (side.leader.id === 'l_casino') {
        if (Math.random() < 0.5 && side.front) {
          side.front.atp += 1;
          logBattle('🎩 カジノ・マスターの加護！前衛にATP+1！');
        } else {
          const oppKey = sideKey === 'player' ? 'enemy' : 'player';
          if (B[oppKey].front) {
            applyDirectUnitDamage(oppKey, B[oppKey].front, 20);
            logBattle('🎩 カジノ・マスターの加護！相手前衛に20ダメージ！');
          }
        }
      }
    }

    checkLeaderReady('player');
    checkLeaderReady('enemy');
    renderBattle();
    await resolvePendingFrontPick();
    if (B.finished) return;

    if (!B.isOnline && sideKey === 'enemy') {
      runAiTurn();
    }
  }

  async function endTurn(sideKey) {
    if (!B || B.finished || B.activeSide !== sideKey) return;
    B.busy = true;
    B.atpMode = false;
    const side = B[sideKey];
    const oppKey = sideKey === 'player' ? 'enemy' : 'player';

    if (side.front) {
      side.front.atkDebuffNext = 0;
      if (side.front.poisoned) {
        applyDirectUnitDamage(sideKey, side.front, 10);
        logBattle(`☣️ 毒ダメージ！${side.front.def.name}に10ダメージ！`);
      }
      if (side.front && (side.front.def.passive === 'regen10' || (side.front.equip && side.front.equip.def.equipEffect.regen10))) {
        healUnit(sideKey, side.front, 10);
      }
    }

    const combos = getSideCombos(side);
    if (combos.endHealAll > 0) {
      if (side.front) healUnit(sideKey, side.front, combos.endHealAll);
      side.bench.forEach(u => healUnit(sideKey, u, combos.endHealAll));
    }

    if (side.leader.state === 'active') {
      if (side.leader.id === 'l_helper') {
        if (side.front) healUnit(sideKey, side.front, 10);
        side.bench.forEach(u => healUnit(sideKey, u, 10));
      } else if (side.leader.id === 'l_pandemic' && B[oppKey].front) {
        applyDirectUnitDamage(oppKey, B[oppKey].front, 10);
        logBattle('👾 パンデミック領域！相手前衛に10毒ダメージ！');
      }
    }

    renderBattle();
    await resolvePendingFrontPick();
    B.busy = false;
    if (B.finished) return;

    if (B.isOnline) {
      if (OL.role === 'guest') B.turn += 1;
      await beginTurn('enemy');
      await pushOnlineState();
      return;
    }

    if (sideKey === 'enemy') {
      B.turn += 1;
      beginTurn('player');
    } else {
      beginTurn('enemy');
    }
  }

  function applyDirectUnitDamage(targetSideKey, unit, dmg, isWeak) {
    if (!unit || dmg <= 0 || B.finished) return;
    const oppKey = targetSideKey === 'player' ? 'enemy' : 'player';
    const isFront = B[targetSideKey].front && B[targetSideKey].front.uid === unit.uid;
    const slotEl = getUnitSlotElement(targetSideKey, unit);
    if (isFront) {
      triggerSlotAnim(targetSideKey === 'player' ? 'b-my-front' : 'b-opp-front', 'anim-hit-shake');
    }
    spawnFloatPop(slotEl, isWeak ? `弱点 -${dmg}!` : `-${dmg}`, isWeak ? 'pop-weak' : 'pop-dmg');

    unit.hp -= dmg;
    if (unit.hp <= 0) {
      if (unit.def.passive === 'survive1' && !unit.surviveUsed) {
        unit.surviveUsed = true;
        unit.hp = 10;
        logBattle(`🐻 ${unit.def.name}は極限耐久でHP10で踏みとどまった！`);
        return;
      }
      handleUnitKO(targetSideKey, unit, oppKey);
    }
  }

  function handleUnitKO(victimSideKey, unit, killerSideKey) {
    const victim = B[victimSideKey];
    const killer = B[killerSideKey];
    victim.stats.myUnitsLost += 1;
    killer.stats.koCount += 1;

    if (victim.front && victim.front.uid === unit.uid) {
      victim.front = null;
      if (victim.bench.length > 0) {
        if (victimSideKey === 'player') {
          B.needsFrontPick = true;
          logBattle(`💥 ${unit.def.name}が倒された！ベンチから次の前衛を選んでください！`);
        } else if (B.isOnline) {
          B.awaitingPickRole = OL.role === 'host' ? 'guest' : 'host';
          logBattle(`💥 ${unit.def.name}撃破！相手が次の前衛を選んでいます…`);
        } else {
          let bestIdx = 0;
          let bestScore = -1;
          victim.bench.forEach((u, idx) => {
            const sc = u.atp * 40 + u.hp + (hasBlock(u) ? 25 : 0);
            if (sc > bestScore) { bestScore = sc; bestIdx = idx; }
          });
          victim.front = victim.bench.splice(bestIdx, 1)[0];
          logBattle(`💥 ${unit.def.name}撃破！相手ベンチから${victim.front.def.name}が前衛へ！`);
        }
      } else {
        logBattle(`💥 ${unit.def.name}撃破！前衛がガラ空きに！`);
      }
    } else {
      victim.bench = victim.bench.filter(u => u.uid !== unit.uid);
    }

    checkLeaderReady('player');
    checkLeaderReady('enemy');
  }

  // プレイヤーの前衛が倒されたとき、ベンチから次に出すキャラを選択するモーダル
  function resolvePendingFrontPick() {
    if (!B || B.finished || !B.needsFrontPick) return Promise.resolve();
    if (B.player.front || B.player.bench.length === 0) {
      B.needsFrontPick = false;
      return Promise.resolve();
    }

    return new Promise(resolve => {
      const list = $('pick-front-list');
      list.innerHTML = '';

      B.player.bench.forEach((u, idx) => {
        const maxHp = getUnitMaxHp('player', u);
        const visualHtml = ART.buildCardVisualHtml(u.def, u.rarity, u.def.name);
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'pick-front-option';
        btn.innerHTML = `
          <div class="tcg-card pick-front-thumb rarity-${esc(u.rarity)}">
            <span class="card-rarity-tag r-${esc(u.rarity)}">${esc(u.rarity)}</span>
            ${visualHtml}
          </div>
          <div class="pick-front-info">
            <div class="pick-front-name">${esc(DATA.SERIES_META[u.def.series].icon)} ${esc(u.def.name)}</div>
            <div class="pick-front-stats">
              <span>❤️ HP ${u.hp}/${maxHp}</span>
              <span>⚡ ATP ${u.atp}</span>
              ${hasBlock(u) ? '<span style="color:#6ee7b7;">🛡️ブロック</span>' : ''}
              ${u.equip ? `<span style="color:#67e8f9;">🔧${esc(u.equip.def.name)}</span>` : ''}
            </div>
          </div>
          <span class="pick-front-cta">前衛へ ▶</span>
        `;
        btn.addEventListener('click', async () => {
          const chosen = B.player.bench.splice(idx, 1)[0];
          B.player.front = chosen;
          B.needsFrontPick = false;
          if (B.isOnline && B.awaitingPickRole === OL.role) B.awaitingPickRole = null;
          B.pcSelection = { kind: 'unit', side: 'player', pos: 'front', idx: 0 };
          $('modal-pick-front').classList.add('hidden');
          logBattle(`⚔️ ベンチから「${chosen.def.name}」を前衛に繰り出した！`);
          renderBattle();
          if (B.isOnline) await pushOnlineState();
          resolve();
        });
        list.appendChild(btn);
      });

      bindPhotoFallbacks(list);
      $('modal-pick-front').classList.remove('hidden');
    });
  }

  function breakShieldOrWin(attackerKey) {
    const defenderKey = attackerKey === 'player' ? 'enemy' : 'player';
    const defender = B[defenderKey];
    const attacker = B[attackerKey];

    if (defender.shields.length === 0) {
      finishBattle(attackerKey === 'player', `${attacker.front ? attacker.front.def.name : '総攻撃'}のトドメの一撃が決まった！`);
      return;
    }

    const brokenCard = defender.shields.pop();
    SFX.play('shield');
    const shId = defenderKey === 'player' ? 'b-my-shields' : 'b-opp-shields';
    triggerSlotAnim(shId, 'anim-hit-shake');
    spawnFloatPop($(shId), '🛡️ BREAK!', 'pop-brk');
    logBattle(`🛡️ シールド破壊！（${defender.name} 残りシールド ${defender.shields.length}枚）`);

    if (attacker.front && attacker.front.equip && attacker.front.equip.def.equipEffect.drawOnBreak) {
      drawCards(attackerKey, 1);
    }
    if (getSideCombos(attacker).breakDraw) {
      drawCards(attackerKey, 1);
    }

    if (brokenCard.def.type === 'spell' && brokenCard.def.counter) {
      logBattle(`⚡ カウンター発動！！ ${defender.name}の「${brokenCard.def.name}」がタダで炸裂！`);
      executeSpellEffect(defenderKey, brokenCard.def, true);
    } else {
      if (defender.hand.length < 10) {
        defender.hand.push(brokenCard);
      }
    }

    checkLeaderReady('player');
    checkLeaderReady('enemy');
  }

  function askQuizModal(bonusText) {
    return new Promise(resolve => {
      const q = DATA.QUIZZES[Math.floor(Math.random() * DATA.QUIZZES.length)];
      $('quiz-cat').textContent = `🧠 ${q.cat}クイズ`;
      $('quiz-bonus-info').textContent = bonusText || '正解で追加効果！';
      $('quiz-question').textContent = q.q;
      const fb = $('quiz-feedback');
      fb.classList.add('hidden');
      fb.textContent = '';

      const box = $('quiz-choices');
      box.innerHTML = '';
      let answered = false;

      q.choices.forEach((ch, idx) => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'quiz-choice-btn';
        btn.textContent = `${['A', 'B', 'C', 'D'][idx]}. ${ch}`;
        btn.addEventListener('click', () => {
          if (answered) return;
          answered = true;
          const ok = idx === q.ans;
          SFX.play(ok ? 'quizOk' : 'quizNg');
          btn.classList.add(ok ? 'correct' : 'wrong');
          if (!ok) {
            const correctBtn = box.children[q.ans];
            if (correctBtn) correctBtn.classList.add('correct');
          }
          fb.classList.remove('hidden');
          fb.style.background = ok ? 'rgba(21,128,61,0.45)' : 'rgba(153,27,27,0.45)';
          fb.textContent = ok ? '⭕ 正解！！ボーナス効果発動！' : `❌ 惜しい！正解は「${q.choices[q.ans]}」`;
          setTimeout(() => {
            $('modal-quiz').classList.add('hidden');
            resolve(ok);
          }, 950);
        });
        box.appendChild(btn);
      });

      $('modal-quiz').classList.remove('hidden');
    });
  }

  async function executeSpellEffect(casterKey, cardDef, isCounter) {
    const oppKey = casterKey === 'player' ? 'enemy' : 'player';
    const caster = B[casterKey];
    const opp = B[oppKey];
    const ef = cardDef.spellEffect || {};

    if (ef.quizSpell === 'lecture') {
      let ok = false;
      if (casterKey === 'player') {
        ok = await askQuizModal('正解で2ドロー＋前衛ATP+1！');
      } else {
        ok = Math.random() < (0.4 + B.stage.aiLevel * 0.15);
      }
      if (ok) {
        drawCards(casterKey, 2);
        if (caster.front) caster.front.atp += 1;
        logBattle('📚 特別講義クイズ正解！2ドロー＆前衛にATP+1！');
      } else {
        drawCards(casterKey, 1);
        logBattle('📚 特別講義：1枚ドロー！');
      }
      return;
    }

    if (ef.enemyDmg && opp.front) applyDirectUnitDamage(oppKey, opp.front, ef.enemyDmg);
    if (ef.healFront && caster.front) healUnit(casterKey, caster.front, ef.healFront);
    if (ef.cleanse && caster.front) {
      caster.front.poisoned = false;
      caster.front.atkDebuffNext = 0;
    }
    if (ef.addAtpFront && caster.front) caster.front.atp += ef.addAtpFront;
    if (ef.draw) {
      let n = ef.draw;
      if (ef.bonusDrawChance && Math.random() < ef.bonusDrawChance) n += 1;
      drawCards(casterKey, n);
    }
    if (ef.debuffEnemyAtk && opp.front) opp.front.atkDebuffNext += ef.debuffEnemyAtk;
    if (ef.buffFrontAtk && caster.front) caster.front.atkBuffTurn += ef.buffFrontAtk;
    if (ef.healAll) {
      if (caster.front) healUnit(casterKey, caster.front, ef.healAll);
      caster.bench.forEach(u => healUnit(casterKey, u, ef.healAll));
    }
    if (ef.searchUnits) {
      let got = 0;
      for (let i = 0; i < caster.deck.length && got < ef.searchUnits; ) {
        if (caster.deck[i].def.type === 'unit' || caster.deck[i].def.type === 'evo') {
          if (caster.hand.length < 9) caster.hand.push(caster.deck.splice(i, 1)[0]);
          got++;
        } else {
          i++;
        }
      }
      caster.deck = shuffle(caster.deck);
    }
    if (ef.freeRetreat) caster.freeRetreatTurn = true;
    if (ef.stripAtp && opp.front) opp.front.atp = Math.max(0, opp.front.atp - ef.stripAtp);
    if (ef.diceStrike && opp.front) {
      const roll = 1 + Math.floor(Math.random() * 6);
      if (roll >= 4) {
        applyDirectUnitDamage(oppKey, opp.front, 50);
        logBattle(`🎲 オールイン・ダイス【${roll}】大成功！50ダメージ！`);
      } else {
        applyDirectUnitDamage(oppKey, opp.front, 10);
        logBattle(`🎲 オールイン・ダイス【${roll}】10ダメージ！`);
      }
      renderBattle();
      await resolvePendingFrontPick();
      return;
    }
    if (ef.forceSwitch && opp.front && opp.bench.length > 0) {
      const oldFront = opp.front;
      opp.front = opp.bench.shift();
      opp.bench.push(oldFront);
      logBattle(`🧩 ロジック・シフト！相手の前衛を${opp.front.def.name}へ強制交代！`);
      return;
    }
    if (ef.mulligan4) {
      caster.deck = shuffle(caster.deck.concat(caster.hand));
      caster.hand = [];
      drawCards(casterKey, 4);
    }

    if (!isCounter) {
      logBattle(`🪄 ${caster.name}が「${cardDef.name}」を発動！`);
    }
    renderBattle();
    await resolvePendingFrontPick();
  }

  async function activateLeader(sideKey) {
    const side = B[sideKey];
    const oppKey = sideKey === 'player' ? 'enemy' : 'player';
    const opp = B[oppKey];
    const L = side.leader;
    if (L.state !== 'ready') return;

    const def = L.def;
    L.state = def.persist ? 'active' : 'spent';
    SFX.play('leader');
    logBattle(`👑 ${side.name}のリーダー覚醒！「${def.skillName}」発動！！`);

    if (def.id === 'l_locker') {
      drawCards(sideKey, 1);
    } else if (def.id === 'l_nova') {
      if (opp.front) {
        opp.front.atp = Math.max(0, opp.front.atp - 1);
        opp.front.atkDebuffNext += 20;
        applyDirectUnitDamage(oppKey, opp.front, 40);
      }
    } else if (def.id === 'l_helper') {
      if (side.front) healUnit(sideKey, side.front, 30);
      side.bench.forEach(u => healUnit(sideKey, u, 30));
    } else if (def.id === 'l_nobunaga') {
      if (opp.front) applyDirectUnitDamage(oppKey, opp.front, 30);
      if (!B.finished && opp.shields.length > 0) breakShieldOrWin(sideKey);
    } else if (def.id === 'l_logica') {
      drawCards(sideKey, 3);
      if (side.front) {
        side.front.atp += 2;
        side.front.atkBuffTurn += 30;
      }
    } else if (def.id === 'l_professor') {
      let ok = false;
      if (sideKey === 'player') {
        ok = await askQuizModal('正解で相手50ダメ＆味方全員30回復！');
      } else {
        ok = Math.random() < 0.6;
      }
      if (opp.front) applyDirectUnitDamage(oppKey, opp.front, ok ? 50 : 20);
      const healAmt = ok ? 30 : 10;
      if (side.front) healUnit(sideKey, side.front, healAmt);
      side.bench.forEach(u => healUnit(sideKey, u, healAmt));
    }

    renderBattle();
    await resolvePendingFrontPick();
  }

  async function executeAttack(attackerKey, skillIdx, target) {
    const attacker = B[attackerKey];
    const defenderKey = attackerKey === 'player' ? 'enemy' : 'player';
    const defender = B[defenderKey];
    const unit = attacker.front;
    if (!unit || attacker.attackedThisTurn || B.finished) return;
    if (B.turn === 1 && attackerKey === 'player') {
      showToast('先攻1ターン目は攻撃できません（ATP付与や展開の準備ターン）');
      return;
    }

    const skill = unit.def.skills[skillIdx];
    if (!skill) return;
    const cost = getSkillCost(unit, skill);
    if (unit.atp < cost) {
      showToast(`ATPが足りません（必要⚡${cost}）`);
      return;
    }

    const ef = skill.effect || {};
    if (target === 'shield' && defender.front && hasBlock(defender.front) && !ef.pierce) {
      showToast(`🛡️ 相手前衛「${defender.front.def.name}」がブロック中！先に倒すか交代させてください`);
      return;
    }

    B.busy = true;
    attacker.attackedThisTurn = true;
    attacker.stats.attacksMade += 1;
    triggerSlotAnim(attackerKey === 'player' ? 'b-my-front' : 'b-opp-front', attackerKey === 'player' ? 'anim-lunge-up' : 'anim-lunge-down');

    let quizBonusDmg = 0;
    let quizDebuff = 0;

    if (ef.quiz) {
      let ok = false;
      if (attackerKey === 'player') {
        ok = await askQuizModal(`${skill.name} クイズボーナス！`);
      } else {
        ok = Math.random() < (0.35 + B.stage.aiLevel * 0.15);
      }
      if (ok) {
        const qk = ef.quiz.kind;
        const amt = ef.quiz.amount;
        if (qk === 'debuffAtk') quizDebuff += amt;
        else if (qk === 'bonusDmg') quizBonusDmg += amt;
        else if (qk === 'debuffAndDmg') { quizDebuff += amt; quizBonusDmg += amt; }
        else if (qk === 'atpAndDraw') { unit.atp += 1; drawCards(attackerKey, 1); }
        else if (qk === 'stripAndDebuff') {
          if (defender.front) defender.front.atp = Math.max(0, defender.front.atp - 1);
          quizDebuff += amt;
        } else if (qk === 'dmgAndDraw') { quizBonusDmg += amt; drawCards(attackerKey, 1); }
        else if (qk === 'healAllAndDraw') {
          if (attacker.front) healUnit(attackerKey, attacker.front, amt);
          attacker.bench.forEach(u => healUnit(attackerKey, u, amt));
          drawCards(attackerKey, 1);
        } else if (qk === 'atpAndDmg') { unit.atp += 1; quizBonusDmg += amt; }
      }
    }

    if (ef.healSelf) healUnit(attackerKey, unit, ef.healSelf);
    if (ef.healAll) {
      if (attacker.front) healUnit(attackerKey, attacker.front, ef.healAll);
      attacker.bench.forEach(u => healUnit(attackerKey, u, ef.healAll));
    }
    if (ef.draw) drawCards(attackerKey, ef.draw);
    if (ef.gainAtp) unit.atp += ef.gainAtp;
    if (ef.chanceAtp && Math.random() < 0.5) unit.atp += 1;

    if (target === 'shield') {
      if (ef.benchDmg) {
        defender.bench.slice().forEach(u => applyDirectUnitDamage(defenderKey, u, ef.benchDmg));
      }
      if (ef.recoil10) applyDirectUnitDamage(attackerKey, unit, 10);
      breakShieldOrWin(attackerKey);
    } else if (defender.front) {
      const myCombos = getSideCombos(attacker);
      const oppCombos = getSideCombos(defender);
      let dmg = skill.dmg + quizBonusDmg + unit.atkBuffTurn + myCombos.atkAllBonus;
      if (unit.equip && unit.equip.def.equipEffect && unit.equip.def.equipEffect.atkBonus) {
        dmg += unit.equip.def.equipEffect.atkBonus;
      }
      if (B.field && B.field.def.fieldEffect && B.field.def.fieldEffect.series === unit.def.series) {
        dmg += (B.field.def.fieldEffect.atk || 0);
      }
      if (attacker.leader.state === 'active' && attacker.leader.id === 'l_locker') {
        dmg += 10;
      }
      if (ef.crit20 && Math.random() < 0.5) dmg += 20;
      if (ef.crit30 && Math.random() < 0.5) dmg += 30;

      let isWeak = false;
      if (DATA.WEAKNESS_MAP[unit.def.series] === defender.front.def.series) {
        dmg += 20;
        isWeak = true;
      }

      dmg -= (unit.atkDebuffNext + oppCombos.enemyAtkDebuff + oppCombos.dmgReduce);
      dmg = Math.max(0, dmg);

      const targetName = defender.front.def.name;
      if (ef.poison) defender.front.poisoned = true;
      if (ef.debuffEnemyAtk) defender.front.atkDebuffNext += ef.debuffEnemyAtk;
      if (quizDebuff > 0) defender.front.atkDebuffNext += quizDebuff;
      if (ef.stripAtp) defender.front.atp = Math.max(0, defender.front.atp - ef.stripAtp);

      const hasThorns = defender.front.def.passive === 'thorns10';
      applyDirectUnitDamage(defenderKey, defender.front, dmg, isWeak);
      if (ef.benchDmg) {
        defender.bench.slice().forEach(u => applyDirectUnitDamage(defenderKey, u, ef.benchDmg));
      }
      if (hasThorns && attacker.front) {
        applyDirectUnitDamage(attackerKey, attacker.front, 10);
      }
      if (ef.recoil10 && attacker.front) {
        applyDirectUnitDamage(attackerKey, attacker.front, 10);
      }

      logBattle(`⚔️ ${unit.def.name}の「${skill.name}」！${targetName}に ${dmg}ダメージ！${isWeak ? '（弱点+20!）' : ''}`);
      SFX.play('hit');
    }

    checkLeaderReady('player');
    checkLeaderReady('enemy');
    renderBattle();
    await resolvePendingFrontPick();
    B.busy = false;
    renderBattle();
    if (B.isOnline && !B.finished) {
      await pushOnlineState();
    }
  }

  function finishBattle(playerWon, reason, skipOnlinePush) {
    if (!B || B.finished) return;
    B.finished = true;
    B.busy = false;
    if (B.isOnline && !skipOnlinePush) {
      const winnerRole = playerWon ? OL.role : (OL.role === 'host' ? 'guest' : 'host');
      pushOnlineState(winnerRole, reason);
    }

    const baseReward = B.isOnline ? (playerWon ? 450 : 150) : (playerWon ? B.stage.rewardWin : B.stage.rewardLose);
    const bonusRate = playerWon ? calcDeckCoinBonus() : 0;
    const bonusCoins = Math.round(baseReward * bonusRate);
    const totalCoins = baseReward + bonusCoins;

    saveData.coins += totalCoins;
    if (!B.isOnline && playerWon && !saveData.clearedStages.includes(B.stage.id)) {
      saveData.clearedStages.push(B.stage.id);
    }
    persistSave();
    updateAllCounters();

    const banner = $('result-banner');
    SFX.play(playerWon ? 'win' : 'lose');
    banner.textContent = playerWon ? '🏆 VICTORY!!' : '💀 DEFEAT...';
    banner.className = `result-banner ${playerWon ? 'win' : 'lose'}`;
    $('result-reason').textContent = reason;
    const oppTitle = B.isOnline ? `🌐 ${B.enemy.name}` : B.stage.title;
    $('result-rewards').innerHTML = `
      <div>対戦相手：<strong>${esc(oppTitle)}</strong></div>
      <div>獲得コイン：<strong>🪙 +${totalCoins}</strong>${bonusCoins > 0 ? ` <small>（基本${baseReward}＋レアリティボーナス+${bonusCoins}）</small>` : ''}</div>
      <div>現在の所持コイン：<strong>🪙 ${saveData.coins.toLocaleString()}</strong></div>
    `;
    const retryBtn = $('btn-result-retry');
    if (retryBtn) retryBtn.classList.toggle('hidden', !!B.isOnline);
    if (OL.unsubscribe) {
      OL.unsubscribe();
      OL.unsubscribe = null;
    }
    $('modal-result').classList.remove('hidden');
  }

  // ============================================================================
  // 🤖 AI 思考ルーチン
  // ============================================================================
  async function runAiTurn() {
    if (!B || B.finished) return;
    B.busy = true;
    const ai = B.enemy;
    const pl = B.player;
    renderBattle();
    await sleep(500);

    for (let safety = 0; safety < 4; safety++) {
      if (B.finished) return;
      const uIdx = ai.hand.findIndex(c => c.def.type === 'unit');
      if (uIdx < 0) break;
      if (!ai.front) {
        const inst = ai.hand.splice(uIdx, 1)[0];
        ai.front = makeBoardUnit(inst, B.turn);
        logBattle(`🤖 相手は「${ai.front.def.name}」を前衛に出した！`);
        renderBattle();
        await sleep(400);
      } else if (ai.bench.length < MAX_BENCH) {
        const inst = ai.hand.splice(uIdx, 1)[0];
        ai.bench.push(makeBoardUnit(inst, B.turn));
        logBattle(`🤖 相手は「${inst.def.name}」をベンチに出した！`);
        renderBattle();
        await sleep(340);
      } else {
        break;
      }
    }

    for (let i = ai.hand.length - 1; i >= 0; i--) {
      const c = ai.hand[i];
      if (c.def.type !== 'evo') continue;
      const targets = [ai.front, ...ai.bench].filter(u => u && u.id === c.def.evolvesFrom && u.summonedTurn < B.turn);
      if (targets.length > 0) {
        const t = targets[0];
        ai.hand.splice(i, 1);
        evolveBoardUnit('enemy', t, c);
        logBattle(`⚡ 相手の${DATA.CARD_MAP[c.def.evolvesFrom].name}が「${c.def.name}」へ進化！`);
        renderBattle();
        await sleep(460);
      }
    }

    let usedCards = 0;
    for (let i = ai.hand.length - 1; i >= 0 && usedCards < 2; i--) {
      if (B.finished) return;
      const c = ai.hand[i];
      if (c.def.type === 'field' && (!B.field || B.field.id !== c.id)) {
        ai.hand.splice(i, 1);
        B.field = c;
        ai.stats.spellsUsed += 1;
        usedCards++;
        logBattle(`🏟️ 相手がフィールド「${c.def.name}」を展開！`);
        renderBattle();
        await sleep(400);
      } else if (c.def.type === 'equip' && ai.front && !ai.front.equip) {
        ai.hand.splice(i, 1);
        ai.front.equip = c;
        ai.front.hp += (c.def.equipEffect.hpBonus || 0);
        ai.front.hp = Math.min(getUnitMaxHp('enemy', ai.front), ai.front.hp);
        ai.stats.spellsUsed += 1;
        usedCards++;
        logBattle(`🔧 相手前衛に「${c.def.name}」を装備！`);
        renderBattle();
        await sleep(400);
      } else if (c.def.type === 'spell' && !c.def.counter) {
        ai.hand.splice(i, 1);
        ai.stats.spellsUsed += 1;
        usedCards++;
        await executeSpellEffect('enemy', c.def, false);
        renderBattle();
        await sleep(460);
      }
    }

    if (ai.atpLeft > 0 && ai.front) {
      let target = ai.front;
      const maxNeed = Math.max(...target.def.skills.map(s => getSkillCost(target, s)));
      if (target.atp >= maxNeed && ai.bench.length > 0) target = ai.bench[0];
      target.atp += 1;
      ai.atpLeft = 0;
      logBattle(`⚡ 相手は${target.def.name}にATPを付与！（計⚡${target.atp}）`);
      renderBattle();
      await sleep(400);
    }

    checkLeaderReady('enemy');
    if (ai.leader.state === 'ready') {
      await activateLeader('enemy');
      await sleep(500);
      if (B.finished) return;
    }

    if (ai.front && !B.finished) {
      let bestIdx = -1;
      let bestDmg = -1;
      ai.front.def.skills.forEach((sk, idx) => {
        if (ai.front.atp >= getSkillCost(ai.front, sk) && sk.dmg >= bestDmg) {
          bestDmg = sk.dmg;
          bestIdx = idx;
        }
      });

      if (bestIdx >= 0) {
        const chosenSkill = ai.front.def.skills[bestIdx];
        const canHitShield = !pl.front || !hasBlock(pl.front) || (chosenSkill.effect && chosenSkill.effect.pierce);
        let attackTarget = 'unit';
        if (!pl.front) {
          attackTarget = 'shield';
        } else if (canHitShield) {
          if (pl.shields.length === 0) attackTarget = 'shield';
          else if (pl.front.hp <= chosenSkill.dmg) attackTarget = 'unit';
          else attackTarget = (Math.random() < (B.stage.aiLevel >= 2 ? 0.6 : 0.45)) ? 'shield' : 'unit';
        }
        await executeAttack('enemy', bestIdx, attackTarget);
        await sleep(520);
      }
    }

    B.busy = false;
    if (!B.finished) endTurn('enemy');
  }

  function evolveBoardUnit(sideKey, boardUnit, evoInst) {
    const oldMax = boardUnit.baseMaxHp;
    const diff = Math.max(0, evoInst.def.hp - oldMax);
    boardUnit.id = evoInst.id;
    boardUnit.rarity = evoInst.rarity;
    boardUnit.def = evoInst.def;
    boardUnit.baseMaxHp = evoInst.def.hp;
    boardUnit.hp += diff;
    boardUnit.summonedTurn = B.turn;
  }

  // ============================================================================
  // 🎨 バトル画面レンダリング（スマホ＆PC 2ペイン同期）
  // ============================================================================
  function renderShieldsHtml(shieldsCount) {
    if (shieldsCount <= 0) {
      return '<span class="shield-pip direct-danger">⚠️ 直接攻撃で決着!</span>';
    }
    let html = '';
    for (let i = 0; i < 4; i++) {
      html += `<span class="shield-pip ${i >= shieldsCount ? 'broken' : ''}">${i < shieldsCount ? '🛡️' : ''}</span>`;
    }
    return html;
  }

  function isSelectedOnPc(kind, side, pos, idx) {
    if (!B || !B.pcSelection || !isPcLayout()) return false;
    const s = B.pcSelection;
    if (s.kind !== kind) return false;
    if (kind === 'unit') return s.side === side && s.pos === pos && (pos === 'front' || s.idx === idx);
    if (kind === 'hand') return s.idx === idx;
    return false;
  }

  function renderFrontHtml(sideKey, unit) {
    if (!unit) return '<div class="empty-slot-label">前衛なし</div>';
    const maxHp = getUnitMaxHp(sideKey, unit);
    const pct = Math.max(0, Math.min(100, Math.round((unit.hp / maxHp) * 100)));
    const visualHtml = ART.buildCardVisualHtml(unit.def, unit.rarity, unit.def.name);
    const atpHtml = Array.from({ length: Math.min(6, unit.atp) }, () => '<span class="atp-dot">⚡</span>').join('') + (unit.atp > 6 ? `<span class="mini-tag">×${unit.atp}</span>` : '');
    const tags = [];
    if (hasBlock(unit)) tags.push('<span class="mini-tag tag-block">🛡️ブロック</span>');
    if (unit.poisoned) tags.push('<span class="mini-tag tag-poison">☣️毒</span>');
    if (unit.atkDebuffNext > 0) tags.push(`<span class="mini-tag tag-debuff">攻-${unit.atkDebuffNext}</span>`);
    if (unit.atkBuffTurn > 0) tags.push(`<span class="mini-tag tag-buff">攻+${unit.atkBuffTurn}</span>`);
    if (unit.equip) tags.push(`<span class="mini-tag tag-equip">🔧${esc(unit.equip.def.name)}</span>`);

    const isAtpTarget = sideKey === 'player' && B.atpMode;
    const pcSel = isSelectedOnPc('unit', sideKey, 'front', 0);
    return `
      <div class="tcg-card board-unit-card rarity-${esc(unit.rarity)} ${isAtpTarget ? 'atp-target' : ''} ${pcSel ? 'pc-selected' : ''}" data-board-side="${sideKey}" data-board-pos="front">
        <div class="unit-front-inner">
          <div class="unit-front-art">
            <span class="card-rarity-tag r-${esc(unit.rarity)}">${esc(unit.rarity)}</span>
            ${visualHtml}
          </div>
          <div class="unit-front-stats">
            <div class="unit-name-row">
              <span>${esc(DATA.SERIES_META[unit.def.series].icon)}</span>
              <span class="unit-name-text">${esc(unit.def.name)}</span>
            </div>
            <div>
              <div class="unit-hp-line">
                <span>HP ${unit.hp}/${maxHp}</span>
                <span>${unit.def.skills[0] ? `技${unit.def.skills[0].dmg}` : ''}</span>
              </div>
              <div class="hp-bar-wrap"><div class="hp-bar-fill ${pct <= 35 ? 'low' : ''}" style="width:${pct}%"></div></div>
            </div>
            <div class="atp-dots">${atpHtml || '<span style="font-size:0.6rem;color:#64748b;">ATP 0</span>'}</div>
            <div class="status-badges">${tags.join('')}</div>
          </div>
        </div>
      </div>
    `;
  }

  function renderBenchHtml(sideKey, bench) {
    let html = '';
    for (let i = 0; i < MAX_BENCH; i++) {
      const u = bench[i];
      if (!u) {
        html += '<div class="bench-slot"><span class="empty-slot-label">空き</span></div>';
        continue;
      }
      const maxHp = getUnitMaxHp(sideKey, u);
      const visualHtml = ART.buildCardVisualHtml(u.def, u.rarity, u.def.name);
      const isAtpTarget = sideKey === 'player' && B.atpMode;
      const pcSel = isSelectedOnPc('unit', sideKey, 'bench', i);
      html += `
        <div class="bench-slot">
          <div class="tcg-card board-unit-card rarity-${esc(u.rarity)} ${isAtpTarget ? 'atp-target' : ''} ${pcSel ? 'pc-selected' : ''}" data-board-side="${sideKey}" data-board-pos="bench" data-bench-idx="${i}">
            <div class="bench-card-inner">
              <span class="card-rarity-tag r-${esc(u.rarity)}">${esc(u.rarity)}</span>
              ${u.equip ? '<span class="bench-equip-dot" title="装備装着中">🔧</span>' : ''}
              ${visualHtml}
              <div class="bench-card-meta">
                <div class="bench-name">${esc(u.def.name)}</div>
                <div class="bench-bottom">
                  <span>❤️${u.hp}/${maxHp}</span>
                  <span>⚡${u.atp}</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      `;
    }
    return html;
  }

  function renderLeaderSlot(sideKey) {
    const side = B[sideKey];
    const L = side.leader;
    const slotEl = $(sideKey === 'player' ? 'b-my-leader' : 'b-opp-leader');
    slotEl.className = 'leader-slot';
    if (L.state === 'ready') slotEl.classList.add('leader-ready');
    else if (L.state === 'active') slotEl.classList.add('leader-active');
    else if (L.state === 'spent') slotEl.classList.add('leader-spent');

    const statusText = L.state === 'ready'
      ? '✨発動可能!'
      : L.state === 'active'
        ? '🌟覚醒中(永続)'
        : L.state === 'spent'
          ? '発動済み'
          : '条件待機中';
    const visualHtml = ART.buildCardVisualHtml(L.def, L.rarity, L.def.name);

    slotEl.innerHTML = `
      <div class="tcg-card leader-card-inner rarity-${esc(L.rarity)}" data-leader-side="${sideKey}">
        <span class="card-rarity-tag r-${esc(L.rarity)}">${esc(L.rarity)}</span>
        ${visualHtml}
        <div class="leader-footer">
          <div class="leader-name-mini">${esc(L.def.name)}</div>
          <div class="leader-status-pill ${L.state === 'ready' ? 'ready' : L.state === 'active' ? 'active' : ''}">${statusText}</div>
        </div>
      </div>
    `;
    bindPhotoFallbacks(slotEl);
    slotEl.querySelector('.leader-card-inner').addEventListener('click', () => inspectBattleTarget({ kind: 'leader', side: sideKey }));
  }

  function renderBattle() {
    if (!B) return;
    $('b-opp-name').textContent = B.enemy.name;
    $('b-opp-piles').textContent = `山${B.enemy.deck.length} / 手${B.enemy.hand.length}`;
    $('b-opp-shields').innerHTML = renderShieldsHtml(B.enemy.shields.length);
    $('b-my-shields').innerHTML = renderShieldsHtml(B.player.shields.length);
    $('b-my-piles').textContent = `山札: ${B.player.deck.length} ｜ 手札: ${B.player.hand.length}`;

    const turnBadge = $('b-turn-badge');
    if (B.isOnline) {
      if (B.awaitingPickRole) {
        turnBadge.textContent = B.awaitingPickRole === OL.role ? `TURN ${B.turn} 前衛を選択` : `TURN ${B.turn} 相手が前衛選択中`;
      } else {
        turnBadge.textContent = B.activeSide === 'player' ? `TURN ${B.turn} あなた` : `TURN ${B.turn} 相手のターン`;
      }
    } else {
      turnBadge.textContent = B.activeSide === 'player' ? `TURN ${B.turn} あなた` : `TURN ${B.turn} 相手AI`;
    }
    turnBadge.className = `turn-badge ${B.activeSide === 'enemy' ? 'enemy-turn' : ''}`;

    $('b-field-box').textContent = B.field ? `🏟️ ${B.field.def.name}` : '🏟️ フィールドなし';

    // 系統コンボ表示（盤面ミニ＋PC詳細パネル）
    const myC = getSideCombos(B.player).active;
    const opC = getSideCombos(B.enemy).active;
    let comboHtml = '';
    myC.slice(0, 2).forEach(c => { comboHtml += `<span class="combo-pill">自:${esc(c.label)}</span>`; });
    opC.slice(0, 1).forEach(c => { comboHtml += `<span class="combo-pill enemy-combo">敵:${esc(c.label)}</span>`; });
    $('b-combos-box').innerHTML = comboHtml;

    const pcComboEl = $('pc-combos-detail');
    if (pcComboEl) {
      let dHtml = '';
      myC.forEach(c => { dHtml += `<div class="pc-combo-row"><strong>自分 ${esc(c.label)}</strong>：${esc(c.desc)}</div>`; });
      opC.forEach(c => { dHtml += `<div class="pc-combo-row enemy"><strong>相手 ${esc(c.label)}</strong>：${esc(c.desc)}</div>`; });
      pcComboEl.innerHTML = dHtml || '<div style="color:#64748b;">同じ系統を2体以上並べると発動！</div>';
    }

    $('b-opp-front').innerHTML = renderFrontHtml('enemy', B.enemy.front);
    $('b-opp-bench').innerHTML = renderBenchHtml('enemy', B.enemy.bench);
    $('b-my-front').innerHTML = renderFrontHtml('player', B.player.front);
    $('b-my-bench').innerHTML = renderBenchHtml('player', B.player.bench);
    renderLeaderSlot('enemy');
    renderLeaderSlot('player');
    bindPhotoFallbacks($('screen-battle'));

    const canAct = B.activeSide === 'player' && !B.busy && !B.finished && (!B.isOnline || !B.awaitingPickRole);
    const atpBtn = $('btn-atp-charge');
    atpBtn.disabled = !canAct || B.player.atpLeft <= 0 || (!B.player.front && B.player.bench.length === 0);
    atpBtn.textContent = B.atpMode ? '⚡ 付与先をタップ!' : `⚡ ATP付与 (${B.player.atpLeft})`;
    atpBtn.classList.toggle('active-mode', B.atpMode);
    $('btn-end-turn').disabled = !canAct;
    $('b-atp-hint').textContent = B.atpMode
      ? '⚡ 自分の場のユニットを選択してください'
      : (B.turn === 1 && B.activeSide === 'player' ? '先攻1T目：展開・ATP付与後にターン終了' : 'カードを選択して操作');

    const handEl = $('b-my-hand');
    let hHtml = '';
    B.player.hand.forEach((c, idx) => {
      const visualHtml = ART.buildCardVisualHtml(c.def, c.rarity, c.def.name);
      const tMeta = DATA.TYPE_META[c.def.type];
      const leftLabel = c.def.hp
        ? `${DATA.SERIES_META[c.def.series].icon}${c.def.type === 'evo' ? '進化' : ''}`
        : `${tMeta.icon}${tMeta.label.slice(0, 3)}`;
      const rightLabel = c.def.hp ? `❤️${c.def.hp}` : (c.def.counter ? '⚡反' : '');
      const pcSel = isSelectedOnPc('hand', 'player', 'hand', idx);
      hHtml += `
        <div class="tcg-card hand-card rarity-${esc(c.rarity)} ${pcSel ? 'pc-selected' : ''}" data-hand-idx="${idx}">
          <span class="card-rarity-tag r-${esc(c.rarity)}">${esc(c.rarity)}</span>
          ${visualHtml}
          <div class="hand-card-body">
            <div class="hand-card-name">${esc(c.def.name)}</div>
            <div class="hand-card-sub">
              <span>${esc(leftLabel)}</span>
              <span>${esc(rightLabel)}</span>
            </div>
          </div>
        </div>
      `;
    });
    handEl.innerHTML = hHtml;
    bindPhotoFallbacks(handEl);

    document.querySelectorAll('.board-unit-card').forEach(el => {
      el.addEventListener('click', () => {
        const side = el.dataset.boardSide;
        const pos = el.dataset.boardPos;
        const idx = Number(el.dataset.benchIdx || 0);
        const unit = pos === 'front' ? B[side].front : B[side].bench[idx];
        if (!unit) return;

        if (B.atpMode && side === 'player' && B.player.atpLeft > 0) {
          unit.atp += 1;
          B.player.atpLeft -= 1;
          B.atpMode = false;
          SFX.play('atp');
          spawnFloatPop(getUnitSlotElement('player', unit), '⚡ATP +1', 'pop-atp');
          triggerSlotAnim(pos === 'front' ? 'b-my-front' : 'b-my-bench', 'anim-atp-glow');
          logBattle(`⚡ ${unit.def.name}にATPを付与！（現在⚡${unit.atp}）`);
          checkLeaderReady('player');
          if (B.isOnline && !B.finished) pushOnlineState();
          renderBattle();
          return;
        }
        inspectBattleTarget({ kind: 'unit', side, pos, idx });
      });
    });

    handEl.querySelectorAll('.hand-card').forEach(el => {
      el.addEventListener('click', () => inspectBattleTarget({ kind: 'hand', idx: Number(el.dataset.handIdx) }));
    });

    renderPcLogs();
    if (isPcLayout()) {
      refreshPcInspector();
    }
  }

  // バトル中のカード詳細表示（PCは右パネルへ常設表示／スマホはモーダルシート表示！）
  function inspectBattleTarget(sel) {
    if (!B) return;
    B.pcSelection = sel;
    if (isPcLayout()) {
      renderBattle(); // ハイライト＋右パネル更新
    } else {
      const container = $('modal-card-body');
      const ok = renderInspectorInto(container, sel, true);
      if (ok) $('modal-card').classList.remove('hidden');
    }
  }

  function refreshPcInspector() {
    const container = $('pc-inspector-body');
    if (!container || !B) return;
    let sel = B.pcSelection;
    // 選択対象が無効になっていたら自分の前衛へ自動フォールバック
    if (!sel || !isSelectionAlive(sel)) {
      sel = B.player.front ? { kind: 'unit', side: 'player', pos: 'front', idx: 0 } : null;
      B.pcSelection = sel;
    }
    if (!sel) {
      container.innerHTML = '<div class="pc-inspector-empty">盤面のユニット・手札・リーダー・フィールドをクリックすると、詳細・装着中の装備・行動ボタンが表示されます。</div>';
      return;
    }
    renderInspectorInto(container, sel, false);
  }

  function isSelectionAlive(sel) {
    if (!B || !sel) return false;
    if (sel.kind === 'unit') {
      const u = sel.pos === 'front' ? B[sel.side].front : B[sel.side].bench[sel.idx];
      return !!u;
    }
    if (sel.kind === 'hand') return !!B.player.hand[sel.idx];
    if (sel.kind === 'leader') return !!B[sel.side].leader;
    if (sel.kind === 'field') return !!B.field;
    return false;
  }

  function renderInspectorInto(container, sel, isModal) {
    const finishAction = () => {
      if (isModal) closeCardModal();
    };

    if (sel.kind === 'unit') {
      const unit = sel.pos === 'front' ? B[sel.side].front : B[sel.side].bench[sel.idx];
      if (!unit) return false;
      const card = unit.def;
      const maxHp = getUnitMaxHp(sel.side, unit);
      const visualHtml = ART.buildCardVisualHtml(card, unit.rarity, card.name);
      const canAct = sel.side === 'player' && B.activeSide === 'player' && !B.busy && !B.finished && (!B.isOnline || !B.awaitingPickRole);

      let actionsHtml = '';
      if (canAct) {
        if (B.player.atpLeft > 0) {
          actionsHtml += '<button type="button" class="btn-upgrade" data-act="give-atp">⚡ このユニットにATPを付ける (+1)</button>';
        }
        if (sel.pos === 'front') {
          if (B.turn === 1) {
            actionsHtml += '<div style="text-align:center;font-size:0.78rem;color:#fde047;">※ 先攻1ターン目は攻撃できません</div>';
          } else if (B.player.attackedThisTurn) {
            actionsHtml += '<div style="text-align:center;font-size:0.78rem;color:#94a3b8;">このターンはすでに攻撃済みです</div>';
          } else {
            const enemyBlocked = B.enemy.front && hasBlock(B.enemy.front);
            card.skills.forEach((sk, idx) => {
              const cost = getSkillCost(unit, sk);
              const enough = unit.atp >= cost;
              const canPierce = !!(sk.effect && sk.effect.pierce);
              const shieldDisabled = !enough || (enemyBlocked && !canPierce);
              const shieldBtnLabel = B.enemy.shields.length > 0
                ? (enemyBlocked && !canPierce ? '🛡️ ブロック中' : `🛡️ シールド破壊 (残${B.enemy.shields.length})`)
                : (enemyBlocked && !canPierce ? '🛡️ ブロック中' : '🔥 トドメの一撃！(勝利)');

              actionsHtml += `
                <div style="background:rgba(30,41,59,0.75);padding:8px;border-radius:12px;border:1px solid rgba(148,163,184,0.25);">
                  <div style="font-size:0.78rem;font-weight:900;color:#fef08a;margin-bottom:6px;">
                    ⚡×${cost} ${esc(sk.name)}（威力${sk.dmg}${sk.effect && sk.effect.quiz ? '・🧠クイズ' : ''}）
                  </div>
                  <div class="action-row-2">
                    <button type="button" class="btn-attack-unit" data-atk-idx="${idx}" data-atk-target="unit" ${(!enough || !B.enemy.front) ? 'disabled' : ''}>⚔️ 相手前衛へ</button>
                    <button type="button" class="btn-attack-shield" data-atk-idx="${idx}" data-atk-target="shield" ${shieldDisabled ? 'disabled' : ''}>${shieldBtnLabel}</button>
                  </div>
                </div>
              `;
            });
          }

          if (B.player.bench.length > 0) {
            const retreatCost = B.player.freeRetreatTurn ? 0 : 1;
            const canRetreat = unit.atp >= retreatCost;
            actionsHtml += `<div style="font-size:0.76rem;color:#cbd5e1;font-weight:800;margin-top:4px;">🔄 ベンチと交代（逃げる：必要ATP ${retreatCost}）</div>`;
            B.player.bench.forEach((bu, bIdx) => {
              actionsHtml += `<button type="button" class="btn-secondary" data-retreat-idx="${bIdx}" ${!canRetreat ? 'disabled' : ''}>🔄 ${esc(bu.def.name)}（HP${bu.hp}/⚡${bu.atp}）と交代</button>`;
            });
          }
        }
      }

      container.innerHTML = `
        <div class="tcg-card detail-card-hero rarity-${esc(unit.rarity)}">
          <span class="card-rarity-tag r-${esc(unit.rarity)}">${esc(unit.rarity)}</span>
          ${visualHtml}
        </div>
        <h3 class="detail-title">${esc(card.name)}</h3>
        <div class="detail-meta-row">
          <span class="detail-pill">❤️ HP ${unit.hp}/${maxHp}</span>
          <span class="detail-pill">⚡ ATP ${unit.atp}</span>
          <span class="detail-pill">${esc(DATA.SERIES_META[card.series].icon)} ${esc(DATA.SERIES_META[card.series].name)}</span>
          <span class="detail-pill">${sel.side === 'player' ? '自分の場' : '相手の場'}</span>
        </div>
        ${buildEquippedBoxHtml(unit)}
        ${buildCardDetailBodyHtml(card)}
        <div class="detail-actions">${actionsHtml}</div>
      `;
      bindPhotoFallbacks(container);

      const giveAtpBtn = container.querySelector('[data-act="give-atp"]');
      if (giveAtpBtn) {
        giveAtpBtn.addEventListener('click', () => {
          if (B.player.atpLeft <= 0) return;
          unit.atp += 1;
          B.player.atpLeft -= 1;
          B.atpMode = false;
          SFX.play('atp');
          spawnFloatPop(getUnitSlotElement('player', unit), '⚡ATP +1', 'pop-atp');
          logBattle(`⚡ ${unit.def.name}にATPを付与！（計⚡${unit.atp}）`);
          checkLeaderReady('player');
          finishAction();
          if (B.isOnline && !B.finished) pushOnlineState();
          renderBattle();
        });
      }

      container.querySelectorAll('[data-atk-idx]').forEach(btn => {
        btn.addEventListener('click', () => {
          const idx = Number(btn.dataset.atkIdx);
          const target = btn.dataset.atkTarget;
          finishAction();
          executeAttack('player', idx, target);
        });
      });

      container.querySelectorAll('[data-retreat-idx]').forEach(btn => {
        btn.addEventListener('click', () => {
          const bIdx = Number(btn.dataset.retreatIdx);
          const retreatCost = B.player.freeRetreatTurn ? 0 : 1;
          if (B.player.front.atp < retreatCost) return;
          B.player.front.atp -= retreatCost;
          const nextFront = B.player.bench.splice(bIdx, 1)[0];
          B.player.bench.push(B.player.front);
          B.player.front = nextFront;
          logBattle(`🔄 ${nextFront.def.name}を前衛へ交代しました！`);
          B.pcSelection = { kind: 'unit', side: 'player', pos: 'front', idx: 0 };
          finishAction();
          if (B.isOnline && !B.finished) pushOnlineState();
          renderBattle();
        });
      });
      return true;
    }

    if (sel.kind === 'hand') {
      const handIdx = sel.idx;
      const inst = B.player.hand[handIdx];
      if (!inst) return false;
      const card = inst.def;
      const visualHtml = ART.buildCardVisualHtml(card, inst.rarity, card.name);
      const canAct = B.activeSide === 'player' && !B.busy && !B.finished && (!B.isOnline || !B.awaitingPickRole);

      let actionsHtml = '';
      if (canAct) {
        if (card.type === 'unit') {
          if (!B.player.front) {
            actionsHtml += '<button type="button" class="btn-primary" data-act="play-front">⚔️ 前衛に出す</button>';
          } else if (B.player.bench.length < MAX_BENCH) {
            actionsHtml += '<button type="button" class="btn-primary" data-act="play-bench">📥 ベンチに出す</button>';
          } else {
            actionsHtml += '<button type="button" class="btn-secondary" disabled>ベンチが満員です (3/3)</button>';
          }
        } else if (card.type === 'evo') {
          const candidates = [];
          if (B.player.front && B.player.front.id === card.evolvesFrom && B.player.front.summonedTurn < B.turn) {
            candidates.push({ label: `前衛：${B.player.front.def.name}`, unit: B.player.front });
          }
          B.player.bench.forEach((u, i) => {
            if (u.id === card.evolvesFrom && u.summonedTurn < B.turn) {
              candidates.push({ label: `ベンチ${i + 1}：${u.def.name}`, unit: u });
            }
          });
          if (candidates.length > 0) {
            candidates.forEach((cand, idx) => {
              actionsHtml += `<button type="button" class="btn-upgrade" data-evo-cand="${idx}">⚡ ${esc(cand.label)} を進化させる！</button>`;
            });
          } else {
            const baseName = DATA.CARD_MAP[card.evolvesFrom] ? DATA.CARD_MAP[card.evolvesFrom].name : '進化元';
            actionsHtml += `<button type="button" class="btn-secondary" disabled>場に出した次のターン以降の「${esc(baseName)}」が必要です</button>`;
          }
        } else if (card.type === 'spell') {
          actionsHtml += '<button type="button" class="btn-primary" data-act="play-spell">🪄 このスペルを発動する！</button>';
        } else if (card.type === 'equip') {
          const targets = [];
          if (B.player.front) targets.push({ label: `前衛：${B.player.front.def.name}`, unit: B.player.front });
          B.player.bench.forEach((u, i) => targets.push({ label: `ベンチ${i + 1}：${u.def.name}`, unit: u }));
          if (targets.length > 0) {
            targets.forEach((t, idx) => {
              actionsHtml += `<button type="button" class="btn-primary" data-eq-idx="${idx}">🔧 ${esc(t.label)} に装備する${t.unit.equip ? '（上書き）' : ''}</button>`;
            });
          } else {
            actionsHtml += '<button type="button" class="btn-secondary" disabled>装備できる味方ユニットがいません</button>';
          }
        } else if (card.type === 'field') {
          actionsHtml += '<button type="button" class="btn-primary" data-act="play-field">🏟️ このフィールドを展開する！</button>';
        }
      }

      container.innerHTML = `
        <div class="tcg-card detail-card-hero rarity-${esc(inst.rarity)}">
          <span class="card-rarity-tag r-${esc(inst.rarity)}">${esc(inst.rarity)}</span>
          ${visualHtml}
        </div>
        <h3 class="detail-title">${esc(card.name)}</h3>
        <div class="detail-meta-row">
          <span class="detail-pill">${esc(DATA.SERIES_META[card.series].icon)} ${esc(DATA.SERIES_META[card.series].name)}</span>
          <span class="detail-pill">${esc(DATA.TYPE_META[card.type].icon)} ${esc(DATA.TYPE_META[card.type].label)}</span>
          ${card.hp ? `<span class="detail-pill">❤️ HP ${card.hp}</span>` : ''}
        </div>
        ${buildCardDetailBodyHtml(card)}
        <div class="detail-actions">${actionsHtml}</div>
      `;
      bindPhotoFallbacks(container);

      const playFront = container.querySelector('[data-act="play-front"]');
      if (playFront) {
        playFront.addEventListener('click', () => {
          const picked = B.player.hand.splice(handIdx, 1)[0];
          B.player.front = makeBoardUnit(picked, B.turn);
          SFX.play('summon');
          logBattle(`⚔️ 「${picked.def.name}」を前衛に出した！`);
          checkLeaderReady('player');
          B.pcSelection = { kind: 'unit', side: 'player', pos: 'front', idx: 0 };
          finishAction();
          if (B.isOnline && !B.finished) pushOnlineState();
          renderBattle();
        });
      }

      const playBench = container.querySelector('[data-act="play-bench"]');
      if (playBench) {
        playBench.addEventListener('click', () => {
          const picked = B.player.hand.splice(handIdx, 1)[0];
          const newIdx = B.player.bench.length;
          B.player.bench.push(makeBoardUnit(picked, B.turn));
          SFX.play('summon');
          logBattle(`📥 「${picked.def.name}」をベンチに出した！`);
          checkLeaderReady('player');
          B.pcSelection = { kind: 'unit', side: 'player', pos: 'bench', idx: newIdx };
          finishAction();
          if (B.isOnline && !B.finished) pushOnlineState();
          renderBattle();
        });
      }

      container.querySelectorAll('[data-evo-cand]').forEach(btn => {
        btn.addEventListener('click', () => {
          const cands = [];
          if (B.player.front && B.player.front.id === card.evolvesFrom && B.player.front.summonedTurn < B.turn) cands.push(B.player.front);
          B.player.bench.forEach(u => {
            if (u.id === card.evolvesFrom && u.summonedTurn < B.turn) cands.push(u);
          });
          const targetUnit = cands[Number(btn.dataset.evoCand)];
          if (!targetUnit) return;
          const picked = B.player.hand.splice(handIdx, 1)[0];
          evolveBoardUnit('player', targetUnit, picked);
          SFX.play('evolve');
          logBattle(`⚡ 「${picked.def.name}」へ超進化！！`);
          checkLeaderReady('player');
          B.pcSelection = { kind: 'unit', side: 'player', pos: 'front', idx: 0 };
          finishAction();
          if (B.isOnline && !B.finished) pushOnlineState();
          renderBattle();
        });
      });

      const playSpell = container.querySelector('[data-act="play-spell"]');
      if (playSpell) {
        playSpell.addEventListener('click', async () => {
          const picked = B.player.hand.splice(handIdx, 1)[0];
          B.player.stats.spellsUsed += 1;
          B.pcSelection = { kind: 'unit', side: 'player', pos: 'front', idx: 0 };
          finishAction();
          B.busy = true;
          await executeSpellEffect('player', picked.def, false);
          B.busy = false;
          checkLeaderReady('player');
          if (B.isOnline && !B.finished) pushOnlineState();
          renderBattle();
        });
      }

      container.querySelectorAll('[data-eq-idx]').forEach(btn => {
        btn.addEventListener('click', () => {
          const targets = [];
          if (B.player.front) targets.push({ pos: 'front', idx: 0, unit: B.player.front });
          B.player.bench.forEach((u, i) => targets.push({ pos: 'bench', idx: i, unit: u }));
          const tObj = targets[Number(btn.dataset.eqIdx)];
          if (!tObj) return;
          const t = tObj.unit;
          const picked = B.player.hand.splice(handIdx, 1)[0];
          t.equip = picked;
          if (picked.def.equipEffect && picked.def.equipEffect.hpBonus) {
            t.hp += picked.def.equipEffect.hpBonus;
          }
          t.hp = Math.min(getUnitMaxHp('player', t), t.hp);
          B.player.stats.spellsUsed += 1;
          logBattle(`🔧 ${t.def.name}に「${picked.def.name}」を装備！`);
          checkLeaderReady('player');
          B.pcSelection = { kind: 'unit', side: 'player', pos: tObj.pos, idx: tObj.idx };
          finishAction();
          if (B.isOnline && !B.finished) pushOnlineState();
          renderBattle();
        });
      });

      const playField = container.querySelector('[data-act="play-field"]');
      if (playField) {
        playField.addEventListener('click', () => {
          const picked = B.player.hand.splice(handIdx, 1)[0];
          B.field = picked;
          B.player.stats.spellsUsed += 1;
          logBattle(`🏟️ フィールド「${picked.def.name}」を展開！`);
          checkLeaderReady('player');
          B.pcSelection = { kind: 'field' };
          finishAction();
          if (B.isOnline && !B.finished) pushOnlineState();
          renderBattle();
        });
      }
      return true;
    }

    if (sel.kind === 'leader') {
      const L = B[sel.side].leader;
      const card = L.def;
      const visualHtml = ART.buildCardVisualHtml(card, L.rarity, card.name);
      const canActivate = sel.side === 'player' && B.activeSide === 'player' && !B.busy && !B.finished && (!B.isOnline || !B.awaitingPickRole) && L.state === 'ready';
      const statusBadge = L.state === 'ready' ? '✨ 発動可能！' : L.state === 'active' ? '🌟 永続覚醒中' : L.state === 'spent' ? '発動済み（消費）' : '条件未達成';

      container.innerHTML = `
        <div class="tcg-card detail-card-hero rarity-${esc(L.rarity)}">
          <span class="card-rarity-tag r-${esc(L.rarity)}">${esc(L.rarity)}</span>
          ${visualHtml}
        </div>
        <h3 class="detail-title">👑 ${esc(card.name)}</h3>
        <div class="detail-meta-row">
          <span class="detail-pill">${sel.side === 'player' ? 'あなたのリーダー' : '相手のリーダー'}</span>
          <span class="detail-pill">${statusBadge}</span>
        </div>
        ${buildCardDetailBodyHtml(card)}
        <div class="detail-actions">
          ${canActivate ? '<button type="button" class="btn-upgrade" data-act="leader-fire">👑 リーダー覚醒を発動する！！</button>' : ''}
        </div>
      `;
      bindPhotoFallbacks(container);

      const fireBtn = container.querySelector('[data-act="leader-fire"]');
      if (fireBtn) {
        fireBtn.addEventListener('click', async () => {
          finishAction();
          B.busy = true;
          await activateLeader('player');
          B.busy = false;
          if (B.isOnline && !B.finished) pushOnlineState();
          renderBattle();
        });
      }
      return true;
    }

    if (sel.kind === 'field') {
      if (!B.field) return false;
      const card = B.field.def;
      const visualHtml = ART.buildCardVisualHtml(card, B.field.rarity, card.name);
      container.innerHTML = `
        <div class="tcg-card detail-card-hero rarity-${esc(B.field.rarity)}">
          <span class="card-rarity-tag r-${esc(B.field.rarity)}">${esc(B.field.rarity)}</span>
          ${visualHtml}
        </div>
        <h3 class="detail-title">🏟️ ${esc(card.name)}</h3>
        <div class="detail-meta-row">
          <span class="detail-pill">展開中のフィールド</span>
          <span class="detail-pill">出典: ${esc(card.origin)}</span>
        </div>
        ${buildCardDetailBodyHtml(card)}
      `;
      bindPhotoFallbacks(container);
      return true;
    }

    return false;
  }

  function closeCardModal() {
    $('modal-card').classList.add('hidden');
  }

  // ============================================================================
  // 🚀 初期化＆イベント登録
  // ============================================================================
  function init() {
    loadSave();

    if (location.protocol !== 'file:') {
      const mf = document.createElement('link');
      mf.rel = 'manifest';
      mf.href = 'manifest.json';
      document.head.appendChild(mf);
    }

    const titleIcon = $('title-app-icon');
    if (titleIcon) {
      titleIcon.addEventListener('error', () => {
        const fallbackUrl = ART.createAppIconDataUrl();
        titleIcon.src = fallbackUrl;
        if ($('dynamicFavicon')) $('dynamicFavicon').href = fallbackUrl;
        if ($('dynamicAppleIcon')) $('dynamicAppleIcon').href = fallbackUrl;
      });
    }

    $('btn-go-stages').addEventListener('click', () => { SFX.play('tap'); showScreen('stages'); });
    $('btn-go-deck').addEventListener('click', () => { SFX.play('tap'); showScreen('deck'); });
    $('btn-go-gacha').addEventListener('click', () => { SFX.play('tap'); showScreen('gacha'); });
    $('btn-go-rules').addEventListener('click', () => { SFX.play('tap'); showScreen('rules'); });

    $('btn-sound-toggle').addEventListener('click', () => {
      saveData.soundMuted = !saveData.soundMuted;
      persistSave();
      updateAllCounters();
      if (!saveData.soundMuted) SFX.play('tap');
      showToast(saveData.soundMuted ? '🔇 効果音をOFFにしました' : '🔊 効果音をONにしました');
    });

    $('btn-open-transfer').addEventListener('click', () => {
      SFX.play('tap');
      openTransferModal();
    });

    const reloadBtn = $('btn-force-reload');
    if (reloadBtn) {
      reloadBtn.addEventListener('click', () => {
        SFX.play('tap');
        if (location.protocol === 'file:') {
          location.reload();
        } else {
          const u = new URL(location.href);
          u.searchParams.set('_v', String(Date.now()));
          location.replace(u.toString());
        }
      });
    }

    const titleFriendsBtn = $('btn-go-friends');
    if (titleFriendsBtn) {
      titleFriendsBtn.addEventListener('click', () => {
        SFX.play('tap');
        showScreen('friends');
      });
    }

    const onlineBtn = $('btn-open-online');
    if (onlineBtn) {
      onlineBtn.addEventListener('click', () => {
        SFX.play('tap');
        openOnlineLobbyModal();
      });
    }

    const acceptInvBtn = $('btn-invite-accept');
    if (acceptInvBtn) {
      acceptInvBtn.addEventListener('click', acceptPendingInvite);
    }
    const declineInvBtn = $('btn-invite-decline');
    if (declineInvBtn) {
      declineInvBtn.addEventListener('click', declinePendingInvite);
    }

    const renameBtn = $('btn-rename-deck');
    if (renameBtn) {
      renameBtn.addEventListener('click', () => {
        const slot = saveData.decks[saveData.activeDeckIdx];
        if (!slot) return;
        const nextName = prompt('新しいデッキ名を入力（18文字まで）', slot.name);
        if (nextName === null) return;
        const trimmed = nextName.trim().slice(0, 18);
        if (!trimmed) return;
        slot.name = trimmed;
        persistSave();
        renderDeckScreen();
        updateAllCounters();
        showToast(`デッキ名を「${trimmed}」に変更しました`);
      });
    }

    document.querySelectorAll('[data-nav]').forEach(btn => {
      btn.addEventListener('click', () => showScreen(btn.dataset.nav));
    });

    const toggleDeckEditBtn = $('btn-toggle-deck-edit');
    if (toggleDeckEditBtn) {
      toggleDeckEditBtn.addEventListener('click', () => {
        SFX.play('tap');
        deckEditMode = !deckEditMode;
        renderDeckScreen();
      });
    }

    $('filter-type').addEventListener('change', renderDeckScreen);
    $('filter-series').addEventListener('change', renderDeckScreen);
    $('filter-owned-only').addEventListener('change', renderDeckScreen);
    $('btn-auto-allstar').addEventListener('click', () => autoBuildDeck('all'));
    $('btn-auto-immune').addEventListener('click', () => autoBuildDeck('immune'));
    $('btn-auto-proto').addEventListener('click', () => autoBuildDeck('proto'));
    $('btn-auto-enemy').addEventListener('click', () => autoBuildDeck('enemy'));
    $('btn-auto-hist').addEventListener('click', () => autoBuildDeck('hist'));
    $('btn-deck-clear').addEventListener('click', () => {
      saveData.deck = [];
      persistSave();
      renderDeckScreen();
      updateAllCounters();
      showToast('デッキを空にしました');
    });

    $('btn-pull-1').addEventListener('click', () => pullGacha(1));
    $('btn-pull-10').addEventListener('click', () => pullGacha(10));

    $('btn-atp-charge').addEventListener('click', () => {
      if (!B || B.activeSide !== 'player' || B.busy || B.player.atpLeft <= 0) return;
      B.atpMode = !B.atpMode;
      renderBattle();
    });
    $('btn-end-turn').addEventListener('click', () => {
      if (!B || B.activeSide !== 'player' || B.busy || B.finished) return;
      endTurn('player');
    });
    $('btn-battle-menu').addEventListener('click', () => {
      if (B && !B.finished && confirm('バトルを降参してステージ選択に戻りますか？')) {
        if (B.isOnline) {
          finishBattle(false, '降参しました');
        } else {
          B = null;
          showScreen('stages');
        }
      }
    });
    $('b-field-box').addEventListener('click', () => {
      if (B && B.field) inspectBattleTarget({ kind: 'field' });
    });

    $('modal-card-close').addEventListener('click', () => {
      if (!lockCardModalClose) closeCardModal();
    });
    $('modal-card').addEventListener('click', (e) => {
      if (e.target === $('modal-card') && !lockCardModalClose) closeCardModal();
    });

    $('btn-result-retry').addEventListener('click', () => {
      if (B && B.isOnline) {
        $('modal-result').classList.add('hidden');
        cleanupOnlineRoom();
        B = null;
        showScreen('stages');
        openOnlineLobbyModal();
        return;
      }
      const stageId = B ? B.stage.id : DATA.AI_STAGES[0].id;
      $('modal-result').classList.add('hidden');
      startBattle(stageId);
    });
    $('btn-result-stages').addEventListener('click', () => {
      $('modal-result').classList.add('hidden');
      cleanupOnlineRoom();
      B = null;
      showScreen('stages');
    });
    $('btn-result-title').addEventListener('click', () => {
      $('modal-result').classList.add('hidden');
      cleanupOnlineRoom();
      B = null;
      showScreen('title');
    });

    window.addEventListener('resize', () => {
      if (B && $('screen-battle').classList.contains('active')) {
        if (isPcLayout()) closeCardModal();
        renderBattle();
      }
    });

    updateAllCounters();
    if (!localStorage.getItem(PLAYER_NAME_KEY)) {
      openFirstTimeSetupModal();
    }
  }

  let lockCardModalClose = false;

  function openFirstTimeSetupModal() {
    lockCardModalClose = true;
    const closeBtn = $('modal-card-close');
    if (closeBtn) closeBtn.classList.add('hidden');
    const bodyEl = $('modal-card-body');
    bodyEl.innerHTML = `
      <h3 class="detail-title">🃏 カード・ロジカへようこそ！</h3>
      <p style="font-size:0.78rem;color:#cbd5e1;text-align:center;margin-bottom:10px;">
        まずはプレイヤー名を決めてスタートしよう！（別端末のデータがある場合は下から復元できます）
      </p>
      <div class="detail-box">
        <div style="font-weight:900;color:#7dd3fc;margin-bottom:6px;">🪪 プレイヤー名を決める（1〜24文字）</div>
        <input id="first-player-name" class="online-input" type="text" maxlength="24" placeholder="例: たろう / ロジカ博士" style="font-size:0.92rem;padding:9px 10px;" />
        <button type="button" class="btn-primary" id="btn-first-start" style="margin-top:8px;">🚀 この名前で始める！</button>
      </div>
      <div class="detail-box">
        <div style="font-weight:900;color:#fde047;margin-bottom:6px;">📥 引き継ぎコードから復元する</div>
        <textarea id="first-import-box" class="transfer-textarea" placeholder="ここに CL2:... で始まるコードを貼り付けてください"></textarea>
        <button type="button" class="btn-upgrade" id="btn-first-import" style="margin-top:8px;">🔄 このコードでデータを復元</button>
      </div>
    `;
    $('modal-card').classList.remove('hidden');

    const finishSetup = () => {
      lockCardModalClose = false;
      if (closeBtn) closeBtn.classList.remove('hidden');
      closeCardModal();
    };

    $('btn-first-start').addEventListener('click', () => {
      const rawName = ($('first-player-name').value || '').trim().slice(0, 24);
      if (!rawName) {
        showToast('⚠️ プレイヤー名を入力してください');
        return;
      }
      setPlayerName(rawName);
      SFX.play('leader');
      finishSetup();
      showToast(`🎉 ようこそ、${rawName} さん！`);
    });

    $('btn-first-import').addEventListener('click', () => {
      const raw = $('first-import-box').value;
      try {
        const nextSave = decodeTransferCode(raw);
        const typedName = ($('first-player-name').value || '').trim().slice(0, 24);
        setPlayerName(typedName || 'ロジカプレイヤー');
        saveData = nextSave;
        persistSave();
        updateAllCounters();
        SFX.play('leader');
        finishSetup();
        showToast('✅ データを復元しました！');
      } catch (err) {
        showToast(`⚠️ ${err.message}`);
      }
    });
  }

  // ============================================================================
  // 🔑 引き継ぎコード（発行・コピー・復元）
  // ============================================================================
  function calcTransferChecksum(str) {
    let h = 2166136261 >>> 0;
    for (let i = 0; i < str.length; i++) {
      h ^= str.charCodeAt(i);
      h = Math.imul(h, 16777619) >>> 0;
    }
    return h.toString(36).toUpperCase();
  }

  function encodeTransferCode() {
    syncActiveDeckSlot();
    const json = JSON.stringify(saveData);
    const b64 = btoa(unescape(encodeURIComponent(json)));
    const chk = calcTransferChecksum(b64);
    return `CL2:${chk}:${b64}`;
  }

  function decodeTransferCode(raw) {
    const trimmed = String(raw || '').trim();
    const parts = trimmed.split(':');
    if (parts.length !== 3 || parts[0] !== 'CL2') {
      throw new Error('引き継ぎコードの形式が正しくありません');
    }
    const chk = parts[1];
    const b64 = parts[2];
    if (calcTransferChecksum(b64) !== chk) {
      throw new Error('引き継ぎコードが破損しているか誤りがあります');
    }
    const json = decodeURIComponent(escape(atob(b64)));
    const parsed = JSON.parse(json);
    if (!parsed || typeof parsed !== 'object' || !parsed.owned) {
      throw new Error('セーブデータの中身が不正です');
    }
    return normalizeSaveObject(parsed);
  }

  function openTransferModal() {
    const currentCode = encodeTransferCode();
    const bodyEl = $('modal-card-body');
    bodyEl.innerHTML = `
      <h3 class="detail-title">🔑 引き継ぎコード</h3>
      <p style="font-size:0.78rem;color:#cbd5e1;text-align:center;margin-bottom:10px;">
        別のスマホ・PCへデータを移したり、バックアップとして保存できます。
      </p>
      <div class="detail-box">
        <div style="font-weight:900;color:#7dd3fc;margin-bottom:6px;">📤 現在のデータの引き継ぎコード</div>
        <textarea id="transfer-export-box" class="transfer-textarea" readonly></textarea>
        <button type="button" class="btn-primary" id="btn-copy-transfer" style="margin-top:8px;">📋 コードをコピーする</button>
      </div>
      <div class="detail-box">
        <div style="font-weight:900;color:#fde047;margin-bottom:6px;">📥 引き継ぎコードから復元する</div>
        <textarea id="transfer-import-box" class="transfer-textarea" placeholder="ここに CL2:... で始まるコードを貼り付けてください"></textarea>
        <button type="button" class="btn-upgrade" id="btn-import-transfer" style="margin-top:8px;">🔄 このコードでデータを復元</button>
      </div>
    `;
    $('transfer-export-box').value = currentCode;
    $('modal-card').classList.remove('hidden');

    $('btn-copy-transfer').addEventListener('click', async () => {
      const box = $('transfer-export-box');
      try {
        await navigator.clipboard.writeText(box.value);
        SFX.play('tap');
        showToast('📋 引き継ぎコードをコピーしました！');
      } catch (e) {
        box.select();
        document.execCommand('copy');
        showToast('📋 引き継ぎコードをコピーしました！');
      }
    });

    $('btn-import-transfer').addEventListener('click', () => {
      const raw = $('transfer-import-box').value;
      try {
        const nextSave = decodeTransferCode(raw);
        if (!confirm('現在のセーブデータを上書きして復元しますか？')) return;
        saveData = nextSave;
        persistSave();
        updateAllCounters();
        SFX.play('leader');
        closeCardModal();
        showToast('✅ データを復元しました！');
      } catch (err) {
        showToast(`⚠️ ${err.message}`);
      }
    });
  }

  // ============================================================================
  // 🌐 オンライン対戦＆フレンド機能 (Firebase Auth + Firestore)
  // ============================================================================
  function getPlayerName() {
    const saved = localStorage.getItem(PLAYER_NAME_KEY);
    if (saved && saved.trim()) return saved.trim().slice(0, 24);
    return 'ロジカプレイヤー';
  }

  function setPlayerName(name) {
    const clean = String(name || '').trim().slice(0, 24) || 'ロジカプレイヤー';
    localStorage.setItem(PLAYER_NAME_KEY, clean);
    return clean;
  }

  function makeFriendCodeFromUid(uid) {
    let h = 2166136261 >>> 0;
    const s = String(uid || 'guest');
    for (let i = 0; i < s.length; i++) {
      h ^= s.charCodeAt(i);
      h = Math.imul(h, 16777619) >>> 0;
    }
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    let code = 'CL';
    let x = h;
    for (let i = 0; i < 6; i++) {
      code += chars[x % chars.length];
      x = Math.floor(x / chars.length) + (s.charCodeAt(i % s.length) || 7);
    }
    return code;
  }

  function makeRandomRoomCode() {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    let out = '';
    for (let i = 0; i < 6; i++) {
      out += chars[Math.floor(Math.random() * chars.length)];
    }
    return out;
  }

  async function ensureFirebase() {
    if (typeof firebase === 'undefined') {
      throw new Error('Firebase SDKが読み込まれていません（オフラインまたはブロック中）');
    }
    if (!OL.app) {
      OL.app = firebase.apps.length ? firebase.app() : firebase.initializeApp(FIREBASE_CONFIG);
      OL.auth = firebase.auth();
      OL.db = firebase.firestore();
    }
    if (!OL.auth.currentUser) {
      const cred = await OL.auth.signInAnonymously();
      OL.uid = cred.user.uid;
    } else {
      OL.uid = OL.auth.currentUser.uid;
    }
    OL.friendCode = makeFriendCodeFromUid(OL.uid);

    // プレイヤープロフィールを同期
    await OL.db.collection('players').doc(OL.uid).set({
      uid: OL.uid,
      name: getPlayerName(),
      friendCode: OL.friendCode,
      updatedAt: Date.now()
    }, { merge: true });

    subscribeFriendships();
    subscribeRoomInvites();
    return OL;
  }

  function subscribeFriendships() {
    if (!OL.db || !OL.uid || OL.friendsUnsub) return;
    OL.friendsUnsub = OL.db.collection('friendships')
      .where('users', 'array-contains', OL.uid)
      .onSnapshot((snap) => {
        OL.friendships = snap.docs.map(d => ({ id: d.id, ...d.data() }));
        if ($('screen-friends') && $('screen-friends').classList.contains('active')) {
          renderFriendsScreenBody();
        }
      }, () => {});
  }

  function subscribeRoomInvites() {
    if (!OL.db || !OL.uid || OL.invitesUnsub) return;
    OL.invitesUnsub = OL.db.collection('roomInvites')
      .where('toUid', '==', OL.uid)
      .where('status', '==', 'pending')
      .onSnapshot((snap) => {
        const docs = snap.docs.map(d => ({ id: d.id, ...d.data() }));
        if (docs.length === 0) {
          OL.pendingInvite = null;
          if ($('invite-banner')) $('invite-banner').classList.add('hidden');
          return;
        }
        // バトル中は招待バナーを出さない
        if (B && !B.finished) return;
        const latest = docs.sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0))[0];
        OL.pendingInvite = latest;
        const banner = $('invite-banner');
        const txt = $('invite-banner-text');
        if (banner && txt) {
          txt.textContent = `⚔️ ${latest.fromName || 'フレンド'}さんから対戦の招待が届きました！（部屋: ${latest.roomCode}）`;
          banner.classList.remove('hidden');
          SFX.play('leader');
        }
      }, () => {});
  }

  async function acceptPendingInvite() {
    const inv = OL.pendingInvite;
    if (!inv) return;
    $('invite-banner').classList.add('hidden');
    if (saveData.deck.length !== DECK_SIZE) {
      showToast('デッキを30枚に編成してから対戦してください！');
      return;
    }
    try {
      await ensureFirebase();
      await OL.db.collection('roomInvites').doc(inv.id).update({
        status: 'accepted',
        updatedAt: Date.now()
      });
      OL.pendingInvite = null;
      await joinOnlineRoom(inv.roomCode);
    } catch (e) {
      showToast(`⚠️ 招待参加エラー: ${e.message}`);
    }
  }

  async function declinePendingInvite() {
    const inv = OL.pendingInvite;
    $('invite-banner').classList.add('hidden');
    OL.pendingInvite = null;
    if (!inv || !OL.db) return;
    try {
      await OL.db.collection('roomInvites').doc(inv.id).update({
        status: 'declined',
        updatedAt: Date.now()
      });
    } catch (e) {
      // ignore
    }
  }

  function serializeUnit(u) {
    if (!u) return null;
    return {
      uid: u.uid,
      id: u.id,
      rarity: u.rarity,
      hp: u.hp,
      baseMaxHp: u.baseMaxHp,
      atp: u.atp,
      summonedTurn: u.summonedTurn,
      poisoned: !!u.poisoned,
      atkDebuffNext: u.atkDebuffNext || 0,
      atkBuffTurn: u.atkBuffTurn || 0,
      surviveUsed: !!u.surviveUsed,
      equip: u.equip ? { uid: u.equip.uid, id: u.equip.id, rarity: u.equip.rarity } : null
    };
  }

  function deserializeUnit(raw) {
    if (!raw) return null;
    const def = DATA.CARD_MAP[raw.id];
    if (!def) return null;
    return {
      uid: raw.uid,
      id: raw.id,
      rarity: raw.rarity || 'N',
      def,
      hp: raw.hp,
      baseMaxHp: raw.baseMaxHp || def.hp,
      atp: raw.atp || 0,
      summonedTurn: raw.summonedTurn || 1,
      poisoned: !!raw.poisoned,
      atkDebuffNext: raw.atkDebuffNext || 0,
      atkBuffTurn: raw.atkBuffTurn || 0,
      surviveUsed: !!raw.surviveUsed,
      equip: raw.equip && DATA.CARD_MAP[raw.equip.id]
        ? { uid: raw.equip.uid, id: raw.equip.id, rarity: raw.equip.rarity || 'N', def: DATA.CARD_MAP[raw.equip.id] }
        : null
    };
  }

  function serializeInst(inst) {
    if (!inst) return null;
    return { uid: inst.uid, id: inst.id, rarity: inst.rarity || 'N' };
  }

  function deserializeInst(raw) {
    if (!raw || !DATA.CARD_MAP[raw.id]) return null;
    return { uid: raw.uid, id: raw.id, rarity: raw.rarity || 'N', def: DATA.CARD_MAP[raw.id] };
  }

  function serializeSide(side) {
    return {
      name: side.name,
      deck: (side.deck || []).map(serializeInst),
      hand: (side.hand || []).map(serializeInst),
      shields: (side.shields || []).map(serializeInst),
      front: serializeUnit(side.front),
      bench: (side.bench || []).map(serializeUnit),
      leader: {
        id: side.leader.id,
        rarity: side.leader.rarity || 'N',
        state: side.leader.state,
        activeUntilTurn: side.leader.activeUntilTurn || 0
      },
      atpLeft: side.atpLeft || 0,
      attackedThisTurn: !!side.attackedThisTurn,
      freeRetreatTurn: !!side.freeRetreatTurn,
      stats: side.stats || { spellsUsed: 0, koCount: 0, attacksMade: 0, myUnitsLost: 0 }
    };
  }

  function deserializeSide(raw) {
    const leaderDef = DATA.CARD_MAP[raw.leader.id] || DATA.CARD_MAP[DATA.STARTER_LEADER];
    return {
      name: raw.name || 'プレイヤー',
      deck: (raw.deck || []).map(deserializeInst).filter(Boolean),
      hand: (raw.hand || []).map(deserializeInst).filter(Boolean),
      shields: Array.isArray(raw.shields) ? raw.shields.map(deserializeInst).filter(Boolean) : [],
      front: deserializeUnit(raw.front),
      bench: (raw.bench || []).map(deserializeUnit).filter(Boolean),
      leader: {
        id: leaderDef.id,
        rarity: raw.leader.rarity || 'N',
        def: leaderDef,
        state: raw.leader.state || 'waiting',
        activeUntilTurn: raw.leader.activeUntilTurn || 0
      },
      atpLeft: raw.atpLeft || 0,
      attackedThisTurn: !!raw.attackedThisTurn,
      freeRetreatTurn: !!raw.freeRetreatTurn,
      stats: raw.stats || { spellsUsed: 0, koCount: 0, attacksMade: 0, myUnitsLost: 0 }
    };
  }

  function buildOnlineStateJson(winnerRole, winReason) {
    const hostSide = OL.role === 'host' ? B.player : B.enemy;
    const guestSide = OL.role === 'host' ? B.enemy : B.player;
    const activeRole = B.activeSide === 'player'
      ? OL.role
      : (OL.role === 'host' ? 'guest' : 'host');

    const payload = {
      rev: B.rev,
      turn: B.turn,
      activeRole,
      awaitingPickRole: B.awaitingPickRole || null,
      field: serializeInst(B.field),
      logs: (B.logs || []).slice(0, 20),
      winnerRole: winnerRole || null,
      winReason: winReason || null,
      host: serializeSide(hostSide),
      guest: serializeSide(guestSide)
    };
    return JSON.stringify(payload);
  }

  async function pushOnlineState(winnerRole, winReason) {
    if (!B || !B.isOnline || !OL.db || !OL.roomCode) return;
    B.rev = (B.rev || 0) + 1;
    OL.lastRev = B.rev;
    const activeRole = B.activeSide === 'player'
      ? OL.role
      : (OL.role === 'host' ? 'guest' : 'host');
    const nextStatus = winnerRole ? 'finished' : 'playing';
    try {
      await OL.db.collection('rooms').doc(OL.roomCode).update({
        status: nextStatus,
        turn: B.turn,
        activeRole,
        awaitingPickRole: B.awaitingPickRole || null,
        stateJson: buildOnlineStateJson(winnerRole, winReason),
        updatedAt: Date.now()
      });
    } catch (e) {
      showToast(`⚠️ 通信同期エラー: ${e.message}`);
    }
  }

  function applyOnlineSnapshot(roomData) {
    if (!roomData || !roomData.stateJson) return;
    let parsed;
    try {
      parsed = JSON.parse(roomData.stateJson);
    } catch (e) {
      return;
    }

    if (roomData.status === 'waiting') {
      // まだ相手を待っている状態
      return;
    }

    const myRole = OL.role;
    const oppRole = myRole === 'host' ? 'guest' : 'host';
    const myRaw = parsed[myRole];
    const oppRaw = parsed[oppRole];
    if (!myRaw || !oppRaw) return;

    // 対戦開始直後（相手が入室した瞬間）
    if (!B || !B.isOnline) {
      closeCardModal();
      const onlineStage = {
        id: 'online_vs',
        name: `オンライン対戦 (${OL.roomCode})`,
        reward: 450,
        deckBias: 'all'
      };
      B = {
        stage: onlineStage,
        isOnline: true,
        rev: parsed.rev || 1,
        turn: parsed.turn || 1,
        activeSide: parsed.activeRole === myRole ? 'player' : 'enemy',
        awaitingPickRole: parsed.awaitingPickRole || null,
        busy: false,
        finished: false,
        atpMode: false,
        field: deserializeInst(parsed.field),
        logs: parsed.logs || ['🌐 オンライン対戦が開始しました！'],
        pcSelection: null,
        player: deserializeSide(myRaw),
        enemy: deserializeSide(oppRaw)
      };
      OL.lastRev = B.rev;
      showScreen('battle');
      renderBattle();
      SFX.play('leader');
      showToast(`⚔️ ${B.enemy.name} とマッチングしました！`);
      return;
    }

    // 既に自分が送信したrevなら二重適用しない
    if (typeof parsed.rev === 'number' && parsed.rev <= OL.lastRev && roomData.status !== 'finished') {
      return;
    }
    OL.lastRev = parsed.rev || OL.lastRev;
    B.rev = parsed.rev || B.rev;
    B.turn = parsed.turn || B.turn;
    B.activeSide = parsed.activeRole === myRole ? 'player' : 'enemy';
    B.awaitingPickRole = parsed.awaitingPickRole || null;
    B.field = deserializeInst(parsed.field);
    B.logs = parsed.logs || B.logs;
    B.player = deserializeSide(myRaw);
    B.enemy = deserializeSide(oppRaw);

    if (roomData.status === 'finished' && !B.finished) {
      const iWon = parsed.winnerRole === myRole;
      finishBattle(iWon, parsed.winReason || (iWon ? '勝利しました！' : '敗北しました…'));
      return;
    }

    renderBattle();

    // もし自分の前衛が倒されていて、自分が前衛を選ぶ番なら選択モーダルを開く
    if (B.awaitingPickRole === myRole && !B.player.front && B.player.bench.length > 0 && !B.finished) {
      openPickFrontModal();
    }
  }

  function subscribeOnlineRoom(roomCode) {
    cleanupOnlineRoom(false);
    OL.roomCode = roomCode;
    OL.unsubscribe = OL.db.collection('rooms').doc(roomCode).onSnapshot((doc) => {
      if (!doc.exists) return;
      applyOnlineSnapshot(doc.data());
    }, (err) => {
      showToast(`⚠️ ルーム監視エラー: ${err.message}`);
    });
  }

  function cleanupOnlineRoom(clearRole = true) {
    if (OL.unsubscribe) {
      OL.unsubscribe();
      OL.unsubscribe = null;
    }
    if (clearRole) {
      OL.roomCode = null;
      OL.role = null;
      OL.isPublic = false;
      OL.lastRev = -1;
    }
  }

  function buildInitialOnlineSide(playerName) {
    return createSideState(saveData.deck, saveData.leaderId, getOwnedRarity, playerName);
  }

  async function createOnlineRoom(isPublic) {
    if (saveData.deck.length !== DECK_SIZE) {
      showToast('デッキを30枚に編成してから対戦してください！');
      return null;
    }
    await ensureFirebase();
    const roomCode = makeRandomRoomCode();
    const hostSide = buildInitialOnlineSide(getPlayerName());
    const now = Date.now();
    const initialPayload = {
      rev: 1,
      turn: 1,
      activeRole: 'host',
      awaitingPickRole: null,
      field: null,
      logs: ['🌐 対戦ルームを作成しました。相手の参加を待っています…'],
      winnerRole: null,
      winReason: null,
      host: serializeSide(hostSide),
      guest: null
    };

    OL.role = 'host';
    OL.isPublic = !!isPublic;
    OL.lastRev = 1;

    await OL.db.collection('rooms').doc(roomCode).set({
      hostUid: OL.uid,
      guestUid: null,
      hostName: getPlayerName(),
      guestName: null,
      isPublic: !!isPublic,
      status: 'waiting',
      turn: 1,
      activeRole: 'host',
      awaitingPickRole: null,
      stateJson: JSON.stringify(initialPayload),
      createdAt: now,
      updatedAt: now
    });

    subscribeOnlineRoom(roomCode);
    return roomCode;
  }

  async function joinOnlineRoom(rawCode) {
    if (saveData.deck.length !== DECK_SIZE) {
      showToast('デッキを30枚に編成してから対戦してください！');
      return false;
    }
    const roomCode = String(rawCode || '').trim().toUpperCase();
    if (!/^[A-Z0-9]{6}$/.test(roomCode)) {
      showToast('6桁の英数字ルームコードを入力してください');
      return false;
    }
    await ensureFirebase();
    const ref = OL.db.collection('rooms').doc(roomCode);
    const snap = await ref.get();
    if (!snap.exists) {
      showToast('そのルームコードは見つかりませんでした');
      return false;
    }
    const data = snap.data();
    if (data.status !== 'waiting' || data.guestUid) {
      showToast('このルームはすでに対戦中か終了しています');
      return false;
    }
    if (data.hostUid === OL.uid) {
      showToast('自分が作成したルームにはゲスト参加できません');
      return false;
    }

    const parsed = JSON.parse(data.stateJson);
    const guestSide = buildInitialOnlineSide(getPlayerName());
    guestSide.atpLeft = 0; // 先攻(host)の1ターン目から開始
    parsed.guest = serializeSide(guestSide);
    parsed.rev = (parsed.rev || 1) + 1;
    parsed.logs = [`⚔️ ${getPlayerName()} が入室！バトル開始！`];

    OL.role = 'guest';
    OL.isPublic = !!data.isPublic;
    OL.lastRev = parsed.rev - 1;

    await ref.update({
      guestUid: OL.uid,
      guestName: getPlayerName(),
      status: 'playing',
      stateJson: JSON.stringify(parsed),
      updatedAt: Date.now()
    });

    subscribeOnlineRoom(roomCode);
    return true;
  }

  async function startRandomMatch(statusEl) {
    if (saveData.deck.length !== DECK_SIZE) {
      showToast('デッキを30枚に編成してから対戦してください！');
      return;
    }
    await ensureFirebase();
    if (statusEl) statusEl.textContent = '🔍 対戦相手を探しています…';

    const snap = await OL.db.collection('rooms')
      .where('isPublic', '==', true)
      .where('status', '==', 'waiting')
      .limit(10)
      .get();

    const candidate = snap.docs.find(d => {
      const dt = d.data();
      return dt.hostUid !== OL.uid && !dt.guestUid;
    });

    if (candidate) {
      if (statusEl) statusEl.textContent = `⚡ マッチ成立！ (${candidate.id})`;
      await joinOnlineRoom(candidate.id);
    } else {
      const code = await createOnlineRoom(true);
      if (code && statusEl) {
        statusEl.innerHTML = `⏳ ランダム対戦の相手を待っています…（部屋: <strong>${esc(code)}</strong>）<br><button type="button" class="btn-secondary btn-xs" id="btn-cancel-wait" style="margin-top:8px;">待機をキャンセル</button>`;
        const cancelBtn = $('btn-cancel-wait');
        if (cancelBtn) {
          cancelBtn.addEventListener('click', async () => {
            try { await OL.db.collection('rooms').doc(code).update({ status: 'finished', updatedAt: Date.now() }); } catch (e) {}
            cleanupOnlineRoom();
            renderOnlineLobbyTabBody();
          });
        }
      }
    }
  }

  async function sendFriendRequestByCode(rawCode) {
    const code = String(rawCode || '').trim().toUpperCase();
    if (!/^[A-Z0-9]{6,8}$/.test(code)) {
      showToast('正しいフレンドコードを入力してください');
      return;
    }
    await ensureFirebase();
    if (code === OL.friendCode) {
      showToast('自分のフレンドコードは登録できません');
      return;
    }
    const q = await OL.db.collection('players').where('friendCode', '==', code).limit(1).get();
    if (q.empty) {
      showToast('そのフレンドコードのプレイヤーが見つかりません（相手も一度オンラインを開いている必要があります）');
      return;
    }
    const target = q.docs[0].data();
    const users = [OL.uid, target.uid].sort();
    const pairId = users.join('_');
    const existing = await OL.db.collection('friendships').doc(pairId).get();
    if (existing.exists) {
      showToast('すでにフレンドまたは申請済みです');
      return;
    }
    const now = Date.now();
    await OL.db.collection('friendships').doc(pairId).set({
      users,
      requesterUid: OL.uid,
      status: 'pending',
      names: { [OL.uid]: getPlayerName(), [target.uid]: target.name || 'プレイヤー' },
      codes: { [OL.uid]: OL.friendCode, [target.uid]: target.friendCode || code },
      createdAt: now,
      updatedAt: now
    });
    SFX.play('atp');
    showToast(`📩 ${target.name} さんにフレンド申請を送りました！`);
  }

  async function acceptFriendRequest(pairId) {
    await ensureFirebase();
    await OL.db.collection('friendships').doc(pairId).update({
      status: 'accepted',
      updatedAt: Date.now()
    });
    SFX.play('leader');
    showToast('🤝 フレンドになりました！');
  }

  async function removeFriendship(pairId) {
    await ensureFirebase();
    await OL.db.collection('friendships').doc(pairId).delete();
    showToast('フレンドリストから削除しました');
  }

  async function inviteFriendToBattle(friendUid, friendName) {
    const roomCode = await createOnlineRoom(false);
    if (!roomCode) return;
    const now = Date.now();
    await OL.db.collection('roomInvites').add({
      fromUid: OL.uid,
      fromName: getPlayerName(),
      toUid: friendUid,
      toName: friendName || 'フレンド',
      roomCode,
      status: 'pending',
      createdAt: now,
      updatedAt: now
    });
    SFX.play('summon');
    const bodyEl = $('modal-card-body');
    if (bodyEl) {
      const box = $('online-tab-body');
      if (box) {
        box.innerHTML = `
          <div class="detail-box" style="text-align:center;">
            <div style="font-weight:900;color:#7dd3fc;margin-bottom:6px;">⚔️ ${esc(friendName)} さんを招待しました！</div>
            <div class="online-room-code">${esc(roomCode)}</div>
            <p style="font-size:0.78rem;color:#cbd5e1;margin:8px 0;">相手が「受けて立つ」を押すと自動でバトルが始まります…</p>
            <button type="button" class="btn-secondary" id="btn-cancel-friend-wait">キャンセル</button>
          </div>
        `;
        $('btn-cancel-friend-wait').addEventListener('click', async () => {
          try { await OL.db.collection('rooms').doc(roomCode).update({ status: 'finished', updatedAt: Date.now() }); } catch (e) {}
          cleanupOnlineRoom();
          renderFriendsScreenBody();
        });
      }
    }
  }

  function renderFriendsScreenBody() {
    const box = $('friends-screen-body');
    if (!box) return;
    const myCode = OL.friendCode || '取得中...';
    const incoming = OL.friendships.filter(f => f.status === 'pending' && f.requesterUid !== OL.uid);
    const accepted = OL.friendships.filter(f => f.status === 'accepted');

    const inviteHtml = OL.pendingInvite ? `
      <div class="friend-card card-invites">
        <div class="friend-card-title" style="color:#a7f3d0;">🎮 届いている対戦ルーム招待</div>
        <div class="friend-row">
          <div class="friend-row-info">
            <div class="friend-row-name">⚔️ ${esc(OL.pendingInvite.fromName || 'フレンド')} さんから招待！</div>
            <div class="friend-row-code">部屋コード: ${esc(OL.pendingInvite.roomCode)}</div>
          </div>
          <div class="friend-row-actions">
            <button type="button" class="btn-primary btn-xs" id="btn-scr-inv-acc">受けて立つ</button>
            <button type="button" class="btn-secondary btn-xs" id="btn-scr-inv-dec">辞退</button>
          </div>
        </div>
      </div>
    ` : '';

    const incomingHtml = incoming.length > 0 ? incoming.map(f => {
      const otherUid = f.users.find(u => u !== OL.uid);
      const otherName = (f.names && f.names[otherUid]) || 'プレイヤー';
      const otherCode = (f.codes && f.codes[otherUid]) || '';
      return `
        <div class="friend-row">
          <div class="friend-row-info">
            <div class="friend-row-name">📩 ${esc(otherName)}</div>
            <div class="friend-row-code">${esc(otherCode)} から申請</div>
          </div>
          <div class="friend-row-actions">
            <button type="button" class="btn-primary btn-xs" data-acc-pair="${esc(f.id)}">承認</button>
            <button type="button" class="btn-secondary btn-xs" data-del-pair="${esc(f.id)}">拒否</button>
          </div>
        </div>
      `;
    }).join('') : '';

    const friendsHtml = accepted.length > 0 ? accepted.map(f => {
      const otherUid = f.users.find(u => u !== OL.uid);
      const otherName = (f.names && f.names[otherUid]) || 'フレンド';
      const otherCode = (f.codes && f.codes[otherUid]) || '';
      return `
        <div class="friend-row">
          <div class="friend-row-info">
            <div class="friend-row-name">👤 ${esc(otherName)}</div>
            <div class="friend-row-code">${esc(otherCode)}</div>
          </div>
          <div class="friend-row-actions">
            <button type="button" class="btn-primary btn-xs" data-inv-uid="${esc(otherUid)}" data-inv-name="${esc(otherName)}">⚔️ 対戦に誘う</button>
            <button type="button" class="btn-secondary btn-xs" data-del-pair="${esc(f.id)}">解除</button>
          </div>
        </div>
      `;
    }).join('') : '<div style="font-size:0.8rem;color:#94a3b8;text-align:center;padding:12px;">まだフレンドがいません。友達のコードを入力して申請しよう！</div>';

    box.innerHTML = `
      <div class="friend-card card-self">
        <div class="friend-card-title" style="color:#86efac;">🎫 あなたのフレンドコード（友達に教えよう！）</div>
        <div class="friend-code-box">
          <span class="friend-big-code">${esc(myCode)}</span>
          <div style="display:flex;gap:6px;">
            <button type="button" class="btn-secondary btn-xs" id="btn-copy-fcode">📋 コピー</button>
            <button type="button" class="btn-secondary btn-xs" id="btn-refresh-friends">🔄 更新</button>
          </div>
        </div>
        <div style="display:flex;gap:8px;align-items:center;">
          <input id="input-player-name" class="online-input" type="text" maxlength="24" value="${esc(getPlayerName())}" placeholder="プレイヤー名" style="font-size:0.86rem;padding:8px 10px;" />
          <button type="button" class="btn-primary btn-xs" id="btn-save-pname" style="white-space:nowrap;">名前保存</button>
        </div>
      </div>

      <div class="friend-card card-search">
        <div class="friend-card-title" style="color:#7dd3fc;">🔍 友達のコードを入力して申請を送る</div>
        <div style="display:flex;gap:8px;">
          <input id="input-friend-code" class="online-input" type="text" maxlength="8" placeholder="例: CL4K9P2A" style="font-size:0.9rem;padding:8px 10px;" />
          <button type="button" class="btn-upgrade btn-xs" id="btn-send-freq" style="white-space:nowrap;">📩 申請を送る</button>
        </div>
      </div>

      ${inviteHtml}

      ${incomingHtml ? `<div class="friend-card card-requests"><div class="friend-card-title" style="color:#fbcfe8;">📬 届いているフレンド申請</div><div class="friend-list">${incomingHtml}</div></div>` : ''}

      <div class="friend-card">
        <div class="friend-card-title" style="color:#fef08a;">👥 フレンドリスト（${accepted.length}人）</div>
        <div class="friend-list" style="max-height:none;">${friendsHtml}</div>
      </div>
    `;

    if ($('btn-scr-inv-acc')) $('btn-scr-inv-acc').addEventListener('click', acceptPendingInvite);
    if ($('btn-scr-inv-dec')) $('btn-scr-inv-dec').addEventListener('click', declinePendingInvite);

    $('btn-copy-fcode').addEventListener('click', async () => {
      try {
        await navigator.clipboard.writeText(myCode);
        showToast('📋 フレンドコードをコピーしました！');
      } catch (e) {
        showToast(`フレンドコード: ${myCode}`);
      }
    });

    $('btn-refresh-friends').addEventListener('click', () => renderFriendsScreen());

    $('btn-save-pname').addEventListener('click', async () => {
      const next = setPlayerName($('input-player-name').value);
      try {
        await ensureFirebase();
        showToast(`✅ 名前を「${next}」に更新しました！`);
      } catch (e) {
        showToast(`⚠️ ${e.message}`);
      }
    });

    $('btn-send-freq').addEventListener('click', async () => {
      try {
        await sendFriendRequestByCode($('input-friend-code').value);
      } catch (e) {
        showToast(`⚠️ ${e.message}`);
      }
    });

    box.querySelectorAll('[data-acc-pair]').forEach(btn => {
      btn.addEventListener('click', async () => {
        try { await acceptFriendRequest(btn.dataset.accPair); } catch (e) { showToast(`⚠️ ${e.message}`); }
      });
    });

    box.querySelectorAll('[data-del-pair]').forEach(btn => {
      btn.addEventListener('click', async () => {
        try { await removeFriendship(btn.dataset.delPair); } catch (e) { showToast(`⚠️ ${e.message}`); }
      });
    });

    box.querySelectorAll('[data-inv-uid]').forEach(btn => {
      btn.addEventListener('click', async () => {
        try { await inviteFriendToBattle(btn.dataset.invUid, btn.dataset.invName); } catch (e) { showToast(`⚠️ ${e.message}`); }
      });
    });
  }

  async function renderFriendsScreen() {
    const box = $('friends-screen-body');
    if (!box) return;
    box.innerHTML = '<div class="friend-card" style="text-align:center;color:#94a3b8;padding:24px;">通信接続中…</div>';
    try {
      await ensureFirebase();
      renderFriendsScreenBody();
    } catch (e) {
      box.innerHTML = `
        <div class="friend-card" style="border-color:#f87171;color:#fca5a5;">
          <div style="font-weight:900;margin-bottom:6px;">⚠️ フレンドサーバーに接続できませんでした</div>
          <div style="font-size:0.8rem;margin-bottom:10px;">${esc(e.message)}</div>
          <button type="button" class="btn-secondary btn-xs" id="btn-retry-friends">🔄 再接続</button>
        </div>
      `;
      if ($('btn-retry-friends')) $('btn-retry-friends').addEventListener('click', renderFriendsScreen);
    }
  }

  function renderOnlineLobbyTabBody() {
    const box = $('online-tab-body');
    if (!box) return;

    if (OL.activeTab === 'random') {
      box.innerHTML = `
        <div class="detail-box">
          <div style="font-weight:900;color:#7dd3fc;margin-bottom:6px;">🌐 ランダムマッチ（クイック対戦）</div>
          <p style="font-size:0.78rem;color:#cbd5e1;margin-bottom:10px;">
            現在待機中のプレイヤーと自動でマッチングします。いない場合は公開ルームを作って待機します。
          </p>
          <button type="button" class="btn-primary" id="btn-start-random">⚔️ ランダムマッチを開始する</button>
          <div id="random-match-status" style="margin-top:10px;font-size:0.8rem;color:#fde047;text-align:center;"></div>
        </div>
      `;
      $('btn-start-random').addEventListener('click', async () => {
        try {
          await startRandomMatch($('random-match-status'));
        } catch (e) {
          showToast(`⚠️ ${e.message}`);
        }
      });
      return;
    }

    box.innerHTML = `
      <div class="detail-box">
        <div style="font-weight:900;color:#fde047;margin-bottom:6px;">🏠 ルームを作る（ホスト）</div>
        <button type="button" class="btn-primary" id="btn-create-private-room">🔑 6桁のルームコードを発行する</button>
        <div id="private-room-wait" style="margin-top:10px;text-align:center;"></div>
      </div>
      <div class="detail-box">
        <div style="font-weight:900;color:#7dd3fc;margin-bottom:6px;">🚪 ルームに参加する（ゲスト）</div>
        <input id="input-room-code" class="online-input" type="text" maxlength="6" placeholder="6桁コード (例: A7K9P2)" />
        <button type="button" class="btn-upgrade" id="btn-join-private-room" style="margin-top:8px;">⚔️ このルームに参加する</button>
      </div>
    `;
    $('btn-create-private-room').addEventListener('click', async () => {
      try {
        const code = await createOnlineRoom(false);
        if (!code) return;
        $('private-room-wait').innerHTML = `
          <div class="online-room-code">${esc(code)}</div>
          <p style="font-size:0.76rem;color:#cbd5e1;margin-top:6px;">この6桁コードを相手にお伝えください。参加すると即開始します！</p>
        `;
      } catch (e) {
        showToast(`⚠️ ${e.message}`);
      }
    });
    $('btn-join-private-room').addEventListener('click', async () => {
      try {
        await joinOnlineRoom($('input-room-code').value);
      } catch (e) {
        showToast(`⚠️ ${e.message}`);
      }
    });
  }

  async function openOnlineLobbyModal(defaultTab) {
    OL.activeTab = (defaultTab === 'room') ? 'room' : 'random';
    const bodyEl = $('modal-card-body');
    bodyEl.innerHTML = `
      <h3 class="detail-title">🌐 オンライン対戦</h3>
      <div class="online-tabs">
        <button type="button" class="online-tab ${OL.activeTab === 'random' ? 'active' : ''}" data-ol-tab="random">🌐 ランダムマッチ</button>
        <button type="button" class="online-tab ${OL.activeTab === 'room' ? 'active' : ''}" data-ol-tab="room">🔑 ルーム対戦</button>
      </div>
      <div id="online-tab-body"><div style="text-align:center;padding:16px;color:#94a3b8;">接続中…</div></div>
    `;
    $('modal-card').classList.remove('hidden');

    bodyEl.querySelectorAll('[data-ol-tab]').forEach(btn => {
      btn.addEventListener('click', () => {
        OL.activeTab = btn.dataset.olTab;
        bodyEl.querySelectorAll('[data-ol-tab]').forEach(b => b.classList.toggle('active', b === btn));
        renderOnlineLobbyTabBody();
      });
    });

    try {
      await ensureFirebase();
      renderOnlineLobbyTabBody();
    } catch (e) {
      const tabBody = $('online-tab-body');
      if (tabBody) {
        tabBody.innerHTML = `<div class="detail-box" style="color:#fca5a5;">⚠️ オンライン接続に失敗しました：<br>${esc(e.message)}</div>`;
      }
    }
  }

  document.addEventListener('DOMContentLoaded', init);
})();
