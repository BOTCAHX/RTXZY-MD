import uploadImage from '../lib/uploadImage.js'
import fetch from 'node-fetch'
import { proto } from '../lib/simple.js'
import { addExif } from '../lib/sticker.js'

const WEBP_MIME = 'image/webp'
const OPUS_MIME = 'audio/ogg; codecs=opus'

function varint(value) {
  const bytes = []
  let rest = value
  do {
    const chunk = rest & 0x7f
    rest = Math.floor(rest / 128)
    bytes.push(rest ? chunk | 0x80 : chunk)
  } while (rest)
  return bytes
}

function lengthDelimited(id, payload) {
  return Uint8Array.from([...varint((id << 3) | 2), ...varint(payload.length), ...payload])
}

function readVarint(buf, offset = 0) {
  let value = 0
  let shift = 0
  let pos = offset
  while (pos < buf.length) {
    const byte = buf[pos++]
    value += (byte & 0x7f) * Math.pow(2, shift)
    if ((byte & 0x80) === 0) return { value, nextOffset: pos }
    shift += 7
    if (shift > 49) break
  }
  return null
}

function fieldOf(unknowns, fieldId) {
  if (!Array.isArray(unknowns)) return null

  for (const entry of unknowns) {
    if (!entry) continue

    if (ArrayBuffer.isView(entry) || Array.isArray(entry)) {
      const bytes = Uint8Array.from(entry)
      const tag = readVarint(bytes, 0)
      if (!tag) continue
      const field = Math.floor(tag.value / 8)
      if (field !== fieldId || (tag.value & 7) !== 2) continue
      const len = readVarint(bytes, tag.nextOffset)
      if (len && len.nextOffset + len.value <= bytes.length) {
        return bytes.subarray(len.nextOffset, len.nextOffset + len.value)
      }
      continue
    }

    if (typeof entry === 'object') {
      const field = Number(entry.fieldNo ?? entry.fieldNumber ?? entry.field ?? entry.number ?? 0)
      const data = entry.data ?? entry.value ?? entry.bytes
      if (field === fieldId && data) return Uint8Array.from(data)
    }
  }

  return null
}

function unwrap(node) {
  let cur = node
  for (let i = 0; i < 6 && cur && typeof cur === 'object'; i++) {
    const fpBytes = fieldOf(cur.$unknowns || cur.unknownFields, 134)
    if (fpBytes && proto?.Message?.FutureProofMessage) {
      try {
        const fp = proto.Message.FutureProofMessage.decode(fpBytes)
        if (fp?.message) {
          cur = fp.message
          continue
        }
      } catch {}
    }

    const next =
      cur.audioStickerMessage?.message ||
      cur.futureProofMessage?.message ||
      cur.ephemeralMessage?.message ||
      cur.viewOnceMessageV2?.message ||
      cur.viewOnceMessage?.message ||
      cur.documentWithCaptionMessage?.message ||
      cur.editedMessage?.message
    if (!next) break
    cur = next
  }
  return cur || {}
}

function looksWebp(buffer) {
  return Buffer.isBuffer(buffer) &&
    buffer.length > 29 &&
    buffer.toString('latin1', 0, 4) === 'RIFF' &&
    buffer.toString('latin1', 8, 12) === 'WEBP'
}

function isSticker(v) {
  return !!v && typeof v === 'object' && (typeof v.url === 'string' || typeof v.directPath === 'string' || !!v.mediaKey) &&
    (!v.mimetype || /webp/i.test(v.mimetype))
}

function stickerOf(node) {
  if (!node) return null
  const candidates = [
    node.message,
    node.fakeObj?.message,
    node.msg && typeof node.msg === 'object' ? node.msg : null,
    node
  ]

  for (const cand of candidates) {
    if (!cand || typeof cand !== 'object') continue
    const raw = unwrap(cand)
    if (raw?.stickerMessage && typeof raw.stickerMessage === 'object') return raw.stickerMessage
    if (isSticker(raw)) return raw
  }

  return null
}

function embeddedAudio(node) {
  const sticker = stickerOf(node)
  if (!sticker) return null

  if (sticker.audioMessage && typeof sticker.audioMessage === 'object') {
    return { decoded: sticker.audioMessage, rawBytes: null }
  }

  const rawBytes = fieldOf(sticker.$unknowns || sticker.unknownFields, 26)
  if (!rawBytes?.length) return null

  try {
    return { decoded: proto.Message.AudioMessage.decode(rawBytes), rawBytes }
  } catch {
    return { decoded: null, rawBytes }
  }
}

