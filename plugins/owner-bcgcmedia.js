let handler = async (m, { conn, text }) => {
  const delay = time => new Promise(res => setTimeout(res, time))
  const groups = Object.entries(conn.chats || {})
    .filter(([jid, chat]) => jid.endsWith('@g.us') && chat.isChats)
    .map(v => v[0])

  const pesan = (text || m.quoted?.text || '').trim()
  if (!pesan) throw 'teksnya?'
  if (!groups.length) throw 'Tidak ada grup yang bisa dikirimi broadcast'

  await m.reply(`_Mengirim pesan broadcast ke ${groups.length} grup_`)

  const isi = `${pesan}\n${readMore}「 All Group Broadcast 」`
  let ok = 0
  const gagal = []

  for (const id of groups) {
    await delay(500)
    try {
      await conn.sendMessage(id, { text: isi })
      ok++
    } catch (e) {
      gagal.push(`${id}: ${e?.message || e}`.slice(0, 120))
    }
  }

  const lines = ['Selesai Broadcast All Group :)', `Sukses ${ok}/${groups.length} grup`]
  if (gagal.length) {
    lines.push('', `Gagal (${gagal.length}):`, ...gagal.slice(0, 10))
    if (gagal.length > 10) lines.push(`...dan ${gagal.length - 10} lainnya`)
  }

  await m.reply(lines.join('\n'))
}
handler.help = ['broadcastgroup', 'bcgc'].map(v => v + ' <teks>')
handler.tags = ['owner']
handler.command = /^(broadcast|bc)(group|grup|gc)$/i

handler.owner = true

export default handler

const more = String.fromCharCode(8206)
const readMore = more.repeat(4001)
