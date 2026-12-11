// Auto blokir chat pribadi (request issue #209: "auto block pc ... buat jaga-jaga nomor bot"). Nyala lewat
// `.on antipc` (owner), tersimpan di global.db.data.settings.antiPC. Owner dan user premium dikecualikan.
// Dipanggil dari handler.js sebelum hook plugin.all: true = pesan sudah ditangani, handler berhenti.

const WARNING = [
  'Bot ini tidak melayani chat pribadi.',
  'Nomor kamu diblokir otomatis. Silakan pakai bot di grup.',
].join('\n')

// Status per nomor: peringatan dan blokir dicatat terpisah, supaya blokir yang gagal dicoba lagi di pesan berikutnya
// tanpa mengirim peringatan kedua. Dilupakan setelah 1 menit, supaya nomor yang nanti dibuka blokirnya oleh owner
// diperlakukan normal lagi.
const handled = new Map()
const REMEMBER_MS = 60 * 1000

export async function blockPrivateChat(conn, m, { isOwner, isPrems }) {
  if (!global.db?.data?.settings?.antiPC) return false
  if (m.isGroup || m.fromMe || isOwner || isPrems) return false
  // Hanya chat pribadi ke nomor/LID; status, newsletter dan broadcast dibiarkan.
  if (!/@(s\.whatsapp\.net|lid)$/.test(m.chat)) return false

  const now = Date.now()
  for (const [jid, s] of handled) if (now - s.at > REMEMBER_MS) handled.delete(jid)
  let state = handled.get(m.chat)
  if (!state) handled.set(m.chat, (state = { at: now, warned: false, blocked: false, busy: false }))
  // Pesan beruntun yang datang saat pesan pertama masih diproses: cukup diabaikan.
  if (state.busy || state.blocked) return true

  state.busy = true
  try {
    if (!state.warned) {
      try {
        await conn.reply(m.chat, WARNING, m)
        state.warned = true
      } catch (e) {
        console.error('[antipc] gagal kirim peringatan:', e?.message || e)
      }
    }
    try {
      await conn.updateBlockStatus(m.chat, 'block')
      state.blocked = true
    } catch (e) {
      console.error('[antipc] gagal blokir, dicoba lagi di pesan berikutnya:', e?.message || e)
    }
  } finally {
    state.busy = false
  }
  return true
}
