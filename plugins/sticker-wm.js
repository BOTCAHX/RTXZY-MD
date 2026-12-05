import uploadFile from '../lib/uploadFile.js'
import uploadImage from '../lib/uploadImage.js'
import fetch from 'node-fetch'
import { addExif } from '../lib/sticker.js'

const WEBP_MIME = 'image/webp'

function audioFieldOf(message) {
  const unknowns = message?.$unknowns
  if (!Array.isArray(unknowns)) return null

  for (const raw of unknowns) {
    const bytes = Buffer.from(raw)
    let tag = 0
    let shift = 0
    let index = 0
    let byte

    do {
      if (index >= bytes.length) break
      byte = bytes[index++]
      tag |= (byte & 0x7f) << shift
      shift += 7
    } while (byte & 0x80)

    if ((tag >>> 3) === 26) return unknowns
  }

  return null
}

function inspectWebp(buffer) {
  if (!Buffer.isBuffer(buffer) || buffer.length < 30) throw new Error('Hasil watermark bukan WebP.')
  if (buffer.toString('latin1', 0, 4) !== 'RIFF' || buffer.toString('latin1', 8, 12) !== 'WEBP') {
    throw new Error('Hasil watermark bukan WebP.')
  }

  const chunk = buffer.toString('latin1', 12, 16)
  if (chunk === 'VP8 ') return { width: buffer.readUInt16LE(26) & 0x3fff, height: buffer.readUInt16LE(28) & 0x3fff, animated: false }
  if (chunk === 'VP8L') {
    return {
      width: 1 + (buffer[21] | ((buffer[22] & 0x3f) << 8)),
      height: 1 + ((buffer[22] >> 6) | (buffer[23] << 2) | ((buffer[24] & 0x0f) << 10)),
      animated: false
    }
  }
  if (chunk === 'VP8X') {
    return {
      width: 1 + buffer.readUIntLE(24, 3),
      height: 1 + buffer.readUIntLE(27, 3),
      animated: (buffer[20] & 2) !== 0
    }
  }

  throw new Error('Hasil watermark bukan WebP.')
}

async function sendAudioSticker(conn, chat, origin, img, unknowns, packname) {
  const bytes = await addExif(img, packname, '')
  const meta = inspectWebp(bytes)
  const visual = await conn._client.message.upload(bytes, { type: 'image' })

  await conn.sendMessage(chat, {
    stickerMessage: {
      ...visual,
      mimetype: WEBP_MIME,
      width: meta.width,
      height: meta.height,
      isAnimated: meta.animated,
      $unknowns: unknowns
    }
  }, { quoted: origin })
}

let handler = async (m, { conn, text, usedPrefix, command}) => {
  let q = m.quoted ? m.quoted : m
  let mime = (q.msg || q).mimetype || ''
  if (!text) throw `Example ${usedPrefix} ${command} asep`;
  if (/video/g.test(mime) && (q.msg || q).seconds > 11) return m.reply('Maksimal 10 detik!')
  await m.reply(wait)
      
  try {
    let img = await q.download()
    if (!img) throw `Balas gambar/video/stiker dengan perintah ${usedPrefix} ${command}`

    let audio = /webp/.test(mime) ? audioFieldOf(q.msg || q) : null
    if (audio) {
      await sendAudioSticker(conn, m.chat, m, img, audio, text || '')
      return
    }

    let media = await uploadImage(img, "true")
    if (q.isAnimated === true) {
      let res = await fetch(`https://api.botcahx.eu.org/api/tools/webp2mp4?url=${media}&apikey=${btc}`)
      let json = await res.json()
      if (!json.result) throw 'Gagal mengubah stiker animasi ke video.'

      await conn.sendVideoAsSticker(m.chat, json.result, m, {
        packname: text || '',
        author: ''
      })
    } else {
      await conn.sendImageAsSticker(m.chat, img, m, {
        packname: text || '',
        author: ''
      })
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
