const __dirname = import.meta.dirname;
import fs from 'fs'
let handler = async (m, { conn, text }) => {
  conn.hartatahta = conn.hartatahta ? conn.hartatahta : {}
  if (m.chat in conn.hartatahta) throw 'Masih ada yang sedang membuat\nTeks Harta Tahta\ndi chat ini... tunggu sampai selesai'
  else conn.hartatahta[m.chat] = true
  m.reply('_Sedang membuat..._\n*Mohon tunggu*')
  try {
    let img = await ht(text ? text : 'your title')
    conn.sendFile(m.chat, img, 'Harta Tahta.png', '*Nih*', m)
    setTimeout(() => {
      fs.unlinkSync(img)
    }, 5000);
  } finally {
    delete conn.hartatahta[m.chat]
  }
}
handler.help = ['tahta <teks>']
handler.tags = ['tools']
handler.command = /^((harta)?tahta)$/i
handler.limit = false

export default handler

import { spawn } from 'child_process'
import path from 'path'
let src = path.join(__dirname, '../src/')
let tmp = path.join(__dirname, '../tmp/')
let _font = path.join(src, 'font')
let aesthetic = path.join(src, 'Aesthetic')
function ht(text = '') {
  return new Promise((resolve, reject) => {
    let img = path.join(aesthetic, pickRandom(fs.readdirSync(aesthetic)))
    let teksFile = path.join(tmp, Date.now() + '_' + Math.random().toString(36).slice(2, 8) + '_teks.txt')
    fs.writeFileSync(teksFile, String(text || 'your title').slice(0, 200))
    let font = path.join(_font, 'Roboto-Black.ttf')
    let w = 1024
    let h = w
    let s = w + 'x' + h
    let xF = `(${noise('X', 2, w, 1)}+${noise('Y', 1, h, 1)})/2+128`
    let yF = `((${pickRandom(['', '-'])}${45 * w / 2048}*${pickRandom(['sin', 'cos'])}(X/${w}*4*PI))+${noise('X', 5, w, 0.8)}+${noise('Y', 2, h, 1)})/1.7+128`
    let fsize = 320 / 2048 * w
    let lh = 1.5
    let format = ',format=rgb24'
    let layers = [
      `[v:0]scale=${s}${format}[im]`,
      textArgs('HARTA', 'black', 'white', fsize, font, '(w-text_w)/2', `(h-text_h)/2-(text_h*${lh})`, w, h) + format + '[top]',
      textArgs('TAHTA', 'black', 'white', fsize, font, '(w-text_w)/2', `(h-text_h)/2`, w, h) + format + '[mid]',
      textArgs(teksFile, 'black', 'white', fsize, font, '(w-text_w)/2', `(h-text_h)/2+(text_h*${lh})`, w, h, true) + format + '[bot]',
      '[top][mid]blend=all_mode=addition[con]',
      '[con][bot]blend=all_mode=addition[txt]',
      `nullsrc=s=${s},geq='r=${xF}:g=${xF}:b=${xF}'[dx]`,
      `nullsrc=s=${s},geq='r=${yF}:g=${yF}:b=${yF}'[dy]`,
      '[txt][dx][dy]displace[wa]',
      '[im][wa]blend=all_mode=multiply:all_opacity=1'
    ]

    let o = 1 * new Date + '_harta_tahta.png'
    o = path.join(tmp, o)
    let args = [
      '-y',
      '-i', img,
      '-filter_complex', layers.join(';'),
      '-frames:v', '1',
      o
    ]
    let selesai = (fn, v) => {
      try { fs.unlinkSync(teksFile) } catch (e) {}
      fn(v)
    }
    spawn('ffmpeg', args)
    .on('error', e => selesai(reject, e))
    .on('close', () => {
      let hasil
      try {
        hasil = fs.readFileSync(o)
      } catch (e) {
        return selesai(reject, e)
      }
      selesai(resolve, hasil)
    })
  })
}

function noise(_var, depth = 4, s = 1024, freq) {
  let forms = []
  for (let i = 0; i < depth; i++) forms.push(
    formula(
      _var,
      freq * rand(40, 80) * (s / 2048)/ s * ((i + 1) / 5),
      rand(-Math.PI, Math.PI),
      (i + 1) / depth * 8,
      0
    )
  )
  return forms.join('+')
}

function formula(_var, freq, offset, amp, add) {
  return `(${add.toFixed(3)}+${amp.toFixed(4)}*sin(${offset.toFixed(6)}+2*PI*${_var}*${freq.toFixed(6)}))`
}

function escFilter(v) {
  return String(v).replace(/[\\']/g, m => '\\' + m)
}

function textArgs(text, background, color, size, fontfile, x = '200' , y = '200', w = 1024, h = 1024, dariFile = false) {
  let sumber = dariFile ? `textfile='${escFilter(text)}'` : `text='${escFilter(text)}'`
  return `color=${background}:s=${w}x${h},drawtext=${sumber}:fontfile='${escFilter(fontfile)}':x=${x}:y=${y}:fontsize=${size}:fontcolor=${color}`
}

function pickRandom(list) {
  return list[Math.floor(Math.random() * list.length)]
}

function rand(min, max, q = 0.001) {
  return Math.floor((Math.random() * (max - min)) / q) * q
}

