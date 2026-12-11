/* bb-online.js — 線上 1v1 對戰連線引擎（支援 WebRTC 免伺服器 P2P、WebSocket 房號中繼、同機雙分頁 BroadcastChannel） */
(function (root) {
  'use strict';

  const ICE_SERVERS = [{ urls: 'stun:stun.l.google.com:19302' }];

  function encodeSignal(obj) {
    const json = JSON.stringify(obj);
    const bytes = new TextEncoder().encode(json);
    let bin = '';
    bytes.forEach((b) => { bin += String.fromCharCode(b); });
    return 'BBPVP1:' + btoa(bin);
  }

  function decodeSignal(str) {
    const clean = String(str || '').trim();
    if (!clean.startsWith('BBPVP1:')) throw new Error('邀請碼格式不正確（需以 BBPVP1: 開頭）');
    const bin = atob(clean.slice(7));
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    return JSON.parse(new TextDecoder().decode(bytes));
  }

  function createController() {
    const state = {
      connected: false,
      active: false,
      transport: 'none', // 'none' | 'webrtc' | 'ws' | 'local'
      role: null,        // 'host' | 'guest'
      playerSide: 'home',// host 預設主場阿美族（先守後攻），guest 客場（先攻後守）
      roomCode: '',
      seed: 0,
      statusText: '尚未連線',
      latencyMs: 0
    };

    let pc = null;
    let dc = null;
    let ws = null;
    let bc = null;
    let pingTimer = null;
    const msgListeners = new Set();
    const stateListeners = new Set();

    function emitState() {
      const snap = Object.assign({}, state);
      stateListeners.forEach((fn) => { try { fn(snap); } catch (_) {} });
    }

    function emitMsg(msg) {
      if (!msg || typeof msg !== 'object') return;
      if (msg.type === 'ping') { send({ type: 'pong', ts: msg.ts }); return; }
      if (msg.type === 'pong' && msg.ts) {
        state.latencyMs = Math.max(1, Math.round(Date.now() - msg.ts));
        emitState();
        return;
      }
      msgListeners.forEach((fn) => { try { fn(msg); } catch (_) {} });
    }

    function startHeartbeat() {
      if (pingTimer) clearInterval(pingTimer);
      pingTimer = setInterval(() => {
        if (state.connected) send({ type: 'ping', ts: Date.now() });
      }, 4000);
    }

    function cleanup() {
      if (pingTimer) { clearInterval(pingTimer); pingTimer = null; }
      if (dc) { try { dc.close(); } catch (_) {} dc = null; }
      if (pc) { try { pc.close(); } catch (_) {} pc = null; }
      if (ws) { try { ws.close(); } catch (_) {} ws = null; }
      if (bc) { try { bc.close(); } catch (_) {} bc = null; }
      state.connected = false;
      state.active = false;
      state.transport = 'none';
      state.role = null;
      state.latencyMs = 0;
      state.statusText = '已離線';
      emitState();
    }

    function send(msg) {
      if (!msg) return false;
      const payload = Object.assign({ _from: state.role }, msg);
      if (state.transport === 'webrtc' && dc && dc.readyState === 'open') {
        dc.send(JSON.stringify(payload));
        return true;
      }
      if (state.transport === 'ws' && ws && ws.readyState === 1) {
        ws.send(JSON.stringify({ room: state.roomCode, data: payload }));
        return true;
      }
      if (state.transport === 'local' && bc) {
        bc.postMessage(payload);
        return true;
      }
      return false;
    }

    // 1. 同機雙分頁直連（BroadcastChannel — 1 秒即可實測 1v1 同步對戰）
    function connectLocal(roomCode, role) {
      cleanup();
      const code = String(roomCode || 'AMIS-101').trim().toUpperCase();
      state.transport = 'local';
      state.role = role;
      state.playerSide = role === 'host' ? 'home' : 'away';
      state.roomCode = code;
      state.active = true;
      state.statusText = role === 'host' ? `等待對手加入分頁房間 ${code}...` : `正在連線至分頁房間 ${code}...`;
      emitState();

      if (typeof BroadcastChannel === 'undefined') {
        state.statusText = '此瀏覽器不支援 BroadcastChannel';
        emitState();
        return false;
      }
      bc = new BroadcastChannel('amis_bb_pvp_' + code);
      bc.onmessage = (ev) => {
        const msg = ev.data;
        if (!msg || msg._from === state.role) return;
        if (msg.type === 'hello') {
          state.connected = true;
          state.statusText = `已連線（雙分頁 ${code}・${state.role === 'host' ? '主場阿美族' : '客場挑戰隊'}）`;
          emitState();
          startHeartbeat();
          if (state.role === 'host') send({ type: 'hello_ack' });
          return;
        }
        if (msg.type === 'hello_ack') {
          state.connected = true;
          state.statusText = `已連線（雙分頁 ${code}・客場挑戰隊）`;
          emitState();
          startHeartbeat();
          return;
        }
        emitMsg(msg);
      };
      if (role === 'guest') {
        send({ type: 'hello' });
      }
      return true;
    }

    // 2. WebSocket 房號中繼伺服器模式
    function connectWebSocket(wsUrl, roomCode, role) {
      cleanup();
      const code = String(roomCode || 'AMIS-101').trim().toUpperCase();
      state.transport = 'ws';
      state.role = role;
      state.playerSide = role === 'host' ? 'home' : 'away';
      state.roomCode = code;
      state.active = true;
      state.statusText = `連線至中繼伺服器（房間 ${code}）...`;
      emitState();

      ws = new WebSocket(wsUrl);
      ws.onopen = () => {
        ws.send(JSON.stringify({ join: code, role }));
        state.statusText = role === 'host' ? `已進房 ${code}，等待對手加入...` : `已加入房間 ${code}，通知房主中...`;
        emitState();
        if (role === 'guest') send({ type: 'hello' });
      };
      ws.onmessage = (ev) => {
        let env;
        try { env = JSON.parse(ev.data); } catch (_) { return; }
        const msg = env.data || env;
        if (!msg || msg._from === state.role) return;
        if (msg.type === 'hello' || msg.type === 'hello_ack') {
          state.connected = true;
          state.statusText = `已連線（WS 房間 ${code}・${state.role === 'host' ? '主場阿美族' : '客場挑戰隊'}）`;
          emitState();
          startHeartbeat();
          if (msg.type === 'hello' && state.role === 'host') send({ type: 'hello_ack' });
          return;
        }
        emitMsg(msg);
      };
      ws.onerror = () => { state.statusText = 'WebSocket 連線失敗，請確認伺服器網址'; emitState(); };
      ws.onclose = () => { if (state.active) { state.connected = false; state.statusText = '連線已中斷'; emitState(); } };
      return true;
    }

    // 3. WebRTC 免伺服器 P2P 模式（Host 建立邀請碼）
    async function createWebRtcOffer() {
      cleanup();
      state.transport = 'webrtc';
      state.role = 'host';
      state.playerSide = 'home';
      state.active = true;
      state.statusText = '正在產生 WebRTC 邀請碼...';
      emitState();

      pc = new RTCPeerConnection({ iceServers: ICE_SERVERS });
      dc = pc.createDataChannel('amis-bb-pvp', { ordered: true });
      bindDataChannel(dc);
      const offer = await pc.createOffer();
      await pc.setLocalDescription(offer);
      await waitIceComplete(pc);
      const code = encodeSignal({ sdp: pc.localDescription.sdp, type: pc.localDescription.type });
      state.statusText = '邀請碼已產生，請複製給對手並貼回對方回應碼';
      emitState();
      return code;
    }

    // 3b. WebRTC Guest 貼上邀請碼並產生回應碼
    async function acceptWebRtcOffer(offerCode) {
      cleanup();
      const desc = decodeSignal(offerCode);
      state.transport = 'webrtc';
      state.role = 'guest';
      state.playerSide = 'away';
      state.active = true;
      state.statusText = '正在建立 WebRTC 回應碼...';
      emitState();

      pc = new RTCPeerConnection({ iceServers: ICE_SERVERS });
      pc.ondatachannel = (ev) => { dc = ev.channel; bindDataChannel(dc); };
      await pc.setRemoteDescription(new RTCSessionDescription(desc));
      const answer = await pc.createAnswer();
      await pc.setLocalDescription(answer);
      await waitIceComplete(pc);
      const code = encodeSignal({ sdp: pc.localDescription.sdp, type: pc.localDescription.type });
      state.statusText = '回應碼已產生，請回傳給房主完成連線';
      emitState();
      return code;
    }

    // 3c. WebRTC Host 貼上回應碼完成連線
    async function acceptWebRtcAnswer(answerCode) {
      if (!pc) throw new Error('請先建立邀請碼');
      const desc = decodeSignal(answerCode);
      await pc.setRemoteDescription(new RTCSessionDescription(desc));
      state.statusText = '正在建立 P2P 直連通道...';
      emitState();
    }

    function bindDataChannel(channel) {
      channel.onopen = () => {
        state.connected = true;
        state.statusText = `P2P 已連線（${state.role === 'host' ? '主場阿美族' : '客場挑戰隊'}）`;
        emitState();
        startHeartbeat();
      };
      channel.onclose = () => {
        state.connected = false;
        state.statusText = 'P2P 連線已關閉';
        emitState();
      };
      channel.onmessage = (ev) => {
        try { emitMsg(JSON.parse(ev.data)); } catch (_) {}
      };
    }

    function waitIceComplete(conn) {
      return new Promise((resolve) => {
        if (conn.iceGatheringState === 'complete') return resolve();
        const timer = setTimeout(resolve, 2500);
        conn.onicegatheringstatechange = () => {
          if (conn.iceGatheringState === 'complete') { clearTimeout(timer); resolve(); }
        };
      });
    }

    return {
      getState: () => Object.assign({}, state),
      isConnected: () => Boolean(state.active && state.connected),
      isOnlineMatch: () => Boolean(state.active && state.connected),
      getPlayerSide: () => state.playerSide,
      send,
      connectLocal,
      connectWebSocket,
      createWebRtcOffer,
      acceptWebRtcOffer,
      acceptWebRtcAnswer,
      disconnect: cleanup,
      onMessage: (fn) => { msgListeners.add(fn); return () => msgListeners.delete(fn); },
      onState: (fn) => { stateListeners.add(fn); return () => stateListeners.delete(fn); },
      encodeSignal,
      decodeSignal
    };
  }

  const BBOnline = { createController, encodeSignal, decodeSignal };
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = BBOnline;
  } else {
    root.BBOnline = BBOnline;
  }
})(typeof window !== 'undefined' ? window : globalThis);
