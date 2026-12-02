import fetch from 'node-fetch'

let handler = async (m, { text }) => {
  if (!text) throw 'Cari apa?'
  let res = await fetch(`https://api.botcahx.eu.org/api/search/yts?apikey=${btc}&query=${encodeURIComponent(text)}`).then(r => r.json())
  if (!res.status || !res.result?.length) throw 'Hasil tidak ditemukan'
  let teks = res.result.map((v, i) => {
    let hasil = `*${i + 1}. ${v.title}*\n`
    hasil += `⏱ Duration: ${v.duration}\n`
    hasil += `👁 ${v.views} views\n`
    hasil += `📅 Uploaded ${v.published_at}\n`
    hasil += `👤 ${v.author?.name || '-'}\n`
    hasil += (v.isLive ? '🔴 LIVE\n' : '') + `🔗 ${v.url}`
    return hasil
  }).join('\n========================\n')
  m.reply(teks)
}
handler.help = ['', 'earch'].map(v => 'yts' + v + ' <pencarian>')
handler.tags = ['tools', 'internet', 'downloader']
handler.command = /^yts(earch)?$/i
handler.limit = true;

export default handler
