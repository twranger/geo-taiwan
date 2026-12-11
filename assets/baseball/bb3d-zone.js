// bb3d-zone.js — 好球帶座標與 3D 畫面座標互換＋2D 操作輔助層繪製（瞄準圈、時機圈、回饋與投球準度條）
import * as THREE from 'three';

export function makeZoneHelpers(camera) {
  // 好球帶座標（-1..1，y 正值往上；x 正值＝捕手看過去的右邊＝世界 +X）↔ 畫面 1600×900 座標
  const _zp = new THREE.Vector3();
  function zoneToStage(nx, ny) {
    _zp.set((nx || 0) * 0.36, 0.95 + (ny || 0) * 0.38, 0.02).project(camera);
    return { x: (_zp.x + 1) * 800, y: (1 - _zp.y) * 450 };
  }
  function stageToZone(px, py) {
    const o = zoneToStage(0, 0), ax = zoneToStage(1, 0), ay = zoneToStage(0, 1);
    const ux = ax.x - o.x, uy = ax.y - o.y, vx = ay.x - o.x, vy = ay.y - o.y;
    const det = ux * vy - uy * vx || 1;
    const dx = px - o.x, dy = py - o.y;
    const clampN = (v) => Math.max(-1.65, Math.min(1.65, v));
    return { x: clampN((dx * vy - dy * vx) / det), y: clampN((ux * dy - uy * dx) / det) };
  }
  // 鍵盤「往右」在畫面上要往右：投手視角時世界 +X 在畫面左邊，所以要反過來
  function zoneScreenSignX() { return zoneToStage(1, 0).x >= zoneToStage(0, 0).x ? 1 : -1; }
  return { zoneToStage, stageToZone, zoneScreenSignX };
}

