// RPG Bisnis (request issue #209): beli bisnis, rekrut karyawan, upgrade, lalu kumpulkan pendapatan per menit.
// Pendapatan dihitung dari selisih waktu saat perintah dipakai (tanpa timer di latar), jadi tetap benar walau bot
// restart. Kas bisnis punya batas tampung supaya bisnis yang ditinggal lama tidak menghasilkan uang tanpa batas.

const BISNIS = {
  warung: { nama: 'Warung', harga: 50000, pendapatan: 100 },
  laundry: { nama: 'Laundry', harga: 150000, pendapatan: 250 },
  kafe: { nama: 'Kafe', harga: 400000, pendapatan: 600 },
  minimarket: { nama: 'Minimarket', harga: 1000000, pendapatan: 1500 },
  pabrik: { nama: 'Pabrik', harga: 3000000, pendapatan: 4000 },
}
const MAX_LEVEL = 10
const KARYAWAN_PER_LEVEL = 2 // kapasitas karyawan = level x 2
const BONUS_KARYAWAN = 0.25 // tiap karyawan menambah 25% pendapatan dasar
const KAS_MENIT = 12 * 60 // kas penuh setelah 12 jam tidak diambil

const rupiah = (n) => Math.floor(n).toLocaleString('id-ID')

// Pendapatan per menit: pendapatan dasar x level, ditambah bonus tiap karyawan.
const ratePerMenit = (b) => {
  const base = BISNIS[b.jenis].pendapatan
  return base * b.level + base * BONUS_KARYAWAN * b.karyawan
}
const kapasitasKas = (b) => ratePerMenit(b) * KAS_MENIT
const maxKaryawan = (b) => b.level * KARYAWAN_PER_LEVEL
const biayaUpgrade = (b) => BISNIS[b.jenis].harga * b.level
const biayaRekrut = (b) => BISNIS[b.jenis].pendapatan * 20 * (b.karyawan + 1)

// Masukkan pendapatan sejak terakhir dihitung ke kas (maksimal kapasitas). Dipanggil sebelum level/karyawan berubah
// supaya menit yang sudah berjalan dihitung dengan tarif lama.
function hitungKas(b, now = Date.now()) {
  const menit = Math.max(0, (now - b.terakhir) / 60000)
  b.kas = Math.min(kapasitasKas(b), b.kas + ratePerMenit(b) * menit)
  b.terakhir = now
}

function bantuan(p) {
  return [
    '*RPG Bisnis*',
    `${p}bisnis market - daftar bisnis yang bisa dibeli`,
    `${p}bisnis beli <jenis> - beli bisnis (contoh: ${p}bisnis beli warung)`,
    `${p}bisnis info - pendapatan, karyawan, dan kas bisnismu`,
    `${p}bisnis hire - rekrut 1 karyawan (pendapatan naik)`,
    `${p}bisnis upgrade - naikkan level (pendapatan dan kapasitas karyawan naik)`,
    `${p}bisnis ambil - pindahkan kas bisnis ke money`,
  ].join('\n')
}

