let linkRegex = /chat\.whatsapp\.com\/([0-9A-Za-z]{20,24})(?:\|(\d{1,3})d?)?/i

let handler = async (m, { conn, text, isOwner }) => {
    if (!text) throw 'Masukkan link grup'
    text = text.replace(/[?&][^\s|]*/g, '')
    let [_, code, expired] = text.match(linkRegex) || []
    if (!code) throw 'Link invalid'

    let res = await conn.groupAcceptInvite(code)
    let gid = typeof res === 'string' ? res : res?.jid || res?.id || res?.gid
    if (!gid) throw 'Gagal dapat ID grup'

    expired = Math.floor(Math.min(999, Math.max(1, isOwner ? (expired ? parseInt(expired) : 0) : 3)))

    m.reply(`Berhasil join grup ${gid}${expired ? ` selama ${expired} hari` : ''}`)

    let chats = global.db.data.chats[gid]
    if (!chats) chats = global.db.data.chats[gid] = {}
    if (expired) chats.expired = +new Date() + expired * 1000 * 60 * 60 * 24
}

handler.help = ['join <chat.whatsapp.com/xxx>|<hari>']
handler.tags = ['owner']
handler.command = /^join$/i
handler.rowner = true

export default handler
