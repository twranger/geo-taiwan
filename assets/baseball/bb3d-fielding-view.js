// bb3d-fielding-view.js — 3D 互動守備視覺指示（落點光圈、滾地球路線、操控野手光環與姓名牌、防鏡頭空拍紅土）
import * as THREE from 'three';

function makeNameBadgeTexture(label) {
  const c = document.createElement('canvas');
  c.width = 256; c.height = 64;
  const ctx = c.getContext('2d');
  ctx.fillStyle = 'rgba(12, 24, 42, 0.90)';
  ctx.strokeStyle = '#ffd84d';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.roundRect(6, 6, 244, 52, 24);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#ffd84d';
  ctx.font = '900 28px "Noto Sans TC", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(String(label || ''), 128, 33);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createFieldingVisuals(scene) {
  const group = new THREE.Group();
  group.name = 'FieldingVisuals';
  group.visible = false;

  // 1. 高飛球落點光圈（雙層同心圓脈動）
  const landGroup = new THREE.Group();
  const outerRing = new THREE.Mesh(
    new THREE.RingGeometry(1.15, 1.55, 36),
    new THREE.MeshBasicMaterial({ color: '#ffd84d', side: THREE.DoubleSide, transparent: true, opacity: 0.92 })
  );
  outerRing.rotation.x = -Math.PI / 2;
  const innerDisc = new THREE.Mesh(
    new THREE.CircleGeometry(1.05, 32),
    new THREE.MeshBasicMaterial({ color: '#f59e0b', side: THREE.DoubleSide, transparent: true, opacity: 0.24 })
  );
  innerDisc.rotation.x = -Math.PI / 2;
  landGroup.add(outerRing, innerDisc);
  landGroup.position.y = 0.09;
  group.add(landGroup);

  // 2. 滾地球預測路線（虛線光帶）
  const lineGeo = new THREE.BufferGeometry().setFromPoints([
    new THREE.Vector3(0, 0.10, 0),
    new THREE.Vector3(0, 0.10, -20)
  ]);
  const groundLine = new THREE.Line(
    lineGeo,
    new THREE.LineDashedMaterial({ color: '#38bdf8', dashSize: 1.4, gapSize: 0.9, transparent: true, opacity: 0.9 })
  );
  groundLine.computeLineDistances();
  group.add(groundLine);

  // 3. 玩家操控野手腳下醒目光環＋姓名牌
  const ctrlRing = new THREE.Mesh(
    new THREE.RingGeometry(0.68, 0.98, 28),
    new THREE.MeshBasicMaterial({ color: '#22d3ee', side: THREE.DoubleSide, transparent: true, opacity: 0.95 })
  );
  ctrlRing.rotation.x = -Math.PI / 2;
  ctrlRing.position.y = 0.08;
  group.add(ctrlRing);

  const badgeMat = new THREE.SpriteMaterial({ transparent: true, depthTest: false });
  const nameSprite = new THREE.Sprite(badgeMat);
  nameSprite.scale.set(2.8, 0.72, 1);
  group.add(nameSprite);

  let lastBadgeLabel = '';
  const _camPos = new THREE.Vector3();
  const _camLook = new THREE.Vector3();
  const _checkPts = [new THREE.Vector3(), new THREE.Vector3()];

  scene.add(group);

  return {
    hide() {
      group.visible = false;
    },
    update(session, nowSec, camCtrl) {
      if (!session || !session.active) {
        group.visible = false;
        return;
      }
      group.visible = true;
      const b = session.ball;
      const isGrounder = session.swing && (session.swing.battedType === 'grounder' || session.swing.battedType === 'bunt');

      // 落點光圈（飛球／平飛球落地前顯示）
      const showLanding = !isGrounder && b.state === 'air' && !b.bounced;
      landGroup.visible = showLanding;
      if (showLanding) {
        landGroup.position.set(b.landX, 0.09, b.landZ);
        const pulse = 1 + Math.sin(nowSec * 9) * 0.12;
        outerRing.scale.setScalar(pulse);
      }

      // 滾地球路線（落地前或滾動中顯示）
      const showLine = isGrounder && (b.state === 'air' || b.state === 'rolling');
      groundLine.visible = showLine;
      if (showLine) {
        const posArr = groundLine.geometry.attributes.position;
        posArr.setXYZ(0, b.x, 0.11, b.z);
        const ex = b.state === 'air' ? b.landX : (b.x + b.vx * 1.15);
        const ez = b.state === 'air' ? b.landZ : (b.z + b.vz * 1.15);
        posArr.setXYZ(1, ex, 0.11, ez);
        posArr.needsUpdate = true;
        groundLine.computeLineDistances();
      }

      // 玩家操控野手標記與名字
      const ctrlF = session.fielders[session.controlledIdx];
      const showCtrl = Boolean(ctrlF && session.isPlayerDefense);
      ctrlRing.visible = showCtrl;
      nameSprite.visible = showCtrl;
      if (showCtrl) {
        ctrlRing.position.set(ctrlF.x, 0.085, ctrlF.z);
        const ringPulse = 1 + Math.sin(nowSec * 8) * 0.09;
        ctrlRing.scale.setScalar(ringPulse);
        nameSprite.position.set(ctrlF.x, 2.35, ctrlF.z);
        const label = `${ctrlF.pos} ${ctrlF.name}`;
        if (label !== lastBadgeLabel) {
          lastBadgeLabel = label;
          if (badgeMat.map) badgeMat.map.dispose();
          badgeMat.map = makeNameBadgeTexture(label);
          badgeMat.needsUpdate = true;
        }
      }

      // 守備高角度運鏡：本壘後上方俯瞰全場，隨球深入外野微幅拉高，並檢查球與野手必在畫面內
      if (camCtrl) {
        const deep = Math.min(1, Math.max(0, (-b.z - 22) / 70));
        _camPos.set(b.x * 0.22, 16.5 + deep * 7.5, 13.5 - deep * 4.0);
        _camLook.set(b.x * 0.42, 0.8, Math.min(-18, b.z * 0.62 - 12));
        if ((session.elapsed || 0) < 0.08) camCtrl.cutTo(_camPos, _camLook, 48 + deep * 5); else camCtrl.trackTo(_camPos, _camLook, 48 + deep * 5, 0.26);

        _checkPts[0].set(b.x, Math.max(0.5, b.y), b.z);
        if (ctrlF) _checkPts[1].set(ctrlF.x, 1.0, ctrlF.z);
        else _checkPts[1].set(0, 1.0, -27.43);
        if (camCtrl.isAnyPointInView && !camCtrl.isAnyPointInView(_checkPts, 0.94)) {
          camCtrl.trackPreset('fieldingView', 0.18);
        }
      }
    }
  };
}
