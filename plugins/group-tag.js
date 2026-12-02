let handler = async (m, { conn, text, participants }) => {
    if (!m.quoted) throw `Reply pesan`

    let users = participants.map(u => u.id).filter(v => v !== conn.user.jid)
    let q = m.quoted
    let mime = (q.msg || q).mimetype || q.mediaType || ''
    let caption = text || q.text || q.caption || ''
    let jenis = /sticker/i.test(q.mtype || '') || /webp/.test(mime) ? 'sticker'
        : /image/i.test(mime) ? 'image'
        : /video/i.test(mime) ? 'video'
        : /audio/i.test(mime) ? 'audio' : ''

    if (!jenis) {
        return conn.sendMessage(m.chat, { forward: q.fakeObj, mentions: users })
    }

    let media = await q.download()
    if (!media) return conn.sendMessage(m.chat, { forward: q.fakeObj, mentions: users })

    let pesan = { mentions: users }
    if (jenis === 'image') pesan = { ...pesan, image: media, caption }
    else if (jenis === 'video') pesan = { ...pesan, video: media, caption }
    else if (jenis === 'audio') pesan = { ...pesan, audio: media, mimetype: q.mimetype || 'audio/mpeg' }
    else pesan = { ...pesan, sticker: media }

    await conn.sendMessage(m.chat, pesan)
}

handler.help = ['totag']
handler.tags = ['group']
handler.command = /^(totag|tag)$/i

handler.admin = true
handler.group = true

export default handler
