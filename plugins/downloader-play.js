import fetch from 'node-fetch';

const gagalKunci = (pesan) => /apikey\s+\S+\s+not found|api key|invalid key|expired/i.test(pesan)
const gagalLimit = (pesan) => /limit|kuota|quota/i.test(pesan)

const ambil = async (url, valid = (r) => !!r, coba = 3) => {
  let gagal
  let pesan = ''
  for (let i = 0; i < coba; i++) {
    try {
      const res = await fetch(url, { timeout: 90000 });
      const json = await res.json();
      if (valid(json?.result)) return json.result;
      pesan = json?.message || json?.msg || '';
      gagal = new Error(pesan || 'Server sedang sibuk');
      if (gagalKunci(pesan)) {
        gagal.api = true;
        throw gagal;
      }
    } catch (e) {
      if (e.api) throw e;
      gagal = e;
    }
    if (i < coba - 1) await new Promise(r => setTimeout(r, 1500 * (i + 1)));
  }
  throw gagal;
};

let handler = async (m, { conn, text }) => {
  if (!text) throw 'Masukkan judul atau link YouTube!';
  await m.reply(wait);

  const link = text.match(/(?:youtu\.be\/|youtube\.com\/(?:watch\?v=|shorts\/|embed\/|live\/))([\w-]{11})/i);
  let videoId;
  let info = null;

  if (link) {
    videoId = link[1];
  } else {
    let hasil;
    try {
      hasil = await ambil(`https://api.botcahx.eu.org/api/search/yts?apikey=${btc}&query=${encodeURIComponent(text)}`, (r) => Array.isArray(r) && r.length > 0, 4);
    } catch (e) {
      const pesan = String(e.message || e);
      if (e.api && gagalKunci(pesan)) throw `Pencarian gagal: ${pesan}`;
      if (gagalLimit(pesan)) throw 'Limit API tercapai, coba lagi nanti';
      throw 'Pencarian gagal, coba lagi sebentar lagi';
    }
    if (!hasil.length) throw 'Video tidak ditemukan';
    info = hasil[0];
    videoId = info.videoId;
  }

  const url = `https://www.youtube.com/watch?v=${videoId}`;
  if (info?.duration) {
    const detik = String(info.duration).split(':').reduce((a, b) => a * 60 + Number(b), 0);
    if (detik >= 3600) throw 'Video lebih dari 1 jam!';
  }

  let hasil;
  try {
    hasil = await ambil(`https://api.botcahx.eu.org/api/dowloader/yt?url=${url}&apikey=${btc}`, (r) => r && !Array.isArray(r) && (r.mp3 || r.audio || r.url));
  } catch (e) {
    const pesan = String(e.message || e);
    if (e.api && gagalKunci(pesan)) throw `Pencarian gagal: ${pesan}`;
    if (gagalLimit(pesan)) throw 'Limit API tercapai, coba lagi nanti';
    throw 'Gagal mengunduh audio, coba lagi nanti';
  }
  const audio = hasil?.mp3 || hasil?.audio || hasil?.url;
  if (!audio) throw 'Gagal mengunduh audio, coba lagi nanti';

  let caption = '';
  caption += `∘ Title : ${info?.title || videoId}\n`;
  caption += `∘ Ext : ${info ? 'Search' : 'Link'}\n`;
  caption += `∘ ID : ${videoId}\n`;
  if (info?.duration) caption += `∘ Duration : ${info.duration}\n`;
  if (info?.views) caption += `∘ Viewers : ${info.views}\n`;
  if (info?.published_at) caption += `∘ Upload At : ${info.published_at}\n`;
  if (info?.author?.name) caption += `∘ Author : ${info.author.name}\n`;
  if (info?.description) caption += `∘ Description : ${info.description}\n`;
  caption += `∘ Url : ${url}`;

  if (info?.thumbnail) {
    try {
      await conn.sendMessage(m.chat, { image: { url: info.thumbnail }, caption, mentions: [m.sender] }, { quoted: m });
    } catch (e) {
      await conn.reply(m.chat, caption, m);
    }
  } else {
    await conn.reply(m.chat, caption, m);
  }

  await conn.sendMessage(m.chat, {
    audio: { url: audio },
    mimetype: 'audio/mpeg'
  }, { quoted: m });
};

handler.command = handler.help = ['play', 'song', 'ds'];
handler.tags = ['downloader'];
handler.exp = 0;
handler.limit = true;
handler.premium = false;

export default handler;
