// Auto blokir chat pribadi (request issue #209: "auto block pc ... buat jaga-jaga nomor bot"). Nyala lewat
// `.on antipc` (owner), tersimpan di global.db.data.settings.antiPC. Owner dan user premium dikecualikan.
// Dipanggil dari handler.js setelah isOwner/isPrems dihitung: true = pesan sudah ditangani, handler berhenti.

const WARNING = [
  'Bot ini tidak melayani chat pribadi.',
  'Nomor kamu diblokir otomatis. Silakan pakai bot di grup.',
].join('\n')

// Satu peringatan per nomor walau dia mengirim beberapa pesan sebelum blokir berlaku. Dilupakan setelah 1 menit,
// supaya nomor yang nanti dibuka blokirnya oleh owner diperlakukan normal lagi.
const handled = new Map()
const REMEMBER_MS = 60 * 1000

export async function blockPrivateChat(conn, m, { isOwner, isPrems }) {
  if (!global.db?.data?.settings?.antiPC) return false
  if (m.isGroup || m.fromMe || isOwner || isPrems) return false
  // Hanya chat pribadi ke nomor/LID; status, newsletter dan broadcast dibiarkan.
  if (!/@(s\.whatsapp\.net|lid)$/.test(m.chat)) return false
  const now = Date.now()
  for (const [jid, at] of handled) if (now - at > REMEMBER_MS) handled.delete(jid)
  if (handled.has(m.chat)) return true
  handled.set(m.chat, now)
  try {
    await conn.reply(m.chat, WARNING, m)
  } catch (e) {
    console.error('[antipc] gagal kirim peringatan:', e?.message || e)
  }
  try {
    await conn.updateBlockStatus(m.chat, 'block')
  } catch (e) {
    console.error('[antipc] gagal blokir:', e?.message || e)
    handled.delete(m.chat) // coba lagi di pesan berikutnya
  }
  return true
}
