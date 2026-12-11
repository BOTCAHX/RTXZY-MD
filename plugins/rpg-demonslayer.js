// RPG Demonslayer (request issue #209): berburu iblis dengan pedang. Nama iblis, jurus, dan pangkat sengaja dibuat
// sendiri (bukan nama dari anime) supaya bebas masalah hak cipta. Pangkat naik dari jumlah iblis yang dikalahkan dan
// menaikkan peluang menang. Hadiah dibuat setara RPG lain, tidak memberi limit.

const COOLDOWN = 10 * 60 * 1000
const MIN_NYAWA = 80
const MIN_STAMINA = 20
const PELUANG_BOS = 0.1

const IBLIS = [
  { nama: 'Iblis Kabut', kuat: 1 },
  { nama: 'Iblis Rawa', kuat: 1 },
  { nama: 'Iblis Bayangan', kuat: 2 },
  { nama: 'Iblis Tulang', kuat: 2 },
  { nama: 'Iblis Cermin', kuat: 3 },
  { nama: 'Iblis Akar Merah', kuat: 3 },
]
const BOS = [
  { nama: 'Raja Iblis Gerhana', kuat: 5 },
  { nama: 'Ratu Iblis Seribu Mata', kuat: 5 },
]
const JURUS = ['Jurus Api Membara', 'Jurus Arus Sungai', 'Jurus Petir Kilat', 'Jurus Angin Puyuh', 'Jurus Batu Karang']
// [minimal iblis dikalahkan, nama pangkat, bonus peluang menang]
const PANGKAT = [
  [150, 'Pilar Pemburu', 0.25],
  [75, 'Pemburu Senior', 0.18],
  [30, 'Pemburu', 0.12],
  [10, 'Pemburu Muda', 0.06],
  [0, 'Pemula', 0],
]

const acak = (min, max) => Math.floor(Math.random() * (max - min + 1)) + min
const pilih = (list) => list[Math.floor(Math.random() * list.length)]
const pangkatDari = (kill) => PANGKAT.find(([min]) => kill >= min)
const waktu = (ms) => {
  const m = Math.floor(ms / 60000)
  const s = Math.floor((ms % 60000) / 1000)
  return m ? `${m} menit ${s} detik` : `${s} detik`
}

let handler = async (m, { usedPrefix: p }) => {
  const user = global.db.data.users[m.sender]
  const kill = Number(user.iblisKill) || 0
  const terakhir = Number(user.lastdemonslayer) || 0

  if (!user.sword) return m.reply(`Kamu butuh pedang untuk berburu iblis. Buat dulu dengan *${p}craft sword*`)
  if (Date.now() - terakhir < COOLDOWN) return m.reply(`Kamu masih memulihkan tenaga. Bisa berburu lagi dalam ${waktu(COOLDOWN - (Date.now() - terakhir))}.`)
  if (user.healt < MIN_NYAWA) return m.reply(`Nyawa kamu ${user.healt}, minimal ${MIN_NYAWA} untuk berburu iblis. Pulihkan dulu (misalnya *${p}heal*).`)
  if (user.stamina < MIN_STAMINA) return m.reply(`Stamina kamu ${user.stamina}, minimal ${MIN_STAMINA}. Makan dulu dengan *${p}makan*.`)

  user.lastdemonslayer = Date.now()
  const bos = Math.random() < PELUANG_BOS
  const lawan = pilih(bos ? BOS : IBLIS)
  const jurus = pilih(JURUS)
  const [, pangkat, bonus] = pangkatDari(kill)
  // Peluang menang turun untuk iblis yang lebih kuat, naik dengan pangkat. Tidak pernah 100% atau 0%.
  const peluang = Math.min(0.95, Math.max(0.15, 0.9 - lawan.kuat * 0.12 + bonus))
  const menang = Math.random() < peluang

  const luka = acak(5, 15) * lawan.kuat
  const lelah = acak(10, 20)
  user.healt = Math.max(0, user.healt - luka)
  user.stamina = Math.max(0, user.stamina - lelah)

  if (!menang) {
    return m.reply([
      `*${lawan.nama}* terlalu kuat. ${jurus} milikmu meleset dan kamu terpaksa mundur.`,
      `Nyawa -${luka}, stamina -${lelah}.`,
      `Pangkat: ${pangkat} (${kill} iblis dikalahkan)`,
    ].join('\n'))
  }

  const money = acak(2000, 6000) * lawan.kuat
  const exp = acak(150, 400) * lawan.kuat
  user.money += money
  user.exp += exp
  user.iblisKill = kill + 1
  const [, pangkatBaru] = pangkatDari(user.iblisKill)
  return m.reply([
    `Dengan *${jurus}*, kamu mengalahkan *${lawan.nama}*${bos ? ' (bos!)' : ''}.`,
    `+${money.toLocaleString('id-ID')} money, +${exp.toLocaleString('id-ID')} exp`,
    `Nyawa -${luka}, stamina -${lelah}.`,
    pangkatBaru !== pangkat ? `Naik pangkat: *${pangkatBaru}*!` : `Pangkat: ${pangkat} (${user.iblisKill} iblis dikalahkan)`,
  ].join('\n'))
}

handler.help = ['demonslayer']
handler.tags = ['rpg']
handler.command = /^(demonslayer|pemburuiblis)$/i
handler.group = true
handler.rpg = true

export default handler