export function drawStageOverlay2D(ctx, st, zoneToStage) {
  ctx.clearRect(0, 0, 1600, 900);
  if (window.BBReplay && window.BBReplay.isPlaying()) {
    window.BBReplay.drawOverlay2D(ctx, zoneToStage);
    return;
  }
  if (st.controlRole === 'bat' && !(st.batterIntroT > 0) && (st.phase === 'ready' || st.phase === 'between' || st.phase === 'windup' || st.phase === 'flight')) {
    const zc = zoneToStage(st.cursorX || 0, st.cursorY || 0), zx = zc.x, zy = zc.y;
    ctx.save();
    ctx.strokeStyle = '#ffd84d';
    ctx.lineWidth = 4;
    ctx.beginPath();
    /* BB_LAB_V7 */
    if(st.labBatDimensions){
      const d=st.labBatDimensions;
      for(let i=0;i<=48;i++){
        const a=i*Math.PI*2/48,p=zoneToStage((st.cursorX||0)+d.rx*Math.cos(a),(st.cursorY||0)+d.ry*Math.sin(a));
        if(i===0)ctx.moveTo(p.x,p.y);else ctx.lineTo(p.x,p.y);
      }
      ctx.closePath();
    }else ctx.ellipse(zx, zy, 44, 28, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#fff';
    ctx.beginPath();
    ctx.arc(zx, zy, 5, 0, Math.PI * 2);
    ctx.fill();

    if (st.phase === 'flight' && st.activePitch) {
      const pc = zoneToStage(st.activePitch.endX || 0, st.activePitch.endY || 0);
      if (st.easyHintDot) {
        ctx.fillStyle = 'rgba(255,255,255,0.88)';
        ctx.strokeStyle = '#38bdf8';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(pc.x, pc.y, 8, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
      if (st.showTimingRing) {
        const ft = Math.max(0, Math.min(1.05, st.pitchFlightT || 0));
        const rOuter = Math.max(20, 92 - (ft / 0.88) * 68);
        const inSweet = ft >= 0.72 && ft <= 0.96;
        ctx.strokeStyle = inSweet ? '#22c55e' : 'rgba(255,216,77,0.88)';
        ctx.lineWidth = inSweet ? 5 : 3.5;
        ctx.beginPath();
        ctx.arc(pc.x, pc.y, rOuter, 0, Math.PI * 2);
        ctx.stroke();
        ctx.strokeStyle = 'rgba(255,255,255,0.45)';
        ctx.lineWidth = 2;
        ctx.setLineDash([5, 5]);
        ctx.beginPath();
        ctx.arc(pc.x, pc.y, 24, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);
      }
    }
    ctx.restore();
  }

  if (st.earlyHint && st.earlyHint.t > 0) {
    ctx.save();
    ctx.font = '800 24px "Noto Sans TC", sans-serif';
    const txt = st.earlyHint.text;
    const tw = ctx.measureText(txt).width + 40;
    ctx.fillStyle = 'rgba(11,21,36,0.9)';
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.roundRect(800 - tw / 2, 148, tw, 46, 23);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#e0f2fe';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(txt, 800, 171);
    ctx.restore();
  }

  if (st.swingFeedback && st.swingFeedback.t > 0) {
    const fc = zoneToStage(st.swingFeedback.x || 0, st.swingFeedback.y || 0);
    const fx = fc.x, fy = fc.y - 70;
    const txt = `${st.swingFeedback.timing}・${st.swingFeedback.contact}`;
    ctx.save();
    ctx.font = '900 26px "Noto Sans TC", sans-serif';
    const tw = ctx.measureText(txt).width + 36;
    ctx.fillStyle = 'rgba(11,21,36,0.92)';
    ctx.strokeStyle = st.swingFeedback.color || '#ffd84d';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.roundRect(fx - tw / 2, fy - 26, tw, 48, 24);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = st.swingFeedback.color || '#ffd84d';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(txt, fx, fy - 2);
    ctx.restore();
  }

  if (st.controlRole === 'pitch' && st.phase === 'ready' && !st.fieldingSession && !(st.batterIntroT > 0)) {
    if (window.BBPitchGuide && st.activePitchChoice && st.activePitcher) {
      window.BBPitchGuide.drawPitchPreview2D(ctx, {
        zoneToStage,
        pitcher: st.activePitcher,
        pitchChoice: st.activePitchChoice,
        aimX: st.aimX,
        aimY: st.aimY,
        difficulty: st.difficulty
      });
    }
    const ac = zoneToStage(st.aimX || 0, st.aimY || 0), ax = ac.x, ay = ac.y;
    ctx.save();
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.arc(ax, ay, 18, 0, Math.PI * 2);
    ctx.moveTo(ax - 26, ay); ctx.lineTo(ax + 26, ay);
    ctx.moveTo(ax, ay - 26); ctx.lineTo(ax, ay + 26);
    ctx.stroke();
    if (st.pitchMeterActive) {
      const mx = 1000, my = 360, mw = 34, mh = 280;
      ctx.fillStyle = 'rgba(10,18,30,0.9)';
      ctx.strokeStyle = '#fff';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.roundRect(mx - 6, my - 34, mw + 12, mh + 64, 14);
      ctx.fill();
      ctx.stroke();
      [[0, 0.22, '#dc2626'], [0.22, 0.4, '#f59e0b'], [0.4, 0.6, '#22c55e'], [0.6, 0.78, '#f59e0b'], [0.78, 1, '#dc2626']].forEach(([a, b, c]) => {
        ctx.fillStyle = c;
        ctx.fillRect(mx, my + a * mh, mw, (b - a) * mh);
      });
      const py = my + (st.pitchMeterPos || 0.5) * mh;
      ctx.fillStyle = '#ffd84d';
      ctx.beginPath();
      ctx.moveTo(mx - 12, py); ctx.lineTo(mx + mw + 12, py - 8); ctx.lineTo(mx + mw + 12, py + 8);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#fff';
      ctx.font = '900 20px "Noto Sans TC", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('控球', mx + mw / 2, my - 10);
    }
    ctx.restore();
  }
}
