let handler = async (m, { conn, text }) => {
    const delay = time => new Promise(res => setTimeout(res, time))
    const pesan = m.quoted && m.quoted.text ? m.quoted.text : text
    if (!pesan) throw 'teksnya?'

    const sources = []
    const errors = []

    const addAll = (ids, from) => {
        for (const id of ids || []) {
            const jid = String(id || '')
            if (!jid.endsWith('@g.us')) continue
            if (sources.some(s => s.jid === jid)) continue
            sources.push({ jid, from })
        }
    }

    try {
        const all = await conn.groupFetchAllParticipating()
        const ids = Object.entries(all && typeof all === 'object' ? all : {}).map(([k, v]) => v?.id || v?.jid || k)
        addAll(ids, 'api')
        if (!ids.length) errors.push('groupFetchAllParticipating: 0 grup')
    } catch (e) {
        errors.push(`groupFetchAllParticipating: ${e?.message || e}`)
    }

    if (!sources.length) {
        try {
            const raw = await conn._client?.group?.queryAllGroups?.()
            const ids = (raw || []).map(g => g?.jid || g?.id).filter(Boolean)
            addAll(ids, 'client.group')
            if (!ids.length) errors.push('client.group.queryAllGroups: 0 grup')
        } catch (e) {
            errors.push(`client.group.queryAllGroups: ${e?.message || e}`)
        }
    }

    if (!sources.length) {
        try {
            addAll(Object.keys(conn.chats || {}), 'chats')
        } catch (e) {
            errors.push(`conn.chats: ${e?.message || e}`)
        }
    }

    if (!sources.length) throw `Gagal mendapatkan daftar grup.\n\n${errors.join('\n') || 'tidak ada sumber data'}`

    const total = sources.length
    await m.reply(`Mengirim Broadcast Ke ${total} Chat, Waktu Selesai ${(total * 0.5).toFixed(1)} detik`)

    let ok = 0
    const failed = []

    for (const { jid } of sources) {
        await delay(500)
        try {
            await conn.sendMessage(jid, { image: { url: 'https://telegra.ph/file/aa76cce9a61dc6f91f55a.jpg' }, caption: pesan, mentions: [m.sender] })
            ok++
        } catch (e) {
            try {
                await conn.sendMessage(jid, { text: pesan, mentions: [m.sender] })
                ok++
            } catch (e2) {
                failed.push(`${jid}: ${e2?.message || e2 || e?.message || e}`.slice(0, 120))
            }
        }
    }

    const lines = [`Sukses Mengirim Broadcast Ke ${ok}/${total} Group`]
    if (failed.length) {
        lines.push('', `Gagal (${failed.length}):`, ...failed.slice(0, 10))
        if (failed.length > 10) lines.push(`...dan ${failed.length - 10} lainnya`)
    }
    if (errors.length) lines.push('', 'Catatan sumber:', ...errors)

    await m.reply(lines.join('\n'))
}
handler.help = ['bcgcbot <teks>']
handler.tags = ['owner']
handler.command = /^((broadcastgc|bcgc)bot)$/i

handler.owner = true

export default handler
