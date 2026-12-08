//boleh dicopy kak hehe:v
// wm © BOTCAHX jangan di ilangin

import axios from 'axios';
import dns from 'node:dns';
import net from 'node:net';

const MAX_BYTES = 10 * 1024 * 1024; // 10 MB
const TIMEOUT_MS = 20000;
const MAX_REDIRECTS = 5;

function isPrivateIp(ip) {
  if (!ip) return true;
  if (ip.startsWith('::ffff:')) ip = ip.slice(7);
  if (net.isIPv4(ip)) {
    const [a, b] = ip.split('.').map(Number);
    if (a === 0 || a === 10 || a === 127) return true;
    if (a === 100 && b >= 64 && b <= 127) return true;
    if (a === 169 && b === 254) return true;
    if (a === 172 && b >= 16 && b <= 31) return true;
    if (a === 192 && b === 168) return true;
    if (a >= 224) return true;
    return false;
  }
  const low = ip.toLowerCase();
  return low === '::' || low === '::1' || low.startsWith('fc') || low.startsWith('fd') || low.startsWith('fe80');
}

async function assertPublicUrl(rawUrl) {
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
    return u;
  }
  const records = await dns.promises.lookup(host, { all: true });
  if (!records.length || records.some(r => isPrivateIp(r.address))) {
    throw new Error('Host mengarah ke IP privat/lokal yang diblokir.');
  }
  return u;
}

async function safeFetchStream(startUrl) {
  let current = startUrl;
  for (let hop = 0; hop <= MAX_REDIRECTS; hop++) {
    await assertPublicUrl(current);
    const res = await axios.get(current, {
      responseType: 'stream',
      timeout: TIMEOUT_MS,
      maxRedirects: 0,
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
    const contentLength = Number(res.headers['content-length'] || 0);
    if (contentLength > MAX_BYTES) {
      res.data.destroy();
      throw new Error(`Ukuran file melebihi batas maksimal (${formatSize(MAX_BYTES)}).`);
    }
    const chunks = [];
    let total = 0;
    for await (const chunk of res.data) {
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