let handler = async (m, { args, usedPrefix: p }) => {
  const user = global.db.data.users[m.sender]
  const sub = (args[0] || '').toLowerCase()
  const b = user.bisnis && BISNIS[user.bisnis.jenis] ? user.bisnis : null
  const now = Date.now()

  if (sub === 'market') {
    const daftar = Object.entries(BISNIS).map(([id, x]) => `• *${id}* - harga ${rupiah(x.harga)}, pendapatan dasar ${rupiah(x.pendapatan)}/menit`)
    return m.reply(['*Market Bisnis*', ...daftar, '', `Beli: ${p}bisnis beli <jenis>`].join('\n'))
  }

  if (sub === 'beli') {
    if (b) return m.reply(`Kamu sudah punya bisnis *${BISNIS[b.jenis].nama}*. Kembangkan dengan ${p}bisnis upgrade dan ${p}bisnis hire.`)
    const jenis = (args[1] || '').toLowerCase()
    const pilihan = BISNIS[jenis]
    if (!pilihan) return m.reply(`Jenis bisnis tidak ada. Lihat daftarnya dengan ${p}bisnis market`)
    if (user.money < pilihan.harga) return m.reply(`Money kamu kurang. Harga ${pilihan.nama}: ${rupiah(pilihan.harga)}, money kamu: ${rupiah(user.money)}`)
    user.money -= pilihan.harga
    user.bisnis = { jenis, level: 1, karyawan: 0, kas: 0, terakhir: now }
    return m.reply(`Selamat, kamu membeli *${pilihan.nama}*! Pendapatan ${rupiah(ratePerMenit(user.bisnis))}/menit.\nAmbil hasilnya dengan ${p}bisnis ambil`)
  }

  if (!['info', 'hire', 'upgrade', 'ambil'].includes(sub)) return m.reply(bantuan(p))
  if (!b) return m.reply(`Kamu belum punya bisnis. Lihat pilihan dengan ${p}bisnis market`)
  hitungKas(b, now)

  if (sub === 'info') {
    const penuh = b.kas >= kapasitasKas(b)
    return m.reply([
      `*${BISNIS[b.jenis].nama}* (level ${b.level}/${MAX_LEVEL})`,
      `Karyawan: ${b.karyawan}/${maxKaryawan(b)}`,
      `Pendapatan: ${rupiah(ratePerMenit(b))}/menit`,
      `Kas: ${rupiah(b.kas)} / ${rupiah(kapasitasKas(b))}${penuh ? ' (PENUH, segera ambil)' : ''}`,
      '',
      b.level < MAX_LEVEL ? `Upgrade berikutnya: ${rupiah(biayaUpgrade(b))}` : 'Level sudah maksimal',
      b.karyawan < maxKaryawan(b) ? `Rekrut karyawan: ${rupiah(biayaRekrut(b))}` : 'Karyawan penuh, upgrade untuk menambah kapasitas',
    ].join('\n'))
  }

  if (sub === 'ambil') {
    const hasil = Math.floor(b.kas)
    if (hasil < 1) return m.reply('Kas bisnis masih kosong, tunggu beberapa menit lagi.')
    b.kas -= hasil
    user.money += hasil
    return m.reply(`Kamu mengambil ${rupiah(hasil)} money dari ${BISNIS[b.jenis].nama}.`)
  }

  if (sub === 'hire') {
    if (b.karyawan >= maxKaryawan(b)) return m.reply(`Karyawan sudah penuh (${b.karyawan}/${maxKaryawan(b)}). Upgrade bisnis dulu dengan ${p}bisnis upgrade`)
    const biaya = biayaRekrut(b)
    if (user.money < biaya) return m.reply(`Money kamu kurang. Biaya rekrut: ${rupiah(biaya)}, money kamu: ${rupiah(user.money)}`)
    user.money -= biaya
    b.karyawan += 1
    return m.reply(`Karyawan baru direkrut (${b.karyawan}/${maxKaryawan(b)}). Pendapatan sekarang ${rupiah(ratePerMenit(b))}/menit.`)
  }

  // upgrade
  if (b.level >= MAX_LEVEL) return m.reply('Bisnismu sudah level maksimal.')
  const biaya = biayaUpgrade(b)
  if (user.money < biaya) return m.reply(`Money kamu kurang. Biaya upgrade: ${rupiah(biaya)}, money kamu: ${rupiah(user.money)}`)
  user.money -= biaya
  b.level += 1
  return m.reply(`${BISNIS[b.jenis].nama} naik ke level ${b.level}! Pendapatan ${rupiah(ratePerMenit(b))}/menit, kapasitas karyawan ${maxKaryawan(b)}.`)
}

handler.help = ['bisnis']
handler.tags = ['rpg']
handler.command = /^(bisnis)$/i
handler.group = true
handler.rpg = true

export default handler
