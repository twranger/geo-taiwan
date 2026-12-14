#!/usr/bin/env node
/* server/bb-pvp-relay.js — 強化版零依賴 WebSocket 房號中繼伺服器（1v1 線上對戰）
 * 安全與協定強化：房號格式驗證、單房上限 2 人、嚴格房間隔離（拒絕未 join 廣播）、
 * 單幀大小上限 16KB、Fragment 重組、Ping/Pong/Close 控制幀、Origin 白名單與速率限制。
 * 啟動方式：node server/bb-pvp-relay.js [port=8787]
 */
'use strict';
const http = require('http');
const crypto = require('crypto');

const MAX_ROOM_SIZE = 2;
const MAX_PAYLOAD_BYTES = 16384;
const MAX_STASH_BYTES = 32768;
const RATE_LIMIT_WINDOW_MS = 5000;
const RATE_LIMIT_MAX_MSGS = 60;
const ROOM_RE = /^[A-Z0-9_-]{3,16}$/;

function encodeFrame(opcode, payloadBuf) {
  const payload = Buffer.isBuffer(payloadBuf) ? payloadBuf : Buffer.from(String(payloadBuf || ''), 'utf8');
  const len = payload.length;
  let header;
  if (len < 126) {
    header = Buffer.from([0x80 | (opcode & 0x0f), len]);
  } else if (len < 65536) {
    header = Buffer.alloc(4);
    header[0] = 0x80 | (opcode & 0x0f);
    header[1] = 126;
    header.writeUInt16BE(len, 2);
  } else {
    header = Buffer.alloc(10);
    header[0] = 0x80 | (opcode & 0x0f);
    header[1] = 127;
    header.writeBigUInt64BE(BigInt(len), 2);
  }
  return Buffer.concat([header, payload]);
}

function sendFrame(socket, text) {
  try { socket.write(encodeFrame(0x1, Buffer.from(text, 'utf8'))); } catch (_) {}
}

function sendControl(socket, opcode, payloadBuf) {
  try { socket.write(encodeFrame(opcode, payloadBuf || Buffer.alloc(0))); } catch (_) {}
}

function parseFrames(buf, maxPayloadBytes = MAX_PAYLOAD_BYTES, requireMask = false) {
  const frames = [];
  let off = 0;
  let error = null;
  while (off + 2 <= buf.length) {
    const b0 = buf[off];
    const b1 = buf[off + 1];
    const fin = (b0 & 0x80) !== 0;
    const opcode = b0 & 0x0f;
    const masked = (b1 & 0x80) !== 0;
    let len = b1 & 0x7f;
    if ((b0 & 0x70) || (requireMask && !masked) || ![0,1,8,9,10].includes(opcode) || (opcode >= 8 && (!fin || len > 125))) { error = 'protocol_error'; break; }
    let headLen = 2;
    if (len === 126) {
      if (off + 4 > buf.length) break;
      len = buf.readUInt16BE(off + 2);
      headLen = 4;
    } else if (len === 127) {
      if (off + 10 > buf.length) break;
      const bigLen = buf.readBigUInt64BE(off + 2);
      if (bigLen > BigInt(maxPayloadBytes)) { error = 'payload_too_large'; break; }
      len = Number(bigLen);
      headLen = 10;
    }
    if (len > maxPayloadBytes) { error = 'payload_too_large'; break; }
    const total = headLen + (masked ? 4 : 0) + len;
    if (off + total > buf.length) break;
    let data = buf.subarray(off + headLen + (masked ? 4 : 0), off + total);
    if (masked) {
      const mask = buf.subarray(off + headLen, off + headLen + 4);
      const out = Buffer.alloc(len);
      for (let i = 0; i < len; i++) out[i] = data[i] ^ mask[i % 4];
      data = out;
    }
    frames.push({ fin, opcode, data });
    off += total;
  }
  return { frames, rest: buf.subarray(off), error };
}

