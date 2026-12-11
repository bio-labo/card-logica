// ============================================================================
// 🃏 カード・ロジカ (CARD LOGICA) - バイオ＆バトル敵統一 全86種カードマスター
// ============================================================================
(function () {
  'use strict';

  const RARITIES = ['N', 'R', 'SR', 'UR', 'LR'];
  const RARITY_META = {
    N:  { rank: 0, label: 'N',  name: 'Normal',      color: '#94a3b8', border: '#64748b', rate: 0.65,  dustDup: 10,  upgradeCost: 0,   coinBonus: 0.00 },
    R:  { rank: 1, label: 'R',  name: 'Rare',        color: '#38bdf8', border: '#0284c7', rate: 0.25,  dustDup: 25,  upgradeCost: 40,  coinBonus: 0.01 },
    SR: { rank: 2, label: 'SR', name: 'Super Rare',  color: '#facc15', border: '#ca8a04', rate: 0.093, dustDup: 60,  upgradeCost: 100, coinBonus: 0.02 },
    UR: { rank: 3, label: 'UR', name: 'Ultra Rare',  color: '#c084fc', border: '#7c3aed', rate: 0.005, dustDup: 150, upgradeCost: 240, coinBonus: 0.04 },
    LR: { rank: 4, label: 'LR', name: 'Legend Rare', color: '#f472b6', border: '#ec4899', rate: 0.002, dustDup: 400, upgradeCost: 500, coinBonus: 0.08 }
  };

  // 系統（セットコンボ対象4系統＋サポート枠）
  const SERIES_META = {
    immune: {
      id: 'immune',
      name: '免疫細胞',
      short: '免疫',
      icon: '🛡️',
      color: '#10b981',
      bg: '#064e3b',
      combo2: { name: '免疫結束 Lv.1', desc: '場の免疫細胞2体以上：全味方の最大HP +20' },
      combo3: { name: '免疫結束 Lv.2', desc: '場の免疫細胞3体以上：全味方の最大HP +40 ＆ ターン終了時HP10回復' }
    },
    proto: {
      id: 'proto',
      name: '原生・極限生物',
      short: '原生',
      icon: '🦠',
      color: '#0ea5e9',
      bg: '#0c4a6e',
      combo2: { name: '生命進化 Lv.1', desc: '場の原生・極限2体以上：全味方の攻撃ダメージ +10' },
      combo3: { name: '生命進化 Lv.2', desc: '場の原生・極限3体以上：全味方の攻撃ダメージ +20' }
    },
    microbe: {
      id: 'microbe',
      name: '細菌・神経',
      short: '細菌',
      icon: '⚡',
      color: '#f59e0b',
      bg: '#78350f',
      combo2: { name: '生体回路 Lv.1', desc: '場の細菌・神経2体以上：味方全員の被ダメージ -10' },
      combo3: { name: '生体回路 Lv.2', desc: '場の細菌・神経3体以上：被ダメージ -10 ＆ ターン開始時前衛HP10回復' }
    },
    enemy: {
      id: 'enemy',
      name: '病原体・敵軍',
      short: '病原体',
      icon: '👾',
      color: '#ef4444',
      bg: '#7f1d1d',
      combo2: { name: 'パンデミック Lv.1', desc: '場の病原体2体以上：相手前衛の攻撃ダメージ -10' },
      combo3: { name: 'パンデミック Lv.2', desc: '場の病原体3体以上：相手前衛の攻撃 -20 ＆ シールド破壊時1ドロー' }
    },
    hist: {
      id: 'hist',
      name: 'ヒスト・偉人',
      short: 'ヒスト',
      icon: '📜',
      color: '#eab308',
      bg: '#713f12',
      combo2: { name: '歴史の連帯 Lv.1', desc: '場のヒスト偉人2体以上：全味方の攻撃ダメージ +10' },
      combo3: { name: '歴史の連帯 Lv.2', desc: '場のヒスト偉人3体以上：全味方の攻撃ダメージ +20' }
    },
    support: {
      id: 'support',
      name: 'ロジカ・サポート',
      short: 'サポート',
      icon: '✨',
      color: '#a855f7',
      bg: '#3b0764',
      combo2: null,
      combo3: null
    }
  };

  // 5すくみ弱点相性（攻撃側 -> 防御側 で +20ダメージ）
  const WEAKNESS_MAP = {
    immune: 'enemy',    // 免疫細胞は病原体に強い
    enemy: 'microbe',   // 病原体は細菌・神経を侵食
    microbe: 'proto',   // 細菌・神経は原生生物を圧倒
    proto: 'hist',      // 原生・極限生物は歴史の英傑に強い
    hist: 'immune'      // ヒスト偉人は免疫細胞を突破
  };

  const TYPE_META = {
    unit:   { id: 'unit',   label: 'ユニット',   icon: '⚔️', color: '#38bdf8' },
    evo:    { id: 'evo',    label: '進化',       icon: '⚡', color: '#facc15' },
    spell:  { id: 'spell',  label: 'スペル',     icon: '🪄', color: '#a855f7' },
    equip:  { id: 'equip',  label: '装備',       icon: '🔧', color: '#34d399' },
    field:  { id: 'field',  label: 'フィールド', icon: '🏟️', color: '#fb923c' },
    leader: { id: 'leader', label: 'リーダー',   icon: '👑', color: '#f43f5e' }
  };

  // バイオ・ロジカ公式 SPECIES_MASTER の正確な描画パラメータ
  const BIO_SPECIES = {
    ciliate:       { shape: 'oval',   color: '#0ea5e9' },
    diatom:        { shape: 'shell',  color: '#f59e0b' },
    euglena:       { shape: 'leaf',   color: '#10b981' },
    amoeba:        { shape: 'blob',   color: '#8b5cf6' },
    phage:         { shape: 'star',   color: '#ec4899' },
    tardigrade:    { shape: 'bear',   color: '#eab308' },
    macrophage:    { shape: 'blob',   color: '#f97316' },
    killer_t:      { shape: 'star',   color: '#dc2626' },
    dendritic:     { shape: 'shell',  color: '#0284c7' },
    neutrophil:    { shape: 'oval',   color: '#059669' },
    nk_cell:       { shape: 'star',   color: '#7c3aed' },
    b_cell:        { shape: 'shell',  color: '#db2777' },
    helper_t:      { shape: 'leaf',   color: '#0d9488' },
    memory_cell:   { shape: 'blob',   color: '#4f46e5' },
    mast_cell:     { shape: 'bear',   color: '#e11d48' },
    cyanobacteria: { shape: 'oval',   color: '#06b6d4' },
    ecoli:         { shape: 'oval',   color: '#22c55e' },
    influenza:     { shape: 'star',   color: '#9333ea' },
    neuron:        { shape: 'neuron', color: '#eab308' },
    natto:         { shape: 'shell',  color: '#d97706' }
  };

  // バトル・ロジカ公式 ENEMY_TYPES の正確な描画パラメータ
  const BATTLE_ENEMIES = {
    slime:    { shape: 'slime',  color: '#ef4444' },
    virus:    { shape: 'virus',  color: '#a855f7' },
    fungus:   { shape: 'slime',  color: '#16a34a' },
    coccus:   { shape: 'coccus', color: '#dc2626' },
    mutant:   { shape: 'virus',  color: '#ca8a04' },
    mycelium: { shape: 'shell',  color: '#15803d' },
    superbug: { shape: 'coccus', color: '#64748b' },
    boss:     { shape: 'boss',   color: '#475569' }
  };

  // ============================================================================
  // 全86種カード定義
  //   art.kind:
  //     'bio'    -> バイオ・ロジカ本物の drawMicrobe()（speciesId, evoStage: 0〜4）
  //     'enemy'  -> バトル・ロジカ本物の drawUnitSprite()（enemyId, evolved: bool）
  //     'locker' -> クリエイト・ロジカ本物のロッカーくん描画
  //     'photo'  -> 既存実写・肖像画像（imgSrc + フォールバック絵柄）
  //     'symbol' -> 魔法・装備・フィールド用グラフィック
  // ============================================================================
  const CARDS = [
    // ------------------------------------------------------------------
    // 1. 🦠 バイオ・ロジカ 原生・極限生物（基本6種）
    // ------------------------------------------------------------------
    {
      id: 'u_ciliate', name: 'ゾウリムシ', type: 'unit', series: 'proto', origin: 'バイオ・ロジカ',
      hp: 80, passive: null,
      art: { kind: 'bio', speciesId: 'ciliate', evoStage: 0, c1: '#0ea5e9', c2: '#0c4a6e', accent: '#bae6fd' },
      skills: [{ name: '繊毛ラッシュ', cost: 1, dmg: 20, desc: '20ダメージ。山札から1枚ドローする。', effect: { draw: 1 } }],
      flavor: '全身の繊毛を波打たせて高速遊泳する単細胞生物。'
    },
    {
      id: 'u_diatom', name: 'ケイソウ', type: 'unit', series: 'proto', origin: 'バイオ・ロジカ',
      hp: 110, passive: 'block',
      art: { kind: 'bio', speciesId: 'diatom', evoStage: 0, c1: '#f59e0b', c2: '#78350f', accent: '#fef08a' },
      skills: [{ name: 'シリカ反射', cost: 2, dmg: 30, desc: '30ダメージ。次のターン相手の攻撃を-10。', effect: { debuffEnemyAtk: 10 } }],
      flavor: 'ガラス質の殻をまとう重装要塞タンク。'
    },
    {
      id: 'u_euglena', name: 'ミドリムシ', type: 'unit', series: 'proto', origin: 'バイオ・ロジカ',
      hp: 80, passive: 'regen10',
      art: { kind: 'bio', speciesId: 'euglena', evoStage: 0, c1: '#10b981', c2: '#064e3b', accent: '#a7f3d0' },
      skills: [{ name: '光合成ビーム', cost: 2, dmg: 30, desc: '30ダメージ。ターン終了時に自動でHP10回復！', effect: {} }],
      flavor: '葉緑体で光合成を行いながら動くハイブリッド生物。'
    },
    {
      id: 'u_amoeba', name: 'アメーバ', type: 'unit', series: 'proto', origin: 'バイオ・ロジカ',
      hp: 90, passive: 'thorns10',
      art: { kind: 'bio', speciesId: 'amoeba', evoStage: 0, c1: '#8b5cf6', c2: '#3b0764', accent: '#ddd6fe' },
      skills: [{ name: '仮足エンベロープ', cost: 2, dmg: 30, desc: '30ダメージ。自分のHPを10回復し、被ダメ時10反撃。', effect: { healSelf: 10 } }],
      flavor: '仮足を伸ばして自在に変形する万能原生生物。'
    },
    {
      id: 'u_phage', name: 'ファージ', type: 'unit', series: 'proto', origin: 'バイオ・ロジカ',
      hp: 70, passive: null,
      art: { kind: 'bio', speciesId: 'phage', evoStage: 0, c1: '#ec4899', c2: '#831843', accent: '#fbcfe8' },
      skills: [{ name: 'ゲノム注入', cost: 1, dmg: 20, desc: '20ダメージ＋相手を毒状態（毎ターン10ダメ）にする。', effect: { poison: true } }],
      flavor: '多面体カプシド頭部と脚を持つナノ構造体。'
    },
    {
      id: 'u_tardigrade', name: 'クマムシ', type: 'unit', series: 'proto', origin: 'バイオ・ロジカ',
      hp: 110, passive: 'survive1',
      art: { kind: 'bio', speciesId: 'tardigrade', evoStage: 0, c1: '#eab308', c2: '#713f12', accent: '#fef08a' },
      skills: [{ name: 'クリプトビオシス撃', cost: 2, dmg: 40, desc: '40ダメージ。倒されるダメージを1度だけHP10で耐える！', effect: {} }],
      flavor: '宇宙空間でも生き延びる最強の極限環境生物。'
    },

    // ------------------------------------------------------------------
    // 2. 🛡️ バイオ・ロジカ 免疫細胞（基本9種）
    // ------------------------------------------------------------------
    {
      id: 'u_macrophage', name: 'マクロファージ', type: 'unit', series: 'immune', origin: 'バイオ・ロジカ',
      hp: 110, passive: null,
      art: { kind: 'bio', speciesId: 'macrophage', evoStage: 0, c1: '#f97316', c2: '#7c2d12', accent: '#fed7aa' },
      skills: [{ name: '捕食ドレイン', cost: 2, dmg: 40, desc: '40ダメージを与え、自分のHPを20回復する！', effect: { healSelf: 20 } }],
      flavor: '異物を丸ごと飲み込んで消化する超耐久の大食細胞。'
    },
    {
      id: 'u_killer_t', name: 'キラーT細胞', type: 'unit', series: 'immune', origin: 'バイオ・ロジカ',
      hp: 80, passive: null,
      art: { kind: 'bio', speciesId: 'killer_t', evoStage: 0, c1: '#dc2626', c2: '#7f1d1d', accent: '#fecaca' },
      skills: [{ name: 'パーフォリン斬撃', cost: 2, dmg: 50, desc: '超高火力の単体50ダメージを与える！', effect: {} }],
      flavor: '感染細胞を直接撃滅する体内最強の処刑部隊。'
    },
    {
      id: 'u_dendritic', name: '樹状細胞', type: 'unit', series: 'immune', origin: 'バイオ・ロジカ',
      hp: 80, passive: null,
      art: { kind: 'bio', speciesId: 'dendritic', evoStage: 0, c1: '#0284c7', c2: '#082f49', accent: '#bae6fd' },
      skills: [{ name: '抗原提示・分析', cost: 1, dmg: 20, desc: '🧠クイズ！正解で相手前衛の次の攻撃を-30デバフ！', effect: { quiz: { kind: 'debuffAtk', amount: 30 } } }],
      flavor: '無数の突起で敵の弱点を解析して味方に伝える情報官。'
    },
    {
      id: 'u_neutrophil', name: '好中球', type: 'unit', series: 'immune', origin: 'バイオ・ロジカ',
      hp: 70, passive: null,
      art: { kind: 'bio', speciesId: 'neutrophil', evoStage: 0, c1: '#059669', c2: '#022c22', accent: '#a7f3d0' },
      skills: [{ name: 'スピード突撃', cost: 1, dmg: 30, desc: '1ATPで30ダメージを叩き込む電撃アタック！', effect: {} }],
      flavor: '感染現場へ真っ先に急行する白血球の突撃隊長。'
    },
    {
      id: 'u_nk_cell', name: 'NK細胞', type: 'unit', series: 'immune', origin: 'バイオ・ロジカ',
      hp: 80, passive: null,
      art: { kind: 'bio', speciesId: 'nk_cell', evoStage: 0, c1: '#7c3aed', c2: '#2e1065', accent: '#e9d5ff' },
      skills: [{ name: 'シャドウアサルト', cost: 2, dmg: 40, desc: '40ダメージ。50%の確率で会心+20ダメージ！', effect: { crit20: true } }],
      flavor: '独断で怪しい異物を即座に破壊する孤高の暗殺者。'
    },
    {
      id: 'u_b_cell', name: 'B細胞', type: 'unit', series: 'immune', origin: 'バイオ・ロジカ',
      hp: 80, passive: null,
      art: { kind: 'bio', speciesId: 'b_cell', evoStage: 0, c1: '#db2777', c2: '#500724', accent: '#fbcfe8' },
      skills: [{ name: '抗体ガトリング', cost: 2, dmg: 40, desc: '40ダメージ。次のターン相手の攻撃-10。', effect: { debuffEnemyAtk: 10 } }],
      flavor: '特異的抗体をミサイルのように連射する生体砲台。'
    },
    {
      id: 'u_helper_t', name: 'ヘルパーT細胞', type: 'unit', series: 'immune', origin: 'バイオ・ロジカ',
      hp: 80, passive: null,
      art: { kind: 'bio', speciesId: 'helper_t', evoStage: 0, c1: '#0d9488', c2: '#042f2e', accent: '#99f6e4' },
      skills: [{ name: 'サイトカイン支援', cost: 1, dmg: 10, desc: '10ダメージ。味方全員のHPを20回復する！', effect: { healAll: 20 } }],
      flavor: 'サイトカインで仲間全員を癒やし強化する司令塔。'
    },
    {
      id: 'u_memory', name: 'メモリー細胞', type: 'unit', series: 'immune', origin: 'バイオ・ロジカ',
      hp: 90, passive: 'thorns10',
      art: { kind: 'bio', speciesId: 'memory_cell', evoStage: 0, c1: '#4f46e5', c2: '#1e1b4b', accent: '#c7d2fe' },
      skills: [{ name: '記憶カウンター解析', cost: 1, dmg: 20, desc: '🧠クイズ！正解で+30追加ダメージ＆1ドロー！', effect: { quiz: { kind: 'dmgAndDraw', amount: 30 } } }],
      flavor: '敵のデータを数十年記憶して強烈な反撃を放つ。'
    },
    {
      id: 'u_mast_cell', name: 'マスト細胞', type: 'unit', series: 'immune', origin: 'バイオ・ロジカ',
      hp: 80, passive: null,
      art: { kind: 'bio', speciesId: 'mast_cell', evoStage: 0, c1: '#e11d48', c2: '#4c0519', accent: '#fecdd3' },
      skills: [{ name: 'ヒスタミン爆破', cost: 2, dmg: 40, desc: '前衛に40ダメージ＋相手ベンチ全員にも10ダメージ！', effect: { benchDmg: 10 } }],
      flavor: 'ヒスタミン顆粒を満載した範囲爆破トラップ細胞。'
    },

    // ------------------------------------------------------------------
    // 3. ⚡ バイオ・ロジカ 細菌・神経（基本5種）
    // ------------------------------------------------------------------
    {
      id: 'u_cyano', name: 'シアノバクテリア', type: 'unit', series: 'microbe', origin: 'バイオ・ロジカ',
      hp: 70, passive: null,
      art: { kind: 'bio', speciesId: 'cyanobacteria', evoStage: 0, c1: '#06b6d4', c2: '#083344', accent: '#a5f3fc' },
      skills: [{ name: '酸素チャージ', cost: 1, dmg: 10, desc: '🧠クイズ！正解で自分にATP+1＆1ドロー！（不正解でもATP+1）', effect: { gainAtp: 1, quiz: { kind: 'healAllAndDraw', amount: 10 } } }],
      flavor: '太古の地球に酸素をもたらしたATP加速サポーター。'
    },
    {
      id: 'u_ecoli', name: '大腸菌', type: 'unit', series: 'microbe', origin: 'バイオ・ロジカ',
      hp: 80, passive: 'block',
      art: { kind: 'bio', speciesId: 'ecoli', evoStage: 0, c1: '#22c55e', c2: '#052e16', accent: '#bbf7d0' },
      skills: [{ name: 'コロニー増殖', cost: 1, dmg: 20, desc: '20ダメージ。自分のHPを10回復する。ブロック持ち！', effect: { healSelf: 10 } }],
      flavor: '分子生物学の主役。前衛でシールドを堅実に守る。'
    },
    {
      id: 'u_influenza', name: 'インフルエンザ', type: 'unit', series: 'microbe', origin: 'バイオ・ロジカ',
      hp: 70, passive: null,
      art: { kind: 'bio', speciesId: 'influenza', evoStage: 0, c1: '#9333ea', c2: '#3b0764', accent: '#f3e8ff' },
      skills: [{ name: '抗原変異毒霧', cost: 1, dmg: 20, desc: '20ダメージ＋毒状態＋次の相手攻撃-10。', effect: { poison: true, debuffEnemyAtk: 10 } }],
      flavor: '抗原変異を繰り返して免疫網をすり抜けるトリッキー型。'
    },
    {
      id: 'u_neuron', name: 'ニューロン', type: 'unit', series: 'microbe', origin: 'バイオ・ロジカ',
      hp: 70, passive: null,
      art: { kind: 'bio', speciesId: 'neuron', evoStage: 1, c1: '#eab308', c2: '#713f12', accent: '#fef9c3' },
      skills: [
        { name: 'シナプス電撃', cost: 1, dmg: 30, desc: 'ブロックを無視してシールドも狙える30ダメージ！', effect: { pierce: true } },
        { name: '跳躍伝導クイズ', cost: 1, dmg: 20, desc: '🧠クイズ！正解で攻撃+30バフ（計50ダメ）＆ブロック無視！', effect: { pierce: true, quiz: { kind: 'bonusDmg', amount: 30 } } }
      ],
      flavor: '跳躍伝導で電光石火の活動電位を走らせる超神速細胞。'
    },
    {
      id: 'u_natto', name: '納豆菌', type: 'unit', series: 'microbe', origin: 'バイオ・ロジカ',
      hp: 100, passive: 'block',
      art: { kind: 'bio', speciesId: 'natto', evoStage: 0, c1: '#d97706', c2: '#451a03', accent: '#fde68a' },
      skills: [
        { name: 'ねばねばバリア', cost: 1, dmg: 10, desc: '10ダメージ。次のターン相手の攻撃-10。', effect: { debuffEnemyAtk: 10 } },
        { name: '芽胞アタック', cost: 2, dmg: 30, desc: '30ダメージ。自分のHPを20回復！', effect: { healSelf: 20 } }
      ],
      flavor: '100℃の熱にも負けない絶対芽胞の鉄壁要塞。'
    },

    // ------------------------------------------------------------------
    // 4. 👾 バトル・ロジカ 敵キャラ・病原体（全8種）
    // ------------------------------------------------------------------
    {
      id: 'u_slime', name: '雑菌スライム', type: 'unit', series: 'enemy', origin: 'バトル・ロジカ(敵)',
      hp: 70, passive: null,
      art: { kind: 'enemy', enemyId: 'slime', evolved: false, c1: '#ef4444', c2: '#7f1d1d', accent: '#fecaca' },
      skills: [{ name: 'ベトベト体当たり', cost: 1, dmg: 20, desc: '20ダメージ。1枚ドローする先鋒モンスター。', effect: { draw: 1 } }],
      flavor: '群れで押し寄せるバトル・ロジカの基本雑菌。'
    },
    {
      id: 'u_spike_virus', name: 'スパイクウイルス', type: 'unit', series: 'enemy', origin: 'バトル・ロジカ(敵)',
      hp: 70, passive: 'thorns10',
      art: { kind: 'enemy', enemyId: 'virus', evolved: false, c1: '#a855f7', c2: '#3b0764', accent: '#f3e8ff' },
      skills: [{ name: 'スパイク刺突', cost: 1, dmg: 30, desc: '30ダメージ。攻撃されると10ダメージ反撃！', effect: {} }],
      flavor: '鋭いトゲで触れた者を傷つける凶悪ウイルス。'
    },
    {
      id: 'u_fungus', name: 'カビ胞子スライム', type: 'unit', series: 'enemy', origin: 'バトル・ロジカ(敵)',
      hp: 80, passive: null,
      art: { kind: 'enemy', enemyId: 'fungus', evolved: false, c1: '#16a34a', c2: '#052e16', accent: '#bbf7d0' },
      skills: [{ name: '胞子散布', cost: 1, dmg: 20, desc: '20ダメージ＋相手を毒状態にする。', effect: { poison: true } }],
      flavor: 'じわじわ体を蝕む胞子をばら撒く菌類モンスター。'
    },
    {
      id: 'u_coccus', name: '変異球菌タンク', type: 'unit', series: 'enemy', origin: 'バトル・ロジカ(敵)',
      hp: 110, passive: 'block',
      art: { kind: 'enemy', enemyId: 'coccus', evolved: false, c1: '#dc2626', c2: '#450a0a', accent: '#fecaca' },
      skills: [{ name: 'ヘビープレス', cost: 2, dmg: 30, desc: '30ダメージ。ブロック持ちの硬いタンク。', effect: {} }],
      flavor: '分厚い細胞壁で攻撃を受け止める重装球菌。'
    },
    {
      id: 'u_mutant', name: '突然変異体', type: 'unit', series: 'enemy', origin: 'バトル・ロジカ(敵)',
      hp: 80, passive: null,
      art: { kind: 'enemy', enemyId: 'mutant', evolved: false, c1: '#ca8a04', c2: '#422006', accent: '#fef08a' },
      skills: [{ name: 'カオス変異撃', cost: 2, dmg: 30, desc: '30ダメージ＋50%で+30の大ダメージ！', effect: { crit30: true } }],
      flavor: '予測不能な一撃を放つ危険な変異体。'
    },
    {
      id: 'u_mycelium', name: '巨菌糸ベヒモス', type: 'unit', series: 'enemy', origin: 'バトル・ロジカ(敵)',
      hp: 120, passive: 'block',
      art: { kind: 'enemy', enemyId: 'mycelium', evolved: false, c1: '#15803d', c2: '#052e16', accent: '#86efac' },
      skills: [{ name: '菌糸拘束', cost: 2, dmg: 40, desc: '40ダメージ。相手前衛の攻撃を-10。', effect: { debuffEnemyAtk: 10 } }],
      flavor: '圧倒的な巨体でシールドを死守する菌糸の怪物。'
    },
    {
      id: 'u_superbug', name: '耐性スーパーバグ', type: 'unit', series: 'enemy', origin: 'バトル・ロジカ(敵)',
      hp: 100, passive: 'regen10',
      art: { kind: 'enemy', enemyId: 'superbug', evolved: false, c1: '#64748b', c2: '#0f172a', accent: '#cbd5e1' },
      skills: [{ name: '耐性ブレイク', cost: 2, dmg: 30, desc: '🧠クイズ！正解で相手前衛のATP1破壊＆攻撃-20！', effect: { quiz: { kind: 'stripAndDebuff', amount: 20 } } }],
      flavor: '抗生物質を跳ね返す厄介な多剤耐性菌。'
    },
    {
      id: 'u_pandemic_lord', name: 'パンデミック・ロード', type: 'unit', series: 'enemy', origin: 'バトル・ロジカ(ボス)',
      hp: 130, passive: null,
      art: { kind: 'enemy', enemyId: 'boss', evolved: false, c1: '#475569', c2: '#090d16', accent: '#f43f5e' },
      skills: [{ name: '終末パンデミック', cost: 3, dmg: 60, desc: '60ダメージ＋毒＋相手ベンチ全員に10ダメージ！', effect: { poison: true, benchDmg: 10 } }],
      flavor: '病原体軍団を統べるバトル・ロジカ最恐のボス。'
    },

    // ==================================================================
    // ⚡ 進化カード（全24種：バイオ全20種族の第5進化＋バトル敵ボス進化4種！）
    // ==================================================================
    {
      id: 'e_ciliate', name: 'エクストリームシリア', type: 'evo', series: 'proto', origin: 'バイオ第5形態', evolvesFrom: 'u_ciliate',
      hp: 120, passive: null,
      art: { kind: 'bio', speciesId: 'ciliate', evoStage: 4, c1: '#0ea5e9', c2: '#082f49', accent: '#e0f2fe' },
      skills: [{ name: '神速ボルテックス', cost: 2, dmg: 50, desc: '50ダメージ。山札から2枚ドロー！', effect: { draw: 2 } }],
      flavor: 'ゾウリムシの極限完全体「神速皇」。'
    },
    {
      id: 'e_diatom', name: 'ダイヤシリカ', type: 'evo', series: 'proto', origin: 'バイオ第5形態', evolvesFrom: 'u_diatom',
      hp: 150, passive: 'block',
      art: { kind: 'bio', speciesId: 'diatom', evoStage: 4, c1: '#f59e0b', c2: '#451a03', accent: '#fef08a' },
      skills: [{ name: 'プリズム要塞砲', cost: 2, dmg: 50, desc: '50ダメージ＋相手ベンチ全員に10ダメージ！', effect: { benchDmg: 10 } }],
      flavor: 'ケイソウの極限完全体「絶対要塞」。'
    },
    {
      id: 'e_euglena', name: 'ヘリオクロロフィル', type: 'evo', series: 'proto', origin: 'バイオ第5形態', evolvesFrom: 'u_euglena',
      hp: 130, passive: 'regen10',
      art: { kind: 'bio', speciesId: 'euglena', evoStage: 4, c1: '#10b981', c2: '#022c22', accent: '#fef08a' },
      skills: [{ name: '太陽神フレア', cost: 2, dmg: 50, desc: '50ダメージ＋味方全員のHP20回復！', effect: { healAll: 20 } }],
      flavor: 'ミドリムシの極限完全体「太陽神」。'
    },
    {
      id: 'e_amoeba', name: 'ウロボロスゾル', type: 'evo', series: 'proto', origin: 'バイオ第5形態', evolvesFrom: 'u_amoeba',
      hp: 140, passive: 'thorns10',
      art: { kind: 'bio', speciesId: 'amoeba', evoStage: 4, c1: '#8b5cf6', c2: '#2e1065', accent: '#f5d0fe' },
      skills: [{ name: '万象起源ドレイン', cost: 2, dmg: 50, desc: '50ダメージ＋自分のHP30回復！被ダメ10反撃。', effect: { healSelf: 30 } }],
      flavor: 'アメーバの極限完全体「万象起源」。'
    },
    {
      id: 'e_phage', name: 'ラグナロクファージ', type: 'evo', series: 'proto', origin: 'バイオ第5形態', evolvesFrom: 'u_phage',
      hp: 120, passive: null,
      art: { kind: 'bio', speciesId: 'phage', evoStage: 4, c1: '#ec4899', c2: '#500724', accent: '#fbcfe8' },
      skills: [{ name: '終焉インフェクション', cost: 2, dmg: 60, desc: '60ダメージ＋毒＋ブロック無視！', effect: { poison: true, pierce: true } }],
      flavor: 'ファージの極限完全体「終焉機神」。'
    },
    {
      id: 'e_tardigrade', name: 'エターナルクマムシ', type: 'evo', series: 'proto', origin: 'バイオ第5形態', evolvesFrom: 'u_tardigrade',
      hp: 150, passive: 'survive1',
      art: { kind: 'bio', speciesId: 'tardigrade', evoStage: 4, c1: '#eab308', c2: '#422006', accent: '#ffffff' },
      skills: [{ name: '時空超越プレッシャー', cost: 3, dmg: 70, desc: '70ダメージ！HP10で1度耐える究極の不死身。', effect: {} }],
      flavor: 'クマムシの極限完全体「時空超越神」。'
    },
    {
      id: 'e_macrophage', name: 'メガロファージ', type: 'evo', series: 'immune', origin: 'バイオ第5形態', evolvesFrom: 'u_macrophage',
      hp: 150, passive: null,
      art: { kind: 'bio', speciesId: 'macrophage', evoStage: 4, c1: '#f97316', c2: '#431407', accent: '#fed7aa' },
      skills: [{ name: '深淵貪食', cost: 3, dmg: 70, desc: '70ダメージを与え、自分のHPを30回復！', effect: { healSelf: 30 } }],
      flavor: 'マクロファージの極限完全体「深淵貪食神」。'
    },
    {
      id: 'e_killer_t', name: 'ラグナロクT', type: 'evo', series: 'immune', origin: 'バイオ第5形態', evolvesFrom: 'u_killer_t',
      hp: 130, passive: null,
      art: { kind: 'bio', speciesId: 'killer_t', evoStage: 4, c1: '#dc2626', c2: '#450a0a', accent: '#fde047' },
      skills: [{ name: '殲滅裁定ブレイド', cost: 3, dmg: 80, desc: '圧倒的単体80ダメージ！！', effect: {} }],
      flavor: 'キラーT細胞の極限完全体「殲滅裁定神」。'
    },
    {
      id: 'e_dendritic', name: 'ユグドラ樹状神', type: 'evo', series: 'immune', origin: 'バイオ第5形態', evolvesFrom: 'u_dendritic',
      hp: 130, passive: null,
      art: { kind: 'bio', speciesId: 'dendritic', evoStage: 4, c1: '#0284c7', c2: '#082f49', accent: '#fde047' },
      skills: [{ name: '全知観測ジャッジ', cost: 2, dmg: 50, desc: '🧠クイズ！正解で+30追加ダメージ＆相手攻撃-30！', effect: { quiz: { kind: 'debuffAndDmg', amount: 30 } } }],
      flavor: '樹状細胞の極限完全体「全知観測神」。'
    },
    {
      id: 'e_neutrophil', name: 'メテオニュートロ', type: 'evo', series: 'immune', origin: 'バイオ第5形態', evolvesFrom: 'u_neutrophil',
      hp: 120, passive: null,
      art: { kind: 'bio', speciesId: 'neutrophil', evoStage: 4, c1: '#059669', c2: '#022c22', accent: '#fef08a' },
      skills: [{ name: '光速神風ストライク', cost: 2, dmg: 60, desc: '60ダメージ！ブロックも無視する流星突撃。', effect: { pierce: true } }],
      flavor: '好中球の極限完全体「光速神風」。'
    },
    {
      id: 'e_nk_cell', name: 'シャドウナチュラル', type: 'evo', series: 'immune', origin: 'バイオ第5形態', evolvesFrom: 'u_nk_cell',
      hp: 120, passive: null,
      art: { kind: 'bio', speciesId: 'nk_cell', evoStage: 4, c1: '#7c3aed', c2: '#1e1b4b', accent: '#f472b6' },
      skills: [{ name: '死神影皇の断罪', cost: 2, dmg: 50, desc: '50ダメージ＋50%で会心+30ダメージ！', effect: { crit30: true } }],
      flavor: 'NK細胞の極限完全体「死神影皇」。'
    },
    {
      id: 'e_b_cell', name: 'セラフィムB', type: 'evo', series: 'immune', origin: 'バイオ第5形態', evolvesFrom: 'u_b_cell',
      hp: 130, passive: null,
      art: { kind: 'bio', speciesId: 'b_cell', evoStage: 4, c1: '#db2777', c2: '#500724', accent: '#fef08a' },
      skills: [{ name: '無限抗体レクイエム', cost: 2, dmg: 50, desc: '50ダメージ＋相手攻撃-20＆ベンチ全員10ダメ！', effect: { debuffEnemyAtk: 20, benchDmg: 10 } }],
      flavor: 'B細胞の極限完全体「無限抗体神」。'
    },
    {
      id: 'e_helper_t', name: 'エンペラーヘルパー', type: 'evo', series: 'immune', origin: 'バイオ第5形態', evolvesFrom: 'u_helper_t',
      hp: 130, passive: 'regen10',
      art: { kind: 'bio', speciesId: 'helper_t', evoStage: 4, c1: '#0d9488', c2: '#042f2e', accent: '#fef08a' },
      skills: [{ name: '救済の聖光', cost: 2, dmg: 40, desc: '40ダメージ＋味方全員HP30回復＋自分にATP+1！', effect: { healAll: 30, gainAtp: 1 } }],
      flavor: 'ヘルパーT細胞の極限完全体「救済聖母」。'
    },
    {
      id: 'e_memory', name: 'クロノスメモリー', type: 'evo', series: 'immune', origin: 'バイオ第5形態', evolvesFrom: 'u_memory',
      hp: 140, passive: 'thorns10',
      art: { kind: 'bio', speciesId: 'memory_cell', evoStage: 4, c1: '#4f46e5', c2: '#1e1b4b', accent: '#fde047' },
      skills: [{ name: '時空記憶オーバーロード', cost: 2, dmg: 50, desc: '🧠クイズ！正解で自分にATP+1＆+30追加ダメ！', effect: { quiz: { kind: 'atpAndDmg', amount: 30 } } }],
      flavor: 'メモリー細胞の極限完全体「時空記憶神」。'
    },
    {
      id: 'e_mast_cell', name: 'スーパーノヴァマスト', type: 'evo', series: 'immune', origin: 'バイオ第5形態', evolvesFrom: 'u_mast_cell',
      hp: 130, passive: null,
      art: { kind: 'bio', speciesId: 'mast_cell', evoStage: 4, c1: '#e11d48', c2: '#4c0519', accent: '#fef08a' },
      skills: [{ name: '終末炎熱ノヴァ', cost: 3, dmg: 60, desc: '前衛60ダメージ＋相手ベンチ全員20ダメージ！', effect: { benchDmg: 20 } }],
      flavor: 'マスト細胞の極限完全体「終末炎熱神」。'
    },
    {
      id: 'e_cyano', name: 'ガイアシアノバクテリア', type: 'evo', series: 'microbe', origin: 'バイオ第5形態', evolvesFrom: 'u_cyano',
      hp: 130, passive: 'regen10',
      art: { kind: 'bio', speciesId: 'cyanobacteria', evoStage: 4, c1: '#06b6d4', c2: '#083344', accent: '#fef08a' },
      skills: [{ name: '創世オキシゲン', cost: 2, dmg: 40, desc: '40ダメージ＋自分にATP+1＋味方全員HP20回復！', effect: { gainAtp: 1, healAll: 20 } }],
      flavor: 'シアノバクテリアの極限完全体「創世始祖」。'
    },
    {
      id: 'e_ecoli', name: 'オメガコリクローナー', type: 'evo', series: 'microbe', origin: 'バイオ第5形態', evolvesFrom: 'u_ecoli',
      hp: 130, passive: 'block',
      art: { kind: 'bio', speciesId: 'ecoli', evoStage: 4, c1: '#22c55e', c2: '#022c22', accent: '#6ee7b7' },
      skills: [{ name: '超増殖バリア', cost: 2, dmg: 40, desc: '40ダメージ。自分のHPを30回復！ブロック持ち。', effect: { healSelf: 30 } }],
      flavor: '大腸菌の極限完全体「超増殖神」。'
    },
    {
      id: 'e_influenza', name: 'インフェルノフルー', type: 'evo', series: 'microbe', origin: 'バイオ第5形態', evolvesFrom: 'u_influenza',
      hp: 120, passive: null,
      art: { kind: 'bio', speciesId: 'influenza', evoStage: 4, c1: '#9333ea', c2: '#2e1065', accent: '#f472b6' },
      skills: [{ name: '終焉災厄ストーム', cost: 2, dmg: 50, desc: '50ダメージ＋毒＋相手前衛のATP1破壊！', effect: { poison: true, stripAtp: 1 } }],
      flavor: 'インフルエンザの極限完全体「終焉災厄」。'
    },
    {
      id: 'e_neuron', name: 'インフィニティシナプス', type: 'evo', series: 'microbe', origin: 'バイオ第5形態', evolvesFrom: 'u_neuron',
      hp: 120, passive: null,
      art: { kind: 'bio', speciesId: 'neuron', evoStage: 4, c1: '#eab308', c2: '#422006', accent: '#ffffff' },
      skills: [{ name: '神速電網ライトニング', cost: 2, dmg: 60, desc: 'ブロック無視の60ダメージ＋1枚ドロー！', effect: { pierce: true, draw: 1 } }],
      flavor: 'ニューロンの極限完全体「神速電網」。'
    },
    {
      id: 'e_natto', name: 'エターナルナットウ', type: 'evo', series: 'microbe', origin: 'バイオ第5形態', evolvesFrom: 'u_natto',
      hp: 150, passive: 'block',
      art: { kind: 'bio', speciesId: 'natto', evoStage: 4, c1: '#d97706', c2: '#451a03', accent: '#fde047' },
      skills: [{ name: '金剛不壊インパクト', cost: 2, dmg: 50, desc: '50ダメージ＋次の相手攻撃-20！', effect: { debuffEnemyAtk: 20 } }],
      flavor: '納豆菌の極限完全体「金剛不壊神」。'
    },
    // バトル敵ボス覚醒進化（4種）
    {
      id: 'e_slime', name: 'キング雑菌スライム', type: 'evo', series: 'enemy', origin: 'バトル敵・覚醒', evolvesFrom: 'u_slime',
      hp: 120, passive: null,
      art: { kind: 'enemy', enemyId: 'slime', evolved: true, c1: '#ef4444', c2: '#450a0a', accent: '#fde047' },
      skills: [{ name: 'キングスプラッシュ', cost: 2, dmg: 50, desc: '50ダメージ＋2枚ドロー！', effect: { draw: 2 } }],
      flavor: '無数の雑菌スライムが合体した王冠スライム。'
    },
    {
      id: 'e_spike_virus', name: 'オメガ・スパイクウイルス', type: 'evo', series: 'enemy', origin: 'バトル敵・覚醒', evolvesFrom: 'u_spike_virus',
      hp: 120, passive: 'thorns10',
      art: { kind: 'enemy', enemyId: 'virus', evolved: true, c1: '#a855f7', c2: '#2e1065', accent: '#facc15' },
      skills: [{ name: 'スパイクバースト', cost: 2, dmg: 60, desc: '60ダメージ＋毒付与！被ダメ10反撃。', effect: { poison: true } }],
      flavor: '超高密度のスパイクを纏った覚醒ウイルス。'
    },
    {
      id: 'e_coccus', name: '要塞スーパーコッカス', type: 'evo', series: 'enemy', origin: 'バトル敵・覚醒', evolvesFrom: 'u_coccus',
      hp: 150, passive: 'block',
      art: { kind: 'enemy', enemyId: 'coccus', evolved: true, c1: '#dc2626', c2: '#450a0a', accent: '#fde047' },
      skills: [{ name: 'メガプレス要塞', cost: 2, dmg: 50, desc: '50ダメージ＋自分のHP20回復！ブロック持ち。', effect: { healSelf: 20 } }],
      flavor: '極限まで硬化した変異球菌の最終要塞。'
    },
    {
      id: 'e_pandemic_lord', name: '終末パンデミック・ロード', type: 'evo', series: 'enemy', origin: 'バトル敵・最終覚醒', evolvesFrom: 'u_pandemic_lord',
      hp: 160, passive: null,
      art: { kind: 'enemy', enemyId: 'boss', evolved: true, c1: '#be123c', c2: '#090d16', accent: '#fde047' },
      skills: [{ name: 'アポカリプス・ロード', cost: 3, dmg: 80, desc: '80ダメージ＋毒＋相手ベンチ全員20ダメージ！', effect: { poison: true, benchDmg: 20 } }],
      flavor: 'すべての病原体を統べる終末の覇王。'
    },

    // ==================================================================
    // 📜 ヒスト・ロジカ 全24偉人ユニット（既存肖像イラスト付き！）
    // ==================================================================
    {
      id: 'u_nobunaga', name: '織田信長', type: 'unit', series: 'hist', origin: 'ヒスト・日本史',
      hp: 90, passive: null,
      art: { kind: 'photo', imgSrc: 'https://bio-labo.github.io/histo-logica/images/nobunaga.jpg', shape: 'crown', c1: '#ef4444', c2: '#7f1d1d', accent: '#fde047', icon: '🔥' },
      skills: [{ name: '三段撃ち', cost: 2, dmg: 50, desc: '50ダメージの猛攻！進化で第六天魔王へ！', effect: {} }],
      flavor: '常識を打ち破る戦国の風雲児。'
    },
    {
      id: 'u_hideyoshi', name: '豊臣秀吉', type: 'unit', series: 'hist', origin: 'ヒスト・日本史',
      hp: 80, passive: null,
      art: { kind: 'photo', imgSrc: 'https://bio-labo.github.io/histo-logica/images/hideyoshi.jpg', shape: 'crown', c1: '#f59e0b', c2: '#78350f', accent: '#fef08a', icon: '🐵' },
      skills: [{ name: '墨俣一夜城', cost: 1, dmg: 20, desc: '20ダメージ。1枚ドローし、50%で自分にATP+1！', effect: { draw: 1, chanceAtp: true } }],
      flavor: '驚異の出世スピードで盤面を制する知将。'
    },
    {
      id: 'u_ryoma', name: '坂本龍馬', type: 'unit', series: 'hist', origin: 'ヒスト・日本史',
      hp: 80, passive: null,
      art: { kind: 'photo', imgSrc: 'https://bio-labo.github.io/histo-logica/images/ryoma.jpg', shape: 'wave', c1: '#0ea5e9', c2: '#0c4a6e', accent: '#bae6fd', icon: '🌊' },
      skills: [{ name: '船中八策', cost: 1, dmg: 30, desc: 'ブロック無視でシールドも狙える30ダメージ！', effect: { pierce: true } }],
      flavor: '時代の壁を軽やかに飛び越える幕末の英雄。'
    },
    {
      id: 'u_caesar', name: 'カエサル', type: 'unit', series: 'hist', origin: 'ヒスト・世界史',
      hp: 100, passive: null,
      art: { kind: 'photo', imgSrc: 'https://bio-labo.github.io/histo-logica/images/caesar.jpg', shape: 'crown', c1: '#eab308', c2: '#713f12', accent: '#fef9c3', icon: '🏛️' },
      skills: [{ name: '賽は投げられた', cost: 2, dmg: 40, desc: '40ダメージ。50%で会心+20ダメージ！', effect: { crit20: true } }],
      flavor: 'ローマを導いたカリスマ軍人・政治家。'
    },
    {
      id: 'u_genghis', name: 'チンギス・ハン', type: 'unit', series: 'hist', origin: 'ヒスト・世界史',
      hp: 90, passive: null,
      art: { kind: 'photo', imgSrc: 'https://bio-labo.github.io/histo-logica/images/genghis.jpg', shape: 'blade', c1: '#f97316', c2: '#7c2d12', accent: '#fed7aa', icon: '🐎' },
      skills: [{ name: '草原騎馬突撃', cost: 2, dmg: 40, desc: '40ダメージ。相手ベンチ全員に10ダメージ！', effect: { benchDmg: 10 } }],
      flavor: 'ユーラシア大陸を駆け抜けた大帝国の始祖。'
    },
    {
      id: 'u_napoleon', name: 'ナポレオン', type: 'unit', series: 'hist', origin: 'ヒスト・世界史',
      hp: 90, passive: null,
      art: { kind: 'photo', imgSrc: 'https://bio-labo.github.io/histo-logica/images/napoleon.jpg', shape: 'crown', c1: '#3b82f6', c2: '#1e3a8a', accent: '#fde047', icon: '🎖️' },
      skills: [{ name: '砲兵一斉掃射', cost: 2, dmg: 50, desc: '50ダメージの電撃砲撃！', effect: {} }],
      flavor: '余の辞書に不可能の文字はない。'
    },
    {
      id: 'u_tadataka', name: '伊能忠敬', type: 'unit', series: 'hist', origin: 'ヒスト・地理',
      hp: 100, passive: 'block',
      art: { kind: 'photo', imgSrc: 'https://bio-labo.github.io/histo-logica/images/tadataka.jpg', shape: 'compass', c1: '#14b8a6', c2: '#115e59', accent: '#99f6e4', icon: '🧭' },
      skills: [{ name: '精密測量', cost: 1, dmg: 20, desc: '20ダメージ。山札から1枚ドロー！ブロック持ち。', effect: { draw: 1 } }],
      flavor: '日本中を歩き抜いた不屈の足腰で前線を守る。'
    },
    {
      id: 'u_columbus', name: 'コロンブス', type: 'unit', series: 'hist', origin: 'ヒスト・地理',
      hp: 80, passive: null,
      art: { kind: 'photo', imgSrc: 'https://bio-labo.github.io/histo-logica/images/columbus.jpg', shape: 'wave', c1: '#0284c7', c2: '#082f49', accent: '#7dd3fc', icon: '⛵' },
      skills: [{ name: '新航路開拓', cost: 1, dmg: 20, desc: '20ダメージ。山札から1枚ドロー！', effect: { draw: 1 } }],
      flavor: '大西洋を越えて新世界へ到達した航海者。'
    },
    {
      id: 'u_magellan', name: 'マゼラン', type: 'unit', series: 'hist', origin: 'ヒスト・地理',
      hp: 90, passive: null,
      art: { kind: 'photo', imgSrc: 'https://bio-labo.github.io/histo-logica/images/magellan.jpg', shape: 'compass', c1: '#06b6d4', c2: '#164e63', accent: '#a5f3fc', icon: '🌍' },
      skills: [{ name: '世界一周の航跡', cost: 2, dmg: 30, desc: '30ダメージ。ブロック無視でシールドも狙える！', effect: { pierce: true } }],
      flavor: '地球が丸いことを証明した大航海時代の先駆者。'
    },
    {
      id: 'u_socrates', name: 'ソクラテス', type: 'unit', series: 'hist', origin: 'ヒスト・公民',
      hp: 80, passive: null,
      art: { kind: 'photo', imgSrc: 'https://bio-labo.github.io/histo-logica/images/socrates.jpg', shape: 'halo', c1: '#94a3b8', c2: '#334155', accent: '#f8fafc', icon: '🏛️' },
      skills: [{ name: '無知の知・問答', cost: 1, dmg: 20, desc: '🧠クイズ！正解で+30追加ダメージ（計50ダメ）！', effect: { quiz: { kind: 'bonusDmg', amount: 30 } } }],
      flavor: '問いかけによって真理と勝利を導く哲学者。'
    },
    {
      id: 'u_smith', name: 'アダム・スミス', type: 'unit', series: 'hist', origin: 'ヒスト・公民',
      hp: 80, passive: null,
      art: { kind: 'photo', imgSrc: 'https://bio-labo.github.io/histo-logica/images/smith.jpg', shape: 'compass', c1: '#f59e0b', c2: '#78350f', accent: '#fde68a', icon: '⚖️' },
      skills: [{ name: '見えざる手', cost: 1, dmg: 20, desc: '20ダメージ。自分にATPを1個追加する！', effect: { gainAtp: 1 } }],
      flavor: '経済の法則でATP循環を最適化する。'
    },
    {
      id: 'u_rousseau', name: 'ルソー', type: 'unit', series: 'hist', origin: 'ヒスト・公民',
      hp: 80, passive: null,
      art: { kind: 'photo', imgSrc: 'https://bio-labo.github.io/histo-logica/images/rousseau.jpg', shape: 'book', c1: '#10b981', c2: '#064e3b', accent: '#a7f3d0', icon: '📜' },
      skills: [{ name: '社会契約論', cost: 1, dmg: 10, desc: '10ダメージ。味方全員のHPを20回復する！', effect: { healAll: 20 } }],
      flavor: '自由と平等を説き、仲間を団結させる思想家。'
    },
    {
      id: 'u_soseki', name: '夏目漱石', type: 'unit', series: 'hist', origin: 'ヒスト・現代文',
      hp: 80, passive: null,
      art: { kind: 'photo', imgSrc: 'https://bio-labo.github.io/histo-logica/images/soseki.jpg', shape: 'book', c1: '#78716c', c2: '#292524', accent: '#fef3c7', icon: '🐱' },
      skills: [{ name: '吾輩の一筆', cost: 1, dmg: 20, desc: '20ダメージ。次のターン相手の攻撃を-20。', effect: { debuffEnemyAtk: 20 } }],
      flavor: '鋭い筆致で相手の心を揺さぶる文豪。'
    },
    {
      id: 'u_dazai', name: '太宰治', type: 'unit', series: 'hist', origin: 'ヒスト・現代文',
      hp: 70, passive: null,
      art: { kind: 'photo', imgSrc: 'https://bio-labo.github.io/histo-logica/images/dazai.jpg', shape: 'book', c1: '#6366f1', c2: '#1e1b4b', accent: '#c7d2fe', icon: '✒️' },
      skills: [{ name: '斜陽のメロス走', cost: 1, dmg: 40, desc: '40ダメージ！ただし自分も10ダメージ受ける。', effect: { recoil10: true } }],
      flavor: '破滅的な情熱で高火力を放つ近代文学の旗手。'
    },
    {
      id: 'u_akutagawa', name: '芥川龍之介', type: 'unit', series: 'hist', origin: 'ヒスト・現代文',
      hp: 80, passive: null,
      art: { kind: 'photo', imgSrc: 'https://bio-labo.github.io/histo-logica/images/akutagawa.jpg', shape: 'book', c1: '#8b5cf6', c2: '#3b0764', accent: '#ddd6fe', icon: '🕸️' },
      skills: [{ name: '蜘蛛の糸', cost: 1, dmg: 20, desc: '20ダメージ＋相手前衛のATPを1個破壊！', effect: { stripAtp: 1 } }],
      flavor: '緻密な構成力で相手のエネルギーを断ち切る。'
    },
    {
      id: 'u_murasaki', name: '紫式部', type: 'unit', series: 'hist', origin: 'ヒスト・古文',
      hp: 80, passive: null,
      art: { kind: 'photo', imgSrc: 'https://bio-labo.github.io/histo-logica/images/murasaki.jpg', shape: 'book', c1: '#c084fc', c2: '#6b21a8', accent: '#f3e8ff', icon: '🌸' },
      skills: [{ name: '源氏絵巻', cost: 1, dmg: 20, desc: '20ダメージ。味方全員HP10回復＋1枚ドロー！', effect: { healAll: 10, draw: 1 } }],
      flavor: '雅な物語で味方を癒やし手札を整える。'
    },
    {
      id: 'u_seishonagon', name: '清少納言', type: 'unit', series: 'hist', origin: 'ヒスト・古文',
      hp: 70, passive: null,
      art: { kind: 'photo', imgSrc: 'https://bio-labo.github.io/histo-logica/images/seishonagon.jpg', shape: 'book', c1: '#f472b6', c2: '#831843', accent: '#fce7f3', icon: '🎋' },
      skills: [{ name: 'をかし連撃', cost: 1, dmg: 30, desc: '1ATPで30ダメージを叩き込む先制アタッカー！', effect: {} }],
      flavor: '春はあけぼの、カードは先手必勝。'
    },
    {
      id: 'u_michizane', name: '菅原道真', type: 'unit', series: 'hist', origin: 'ヒスト・古文',
      hp: 90, passive: null,
      art: { kind: 'photo', imgSrc: 'https://bio-labo.github.io/histo-logica/images/michizane.jpg', shape: 'star', c1: '#818cf8', c2: '#312e81', accent: '#fde047', icon: '⚡' },
      skills: [{ name: '学問の雷', cost: 2, dmg: 30, desc: '🧠クイズ！正解で相手攻撃-20＆+20追加ダメ！', effect: { quiz: { kind: 'debuffAndDmg', amount: 20 } } }],
      flavor: '学問の神。進化で天満大自在天神へ！'
    },
    {
      id: 'u_koshi', name: '孔子', type: 'unit', series: 'hist', origin: 'ヒスト・漢文',
      hp: 100, passive: 'block',
      art: { kind: 'photo', imgSrc: 'https://bio-labo.github.io/histo-logica/images/koshi.jpg', shape: 'halo', c1: '#d97706', c2: '#78350f', accent: '#fef3c7', icon: '📜' },
      skills: [{ name: '仁の教え', cost: 1, dmg: 20, desc: '20ダメージ。味方全員のHP10回復。ブロック持ち！', effect: { healAll: 10 } }],
      flavor: '礼と仁で盤面の秩序を守る大思想家。'
    },
    {
      id: 'u_rihaku', name: '李白', type: 'unit', series: 'hist', origin: 'ヒスト・漢文',
      hp: 80, passive: null,
      art: { kind: 'photo', imgSrc: 'https://bio-labo.github.io/histo-logica/images/rihaku.jpg', shape: 'wave', c1: '#38bdf8', c2: '#0c4a6e', accent: '#fef08a', icon: '🍶' },
      skills: [{ name: '月下独酌・詩仙撃', cost: 2, dmg: 40, desc: '40ダメージ。自分のHPを10回復する。', effect: { healSelf: 10 } }],
      flavor: '豪放磊落な詩情をそのまま力に変える詩仙。'
    },
    {
      id: 'u_shokatsuryo', name: '諸葛亮', type: 'unit', series: 'hist', origin: 'ヒスト・漢文',
      hp: 80, passive: null,
      art: { kind: 'photo', imgSrc: 'https://bio-labo.github.io/histo-logica/images/shokatsuryo.jpg', shape: 'wave', c1: '#34d399', c2: '#065f46', accent: '#d1fae5', icon: '🪶' },
      skills: [{ name: '八陣の計', cost: 2, dmg: 30, desc: '🧠クイズ！正解で自分にATP+1＆1ドロー！', effect: { quiz: { kind: 'atpAndDraw', amount: 1 } } }],
      flavor: '羽扇ひと振りで戦局を覆す天才軍師。'
    },
    {
      id: 'u_shirakawa', name: '白川静', type: 'unit', series: 'hist', origin: 'ヒスト・漢字',
      hp: 90, passive: 'regen10',
      art: { kind: 'photo', imgSrc: 'https://bio-labo.github.io/histo-logica/images/shirakawa.jpg', shape: 'book', c1: '#0d9488', c2: '#042f2e', accent: '#99f6e4', icon: '📖' },
      skills: [{ name: '字統の探求', cost: 1, dmg: 20, desc: '20ダメージ。1枚ドロー＆ターン終了時HP10回復。', effect: { draw: 1 } }],
      flavor: '甲骨文字から漢字の真理を解き明かした碩学。'
    },
    {
      id: 'u_souketsu', name: '倉頡', type: 'unit', series: 'hist', origin: 'ヒスト・漢字',
      hp: 80, passive: null,
      art: { kind: 'photo', imgSrc: 'https://bio-labo.github.io/histo-logica/images/souketsu.jpg', shape: 'star', c1: '#f59e0b', c2: '#451a03', accent: '#fef08a', icon: '🖌️' },
      skills: [{ name: '造字の奇跡', cost: 2, dmg: 40, desc: '40ダメージ。50%で会心+20ダメージ！', effect: { crit20: true } }],
      flavor: '四つの目を持ち、文字を創造した伝説の聖人。'
    },
    {
      id: 'u_oracle_bone', name: '甲骨の欠片', type: 'unit', series: 'hist', origin: 'ヒスト・漢字',
      hp: 80, passive: null,
      art: { kind: 'photo', imgSrc: 'https://bio-labo.github.io/histo-logica/images/bokuryu.jpg', shape: 'crystal', c1: '#fcd34d', c2: '#78350f', accent: '#fef9c3', icon: '🐉' },
      skills: [{ name: '古代文字の予兆', cost: 1, dmg: 20, desc: '20ダメージ。進化で『万象の文字神 墨龍』へ！', effect: { draw: 1 } }],
      flavor: '文字の源流を宿す神秘の欠片。'
    },

    // ==================================================================
    // ⚡ ヒスト進化カード（全5種）
    // ==================================================================
    {
      id: 'e_nobunaga', name: '第六天魔王 信長', type: 'evo', series: 'hist', origin: 'ヒスト最終進化', evolvesFrom: 'u_nobunaga',
      hp: 140, passive: null,
      art: { kind: 'photo', imgSrc: 'https://bio-labo.github.io/histo-logica/images/nobunaga.jpg', shape: 'crown', c1: '#dc2626', c2: '#2e0202', accent: '#facc15', icon: '👹' },
      skills: [{ name: '魔王の業火', cost: 3, dmg: 70, desc: '70ダメージ＋相手ベンチ全員10ダメ＋ブロック無視！', effect: { benchDmg: 10, pierce: true } }],
      flavor: '戦国の覇王が極限進化。すべてを焼き払う。'
    },
    {
      id: 'e_hideyoshi', name: '天下人 豊臣秀吉', type: 'evo', series: 'hist', origin: 'ヒスト最終進化', evolvesFrom: 'u_hideyoshi',
      hp: 130, passive: null,
      art: { kind: 'photo', imgSrc: 'https://bio-labo.github.io/histo-logica/images/hideyoshi.jpg', shape: 'crown', c1: '#eab308', c2: '#422006', accent: '#fef08a', icon: '🏯' },
      skills: [{ name: '黄金の茶室', cost: 2, dmg: 50, desc: '50ダメージ＋2枚ドロー＋自分にATP+1！', effect: { draw: 2, gainAtp: 1 } }],
      flavor: '天下を統べた黄金の栄華。'
    },
    {
      id: 'e_genghis', name: '蒼き狼 チンギス・ハン', type: 'evo', series: 'hist', origin: 'ヒスト最終進化', evolvesFrom: 'u_genghis',
      hp: 140, passive: null,
      art: { kind: 'photo', imgSrc: 'https://bio-labo.github.io/histo-logica/images/genghis.jpg', shape: 'blade', c1: '#ea580c', c2: '#431407', accent: '#fde047', icon: '🐺' },
      skills: [{ name: '大帝国蹂躙', cost: 2, dmg: 60, desc: '60ダメージ＋相手前衛のATPを1個破壊！', effect: { stripAtp: 1 } }],
      flavor: '世界最大帝国を築いた蒼き狼の咆哮。'
    },
    {
      id: 'e_michizane', name: '天満大自在天神', type: 'evo', series: 'hist', origin: 'ヒスト最終進化', evolvesFrom: 'u_michizane',
      hp: 130, passive: null,
      art: { kind: 'photo', imgSrc: 'https://bio-labo.github.io/histo-logica/images/michizane.jpg', shape: 'star', c1: '#6366f1', c2: '#1e1b4b', accent: '#fde047', icon: '⛈️' },
      skills: [{ name: '天神の雷霆', cost: 2, dmg: 50, desc: '🧠クイズ！正解で+30追加ダメージ＆相手攻撃-30！', effect: { quiz: { kind: 'debuffAndDmg', amount: 30 } } }],
      flavor: '雷神へと昇華した学問の守護神。'
    },
    {
      id: 'e_bokuryu', name: '万象の文字神 墨龍', type: 'evo', series: 'hist', origin: 'ヒスト最終進化', evolvesFrom: 'u_oracle_bone',
      hp: 150, passive: null,
      art: { kind: 'photo', imgSrc: 'https://bio-labo.github.io/histo-logica/images/bokuryu.jpg', shape: 'crest', c1: '#fbbf24', c2: '#0f172a', accent: '#38bdf8', icon: '🐲' },
      skills: [{ name: '天地書道・龍閃', cost: 3, dmg: 70, desc: '70ダメージ＋山札から2枚ドロー！', effect: { draw: 2 } }],
      flavor: '漢字の真理を体現する至高の龍神。'
    },

    // ==================================================================
    // 🪄 スペルカード（全16種・ロジカ全シリーズから参戦！一部⚡カウンター！）
    // ==================================================================
    {
      id: 's_flame', name: '炎色反応バースト', type: 'spell', series: 'support', origin: 'ラボ・ロジカ',
      counter: false, art: { kind: 'symbol', shape: 'burst', c1: '#f97316', c2: '#7c2d12', accent: '#38bdf8', icon: '🧪' },
      desc: '相手の前衛に30ダメージを与える！',
      spellEffect: { enemyDmg: 30 }
    },
    {
      id: 's_neutralize', name: '中和反応シールド', type: 'spell', series: 'support', origin: 'ラボ・ロジカ',
      counter: true, art: { kind: 'symbol', shape: 'halo', c1: '#38bdf8', c2: '#0c4a6e', accent: '#a7f3d0', icon: '⚗️' },
      desc: '⚡カウンター対応！自分の前衛HPを40回復し毒・デバフを解除！',
      spellEffect: { healFront: 40, cleanse: true }
    },
    {
      id: 's_atp_synth', name: 'ATP大量合成', type: 'spell', series: 'support', origin: 'ラボ・ロジカ',
      counter: false, art: { kind: 'symbol', shape: 'star', c1: '#facc15', c2: '#713f12', accent: '#fef9c3', icon: '⚡' },
      desc: '自分の前衛にATPを1個追加する！',
      spellEffect: { addAtpFront: 1 }
    },
    {
      id: 's_microscope', name: '顕微鏡スキャン', type: 'spell', series: 'support', origin: 'ラボ・ロジカ',
      counter: false, art: { kind: 'symbol', shape: 'compass', c1: '#22d3ee', c2: '#164e63', accent: '#cffafe', icon: '🔬' },
      desc: '山札からカードを2枚ドローする！',
      spellEffect: { draw: 2 }
    },
    {
      id: 's_bias', name: '認知バイアスの罠', type: 'spell', series: 'support', origin: 'アカデミ・ロジカ',
      counter: true, art: { kind: 'symbol', shape: 'wave', c1: '#ec4899', c2: '#500724', accent: '#fbcfe8', icon: '🎓' },
      desc: '⚡カウンター対応！相手前衛の次の攻撃ダメージを-30する！',
      spellEffect: { debuffEnemyAtk: 30 }
    },
    {
      id: 's_halo', name: 'ハロー効果', type: 'spell', series: 'support', origin: 'アカデミ・ロジカ',
      counter: false, art: { kind: 'symbol', shape: 'halo', c1: '#fbbf24', c2: '#78350f', accent: '#fef08a', icon: '✨' },
      desc: 'このターン、自分の前衛の攻撃ダメージを+30する！',
      spellEffect: { buffFrontAtk: 30 }
    },
    {
      id: 's_lecture', name: '教授の特別講義', type: 'spell', series: 'support', origin: 'アカデミ・ロジカ',
      counter: false, art: { kind: 'symbol', shape: 'book', c1: '#3b82f6', c2: '#1e3a8a', accent: '#fde047', icon: '📚' },
      desc: '🧠クイズ！正解で2枚ドロー＋前衛にATP+1！（不正解でも1ドロー）',
      spellEffect: { quizSpell: 'lecture' }
    },
    {
      id: 's_first_aid', name: '応急処置キット', type: 'spell', series: 'support', origin: 'ライフ・ロジカ',
      counter: true, art: { kind: 'symbol', shape: 'shield', c1: '#10b981', c2: '#064e3b', accent: '#ffffff', icon: '🩹' },
      desc: '⚡カウンター対応！自分の場の味方全員のHPを30回復する！',
      spellEffect: { healAll: 30 }
    },
    {
      id: 's_stockpile', name: '防災ローリングストック', type: 'spell', series: 'support', origin: 'ライフ・ロジカ',
      counter: false, art: { kind: 'symbol', shape: 'capsule', c1: '#14b8a6', c2: '#134e4a', accent: '#fef08a', icon: '🎒' },
      desc: '山札からユニットまたは進化カードを優先して2枚引く！',
      spellEffect: { searchUnits: 2 }
    },
    {
      id: 's_lifehack', name: '節約ライフハック', type: 'spell', series: 'support', origin: 'ライフ・ロジカ',
      counter: false, art: { kind: 'symbol', shape: 'star', c1: '#84cc16', c2: '#365314', accent: '#fef9c3', icon: '💡' },
      desc: 'このターン交代（逃げる）のATP消費が0になり、前衛HP+20回復！',
      spellEffect: { freeRetreat: true, healFront: 20 }
    },
    {
      id: 's_evidence', name: '決定的証拠の提示', type: 'spell', series: 'support', origin: 'ミステリー・ロジカ',
      counter: false, art: { kind: 'symbol', shape: 'shield', c1: '#6366f1', c2: '#1e1b4b', accent: '#a5b4fc', icon: '🗂️' },
      desc: '相手前衛に20ダメージを与え、次の攻撃ダメージを-20する！',
      spellEffect: { enemyDmg: 20, debuffEnemyAtk: 20 }
    },
    {
      id: 's_alibi', name: 'アリバイ崩し', type: 'spell', series: 'support', origin: 'ミステリー・ロジカ',
      counter: true, art: { kind: 'symbol', shape: 'blade', c1: '#818cf8', c2: '#312e81', accent: '#f43f5e', icon: '🔍' },
      desc: '⚡カウンター対応！相手前衛のATPを1個破壊し10ダメージ！',
      spellEffect: { stripAtp: 1, enemyDmg: 10 }
    },
    {
      id: 's_all_in', name: 'オールイン・ダイス', type: 'spell', series: 'support', origin: 'カジノ・ロジカ',
      counter: false, art: { kind: 'symbol', shape: 'burst', c1: '#eab308', c2: '#713f12', accent: '#ef4444', icon: '🎲' },
      desc: 'サイコロ勝負！4〜6が出たら相手前衛に50ダメージ！（1〜3は10ダメ）',
      spellEffect: { diceStrike: true }
    },
    {
      id: 's_royal_draw', name: 'ロイヤル・ドロー', type: 'spell', series: 'support', origin: 'カジノ・ロジカ',
      counter: true, art: { kind: 'symbol', shape: 'crown', c1: '#f472b6', c2: '#831843', accent: '#fde047', icon: '🃏' },
      desc: '⚡カウンター対応！カードを2枚引き、50%でさらに1枚追加ドロー！',
      spellEffect: { draw: 2, bonusDrawChance: 0.5 }
    },
    {
      id: 's_logic_shift', name: 'ロジック・シフト', type: 'spell', series: 'support', origin: 'パズル・ロジカ',
      counter: true, art: { kind: 'symbol', shape: 'cyber', c1: '#38bdf8', c2: '#1e293b', accent: '#a855f7', icon: '🧩' },
      desc: '⚡カウンター対応！相手の前衛とベンチを強制交代させる！（ブロック突破に最適）',
      spellEffect: { forceSwitch: true }
    },
    {
      id: 's_crossword', name: 'クロスワード・リンク', type: 'spell', series: 'support', origin: 'パズル・ロジカ',
      counter: false, art: { kind: 'symbol', shape: 'cyber', c1: '#a855f7', c2: '#3b0764', accent: '#38bdf8', icon: '🔠' },
      desc: '手札をすべて山札に戻してシャッフルし、4枚引き直す！',
      spellEffect: { mulligan4: true }
    },

    // ==================================================================
    // 🔧 装備カード（5種：ユニットに装着して永続強化・詳細画面で確認可能！）
    // ==================================================================
    {
      id: 'eq_pip', name: '翻訳小窓PiP', type: 'equip', series: 'support', origin: 'ミステリー・ロジカ',
      art: { kind: 'symbol', shape: 'cyber', c1: '#6366f1', c2: '#1e1b4b', accent: '#38bdf8', icon: '🌐' },
      desc: '装備キャラの攻撃+10 ＆ 毎ターン終了時HP10回復！',
      equipEffect: { atkBonus: 10, regen10: true }
    },
    {
      id: 'eq_beaker', name: '精密ビーカー＆試験管', type: 'equip', series: 'support', origin: 'ラボ・ロジカ',
      art: { kind: 'symbol', shape: 'capsule', c1: '#06b6d4', c2: '#164e63', accent: '#fef08a', icon: '🧪' },
      desc: '装備キャラの攻撃ダメージを常時+20する！',
      equipEffect: { atkBonus: 20 }
    },
    {
      id: 'eq_petri_armor', name: '防護シャーレ装甲', type: 'equip', series: 'support', origin: 'バイオ・ロジカ',
      art: { kind: 'symbol', shape: 'shield', c1: '#10b981', c2: '#064e3b', accent: '#a7f3d0', icon: '🛡️' },
      desc: '装備キャラの最大HP+30 ＆「🛡️ブロック」能力を付与！',
      equipEffect: { hpBonus: 30, grantBlock: true }
    },
    {
      id: 'eq_locker_code', name: 'ロッカーの最適化コード', type: 'equip', series: 'support', origin: 'クリエイト・ロジカ',
      art: { kind: 'locker', c1: '#38bdf8', c2: '#0f172a', accent: '#34d399' },
      desc: '装備キャラの技の必要ATPを-1する（最低1）！',
      equipEffect: { costReduce: 1 }
    },
    {
      id: 'eq_gold_chip', name: 'カジノの金のチップ', type: 'equip', series: 'support', origin: 'カジノ・ロジカ',
      art: { kind: 'symbol', shape: 'crown', c1: '#facc15', c2: '#713f12', accent: '#ffffff', icon: '🪙' },
      desc: '装備キャラの攻撃+10 ＆ シールドを壊すたび1枚ドロー！',
      equipEffect: { atkBonus: 10, drawOnBreak: true }
    },

    // ==================================================================
    // 🏟️ フィールドカード（5種：場全体に継続効果）
    // ==================================================================
    {
      id: 'f_petri', name: '無菌シャーレ空間', type: 'field', series: 'support', origin: 'バイオ・ロジカ',
      art: { kind: 'symbol', shape: 'orb', c1: '#10b981', c2: '#022c22', accent: '#6ee7b7', icon: '🧫' },
      desc: '場にある間、「🛡️免疫細胞」ユニットの攻撃+10＆最大HP+20！',
      fieldEffect: { series: 'immune', atk: 10, hp: 20 }
    },
    {
      id: 'f_lab', name: 'バーチャル理科室', type: 'field', series: 'support', origin: 'ラボ・ロジカ',
      art: { kind: 'symbol', shape: 'compass', c1: '#0ea5e9', c2: '#082f49', accent: '#bae6fd', icon: '🏫' },
      desc: '場にある間、お互いのターン開始時に前衛のHPを10回復する！',
      fieldEffect: { turnHealFront: 10 }
    },
    {
      id: 'f_proto_sea', name: '太古の原始海洋', type: 'field', series: 'support', origin: 'バイオ・ロジカ',
      art: { kind: 'symbol', shape: 'wave', c1: '#0284c7', c2: '#082f49', accent: '#7dd3fc', icon: '🌊' },
      desc: '場にある間、「🦠原生・極限生物」ユニットの攻撃ダメージ+20！',
      fieldEffect: { series: 'proto', atk: 20, hp: 0 }
    },
    {
      id: 'f_pandemic_zone', name: 'パンデミック汚染区域', type: 'field', series: 'support', origin: 'バトル・ロジカ',
      art: { kind: 'symbol', shape: 'spike', c1: '#dc2626', c2: '#450a0a', accent: '#fca5a5', icon: '☣️' },
      desc: '場にある間、「👾病原体・敵軍」の攻撃+10＆最大HP+20！',
      fieldEffect: { series: 'enemy', atk: 10, hp: 20 }
    },
    {
      id: 'f_casino_vip', name: 'ネオンカジノVIPルーム', type: 'field', series: 'support', origin: 'カジノ・ロジカ',
      art: { kind: 'symbol', shape: 'crown', c1: '#ec4899', c2: '#500724', accent: '#facc15', icon: '🎰' },
      desc: 'ターン開始時、50%の確率で自分の前衛にボーナスATP+1！',
      fieldEffect: { chanceBonusAtp: 0.5 }
    },
    {
      id: 'f_history', name: '歴史の大回廊', type: 'field', series: 'support', origin: 'ヒスト・ロジカ',
      art: { kind: 'symbol', shape: 'crest', c1: '#f59e0b', c2: '#451a03', accent: '#fde68a', icon: '🏛️' },
      desc: '場にある間、「📜ヒスト・偉人」ユニットの攻撃ダメージ+20！',
      fieldEffect: { series: 'hist', atk: 20, hp: 0 }
    },

    // ==================================================================
    // 👑 リーダーカード（全8種：既存作品の本物ビジュアル＆キャラ別条件覚醒！）
    // ==================================================================
    {
      id: 'l_locker', name: '相棒AI ロッカーくん', type: 'leader', series: 'support', origin: 'クリエイト・ロジカ',
      persist: true,
      condType: 'spellsUsed', condTarget: 2,
      condText: 'スペル・装備・フィールドを累計2枚使う',
      skillName: 'クリエイト・オーバークロック',
      desc: '【永続・残る】覚醒中、ターン開始時に1枚追加ドロー ＆ 味方全員の攻撃+10！',
      art: { kind: 'locker', c1: '#06b6d4', c2: '#172554', accent: '#67e8f9' }
    },
    {
      id: 'l_helper', name: '免疫司令官 ヘルパーT', type: 'leader', series: 'immune', origin: 'バイオ・ロジカ',
      persist: true,
      condType: 'boardCount', condTarget: 3,
      condText: '自分の場にユニットが3体以上並ぶ',
      skillName: '免疫オーバードライブ',
      desc: '【永続・残る】味方全員の最大HP+30 ＆ 毎ターン終了時に味方全員HP10回復！',
      art: { kind: 'bio', speciesId: 'helper_t', evoStage: 4, c1: '#0d9488', c2: '#042f2e', accent: '#fef08a' }
    },
    {
      id: 'l_pandemic', name: 'パンデミック・エンペラー', type: 'leader', series: 'enemy', origin: 'バトル・ロジカ(敵)',
      persist: true,
      condType: 'myUnitsLost', condTarget: 1,
      condText: '自分のユニットが1体以上倒される',
      skillName: 'パンデミック領域',
      desc: '【永続・残る】毎ターン終了時、相手前衛に10の固定毒ダメージを与え続ける！',
      art: { kind: 'enemy', enemyId: 'boss', evolved: true, c1: '#be123c', c2: '#2e0210', accent: '#fb7185' }
    },
    {
      id: 'l_nobunaga', name: '覇王 織田信長', type: 'leader', series: 'support', origin: 'ヒスト・ロジカ',
      persist: false,
      condType: 'attacksMade', condTarget: 3,
      condText: '自分のユニットが累計3回攻撃する',
      skillName: '天下布武・一斉射撃',
      desc: '【使い切り・消える】相手前衛に30ダメージを与え、さらに相手のシールドを1枚強制ブレイク！',
      art: { kind: 'photo', imgSrc: 'https://bio-labo.github.io/histo-logica/images/nobunaga.jpg', shape: 'crown', c1: '#ef4444', c2: '#450a0a', accent: '#facc15', icon: '🔥' }
    },
    {
      id: 'l_nova', name: '名探偵AI NOVA', type: 'leader', series: 'support', origin: 'ミステリー・ロジカ',
      persist: false,
      condType: 'koCount', condTarget: 1,
      condText: '相手ユニットを1体撃破する（または自分のシールド2枚以下）',
      skillName: '完全論破チェックメイト',
      desc: '【使い切り・消える】相手前衛に40ダメージ＋ATP1破壊＋次の相手攻撃-20！',
      art: { kind: 'symbol', shape: 'cyber', c1: '#6366f1', c2: '#0f172a', accent: '#38bdf8', icon: '🔍' }
    },
    {
      id: 'l_logica', name: 'パーティ代表 ロジカ', type: 'leader', series: 'support', origin: 'パーティ・ロジカ',
      persist: false,
      condType: 'shieldsLeftMax', condTarget: 2,
      condText: '自分のシールドが2枚以下になる（ピンチ逆転！）',
      skillName: '大逆転パーティータイム',
      desc: '【使い切り・消える】3枚ドロー＋前衛にATP+2付与＋このターン攻撃力+30！',
      art: { kind: 'symbol', shape: 'star', c1: '#a855f7', c2: '#3b0764', accent: '#facc15', icon: '🎉' }
    },
    {
      id: 'l_casino', name: 'カジノ・マスター', type: 'leader', series: 'support', origin: 'カジノ・ロジカ',
      persist: true,
      condType: 'turnMin', condTarget: 4,
      condText: '4ターン目以降になる',
      skillName: 'ハイローラーの加護',
      desc: '【永続・残る】毎ターン開始時、50%で前衛にATP+1、50%で相手前衛に20ダメージ！',
      art: { kind: 'symbol', shape: 'crown', c1: '#facc15', c2: '#422006', accent: '#f43f5e', icon: '🎩' }
    },
    {
      id: 'l_professor', name: 'アカデミ名誉教授', type: 'leader', series: 'support', origin: 'アカデミ・ロジカ',
      persist: false,
      condType: 'totalAtp', condTarget: 3,
      condText: '自分の場の合計ATPが3個以上になる',
      skillName: '真理の特別講義',
      desc: '【使い切り・消える】🧠クイズに挑戦！正解で相手前衛に50ダメージ＆味方全員HP30回復！',
      art: { kind: 'symbol', shape: 'book', c1: '#2563eb', c2: '#172554', accent: '#fde047', icon: '🎓' }
    }
  ];

  const CARD_MAP = {};
  CARDS.forEach(c => { CARD_MAP[c.id] = c; });

  // ============================================================================
  // 🧠 クイズ問題プール（40問）
  // ============================================================================
  const QUIZZES = [
    { cat: '🧬生物', q: '体内のエネルギー通貨と呼ばれ、呼吸などで作られる物質は？', choices: ['ATP', 'DNA', 'RNA', 'HCl'], ans: 0 },
    { cat: '🧬生物', q: '異物を丸ごと食べて分解する「大食細胞」とも呼ばれる免疫細胞は？', choices: ['赤血球', 'マクロファージ', '血小板', '筋細胞'], ans: 1 },
    { cat: '🧬生物', q: '抗体を大量に作って体液性免疫の主役となるリンパ球は？', choices: ['B細胞', '好中球', 'ニューロン', '赤血球'], ans: 0 },
    { cat: '🧬生物', q: '植物のように光合成ができ、動物のように動くこともできる微生物は？', choices: ['大腸菌', 'ミドリムシ', '納豆菌', 'ゾウリムシ'], ans: 1 },
    { cat: '🧬生物', q: '乾燥すると乾眠（クリプトビオシス）して宇宙でも生き延びる生物は？', choices: ['アメーバ', 'クマムシ', 'ケイソウ', 'ミジンコ'], ans: 1 },
    { cat: '🧬生物', q: '細菌に感染して増殖するウイルスのことを何という？', choices: ['バクテリオファージ', 'プラナリア', 'シアノバクテリア', 'ミトコンドリア'], ans: 0 },
    { cat: '🧬生物', q: '太古の地球で光合成を始め、大気中に酸素を増やした細菌は？', choices: ['大腸菌', '納豆菌', 'シアノバクテリア', '乳酸菌'], ans: 2 },
    { cat: '🧬生物', q: '神経系を構成し、電気信号（活動電位）を伝える細胞は？', choices: ['ニューロン', 'マスト細胞', '血小板', '骨細胞'], ans: 0 },
    { cat: '🧪化学', q: 'ナトリウム（Na）の炎色反応は何色？', choices: ['青緑色', '黄色', '赤紫色', '深紅色'], ans: 1 },
    { cat: '🧪化学', q: '銅（Cu）の炎色反応は何色？', choices: ['黄色', '青緑色', '赤色', '紫白色'], ans: 1 },
    { cat: '🧪化学', q: '酸と塩基が反応して水と塩（えん）ができる反応を何という？', choices: ['中和反応', '光合成', '電気分解', '昇華'], ans: 0 },
    { cat: '🧪化学', q: 'pHが7より小さい水溶液の性質はどれ？', choices: ['酸性', '中性', '塩基性（アルカリ性）', '無極性'], ans: 0 },
    { cat: '🧪化学', q: '二酸化炭素を通すと白く濁る水溶液はどれ？', choices: ['食塩水', '石灰水', '砂糖水', 'エタノール'], ans: 1 },
    { cat: '🧪物理', q: 'オームの法則で、電圧Vを求める正しい式は？', choices: ['V = R × I', 'V = R ÷ I', 'V = I ÷ R', 'V = R + I'], ans: 0 },
    { cat: '🧪物理', q: '光の速さは1秒間に地球を約何周する？', choices: ['約1周', '約3周', '約7周半', '約30周'], ans: 2 },
    { cat: '📜日本史', q: '1575年、織田・徳川連合軍が鉄砲隊で武田軍を破った戦いは？', choices: ['桶狭間の戦い', '長篠の戦い', '関ヶ原の戦い', '姉川の戦い'], ans: 1 },
    { cat: '📜日本史', q: '実測によって精密な日本地図を作成した江戸時代の人物は？', choices: ['伊能忠敬', '杉田玄白', '平賀源内', '葛飾北斎'], ans: 0 },
    { cat: '📜日本史', q: '『枕草子』を書いた平安時代の女流作家は？', choices: ['紫式部', '清少納言', '和泉式部', '小野小町'], ans: 1 },
    { cat: '📜日本史', q: '学問の神様として太宰府天満宮などに祀られている平安時代の人物は？', choices: ['藤原道長', '菅原道真', '平清盛', '源頼朝'], ans: 1 },
    { cat: '📜日本史', q: '薩長同盟の仲介や船中八策で知られる土佐藩出身の幕末志士は？', choices: ['坂本龍馬', '西郷隆盛', '勝海舟', '高杉晋作'], ans: 0 },
    { cat: '📜世界史', q: '「賽（さい）は投げられた」の名言で知られる古代ローマの人物は？', choices: ['カエサル', 'ナポレオン', 'ソクラテス', 'コロンブス'], ans: 0 },
    { cat: '📜世界史', q: 'モンゴル帝国を建国した人物は？', choices: ['チンギス・ハン', 'フビライ・ハン', '始皇帝', '諸葛亮'], ans: 0 },
    { cat: '📜世界史', q: '「無知の知」を説き、問答法を用いた古代ギリシャの哲学者は？', choices: ['アダム・スミス', 'ソクラテス', 'ルソー', 'デカルト'], ans: 1 },
    { cat: '📜世界史', q: '『国富論』を著し、「見えざる手」を唱えた経済学の父は？', choices: ['ケインズ', 'マルクス', 'アダム・スミス', 'ロック'], ans: 2 },
    { cat: '📜国語', q: '『吾輩は猫である』『坊っちゃん』『こころ』の作者は？', choices: ['太宰治', '芥川龍之介', '夏目漱石', '森鷗外'], ans: 2 },
    { cat: '📜国語', q: '『論語』に言行がまとめられている古代中国の思想家は？', choices: ['孔子', '老子', '李白', '孫子'], ans: 0 },
    { cat: '🔍英語', q: 'ミステリーでよく出る英単語「alibi」の意味は？', choices: ['証拠', '現場不在証明（アリバイ）', '目撃者', '動機'], ans: 1 },
    { cat: '🔍英語', q: '英単語「evidence」の意味として正しいものは？', choices: ['犯人', '尋問', '証拠', '逃走'], ans: 2 },
    { cat: '🔍英語', q: '英単語「suspect」を名詞として使ったときの意味は？', choices: ['容疑者', '探偵', '警察官', '弁護士'], ans: 0 },
    { cat: '🔍英語', q: '英単語「witness」の意味はどれ？', choices: ['被害者', '目撃者', '共犯者', '裁判官'], ans: 1 },
    { cat: '🔍英語', q: '英単語「contradiction」の意味は？', choices: ['協力', '矛盾', '結論', '友情'], ans: 1 },
    { cat: '🎓心理', q: '目立つ1つの良い特徴につられて、全体も良いと錯覚する心理効果は？', choices: ['ハロー効果', 'プラセボ効果', 'ツァイガルニク効果', 'バンドワゴン効果'], ans: 0 },
    { cat: '🎓心理', q: '他人から親切にされると「お返しをしなければ」と感じる心理は？', choices: ['返報性の原理', '確証バイアス', '正常性バイアス', '吊り橋効果'], ans: 0 },
    { cat: '🎓心理', q: '自分の考えに都合のいい情報ばかりを集めてしまう心理傾向は？', choices: ['確証バイアス', 'メラビアンの法則', 'カクテルパーティー効果', '単純接触効果'], ans: 0 },
    { cat: '🎓心理', q: '途中までやって中断した事の方が、終わった事より記憶に残りやすい現象は？', choices: ['ツァイガルニク効果', 'ピグマリオン効果', 'ハロー効果', 'サンクコスト効果'], ans: 0 },
    { cat: '💡生活', q: '非常食を普段から食べ、減った分を買い足して備える防災方法は？', choices: ['ローリングストック', 'タイムセール', 'リユース', 'クラウドファンディング'], ans: 0 },
    { cat: '💡生活', q: '天ぷら油などの油火災が起きた時、絶対にやってはいけない行為は？', choices: ['水をかける', '消火器を使う', '濡らしたシーツで覆う', '火元を消す'], ans: 0 },
    { cat: '💡生活', q: '食品の「消費期限」と「賞味期限」、安全に食べられる期限を示すのは？', choices: ['消費期限', '賞味期限', '出荷期限', '販売期限'], ans: 0 },
    { cat: '🤖情報', q: 'コンピュータ内部で情報を扱う最小単位（0か1）を何という？', choices: ['ビット（bit）', 'ヘルツ（Hz）', 'ピクセル（px）', 'ボルト（V）'], ans: 0 },
    { cat: '🤖情報', q: '1バイト（Byte）は何ビットで構成されている？', choices: ['4ビット', '8ビット', '16ビット', '32ビット'], ans: 1 }
  ];

  // ============================================================================
  // ⚔️ AIライバル（全6ステージ：すべてバイオ＆バトル敵ユニットのみの30枚デッキ）
  // ============================================================================
  const AI_STAGES = [
    {
      id: 'stage_1', rank: '初級', title: '入門バトル：ロッカーくん', icon: '🤖',
      desc: 'まずは基本ルールを体感！バイオ基本細胞とバランス装備の入門デッキ。',
      rewardWin: 220, rewardLose: 80, aiLevel: 1, cardRarity: 'N',
      leaderId: 'l_locker',
      deck: [
        'u_ecoli','u_ecoli','u_ciliate','u_ciliate','u_neutrophil','u_neutrophil',
        'u_euglena','u_euglena','u_amoeba','u_amoeba',
        'u_slime','u_slime','u_fungus','u_fungus','u_cyano','u_cyano',
        'u_dendritic','u_helper_t','e_ecoli','e_ciliate',
        's_flame','s_flame','s_neutralize','s_microscope','s_microscope',
        's_first_aid','s_halo','eq_beaker','eq_pip','f_lab'
      ]
    },
    {
      id: 'stage_2', rank: '中級', title: '免疫防衛戦：ヘルパー司令官', icon: '🛡️',
      desc: '免疫結束コンボでHP超アップ！第5進化＆ブロック壁の鉄壁防衛軍！',
      rewardWin: 320, rewardLose: 110, aiLevel: 2, cardRarity: 'R',
      leaderId: 'l_helper',
      deck: [
        'u_natto','u_natto','u_macrophage','u_macrophage','u_killer_t','u_killer_t',
        'u_b_cell','u_b_cell','u_helper_t','u_helper_t','u_neutrophil','u_neutrophil',
        'u_dendritic','u_memory','u_mast_cell','u_nk_cell',
        'e_macrophage','e_killer_t','e_b_cell','e_helper_t','e_natto',
        's_atp_synth','s_atp_synth','s_neutralize','s_first_aid','s_stockpile',
        'eq_petri_armor','eq_petri_armor','f_petri','f_petri'
      ]
    },
    {
      id: 'stage_3', rank: '中級', title: '戦国と英傑：覇王 織田信長', icon: '📜',
      desc: 'ヒスト偉人24名が集結！歴史の連帯コンボ＆第六天魔王・墨龍が立ちはだかる！',
      rewardWin: 380, rewardLose: 130, aiLevel: 2, cardRarity: 'SR',
      leaderId: 'l_nobunaga',
      deck: [
        'u_nobunaga','u_nobunaga','u_hideyoshi','u_hideyoshi','u_ryoma','u_ryoma',
        'u_caesar','u_genghis','u_genghis','u_napoleon','u_tadataka','u_tadataka',
        'u_socrates','u_michizane','u_michizane','u_koshi','u_shokatsuryo','u_oracle_bone','u_oracle_bone',
        'e_nobunaga','e_hideyoshi','e_genghis','e_michizane','e_bokuryu',
        's_halo','s_flame','s_first_aid','eq_beaker','f_history','f_history'
      ]
    },
    {
      id: 'stage_4', rank: '上級', title: '電撃＆知略戦：AI NOVA', icon: '⚡',
      desc: '細菌・神経コンボ＋クイズスキル＆ATP破壊カウンターの知能戦！',
      rewardWin: 480, rewardLose: 160, aiLevel: 3, cardRarity: 'UR',
      leaderId: 'l_nova',
      deck: [
        'u_ecoli','u_ecoli','u_natto','u_natto','u_neuron','u_neuron',
        'u_cyano','u_cyano','u_influenza','u_influenza','u_dendritic','u_dendritic',
        'u_memory','u_memory','u_superbug','u_superbug',
        'e_natto','e_neuron','e_influenza','e_dendritic','e_memory',
        's_evidence','s_alibi','s_alibi','s_bias','s_logic_shift',
        'eq_pip','eq_locker_code','f_lab','f_lab'
      ]
    },
    {
      id: 'stage_5', rank: '上級', title: 'パンデミック襲来：病原体軍団', icon: '👾',
      desc: 'バトル・ロジカの敵8種フル総動員！猛毒とボス覚醒が襲いかかる！',
      rewardWin: 550, rewardLose: 180, aiLevel: 3, cardRarity: 'UR',
      leaderId: 'l_pandemic',
      deck: [
        'u_slime','u_slime','u_spike_virus','u_spike_virus','u_fungus','u_fungus',
        'u_coccus','u_coccus','u_mutant','u_mutant','u_mycelium','u_mycelium',
        'u_superbug','u_superbug','u_pandemic_lord','u_pandemic_lord',
        'e_slime','e_spike_virus','e_coccus','e_pandemic_lord','e_pandemic_lord',
        's_all_in','s_royal_draw','s_alibi','s_logic_shift','s_atp_synth',
        'eq_beaker','eq_petri_armor','f_pandemic_zone','f_pandemic_zone'
      ]
    },
    {
      id: 'stage_6', rank: '超級', title: '最終決戦：極限進化マスター', icon: '👑',
      desc: 'バイオ最強第5形態＆終末パンデミック・ロードが集うLR頂上決戦！',
      rewardWin: 750, rewardLose: 240, aiLevel: 3, cardRarity: 'LR',
      leaderId: 'l_casino',
      deck: [
        'u_natto','u_natto','u_killer_t','u_killer_t','u_tardigrade','u_tardigrade',
        'u_macrophage','u_macrophage','u_neuron','u_neuron','u_pandemic_lord','u_pandemic_lord',
        'u_coccus','u_cyano','u_helper_t','u_nk_cell',
        'e_natto','e_killer_t','e_tardigrade','e_macrophage','e_neuron','e_pandemic_lord',
        's_alibi','s_bias','s_neutralize','s_atp_synth','eq_locker_code','eq_petri_armor','eq_gold_chip','f_casino_vip'
      ]
    }
  ];

  // 初期スターターデッキ（30枚：バイオ＋バトル敵＋ヒスト偉人＋サポート）
  const STARTER_LEADER = 'l_locker';
  const STARTER_DECK = [
    'u_ecoli', 'u_ecoli', 'u_natto', 'u_killer_t', 'u_killer_t', 'u_helper_t', 'u_macrophage',
    'u_ciliate', 'u_neuron', 'u_neuron', 'u_cyano', 'u_tardigrade',
    'u_slime', 'u_spike_virus', 'u_coccus', 'u_pandemic_lord',
    'u_nobunaga', 'u_nobunaga', 'u_ryoma', 'u_tadataka', 'u_shokatsuryo', 'u_oracle_bone',
    'e_ecoli', 'e_killer_t', 'e_nobunaga', 'e_bokuryu',
    's_flame', 's_neutralize', 's_atp_synth', 'eq_beaker'
  ];

  // 初期所持エクストラ（リーダー4種＋魔法/装備/フィールド）
  const STARTER_OWNED_EXTRA = [
    'l_locker', 'l_helper', 'l_pandemic', 'l_nobunaga',
    's_microscope', 's_halo', 's_alibi', 's_logic_shift', 's_lecture', 'f_petri', 'f_lab', 'f_history', 'eq_pip', 'eq_locker_code'
  ];

  window.CARD_LOGICA_DATA = {
    RARITIES,
    RARITY_META,
    SERIES_META,
    WEAKNESS_MAP,
    TYPE_META,
    BIO_SPECIES,
    BATTLE_ENEMIES,
    CARDS,
    CARD_MAP,
    QUIZZES,
    AI_STAGES,
    STARTER_LEADER,
    STARTER_DECK,
    STARTER_OWNED_EXTRA
  };
})();
