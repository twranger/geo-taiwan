#!/usr/bin/env node
/* server/bb-pvp-relay.js — 零依賴極簡 WebSocket 房號中繼伺服器（供 1v1 線上對戰自動配對使用）
 * 啟動方式：node server/bb-pvp-relay.js [port=8787]
 */
'use strict';
const http = require('http');
const crypto = require('crypto');

const PORT = Number(process.argv[2] || process.env.PORT || 8787);
const rooms = new Map(); // roomCode -> Set<socket>

function sendFrame(socket, text) {
  const payload = Buffer.from(text, 'utf8');
  const len = payload.length;
  let header;
  if (len < 126) {
    header = Buffer.from([0x81, len]);
  } else if (len < 65536) {
    header = Buffer.alloc(4);
    header[0] = 0x81; header[1] = 126; header.writeUInt16BE(len, 2);
  } else {
    header = Buffer.alloc(10);
    header[0] = 0x81; header[1] = 127; header.writeBigUInt64BE(BigInt(len), 2);
  }
  try { socket.write(Buffer.concat([header, payload])); } catch (_) {}
}

function parseFrames(buf) {
  const msgs = [];
  let off = 0;
  while (off + 2 <= buf.length) {
    const opcode = buf[off] & 0x0f;
    const masked = (buf[off + 1] & 0x80) !== 0;
    let len = buf[off + 1] & 0x7f;
    let headLen = 2;
    if (len === 126) { if (off + 4 > buf.length) break; len = buf.readUInt16BE(off + 2); headLen = 4; }
    else if (len === 127) { if (off + 10 > buf.length) break; len = Number(buf.readBigUInt64BE(off + 2)); headLen = 10; }
    const total = headLen + (masked ? 4 : 0) + len;
    if (off + total > buf.length) break;
    let data = buf.subarray(off + headLen + (masked ? 4 : 0), off + total);
    if (masked) {
      const mask = buf.subarray(off + headLen, off + headLen + 4);
      const out = Buffer.alloc(len);
      for (let i = 0; i < len; i++) out[i] = data[i] ^ mask[i % 4];
      data = out;
    }
    if (opcode === 0x1) msgs.push(data.toString('utf8'));
    off += total;
  }
  return { msgs, rest: buf.subarray(off) };
}

const server = http.createServer((req, res) => {
  res.writeHead(200, { 'Content-Type': 'text/plain; charset=utf-8' });
  res.end(`Amis Baseball 1v1 PvP Relay running (${rooms.size} active rooms)\n`);
});

server.on('upgrade', (req, socket) => {
  const key = req.headers['sec-websocket-key'];
  if (!key) { socket.destroy(); return; }
  const accept = crypto.createHash('sha1').update(key + '258EAFA5-E914-47DA-95CA-C5AB0DC85B11').digest('base64');
  socket.write(
    'HTTP/1.1 101 Switching Protocols\r\n' +
    'Upgrade: websocket\r\n' +
    'Connection: Upgrade\r\n' +
    `Sec-WebSocket-Accept: ${accept}\r\n\r\n`
  );
  let joinedRoom = null;
  let stash = Buffer.alloc(0);

  socket.on('data', (chunk) => {
    stash = Buffer.concat([stash, chunk]);
    const parsed = parseFrames(stash);
    stash = parsed.rest;
    for (const raw of parsed.msgs) {
      let obj;
      try { obj = JSON.parse(raw); } catch (_) { continue; }
      if (obj.join) {
        joinedRoom = String(obj.join).trim().toUpperCase();
        if (!rooms.has(joinedRoom)) rooms.set(joinedRoom, new Set());
        rooms.get(joinedRoom).add(socket);
        continue;
      }
      const roomKey = joinedRoom || (obj.room ? String(obj.room).trim().toUpperCase() : null);
      if (roomKey && rooms.has(roomKey)) {
        for (const peer of rooms.get(roomKey)) {
          if (peer !== socket) sendFrame(peer, raw);
        }
      }
    }
  });

  const leave = () => {
    if (joinedRoom && rooms.has(joinedRoom)) {
      rooms.get(joinedRoom).delete(socket);
      if (rooms.get(joinedRoom).size === 0) rooms.delete(joinedRoom);
    }
  };
  socket.on('close', leave);
  socket.on('error', leave);
});

server.listen(PORT, () => {
  console.log(`[bb-pvp-relay] WebSocket relay listening on ws://localhost:${PORT}`);
});
