import fetch from 'node-fetch'

const gagalKunci = (pesan) => /apikey\s+\S+\s+not found|api key|invalid key|expired/i.test(pesan)
const gagalLimit = (pesan) => /limit|kuota|quota/i.test(pesan)

const cari = async (query) => {
  let gagal
  let kosong = false
  for (let i = 0; i < 4; i++) {
    try {
      const res = await fetch(`https://api.botcahx.eu.org/api/search/yts?apikey=${btc}&query=${encodeURIComponent(query)}`, { timeout: 20000 })
      const json = await res.json()
      if (Array.isArray(json.result) && json.result.length) return json.result
      if (json.status === true) {
        kosong = true
        gagal = undefined
      } else {
        kosong = false
        const pesan = json.message || json.msg || ''
        gagal = new Error(pesan || 'Server sedang sibuk')
        if (gagalKunci(pesan)) {
          gagal.api = true
          throw gagal
        }
      }
    } catch (e) {
      if (e.api) throw e
      kosong = false
      gagal = e
    }
    if (i < 3) await new Promise(r => setTimeout(r, 1500 * (i + 1)))
  }
  if (kosong) return []
  throw gagal
}

let handler = async (m, { text }) => {
  if (!text) throw 'Cari apa?'
  let hasil
  try {
    hasil = await cari(text)
  } catch (e) {
    const pesan = String(e.message || e)
    if (e.api && gagalKunci(pesan)) throw `Pencarian gagal: ${pesan}`
    if (gagalLimit(pesan)) throw 'Limit API tercapai, coba lagi nanti'
    throw 'Pencarian gagal, coba lagi sebentar lagi'
  }
  if (!hasil.length) throw 'Hasil tidak ditemukan'
  let teks = hasil.map((v, i) => {
    let baris = `*${i + 1}. ${v.title}*\n`
    baris += `⏱ Duration: ${v.duration}\n`
    baris += `👁 ${v.views} views\n`
    baris += `📅 Uploaded ${v.published_at}\n`
    baris += `👤 ${v.author?.name || '-'}\n`
    baris += (v.isLive ? '🔴 LIVE\n' : '') + `🔗 ${v.url}`
    return baris
  }).join('\n========================\n')
  m.reply(teks)
}
handler.help = ['', 'earch'].map(v => 'yts' + v + ' <pencarian>')
handler.tags = ['tools', 'internet', 'downloader']
handler.command = /^yts(earch)?$/i
handler.limit = true;

export default handler