function inspectWebp(buffer) {
  if (!looksWebp(buffer) || buffer.length < 30) throw new Error('Hasil watermark bukan WebP.')
  switch (buffer.toString('latin1', 12, 16)) {
    case 'VP8 ':
      return { width: buffer.readUInt16LE(26) & 0x3fff, height: buffer.readUInt16LE(28) & 0x3fff, animated: false }
    case 'VP8L':
      return {
        width: 1 + (buffer[21] | ((buffer[22] & 0x3f) << 8)),
        height: 1 + ((buffer[22] >> 6) | (buffer[23] << 2) | ((buffer[24] & 0x0f) << 10)),
        animated: false
      }
    case 'VP8X':
      return {
        width: 1 + buffer.readUIntLE(24, 3),
        height: 1 + buffer.readUIntLE(27, 3),
        animated: (buffer[20] & 2) !== 0
      }
    default:
      return { width: 512, height: 512, animated: buffer.includes(Buffer.from('ANIM')) }
  }
}

function audioSource(d) {
  return {
    url: d.url,
    directPath: d.directPath,
    mediaKey: d.mediaKey,
    fileSha256: d.fileSha256,
    fileEncSha256: d.fileEncSha256,
    fileLength: d.fileLength,
    mediaKeyTimestamp: d.mediaKeyTimestamp,
    mimetype: d.mimetype || OPUS_MIME,
    seconds: d.seconds,
    ptt: true,
    waveform: d.waveform
  }
}

async function buildAudioField(bridge, audio) {
  if (audio?.decoded && bridge?.message?.downloadBytes && bridge?.message?.upload) {
    try {
      const bytes = await bridge.message.downloadBytes({ audioMessage: audioSource(audio.decoded) })
      if (bytes?.length) {
        const uploaded = await bridge.message.upload(Buffer.from(bytes), { type: 'audio' })
        return proto.Message.AudioMessage.encode({
          ...uploaded,
          mimetype: audio.decoded.mimetype || OPUS_MIME,
          seconds: audio.decoded.seconds,
          ptt: true
        }).finish()
      }
    } catch {}
  }

  return audio?.rawBytes?.length ? audio.rawBytes : null
}

async function sendAudioSticker(conn, chat, origin, img, packname, author, audio) {
  const stamped = await addExif(img, packname, author).catch(() => img)
  const finalWebp = looksWebp(stamped) ? stamped : img
  const meta = inspectWebp(finalWebp)

  const bridge = conn._client
  const visual = await bridge.message.upload(finalWebp, { type: 'image' })
  const sound = await buildAudioField(bridge, audio)

  const stickerMessage = {
    ...visual,
    mimetype: WEBP_MIME,
    width: meta.width,
    height: meta.height,
    isAnimated: meta.animated
  }
  if (sound?.length) stickerMessage.$unknowns = [lengthDelimited(26, sound)]

  await conn.sendMessage(chat, { stickerMessage }, { quoted: origin })
}

let handler = async (m, { conn, text, usedPrefix, command }) => {
  let q = m.quoted ? m.quoted : m
  let mime = (q.msg || q).mimetype || ''
  if (!text) throw `Example ${usedPrefix} ${command} asep`;
  if (/video/g.test(mime) && (q.msg || q).seconds > 11) return m.reply('Maksimal 10 detik!')
  await m.reply(wait)

  try {
    let img = null
    if (typeof q.download === 'function') img = await q.download().catch(() => null)
    if (!img?.length) {
      const sticker = stickerOf(q) || stickerOf(q.fakeObj)
      if (sticker && conn._client?.message?.downloadBytes) {
        const bytes = await conn._client.message.downloadBytes({ stickerMessage: sticker }).catch(() => null)
        if (bytes?.length) img = Buffer.from(bytes)
      }
    }
    if (!img?.length) throw `Balas gambar/video/stiker dengan perintah ${usedPrefix} ${command}`

    const audio = /webp/i.test(mime) ? embeddedAudio(q) : null
    if (audio && looksWebp(img)) {
      await sendAudioSticker(conn, m.chat, m, img, text || '', '', audio)
      return
    }

    let media = await uploadImage(img, "true").catch(() => null)
    let sticker = {
      packname: text || '',
      author: ''
    }
    if ((q.msg || q).isAnimated === true) {
      let video = null
      try {
        let res = await fetch(`https://api.botcahx.eu.org/api/tools/webp2mp4?url=${media}&apikey=${btc}`)
        let json = await res.json()
        video = json?.result || null
      } catch {}

      if (video) {
        await conn.sendVideoAsSticker(m.chat, video, m, sticker)
      } else {
        await conn.sendImageAsSticker(m.chat, img, m, sticker)
      }
    } else {
      await conn.sendImageAsSticker(m.chat, img, m, sticker)
    }
  } catch (e) {
    console.log(e)
    throw `Gagal! Balas gambar/video dengan caption *${usedPrefix} ${command}*`
  }
}

handler.help = ['wm', 'watermark']
handler.tags = ['sticker']
handler.command = /^wm|watermark?$/i
handler.limit = true;

export default handler