function createRelayServer(opts = {}) {
  const maxRoomSize = opts.maxRoomSize || MAX_ROOM_SIZE;
  const maxPayloadBytes = opts.maxPayloadBytes || MAX_PAYLOAD_BYTES;
  const allowedOrigins = opts.allowedOrigins
    ? new Set(opts.allowedOrigins)
    : (process.env.ALLOWED_ORIGINS ? new Set(process.env.ALLOWED_ORIGINS.split(',').map((s) => s.trim()).filter(Boolean)) : null);

  const rooms = new Map(); // roomCode -> Set<socket>
  const roomMeta = new Map(); // roomCode -> { token: string|null, roles: Map<socket, string> }

  const server = http.createServer((req, res) => {
    res.writeHead(200, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end(`Amis Baseball 1v1 PvP Relay running (${rooms.size} active rooms)\n`);
  });

  server.on('upgrade', (req, socket, head) => {
    socket.setNoDelay(true);
    const key = req.headers['sec-websocket-key'];
    if (!key) { socket.destroy(); return; }
    if (allowedOrigins && allowedOrigins.size > 0) {
      const origin = req.headers.origin || '';
      if (!allowedOrigins.has(origin)) {
        socket.write('HTTP/1.1 403 Forbidden\r\nConnection: close\r\n\r\n');
        socket.destroy();
        return;
      }
    }
    const accept = crypto.createHash('sha1').update(key + '258EAFA5-E914-47DA-95CA-C5AB0DC85B11').digest('base64');
    socket.write(
      'HTTP/1.1 101 Switching Protocols\r\n' +
      'Upgrade: websocket\r\n' +
      'Connection: Upgrade\r\n' +
      `Sec-WebSocket-Accept: ${accept}\r\n\r\n`
    );

    let joinedRoom = null;
    let stash = Buffer.alloc(0);
    let fragChunks = null;
    let fragBytes = 0;
    let msgWindowStart = Date.now();
    let msgCount = 0;

    const leave = () => {
      if (joinedRoom && rooms.has(joinedRoom)) {
        const roomName = joinedRoom;
        const set = rooms.get(roomName);
        set.delete(socket);
        const meta = roomMeta.get(roomName);
        if (meta) meta.roles.delete(socket);
        if (set.size === 0) {
          rooms.delete(roomName);
          roomMeta.delete(roomName);
        } else {
          for (const peer of set) {
            sendFrame(peer, JSON.stringify({ peer_left: roomName, peers: set.size }));
          }
        }
        joinedRoom = null;
      }
    };

    const closeWithCode = (code) => {
      const b = Buffer.alloc(2);
      b.writeUInt16BE(code, 0);
      sendControl(socket, 0x8, b);
      leave();
      socket.end();
    };

    const handleTextMessage = (raw) => {
      const now = Date.now();
      if (now - msgWindowStart > RATE_LIMIT_WINDOW_MS) {
        msgWindowStart = now;
        msgCount = 0;
      }
      msgCount += 1;
      if (msgCount > RATE_LIMIT_MAX_MSGS) {
        closeWithCode(1008); // Policy Violation (rate limit)
        return;
      }
      let obj;
      try { obj = JSON.parse(raw); } catch (_) { return; }
      if (!obj || typeof obj !== 'object') return;

      if (obj.join !== undefined) {
        const code = String(obj.join).trim().toUpperCase();
        if (!ROOM_RE.test(code)) {
          sendFrame(socket, JSON.stringify({ error: 'invalid_room_code' }));
          return;
        }
        const role = (obj.role === 'host' || obj.role === 'guest') ? obj.role : null;
        const reqToken = (typeof obj.token === 'string' && obj.token.trim()) ? obj.token.trim().slice(0, 64) : null;
        if (joinedRoom && joinedRoom !== code) leave();
        if (!rooms.has(code)) {
          rooms.set(code, new Set());
          roomMeta.set(code, { token: reqToken, roles: new Map() });
        }
        const set = rooms.get(code);
        const meta = roomMeta.get(code);
        if (!set.has(socket) && set.size >= maxRoomSize) {
          sendFrame(socket, JSON.stringify({ error: 'room_full', room: code }));
          return;
        }
        if (meta && meta.token && reqToken !== meta.token) {
          sendFrame(socket, JSON.stringify({ error: 'invalid_token', room: code }));
          return;
        }
        if (role && meta) {
          for (const [peerSock, peerRole] of meta.roles.entries()) {
            if (peerSock !== socket && peerRole === role) {
              sendFrame(socket, JSON.stringify({ error: 'role_taken', room: code, role }));
              return;
            }
          }
        }
        joinedRoom = code;
        set.add(socket);
        if (role && meta) meta.roles.set(socket, role);
        sendFrame(socket, JSON.stringify({ joined: code, peers: set.size, role: role || undefined }));
        return;
      }

      // 嚴格房間隔離：未 join 不可發訊，且禁止透過 obj.room 跨房廣播
      if (!joinedRoom || !rooms.has(joinedRoom)) {
        sendFrame(socket, JSON.stringify({ error: 'not_joined' }));
        return;
      }
      const inner = (obj.data && typeof obj.data === 'object') ? obj.data : obj;
      if (typeof inner.type !== 'string' || inner.type.length > 32) {
        sendFrame(socket, JSON.stringify({ error: 'invalid_message' }));
        return;
      }
      for (const peer of rooms.get(joinedRoom)) {
        if (peer !== socket) sendFrame(peer, raw);
      }
    };

    const onData = (chunk) => {
      if (stash.length + chunk.length > MAX_STASH_BYTES) {
        closeWithCode(1009); // Message Too Big
        return;
      }
      stash = Buffer.concat([stash, chunk]);
      const parsed = parseFrames(stash, maxPayloadBytes, true);
      if (parsed.error) {
        closeWithCode(parsed.error === 'protocol_error' ? 1002 : 1009);
        return;
      }
      stash = parsed.rest;
      for (const fr of parsed.frames) {
        if (fr.opcode === 0x8) {
          sendControl(socket, 0x8, fr.data.subarray(0, 2));
          leave();
          socket.end();
          return;
        }
        if (fr.opcode === 0x9) {
          sendControl(socket, 0xA, fr.data);
          continue;
        }
        if (fr.opcode === 0xA) {
          continue;
        }
        if (fr.opcode === 0x1) {
          if (fragChunks) { closeWithCode(1002); return; }
          if (fr.fin) {
            handleTextMessage(fr.data.toString('utf8'));
          } else {
            fragChunks = [fr.data];
            fragBytes = fr.data.length;
          }
        } else if (fr.opcode === 0x0) {
          if (!fragChunks) { closeWithCode(1002); return; }
          fragBytes += fr.data.length;
          if (fragBytes > maxPayloadBytes) {
            fragChunks = null;
            fragBytes = 0;
            closeWithCode(1009);
            return;
          }
          fragChunks.push(fr.data);
          if (fr.fin) {
            const full = Buffer.concat(fragChunks).toString('utf8');
            fragChunks = null;
            fragBytes = 0;
            handleTextMessage(full);
          }
        }
      }
    };
    socket.on('data', onData);
    if (head && head.length) onData(head);

    socket.on('end', () => { leave(); socket.end(); });
    socket.on('close', leave);
    socket.on('error', leave);
  });

  return { server, rooms };
}

if (require.main === module) {
  const PORT = Number(process.argv[2] || process.env.PORT || 8787);
  const { server } = createRelayServer();
  server.listen(PORT, () => {
    console.log(`[bb-pvp-relay] Hardened WebSocket relay listening on ws://localhost:${PORT}`);
  });
}

module.exports = { createRelayServer, parseFrames, encodeFrame, MAX_ROOM_SIZE, MAX_PAYLOAD_BYTES };
