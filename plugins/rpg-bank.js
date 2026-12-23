let handler = async (m, { conn, args, usedPrefix, command }) => {
  let target = m.mentionedJid[0] || m.sender 
  let user = global.db.data.users[target]
  
  let name = user.name
  let exp = user.exp
  let limit = user.limit
  let balance = user.money
  let atm = user.bank
  let level = user.level
  let role = user.role

  let capt = `乂  *🏦 B A N K - U S E R 🏦*  乂\n\n`
  capt += `  ◦  *👤 Nama* : ${name}\n`
  capt += `  ◦  *⭐ Role* : ${role}\n`
  capt += `  ◦  *✨ Exp* : ${exp}\n`
  capt += `  ◦  *📊 Limit* : ${limit}\n`
  capt += `  ◦  *💰 Saldo* : ${balance}\n`
  capt += `  ◦  *📈 Level* : ${level}\n`
  capt += `  ◦  *🏧 ATM* : ${atm}\n\n`
  capt += `> *${usedPrefix} atm <jumlah>* untuk menabung\n`
  capt += `> *${usedPrefix} pull <jumlah>* untuk menarik uang\n`

  await conn.sendMessage(m.chat, { image: { url: 'https://img.magnific.com/free-vector/bank-composition-with-outdoor-landscape-classic-building-with-columns-car-pedestrian-silhouette-cityscape-vector-illustration_1284-82674.jpg' }, caption: capt, mentions: [m.sender] }, { quoted: m });
}

handler.help = ['bank']
handler.tags = ['rpg']
handler.command = /^bank$/
handler.rpg = true

export default handler
