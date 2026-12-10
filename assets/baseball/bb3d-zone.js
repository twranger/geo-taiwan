// bb3d-zone.js — 好球帶座標與 3D 畫面座標互換（瞄準圈、打擊游標、滑鼠點選都用這裡）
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
