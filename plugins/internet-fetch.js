//boleh dicopy kak hehe:v
// wm © BOTCAHX jangan di ilangin

import axios from 'axios';
import dns from 'node:dns';
import http from 'node:http';
import https from 'node:https';
import net from 'node:net';

const MAX_BYTES = 10 * 1024 * 1024; // 10 MB
const TIMEOUT_MS = 20000;
const MAX_REDIRECTS = 5;

const BLOCKED_NETS = new net.BlockList();
BLOCKED_NETS.addSubnet('0.0.0.0', 8, 'ipv4');
BLOCKED_NETS.addSubnet('10.0.0.0', 8, 'ipv4');
BLOCKED_NETS.addSubnet('100.64.0.0', 10, 'ipv4');
BLOCKED_NETS.addSubnet('127.0.0.0', 8, 'ipv4');
BLOCKED_NETS.addSubnet('169.254.0.0', 16, 'ipv4');
BLOCKED_NETS.addSubnet('172.16.0.0', 12, 'ipv4');
BLOCKED_NETS.addSubnet('192.168.0.0', 16, 'ipv4');
BLOCKED_NETS.addSubnet('224.0.0.0', 4, 'ipv4');
BLOCKED_NETS.addSubnet('240.0.0.0', 4, 'ipv4');
BLOCKED_NETS.addAddress('::', 'ipv6');
BLOCKED_NETS.addAddress('::1', 'ipv6');
BLOCKED_NETS.addSubnet('fc00::', 7, 'ipv6');
BLOCKED_NETS.addSubnet('fe80::', 10, 'ipv6');
BLOCKED_NETS.addSubnet('ff00::', 8, 'ipv6');

function decodeMappedIpv4(ip) {
  const low = ip.toLowerCase();
  const mDotted = low.match(/^(?:::ffff:|0:0:0:0:0:ffff:)(\d+\.\d+\.\d+\.\d+)$/);
  if (mDotted && net.isIPv4(mDotted[1])) return mDotted[1];
  const mHex = low.match(/^(?:::ffff:|0:0:0:0:0:ffff:)([0-9a-f]{1,4}):([0-9a-f]{1,4})$/);
  if (mHex) {
    const hi = parseInt(mHex[1], 16);
    const lo = parseInt(mHex[2], 16);
    return `${(hi >> 8) & 0xff}.${hi & 0xff}.${(lo >> 8) & 0xff}.${lo & 0xff}`;
  }
  return null;
}

function isPrivateIp(ip) {
  if (!ip) return true;
  const clean = String(ip).split('%')[0];
  const mapped = decodeMappedIpv4(clean);
  if (mapped) return BLOCKED_NETS.check(mapped, 'ipv4');
  const family = net.isIP(clean);
  if (family === 4) return BLOCKED_NETS.check(clean, 'ipv4');
  if (family === 6) return BLOCKED_NETS.check(clean, 'ipv6');
  return true;
}

async function resolvePublicIp(rawUrl) {
  let u;
  try {
    u = new URL(rawUrl);
  } catch {
    throw new Error('URL tidak valid.');
  }
  if (!['http:', 'https:'].includes(u.protocol)) {
    throw new Error('Awali *URL* dengan http:// atau https://');
  }
  const host = u.hostname.replace(/^\[|\]$/g, '');
  if (!host || host === 'localhost' || host.endsWith('.local')) {
    throw new Error('Akses ke host lokal tidak diizinkan.');
  }
  if (net.isIP(host)) {
    if (isPrivateIp(host)) throw new Error('Akses ke IP privat/lokal tidak diizinkan.');
    return host;
  }
  const records = await dns.promises.lookup(host, { all: true });
  if (!records.length || records.some(r => isPrivateIp(r.address))) {
    throw new Error('Host mengarah ke IP privat/lokal yang diblokir.');
  }
  return records[0].address;
}

function pinnedLookup(pinnedIp) {
  const clean = String(pinnedIp).split('%')[0];
  const family = net.isIPv6(clean) ? 6 : 4;
  return (_hostname, opts, cb) => {
    if (typeof opts === 'function') {
      cb = opts;
      opts = {};
    }
    if (opts?.all) return cb(null, [{ address: clean, family }]);
    return cb(null, clean, family);
  };
}

async function safeFetchStream(startUrl) {
  const ac = new AbortController();
  let activeStream = null;
  const deadline = setTimeout(() => {
    ac.abort(new Error('Waktu permintaan habis.'));
    if (activeStream) activeStream.destroy(new Error('Waktu permintaan habis.'));
  }, TIMEOUT_MS);

  try {
    let current = startUrl;
    for (let hop = 0; hop <= MAX_REDIRECTS; hop++) {
      const pinnedIp = await resolvePublicIp(current);
      const lookup = pinnedLookup(pinnedIp);
      const res = await axios.get(current, {
        responseType: 'stream',
        signal: ac.signal,
        maxRedirects: 0,
        httpAgent: new http.Agent({ lookup }),
        httpsAgent: new https.Agent({ lookup }),
        validateStatus: s => s >= 200 && s < 400,
        headers: {
          'Referer': current,
          'User-Agent': 'Mozilla/5.0 (Windows NT 6.1; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36'
        }
      });
      if (res.status >= 300 && res.status < 400 && res.headers.location) {
        res.data.destroy();
        current = new URL(res.headers.location, current).toString();
        continue;
      }
      activeStream = res.data;
      const contentLength = Number(res.headers['content-length'] || 0);
      if (contentLength > MAX_BYTES) {
        res.data.destroy();
        throw new Error(`Ukuran file melebihi batas maksimal (${formatSize(MAX_BYTES)}).`);
      }
      const chunks = [];
      let total = 0;
      for await (const chunk of res.data) {
        if (ac.signal.aborted) throw new Error('Waktu permintaan habis.');
        total += chunk.length;
        if (total > MAX_BYTES) {
          res.data.destroy();
          throw new Error(`Ukuran file melebihi batas maksimal (${formatSize(MAX_BYTES)}).`);
        }
        chunks.push(chunk);
      }
      return {
        headers: res.headers,
        buffer: Buffer.concat(chunks)
      };
    }
    throw new Error('Terlalu banyak redirect.');
  } finally {
    clearTimeout(deadline);
  }
}

let handler = async (m, { conn, text, args }) => {
  if (!/^https?:\/\//i.test(text || '')) throw 'Awali *URL* dengan http:// atau https://';
  try {
    const { headers, buffer } = await safeFetchStream(args[0]);
    const ctype = String(headers['content-type'] || '');
    if (/json/i.test(ctype)) {
      const raw = buffer.toString('utf8');
      try {
        return m.reply(JSON.stringify(JSON.parse(raw), null, 2).slice(0, 60000));
      } catch {
        return m.reply(raw.slice(0, 60000));
      }
    }
    if (/text\//i.test(ctype)) {
      return m.reply(buffer.toString('utf8').slice(0, 60000));
    }
    await conn.sendFile(m.chat, buffer, '', '', m);
  } catch (e) {
    console.log(e);
    return conn.reply(m.chat, e.message || 'Gagal mengambil URL.', m);
  }
};

handler.help = ['fetch', 'get'].map(v => v + ' <url>');
handler.tags = ['internet'];
handler.command = /^(fetch|get)$/i;

export default handler;

function formatSize(bytes) {
  if (bytes === 0) return '0 Bytes';
  const k = 1024;
  const sizes = ['Bytes', 'KB', 'MB', 'GB', 'TB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
}
