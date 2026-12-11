// ============================================================================
// 🎨 カード・ロジカ (CARD LOGICA) - 既存作品本物アート移植 × N〜LR 5段階演出エンジン
//   ・バイオ・ロジカ公式 drawMicrobe() 完全移植
//   ・バトル・ロジカ公式 drawUnitSprite() + drawCuteEyes() 完全移植
//   ・クリエイト・ロジカ公式 ロッカーくん描画 移植
//   ・ヒスト・ロジカ既存画像 (images/*.jpg) レイヤー合成対応
// ============================================================================
(function () {
  'use strict';

  if (typeof CanvasRenderingContext2D !== 'undefined' && !CanvasRenderingContext2D.prototype.roundRect) {
    CanvasRenderingContext2D.prototype.roundRect = function (x, y, w, h, r) {
      const rad = typeof r === 'number' ? r : (Array.isArray(r) ? r[0] : 0);
      const rr = Math.min(rad, Math.abs(w) / 2, Math.abs(h) / 2);
      this.moveTo(x + rr, y);
      this.arcTo(x + w, y, x + w, y + h, rr);
      this.arcTo(x + w, y + h, x, y + h, rr);
      this.arcTo(x, y + h, x, y, rr);
      this.arcTo(x, y, x + w, y, rr);
      this.closePath();
      return this;
    };
  }

  const artCache = new Map();

  function hashSeed(str) {
    let h = 2166136261 >>> 0;
    for (let i = 0; i < str.length; i++) {
      h ^= str.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return h >>> 0;
  }

  function createRng(seed) {
    let s = seed >>> 0;
    return function () {
      s = (s + 0x6D2B79F5) >>> 0;
      let t = Math.imul(s ^ (s >>> 15), 1 | s);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function drawStar(ctx, cx, cy, spikes, outerR, innerR) {
    let rot = (Math.PI / 2) * 3;
    const step = Math.PI / spikes;
    ctx.beginPath();
    ctx.moveTo(cx, cy - outerR);
    for (let i = 0; i < spikes; i++) {
      ctx.lineTo(cx + Math.cos(rot) * outerR, cy + Math.sin(rot) * outerR);
      rot += step;
      ctx.lineTo(cx + Math.cos(rot) * innerR, cy + Math.sin(rot) * innerR);
      rot += step;
    }
    ctx.closePath();
  }

  function drawMagicCircle(ctx, cx, cy, r, color, alpha, complex) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.strokeStyle = color;
    ctx.globalAlpha = alpha;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.stroke();

    ctx.beginPath();
    ctx.setLineDash([8, 6]);
    ctx.arc(0, 0, r * 0.84, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);

    const sides = complex ? 8 : 6;
    ctx.beginPath();
    for (let i = 0; i <= sides; i++) {
      const a = (i * Math.PI * 2) / sides - Math.PI / 2;
      const px = Math.cos(a) * r * 0.84;
      const py = Math.sin(a) * r * 0.84;
      if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.stroke();

    if (complex) {
      ctx.beginPath();
      for (let i = 0; i < 6; i++) {
        const a1 = (i * Math.PI * 2) / 6;
        const a2 = ((i + 2) * Math.PI * 2) / 6;
        ctx.moveTo(Math.cos(a1) * r * 0.96, Math.sin(a1) * r * 0.96);
        ctx.lineTo(Math.cos(a2) * r * 0.96, Math.sin(a2) * r * 0.96);
      }
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawWings(ctx, cx, cy, scale, color1, color2, isLR) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(scale, scale);
    [-1, 1].forEach(dir => {
      ctx.save();
      ctx.scale(dir, 1);
      const grad = ctx.createLinearGradient(0, -40, 110, 40);
      grad.addColorStop(0, color1);
      grad.addColorStop(0.6, color2);
      grad.addColorStop(1, isLR ? '#fef08a' : 'rgba(255,255,255,0.2)');
      ctx.fillStyle = grad;
      ctx.globalAlpha = isLR ? 0.85 : 0.62;
      for (let i = 0; i < 3; i++) {
        ctx.beginPath();
        ctx.moveTo(16, -10 + i * 14);
        ctx.quadraticCurveTo(70 - i * 8, -60 + i * 22, 112 - i * 16, -24 + i * 30);
        ctx.quadraticCurveTo(60 - i * 6, 4 + i * 20, 16, 14 + i * 12);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = isLR ? '#fef9c3' : '#ffffff';
        ctx.lineWidth = 1.5;
        ctx.stroke();
      }
      ctx.restore();
    });
    ctx.restore();
  }

  // ============================================================================
  // 🧬 バイオ・ロジカ公式 drawMicrobe() 完全移植
  // ============================================================================
  function drawBioMicrobe(ctx, x, y, r, sp, evoStage, rarityRank, tick) {
    const stg = evoStage || 0;
    const fakeRarity = rarityRank === 4 ? 'MR' : (rarityRank === 3 ? 'XR' : 'N');
    const isMutant = rarityRank >= 2;
    ctx.save();
    ctx.translate(x, y);

    // 0. MR（LR相当）：宇宙黒×七色プリズムの極光オーラ＆神の光輪
    if (fakeRarity === 'MR') {
      ctx.beginPath();
      ctx.arc(0, 0, r + 24, 0, Math.PI * 2);
      const mrGrad = ctx.createRadialGradient(0, 0, r * 0.8, 0, 0, r + 28);
      mrGrad.addColorStop(0, 'rgba(15, 23, 42, 0.85)');
      mrGrad.addColorStop(0.35, 'rgba(168, 85, 247, 0.65)');
      mrGrad.addColorStop(0.65, 'rgba(6, 182, 212, 0.45)');
      mrGrad.addColorStop(0.85, 'rgba(250, 204, 21, 0.35)');
      mrGrad.addColorStop(1, 'rgba(236, 72, 153, 0.0)');
      ctx.fillStyle = mrGrad;
      ctx.fill();

      ctx.save();
      ctx.rotate(tick * 0.04);
      ctx.beginPath();
      ctx.arc(0, 0, r + 21, 0, Math.PI * 2);
      ctx.strokeStyle = '#fef08a';
      ctx.lineWidth = 2.8;
      ctx.setLineDash([10, 5]);
      ctx.stroke();
      for (let i = 0; i < 6; i++) {
        const ang = (Math.PI * 2 * i) / 6;
        const hx = Math.cos(ang) * (r + 21);
        const hy = Math.sin(ang) * (r + 21);
        ctx.beginPath();
        ctx.arc(hx, hy, 4.2, 0, Math.PI * 2);
        ctx.fillStyle = i % 2 === 0 ? '#38bdf8' : '#f472b6';
        ctx.fill();
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 1.2;
        ctx.stroke();
      }
      ctx.restore();
    }

    // 0.5 XR（UR/LR相当）：深紅プラズマオーラ＆紫の稲妻スパーク
    if (fakeRarity === 'XR' || fakeRarity === 'MR') {
      ctx.beginPath();
      ctx.arc(0, 0, r + 19, 0, Math.PI * 2);
      const xrGrad = ctx.createRadialGradient(0, 0, r, 0, 0, r + 22);
      xrGrad.addColorStop(0, 'rgba(225, 29, 72, 0.55)');
      xrGrad.addColorStop(0.55, 'rgba(147, 51, 234, 0.35)');
      xrGrad.addColorStop(1, 'rgba(225, 29, 72, 0.0)');
      ctx.fillStyle = xrGrad;
      ctx.fill();

      ctx.save();
      ctx.strokeStyle = fakeRarity === 'MR' ? '#38bdf8' : '#d8b4fe';
      ctx.lineWidth = 2.2;
      for (let i = 0; i < 4; i++) {
        const baseA = tick * 0.06 + (Math.PI * i) / 2;
        ctx.beginPath();
        ctx.moveTo(Math.cos(baseA) * (r + 5), Math.sin(baseA) * (r + 5));
        ctx.lineTo(Math.cos(baseA + 0.14) * (r + 13), Math.sin(baseA + 0.14) * (r + 13));
        ctx.lineTo(Math.cos(baseA - 0.08) * (r + 20), Math.sin(baseA - 0.08) * (r + 20));
        ctx.stroke();
      }
      ctx.restore();
    }

    // 1. 第5形態：8方向レーザークリスタル＆神聖ヘイロー
    if (stg >= 4 && sp.shape !== 'neuron') {
      ctx.beginPath();
      ctx.arc(0, 0, r + 18, 0, Math.PI * 2);
      const grad = ctx.createRadialGradient(0, 0, r, 0, 0, r + 22);
      grad.addColorStop(0, 'rgba(250, 204, 21, 0.45)');
      grad.addColorStop(0.5, 'rgba(236, 72, 153, 0.25)');
      grad.addColorStop(1, 'rgba(124, 58, 237, 0.0)');
      ctx.fillStyle = grad;
      ctx.fill();

      ctx.save();
      ctx.rotate(-tick * 0.015);
      ctx.beginPath();
      ctx.arc(0, 0, r + 16, 0, Math.PI * 2);
      ctx.strokeStyle = '#fde047';
      ctx.lineWidth = 2;
      ctx.setLineDash([6, 6]);
      ctx.stroke();
      ctx.restore();

      for (let i = 0; i < 8; i++) {
        const a = (Math.PI * 2 * i) / 8 + tick * 0.03;
        const lx1 = Math.cos(a) * (r + 4), ly1 = Math.sin(a) * (r + 4);
        const lx2 = Math.cos(a) * (r + 19), ly2 = Math.sin(a) * (r + 19);
        ctx.beginPath();
        ctx.moveTo(lx1, ly1); ctx.lineTo(lx2, ly2);
        ctx.strokeStyle = '#fef08a'; ctx.lineWidth = 3; ctx.stroke();
        ctx.beginPath();
        ctx.arc(lx2, ly2, 3, 0, Math.PI * 2);
        ctx.fillStyle = '#ffffff'; ctx.fill();
      }
    }

    // 2. 第4形態〜：二重六芒星魔方陣
    if (stg >= 3 && sp.shape !== 'neuron') {
      ctx.save();
      ctx.rotate(tick * 0.025);
      ctx.strokeStyle = sp.color + 'aa';
      ctx.lineWidth = 2;
      ctx.strokeRect(-r - 7, -r - 7, (r + 7) * 2, (r + 7) * 2);
      ctx.rotate(Math.PI / 4);
      ctx.strokeStyle = '#facc15aa';
      ctx.strokeRect(-r - 7, -r - 7, (r + 7) * 2, (r + 7) * 2);
      ctx.restore();
    }

    // 変異リング（SR以上）
    if (isMutant && sp.shape !== 'neuron') {
      ctx.beginPath();
      ctx.arc(0, 0, r + 11, 0, Math.PI * 2);
      ctx.strokeStyle = 'rgba(234, 179, 8, 0.85)';
      ctx.lineWidth = 3;
      ctx.setLineDash([7, 4]);
      ctx.stroke();
      ctx.setLineDash([]);
    }

    // 3. 第2形態〜：公転オーブ
    if (stg >= 1 && sp.shape !== 'neuron') {
      const orbCount = stg >= 4 ? 6 : (stg >= 3 ? 4 : (stg >= 2 ? 3 : 2));
      for (let i = 0; i < orbCount; i++) {
        const orbAng = tick * 0.05 + (Math.PI * 2 * i) / orbCount;
        const ox = Math.cos(orbAng) * (r + 11), oy = Math.sin(orbAng) * (r + 11);
        ctx.beginPath();
        ctx.arc(ox, oy, stg >= 3 ? 4.5 : 3.5, 0, Math.PI * 2);
        ctx.fillStyle = stg >= 4 ? '#ec4899' : (stg >= 3 ? '#38bdf8' : '#fbbf24');
        ctx.fill();
        ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 1.5; ctx.stroke();
      }
    }

    // 4. 第3形態〜：プラズマホーン
    if (stg >= 2 && sp.shape !== 'neuron') {
      const hornH = stg >= 4 ? 14 : (stg >= 3 ? 10 : 7);
      ctx.fillStyle = stg >= 4 ? '#f43f5e' : (stg >= 3 ? '#a855f7' : '#fbbf24');
      ctx.beginPath();
      ctx.moveTo(-r * 0.55, -r * 0.4); ctx.lineTo(-r * 0.75, -r - hornH); ctx.lineTo(-r * 0.25, -r * 0.7);
      ctx.closePath(); ctx.fill();
      ctx.beginPath();
      ctx.moveTo(r * 0.55, -r * 0.4); ctx.lineTo(r * 0.75, -r - hornH); ctx.lineTo(r * 0.25, -r * 0.7);
      ctx.closePath(); ctx.fill();
    }

    // 5. 繊毛・突起
    if (stg >= 1 && sp.shape !== 'neuron') {
      const spikes = 8 + stg * 3;
      ctx.strokeStyle = sp.color;
      ctx.lineWidth = 2 + stg * 0.4;
      for (let i = 0; i < spikes; i++) {
        const a = (Math.PI * 2 * i) / spikes + tick * 0.03;
        const len = r + 4 + stg * 2.5 + Math.sin(tick * 0.15 + i) * 2;
        ctx.beginPath();
        ctx.moveTo(Math.cos(a) * (r * 0.8), Math.sin(a) * (r * 0.8));
        ctx.lineTo(Math.cos(a) * len, Math.sin(a) * len);
        ctx.stroke();
      }
    }

    // 6. メイン細胞体
    if (sp.shape === 'neuron') {
      const somaX = stg >= 2 ? -r * 0.52 : (stg >= 1 ? -r * 0.25 : 0);
      const somaY = stg >= 2 ? -r * 0.14 : 0;
      const somaR = stg >= 2 ? r * 0.56 : r * 0.82;
      const dendriteDefs = stg >= 2
        ? [
            { ang: -Math.PI * 0.85, len: r * 0.92, curve: -0.25 },
            { ang: -Math.PI * 0.58, len: r * 0.98, curve: 0.22 },
            { ang: -Math.PI * 0.28, len: r * 0.78, curve: -0.2 },
            { ang: Math.PI * 0.85,  len: r * 0.88, curve: 0.28 },
            { ang: Math.PI * 0.55,  len: r * 0.76, curve: -0.22 }
          ]
        : [
            { ang: -Math.PI * 0.75, len: r * (0.9 + stg * 0.15), curve: -0.2 },
            { ang: -Math.PI * 0.3,  len: r * (0.85 + stg * 0.15), curve: 0.2 },
            { ang: Math.PI * 0.75,  len: r * (0.85 + stg * 0.15), curve: 0.2 }
          ];
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      dendriteDefs.forEach((d, idx) => {
        const a = d.ang + Math.sin(tick * 0.05 + idx * 1.4) * 0.05;
        const sx = somaX + Math.cos(a) * (somaR * 0.55), sy = somaY + Math.sin(a) * (somaR * 0.55);
        const mx = somaX + Math.cos(a + d.curve) * (d.len * 0.58), my = somaY + Math.sin(a + d.curve) * (d.len * 0.58);
        const ex = somaX + Math.cos(a) * d.len, ey = somaY + Math.sin(a) * d.len;
        ctx.strokeStyle = '#f59e0b'; ctx.lineWidth = Math.max(2.2, r * 0.16);
        ctx.beginPath(); ctx.moveTo(sx, sy); ctx.quadraticCurveTo(mx, my, ex, ey); ctx.stroke();
        ctx.strokeStyle = '#fde047'; ctx.lineWidth = Math.max(1.0, r * 0.07);
        ctx.beginPath(); ctx.moveTo(sx, sy); ctx.quadraticCurveTo(mx, my, ex, ey); ctx.stroke();
        if (stg >= 1) {
          const bLen = d.len * (stg >= 3 ? 0.42 : 0.28);
          [-0.42, 0.38].forEach(bOff => {
            const bx = ex + Math.cos(a + bOff) * bLen, by = ey + Math.sin(a + bOff) * bLen;
            ctx.strokeStyle = '#fbbf24'; ctx.lineWidth = Math.max(1.2, r * 0.065);
            ctx.beginPath(); ctx.moveTo(ex, ey); ctx.lineTo(bx, by); ctx.stroke();
          });
        }
      });

      if (stg >= 1) {
        const p0 = { x: somaX + somaR * 0.65, y: somaY + somaR * 0.22 };
        const span = stg >= 4 ? r * 1.85 : (stg >= 3 ? r * 1.55 : (stg >= 2 ? r * 1.2 : r * 0.75));
        const p1 = { x: p0.x + span * 0.35, y: p0.y + r * 0.48 };
        const p2 = { x: p0.x + span * 0.70, y: p0.y - r * 0.08 };
        const p3 = { x: p0.x + span, y: p0.y + r * 0.12 };
        const bPt = t => {
          const u = 1 - t;
          return {
            x: u*u*u*p0.x + 3*u*u*t*p1.x + 3*u*t*t*p2.x + t*t*t*p3.x,
            y: u*u*u*p0.y + 3*u*u*t*p1.y + 3*u*t*t*p2.y + t*t*t*p3.y
          };
        };
        ctx.strokeStyle = '#fef08a'; ctx.lineWidth = Math.max(2.0, r * 0.12);
        ctx.beginPath(); ctx.moveTo(p0.x, p0.y); ctx.bezierCurveTo(p1.x, p1.y, p2.x, p2.y, p3.x, p3.y); ctx.stroke();

        if (stg >= 2) {
          const segCount = stg >= 4 ? 5 : (stg >= 3 ? 4 : 3);
          for (let s = 0; s < segCount; s++) {
            const tA = 0.08 + (s / segCount) * 0.82;
            const tB = tA + (0.68 / segCount);
            const ptA = bPt(tA), ptB = bPt(tB), midPt = bPt((tA + tB) * 0.5);
            const ang = Math.atan2(ptB.y - ptA.y, ptB.x - ptA.x);
            const segLen = Math.hypot(ptB.x - ptA.x, ptB.y - ptA.y);
            const segH = Math.max(4.5, r * 0.24);
            ctx.save();
            ctx.translate(midPt.x, midPt.y); ctx.rotate(ang);
            const mGrad = ctx.createLinearGradient(0, -segH / 2, 0, segH / 2);
            mGrad.addColorStop(0, '#fda4af'); mGrad.addColorStop(0.45, '#fb7185'); mGrad.addColorStop(1, '#be123c');
            ctx.fillStyle = mGrad; ctx.strokeStyle = '#ffe4e6'; ctx.lineWidth = 1.0;
            ctx.beginPath(); ctx.roundRect(-segLen / 2, -segH / 2, segLen, segH, segH / 2);
            ctx.fill(); ctx.stroke();
            ctx.restore();
          }
        }
        const pulsePt = bPt(0.55);
        ctx.beginPath(); ctx.arc(pulsePt.x, pulsePt.y, Math.max(2.6, r * 0.14), 0, Math.PI * 2);
        ctx.fillStyle = '#ffffff'; ctx.fill(); ctx.strokeStyle = '#38bdf8'; ctx.lineWidth = 2; ctx.stroke();

        const ends = stg >= 4 ? [-0.65, -0.2, 0.25, 0.68] : [-0.45, 0.45];
        ends.forEach((bAng, bIdx) => {
          const len1 = r * (stg >= 4 ? 0.36 : 0.24);
          const bx = p3.x + Math.cos(bAng) * len1, by = p3.y + Math.sin(bAng) * len1;
          ctx.strokeStyle = '#fbbf24'; ctx.lineWidth = Math.max(1.2, r * 0.07);
          ctx.beginPath(); ctx.moveTo(p3.x, p3.y); ctx.lineTo(bx, by); ctx.stroke();
          ctx.beginPath(); ctx.arc(bx, by, Math.max(1.6, r * 0.08), 0, Math.PI * 2);
          ctx.fillStyle = bIdx % 2 === 0 ? '#38bdf8' : '#fef08a'; ctx.fill();
        });
      }

      ctx.save();
      ctx.translate(somaX, somaY);
      ctx.beginPath();
      if (stg >= 2) {
        const lobes = 5;
        for (let i = 0; i < lobes; i++) {
          const a1 = (Math.PI * 2 * i) / lobes, a2 = (Math.PI * 2 * (i + 0.5)) / lobes, a3 = (Math.PI * 2 * (i + 1)) / lobes;
          const x1 = Math.cos(a1) * somaR * 1.08, y1 = Math.sin(a1) * somaR * 1.08;
          const cx2 = Math.cos(a2) * somaR * 0.72, cy2 = Math.sin(a2) * somaR * 0.72;
          const x2 = Math.cos(a3) * somaR * 1.08, y2 = Math.sin(a3) * somaR * 1.08;
          if (i === 0) ctx.moveTo(x1, y1);
          ctx.quadraticCurveTo(cx2, cy2, x2, y2);
        }
        ctx.closePath();
      } else {
        ctx.arc(0, 0, somaR, 0, Math.PI * 2);
      }
      const bGrad = ctx.createRadialGradient(-somaR * 0.15, -somaR * 0.15, somaR * 0.1, 0, 0, somaR * 1.1);
      bGrad.addColorStop(0, '#fef08a'); bGrad.addColorStop(0.5, '#f59e0b'); bGrad.addColorStop(1, '#d97706');
      ctx.fillStyle = bGrad; ctx.fill();
      ctx.strokeStyle = stg >= 4 ? '#fef08a' : '#ffffff'; ctx.lineWidth = 2; ctx.stroke();
      ctx.beginPath(); ctx.arc(0, somaR * 0.08, somaR * 0.42, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(147, 51, 234, 0.35)'; ctx.fill();
      ctx.fillStyle = '#0f172a';
      ctx.beginPath();
      ctx.arc(-somaR * 0.28, -somaR * 0.1, Math.max(2.0, somaR * 0.15), 0, Math.PI * 2);
      ctx.arc(somaR * 0.28, -somaR * 0.1, Math.max(2.0, somaR * 0.15), 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(-somaR * 0.31, -somaR * 0.14, Math.max(0.8, somaR * 0.05), 0, Math.PI * 2);
      ctx.arc(somaR * 0.25, -somaR * 0.14, Math.max(0.8, somaR * 0.05), 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    } else {
      ctx.beginPath();
      if (sp.shape === 'shell') {
        const sides = 5 + stg;
        for (let i = 0; i < sides; i++) {
          const a = (Math.PI * 2 * i) / sides + tick * 0.01;
          const px = Math.cos(a) * r, py = Math.sin(a) * r;
          if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
        }
        ctx.closePath();
      } else if (sp.shape === 'star') {
        const pts = 5 + stg;
        for (let i = 0; i < pts * 2; i++) {
          const rad = i % 2 === 0 ? r : r * 0.65;
          const a = (Math.PI * i) / pts;
          const px = Math.cos(a) * rad, py = Math.sin(a) * rad;
          if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
        }
        ctx.closePath();
      } else {
        for (let a = 0; a < Math.PI * 2; a += 0.2) {
          const w = Math.sin(a * (3 + stg) + tick * 0.1) * (1.5 + stg * 0.6);
          const px = Math.cos(a) * (r + w), py = Math.sin(a) * (r + w);
          if (a === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
        }
        ctx.closePath();
      }

      const bodyGrad = ctx.createRadialGradient(0, 0, 0, 0, 0, r);
      bodyGrad.addColorStop(0, '#ffffff');
      bodyGrad.addColorStop(0.35, sp.color);
      bodyGrad.addColorStop(1, sp.color + 'cc');
      ctx.fillStyle = bodyGrad; ctx.fill();
      ctx.strokeStyle = stg >= 4 ? '#fef08a' : (isMutant ? '#fde047' : '#ffffff');
      ctx.lineWidth = 2.5 + stg * 0.4; ctx.stroke();

      // 第5形態の黄金王冠
      if (stg >= 4) {
        ctx.fillStyle = '#fbbf24';
        ctx.beginPath();
        ctx.moveTo(-12, -r - 2); ctx.lineTo(-10, -r - 14); ctx.lineTo(-5, -r - 6);
        ctx.lineTo(0, -r - 17); ctx.lineTo(5, -r - 6); ctx.lineTo(10, -r - 14); ctx.lineTo(12, -r - 2);
        ctx.closePath(); ctx.fill();
        ctx.strokeStyle = '#d97706'; ctx.lineWidth = 1.6; ctx.stroke();
      }

      // つぶらな目＆ハイライト
      ctx.fillStyle = '#0f172a';
      ctx.beginPath();
      ctx.arc(-r * 0.26, -r * 0.08, Math.max(3, r * 0.14), 0, Math.PI * 2);
      ctx.arc(r * 0.26, -r * 0.08, Math.max(3, r * 0.14), 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(-r * 0.29, -r * 0.12, Math.max(1.2, r * 0.055), 0, Math.PI * 2);
      ctx.arc(r * 0.23, -r * 0.12, Math.max(1.2, r * 0.055), 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
  }

  // ============================================================================
  // 👾 バトル・ロジカ公式 drawUnitSprite() + drawCuteEyes() 完全移植
  // ============================================================================
  function drawCuteEyes(ctx, x, y, angry) {
    ctx.fillStyle = '#0f172a';
    ctx.beginPath(); ctx.arc(x - 4, y, 2.7, 0, Math.PI * 2); ctx.arc(x + 5, y, 2.7, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath(); ctx.arc(x - 5, y - 1, 1, 0, Math.PI * 2); ctx.arc(x + 4, y - 1, 1, 0, Math.PI * 2); ctx.fill();
    if (angry) {
      ctx.strokeStyle = '#0f172a'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(x - 7, y - 5); ctx.lineTo(x - 1, y - 3); ctx.moveTo(x + 8, y - 5); ctx.lineTo(x + 2, y - 3); ctx.stroke();
    }
  }

  function drawBattleEnemy(ctx, x, y, enemyDef, evolved, rarityRank, phase) {
    const shape = enemyDef.shape;
    const color = enemyDef.color;
    const baseScale = shape === 'boss' ? 2.15 : 2.55;
    const scale = baseScale * (1 + rarityRank * 0.04 + (evolved ? 0.08 : 0));

    ctx.save();
    ctx.translate(x, y + 4);

    // 覚醒進化またはSR以上は禍々しい発光オーラ
    if (evolved || rarityRank >= 2) {
      const auraR = shape === 'boss' ? 76 : 68;
      const g = ctx.createRadialGradient(0, 0, 14, 0, 0, auraR);
      g.addColorStop(0, evolved ? 'rgba(250, 204, 21, 0.55)' : 'rgba(244, 63, 94, 0.45)');
      g.addColorStop(0.6, 'rgba(147, 51, 234, 0.25)');
      g.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(0, 0, auraR, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.save();
    ctx.scale(scale, scale);
    if (shape === 'slime') {
      ctx.fillStyle = color; ctx.strokeStyle = '#e9d5ff'; ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.arc(0, 2, 18, Math.PI, 0);
      ctx.quadraticCurveTo(18, 16, 0, 16); ctx.quadraticCurveTo(-18, 16, -18, 2);
      ctx.fill(); ctx.stroke();
      drawCuteEyes(ctx, 2, 0, true);
    } else if (shape === 'virus' || shape === 'boss') {
      const spikes = shape === 'boss' ? 12 : 8;
      const rOuter = shape === 'boss' ? 28 : 22;
      const rInner = shape === 'boss' ? 20 : 14;
      ctx.strokeStyle = '#fda4af'; ctx.lineWidth = 3;
      for (let i = 0; i < spikes; i++) {
        const a = (i / spikes) * Math.PI * 2 + phase * 0.2;
        ctx.beginPath(); ctx.moveTo(Math.cos(a) * rInner, Math.sin(a) * rInner);
        ctx.lineTo(Math.cos(a) * rOuter, Math.sin(a) * rOuter); ctx.stroke();
        ctx.fillStyle = '#fde047';
        ctx.beginPath(); ctx.arc(Math.cos(a) * rOuter, Math.sin(a) * rOuter, 3.5, 0, Math.PI * 2); ctx.fill();
      }
      ctx.fillStyle = color;
      ctx.beginPath(); ctx.arc(0, 0, rInner, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = evolved ? '#fde047' : '#fecdd3'; ctx.lineWidth = 2; ctx.stroke();
      drawCuteEyes(ctx, 1, -2, true);
    } else if (shape === 'coccus') {
      ctx.fillStyle = color; ctx.strokeStyle = '#fecaca'; ctx.lineWidth = 3;
      [-8, 8].forEach(cx => {
        ctx.beginPath(); ctx.arc(cx, 0, 14, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      });
      drawCuteEyes(ctx, 2, -2, true);
    } else if (shape === 'shell') {
      ctx.fillStyle = color; ctx.strokeStyle = '#fef3c7'; ctx.lineWidth = 3;
      ctx.beginPath();
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2;
        const px = Math.cos(a) * 22, py = Math.sin(a) * 19;
        if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
      }
      ctx.closePath(); ctx.fill(); ctx.stroke();
      drawCuteEyes(ctx, 0, -2, true);
    }

    // 覚醒進化敵は黄金の覇王クラウン装着！
    if (evolved) {
      const topY = shape === 'boss' ? -24 : -20;
      ctx.fillStyle = '#facc15';
      ctx.strokeStyle = '#b45309';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(-10, topY); ctx.lineTo(-8, topY - 10); ctx.lineTo(-3, topY - 4);
      ctx.lineTo(0, topY - 13); ctx.lineTo(3, topY - 4); ctx.lineTo(8, topY - 10); ctx.lineTo(10, topY);
      ctx.closePath(); ctx.fill(); ctx.stroke();
    }
    ctx.restore();
    ctx.restore();
  }

  // ============================================================================
  // 🤖 クリエイト・ロジカ公式 ロッカーくん描画（intro.html / icon.html 準拠）
  // ============================================================================
  function drawLockerKun(ctx, cx, cy, rarityRank) {
    ctx.save();
    ctx.translate(cx, cy + 8);
    const sc = 0.19 * (1 + rarityRank * 0.04);
    ctx.scale(sc, sc);

    // 外周ネオンリング
    ctx.beginPath(); ctx.arc(0, 0, 355, 0, Math.PI * 2);
    ctx.strokeStyle = rarityRank >= 3 ? 'rgba(250, 204, 21, 0.7)' : 'rgba(0, 229, 255, 0.5)';
    ctx.lineWidth = 16; ctx.stroke();

    // アンテナ
    ctx.beginPath(); ctx.moveTo(0, -340); ctx.lineTo(0, -250);
    ctx.strokeStyle = '#00e5ff'; ctx.lineWidth = 34; ctx.lineCap = 'round'; ctx.stroke();
    ctx.beginPath(); ctx.arc(0, -365, 56, 0, Math.PI * 2);
    ctx.fillStyle = '#fbbf24'; ctx.fill();
    ctx.strokeStyle = '#fef08a'; ctx.lineWidth = 12; ctx.stroke();

    // シアンヘッドホン左右
    [-1, 1].forEach(side => {
      const ex = side === -1 ? -345 : 255;
      ctx.beginPath(); ctx.roundRect(ex, -125, 90, 210, 45);
      ctx.fillStyle = '#00e5ff'; ctx.fill();
    });

    // 白い丸ヘッド
    ctx.beginPath(); ctx.roundRect(-285, -265, 570, 430, 205);
    ctx.fillStyle = '#f8fafc'; ctx.fill();
    ctx.strokeStyle = rarityRank === 4 ? '#facc15' : '#00e5ff'; ctx.lineWidth = 26; ctx.stroke();

    // ダークバイザー
    ctx.beginPath(); ctx.roundRect(-220, -172, 440, 275, 136);
    ctx.fillStyle = '#0f172a'; ctx.fill();
    ctx.strokeStyle = '#38bdf8'; ctx.lineWidth = 14; ctx.stroke();

    // 輝く金色の目（UR/LRはキラ目スター！）
    ctx.fillStyle = '#fbbf24';
    [-92, 92].forEach(ox => {
      if (rarityRank >= 3) {
        drawStar(ctx, ox, -42, 4, 58, 24);
        ctx.fill();
      } else {
        ctx.beginPath(); ctx.arc(ox, -42, 44, 0, Math.PI * 2); ctx.fill();
      }
    });

    // 頬＆スマイル
    ctx.fillStyle = 'rgba(244, 114, 182, 0.55)';
    ctx.beginPath(); ctx.ellipse(-152, 24, 30, 16, 0, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(152, 24, 30, 16, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#67e8f9'; ctx.lineWidth = 18; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.arc(0, 12, 56, 0.18 * Math.PI, 0.82 * Math.PI); ctx.stroke();

    ctx.restore();
  }

  // スペル・装備・フィールド・汎用リーダー用シンボル描画
  function drawSymbolGraphic(ctx, cx, cy, art, rarityRank) {
    const shape = art.shape || 'orb';
    const c1 = art.c1 || '#38bdf8';
    const c2 = art.c2 || '#1e3a8a';
    const accent = art.accent || '#fef08a';
    const scale = 1 + rarityRank * 0.05;

    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(scale, scale);
    if (rarityRank >= 2) {
      ctx.shadowColor = rarityRank === 4 ? '#facc15' : accent;
      ctx.shadowBlur = rarityRank === 4 ? 24 : 14;
    }
    const grad = ctx.createRadialGradient(-14, -18, 6, 0, 0, 62);
    grad.addColorStop(0, rarityRank >= 3 ? '#ffffff' : accent);
    grad.addColorStop(0.5, c1);
    grad.addColorStop(1, c2);
    ctx.fillStyle = grad;
    ctx.strokeStyle = rarityRank === 4 ? '#fef08a' : accent;
    ctx.lineWidth = 3;

    if (shape === 'shield') {
      ctx.beginPath();
      ctx.moveTo(0, -54); ctx.lineTo(44, -34); ctx.lineTo(38, 16);
      ctx.quadraticCurveTo(0, 56, 0, 56); ctx.quadraticCurveTo(0, 56, -38, 16);
      ctx.lineTo(-44, -34); ctx.closePath(); ctx.fill(); ctx.stroke();
    } else if (shape === 'cyber') {
      ctx.beginPath();
      for (let i = 0; i < 6; i++) {
        const a = (i * Math.PI) / 3 - Math.PI / 6;
        const px = Math.cos(a) * 50, py = Math.sin(a) * 50;
        if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
      }
      ctx.closePath(); ctx.fill(); ctx.stroke();
    } else if (shape === 'burst' || shape === 'star' || shape === 'spike') {
      drawStar(ctx, 0, 0, shape === 'star' ? 5 : 10, 54, 28);
      ctx.fill(); ctx.stroke();
    } else if (shape === 'book') {
      ctx.beginPath(); ctx.roundRect(-44, -40, 88, 80, 12); ctx.fill(); ctx.stroke();
    } else if (shape === 'capsule') {
      ctx.beginPath(); ctx.roundRect(-48, -28, 96, 56, 28); ctx.fill(); ctx.stroke();
    } else {
      ctx.beginPath(); ctx.arc(0, 0, 46, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    }

    ctx.shadowColor = 'rgba(0,0,0,0.55)';
    ctx.shadowBlur = 10;
    ctx.font = '52px "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(art.icon || '✨', 0, 4);
    ctx.restore();
  }

  // カード1枚のCanvasアート生成（キャッシュ付き）
  function renderCardArt(card, rarity) {
    const r = rarity || 'N';
    const key = `${card.id}_${r}`;
    if (artCache.has(key)) return artCache.get(key);

    const W = 280, H = 220;
    const canvas = document.createElement('canvas');
    canvas.width = W; canvas.height = H;
    const ctx = canvas.getContext('2d');

    const rarities = ['N', 'R', 'SR', 'UR', 'LR'];
    const rank = Math.max(0, rarities.indexOf(r));
    const art = card.art || { kind: 'symbol', c1: '#38bdf8', c2: '#0f172a', accent: '#fef08a', icon: '✨' };
    const rng = createRng(hashSeed(key));

    // 1. N〜LR 5段階の背景レイヤー
    if (rank === 0) {
      const bg = ctx.createLinearGradient(0, 0, 0, H);
      bg.addColorStop(0, '#162038');
      bg.addColorStop(1, art.c2 || '#0f172a');
      ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = 'rgba(255,255,255,0.06)';
      for (let x = 16; x < W; x += 24) {
        for (let y = 16; y < H; y += 24) {
          ctx.beginPath(); ctx.arc(x, y, 2, 0, Math.PI * 2); ctx.fill();
        }
      }
    } else if (rank === 1) {
      const bg = ctx.createLinearGradient(0, 0, W, H);
      bg.addColorStop(0, '#0f172a'); bg.addColorStop(0.5, art.c2 || '#1e3a8a'); bg.addColorStop(1, art.c1 || '#38bdf8');
      ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);
      ctx.save();
      ctx.strokeStyle = 'rgba(255,255,255,0.09)'; ctx.lineWidth = 10;
      for (let i = -H; i < W + H; i += 28) {
        ctx.beginPath(); ctx.moveTo(i, 0); ctx.lineTo(i - H, H); ctx.stroke();
      }
      ctx.restore();
      const glow = ctx.createRadialGradient(W / 2, H / 2, 10, W / 2, H / 2, 115);
      glow.addColorStop(0, 'rgba(56, 189, 248, 0.45)'); glow.addColorStop(1, 'rgba(56, 189, 248, 0)');
      ctx.fillStyle = glow; ctx.fillRect(0, 0, W, H);
    } else if (rank === 2) {
      const bg = ctx.createRadialGradient(W / 2, H / 2, 12, W / 2, H / 2, 185);
      bg.addColorStop(0, art.c1 || '#f59e0b'); bg.addColorStop(0.55, art.c2 || '#451a03'); bg.addColorStop(1, '#090d16');
      ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);
      ctx.save(); ctx.translate(W / 2, H / 2);
      for (let i = 0; i < 24; i++) {
        const a = (i * Math.PI * 2) / 24;
        ctx.fillStyle = i % 2 === 0 ? 'rgba(250, 204, 21, 0.18)' : 'rgba(255,255,255,0.08)';
        ctx.beginPath(); ctx.moveTo(0, 0); ctx.arc(0, 0, 210, a, a + 0.08); ctx.closePath(); ctx.fill();
      }
      ctx.restore();
    } else if (rank === 3) {
      const bg = ctx.createLinearGradient(0, 0, W, H);
      bg.addColorStop(0, '#1e1b4b'); bg.addColorStop(0.45, art.c2 || '#312e81'); bg.addColorStop(0.85, '#4c1d95'); bg.addColorStop(1, '#090d16');
      ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);
      const neb = ctx.createRadialGradient(W * 0.5, H * 0.48, 8, W * 0.5, H * 0.48, 145);
      neb.addColorStop(0, art.accent || '#e9d5ff'); neb.addColorStop(0.38, 'rgba(192, 132, 252, 0.45)'); neb.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = neb; ctx.fillRect(0, 0, W, H);
      drawMagicCircle(ctx, W / 2, H / 2, 86, '#e9d5ff', 0.48, false);
      drawWings(ctx, W / 2, H / 2 + 4, 0.92, art.c1 || '#c084fc', '#a855f7', false);
    } else {
      const bg = ctx.createLinearGradient(0, 0, W, H);
      bg.addColorStop(0, '#0f172a'); bg.addColorStop(0.22, '#4c1d95'); bg.addColorStop(0.5, '#be185d'); bg.addColorStop(0.78, '#0284c7'); bg.addColorStop(1, '#090d16');
      ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);
      ctx.save(); ctx.translate(W / 2, H / 2);
      for (let i = 0; i < 32; i++) {
        const a = (i * Math.PI * 2) / 32;
        ctx.fillStyle = i % 2 === 0 ? 'rgba(254, 240, 138, 0.22)' : 'rgba(244, 114, 182, 0.14)';
        ctx.beginPath(); ctx.moveTo(0, 0); ctx.arc(0, 0, 220, a, a + 0.06); ctx.closePath(); ctx.fill();
      }
      ctx.restore();
      const aura = ctx.createRadialGradient(W / 2, H / 2, 10, W / 2, H / 2, 145);
      aura.addColorStop(0, 'rgba(255, 255, 255, 0.85)'); aura.addColorStop(0.32, 'rgba(250, 204, 21, 0.55)'); aura.addColorStop(0.65, 'rgba(236, 72, 153, 0.3)'); aura.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = aura; ctx.fillRect(0, 0, W, H);
      drawMagicCircle(ctx, W / 2, H / 2, 94, '#fef08a', 0.72, true);
      drawWings(ctx, W / 2, H / 2 + 2, 1.05, '#facc15', '#ec4899', true);
    }

    // 2. 本物の既存キャラ描画レイヤー！
    const DATA = window.CARD_LOGICA_DATA;
    const tick = (hashSeed(card.id) % 60) + 12;

    if (art.kind === 'bio' && DATA && DATA.BIO_SPECIES[art.speciesId]) {
      const sp = DATA.BIO_SPECIES[art.speciesId];
      // レアリティが高いほど少しリッチな形態表現（基本ユニットでもN=0, R=0, SR=1, UR=2, LR=3 / 進化カードは常に第5形態4！）
      const effectiveStage = card.type === 'evo' || art.evoStage >= 4
        ? 4
        : Math.min(3, (art.evoStage || 0) + (rank >= 2 ? rank - 1 : 0));
      const baseR = sp.shape === 'neuron' ? 44 : (effectiveStage >= 4 ? 48 : 52);
      const drawX = sp.shape === 'neuron' && effectiveStage >= 2 ? W / 2 - 18 : W / 2;
      drawBioMicrobe(ctx, drawX, H / 2 + 4, baseR, sp, effectiveStage, rank, tick);
    } else if (art.kind === 'enemy' && DATA && DATA.BATTLE_ENEMIES[art.enemyId]) {
      const enemyDef = DATA.BATTLE_ENEMIES[art.enemyId];
      drawBattleEnemy(ctx, W / 2, H / 2, enemyDef, !!art.evolved, rank, tick * 0.2);
    } else if (art.kind === 'locker') {
      drawLockerKun(ctx, W / 2, H / 2, rank);
    } else {
      drawSymbolGraphic(ctx, W / 2, H / 2 + 2, art, rank);
    }

    // 3. LR神聖リング＋前景パーティクル＆プリズム
    if (rank === 4 && art.kind !== 'bio') {
      ctx.save();
      ctx.strokeStyle = '#fef08a'; ctx.lineWidth = 3;
      ctx.shadowColor = '#facc15'; ctx.shadowBlur = 12;
      ctx.beginPath(); ctx.ellipse(W / 2, 32, 42, 10, 0, 0, Math.PI * 2); ctx.stroke();
      ctx.restore();
    }

    const sparkCount = [0, 6, 14, 24, 38][rank];
    for (let i = 0; i < sparkCount; i++) {
      const px = rng() * W, py = rng() * H;
      const pr = 2 + rng() * (rank >= 3 ? 5.2 : 3.4);
      ctx.save();
      ctx.fillStyle = rank === 4
        ? (i % 3 === 0 ? '#fef08a' : i % 3 === 1 ? '#f472b6' : '#38bdf8')
        : (rank === 3 ? '#e9d5ff' : rank === 2 ? '#fde047' : '#bae6fd');
      ctx.globalAlpha = 0.55 + rng() * 0.45;
      if (i % 2 === 0) {
        drawStar(ctx, px, py, 4, pr * 1.6, pr * 0.45); ctx.fill();
      } else {
        ctx.beginPath(); ctx.arc(px, py, pr * 0.65, 0, Math.PI * 2); ctx.fill();
      }
      ctx.restore();
    }

    if (rank === 4) {
      ctx.save();
      const prism = ctx.createLinearGradient(0, 0, W, H);
      prism.addColorStop(0, 'rgba(255,255,255,0)');
      prism.addColorStop(0.35, 'rgba(56,189,248,0.16)');
      prism.addColorStop(0.5, 'rgba(254,240,138,0.28)');
      prism.addColorStop(0.65, 'rgba(244,114,182,0.18)');
      prism.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = prism; ctx.fillRect(0, 0, W, H);
      ctx.restore();
    }

    if (card.type === 'evo' || card.type === 'leader') {
      ctx.save();
      ctx.fillStyle = 'rgba(15, 23, 42, 0.8)';
      ctx.strokeStyle = card.type === 'leader' ? '#f43f5e' : '#facc15';
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.roundRect(W - 68, 8, 60, 22, 11); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#ffffff'; ctx.font = 'bold 11px sans-serif';
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(card.type === 'leader' ? 'LEADER' : 'EVO ⚡', W - 38, 19);
      ctx.restore();
    }

    const url = canvas.toDataURL('image/png');
    artCache.set(key, url);
    return url;
  }

  // カード画像＋既存写真レイヤー（ヒスト肖像など）を安全に出力するHTMLヘルパー
  function buildCardVisualHtml(card, rarity, altText) {
    const bgUrl = renderCardArt(card, rarity);
    const safeAlt = String(altText || card.name || '').replace(/"/g, '&quot;');
    if (card.art && card.art.kind === 'photo' && card.art.imgSrc) {
      const safeSrc = encodeURI(card.art.imgSrc);
      return `
        <div class="card-art-layer-wrap">
          <img class="card-art-img" src="${bgUrl}" alt="${safeAlt}">
          <img class="card-photo-overlay rarity-photo-${rarity || 'N'}" src="${safeSrc}" alt="${safeAlt}" data-photo-overlay="1">
        </div>
      `;
    }
    return `<img class="card-art-img" src="${bgUrl}" alt="${safeAlt}" loading="lazy">`;
  }

  function createAppIconDataUrl() {
    if (artCache.has('__APP_ICON__')) return artCache.get('__APP_ICON__');
    const S = 256;
    const canvas = document.createElement('canvas');
    canvas.width = S; canvas.height = S;
    const ctx = canvas.getContext('2d');

    const bg = ctx.createLinearGradient(0, 0, S, S);
    bg.addColorStop(0, '#0f172a'); bg.addColorStop(0.48, '#312e81'); bg.addColorStop(1, '#0e7490');
    ctx.fillStyle = bg;
    ctx.beginPath(); ctx.roundRect(0, 0, S, S, 54); ctx.fill();

    const glow = ctx.createRadialGradient(S / 2, S / 2, 10, S / 2, S / 2, 120);
    glow.addColorStop(0, 'rgba(250, 204, 21, 0.55)');
    glow.addColorStop(0.6, 'rgba(168, 85, 247, 0.25)');
    glow.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = glow; ctx.fillRect(0, 0, S, S);

    const cards = [
      { rot: -0.26, dx: -34, dy: 10, c1: '#10b981', c2: '#064e3b', b: '#6ee7b7' },
      { rot: 0.26,  dx: 34,  dy: 10, c1: '#ec4899', c2: '#831843', b: '#fbcfe8' },
      { rot: 0,     dx: 0,   dy: -4, c1: '#38bdf8', c2: '#1e3a8a', b: '#facc15' }
    ];
    cards.forEach((c, idx) => {
      ctx.save();
      ctx.translate(S / 2 + c.dx, S / 2 + c.dy);
      ctx.rotate(c.rot);
      const g = ctx.createLinearGradient(-46, -64, 46, 64);
      g.addColorStop(0, c.c1); g.addColorStop(1, c.c2);
      ctx.fillStyle = g; ctx.strokeStyle = c.b; ctx.lineWidth = idx === 2 ? 6 : 4;
      ctx.shadowColor = 'rgba(0,0,0,0.45)'; ctx.shadowBlur = 12;
      ctx.beginPath(); ctx.roundRect(-48, -66, 96, 132, 14); ctx.fill(); ctx.stroke();
      if (idx === 2) {
        ctx.shadowBlur = 0; ctx.fillStyle = '#fef08a';
        ctx.font = '900 62px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText('L', 0, -4);
        ctx.fillStyle = '#ffffff'; ctx.font = 'bold 16px sans-serif';
        ctx.fillText('CARD', 0, 42);
      }
      ctx.restore();
    });

    const url = canvas.toDataURL('image/png');
    artCache.set('__APP_ICON__', url);
    return url;
  }

  window.CARD_LOGICA_ART = {
    renderCardArt,
    buildCardVisualHtml,
    createAppIconDataUrl
  };
})();
