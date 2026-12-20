import fetch from 'node-fetch';

let handler = async (m, {
  conn,
  args,
  text,
  usedPrefix,
  command
}) => {
  if (command == 'ffstalk') {
    if (!text) throw `Example : ${usedPrefix + command} 919044185`;
    m.reply(wait);
    try {
      let ff = await fetch(`https://api.botcahx.eu.org/api/stalk/ff?id=${text}&apikey=${btc}`).then(res => res.json());
      if (!ff.status || !ff.result) throw 'Failed to fetch Free Fire data';
      let r = ff.result;
      let caption = `*F R E E  F I R E  S T A L K*\n\n`;
      caption += `*Open ID:* ${r.open_id || '-'}\n`;
      caption += `*Player ID:* ${r.player_id || '-'}\n`;
      caption += `*Nickname:* ${r.nickname || '-'}\n`;
      caption += `*Region:* ${r.region || '-'}`;
      await conn.sendFile(m.chat, r.img_url, 'ffstalk.jpg', caption, m);
    } catch (e) {
      console.log(e);
      throw eror;
    }
  }
  if (command == 'mlstalk') {
    if (text.length < 2) throw `Contoh: ${usedPrefix + command} 2480197|2001`;
    m.reply(wait);
    let [id, server] = text.split('|');
    try {
      let ml = await fetch(`https://api.botcahx.eu.org/api/stalk/ml?id=${id}&server=${server}&apikey=${btc}`).then(res => res.json());
      await conn.reply(m.chat, `*ID:* ${ml.result.user_id}\n*Server:* ${ml.result.server_id}\n*Username:* ${ml.result.userName}\n*Region:* ${ml.result.country}`, m);
    } catch (e) {
      console.log(e);
      throw eror;
    }
  }
  if (command == 'mlstalk2') {
    if (text.length < 2) throw `Contoh: ${usedPrefix + command} 214885010|2253`;
    m.reply(wait);
    let [id, server] = text.split('|');
    try {
      let ml = await fetch(`https://api.botcahx.eu.org/api/stalk/ml-v2?id=${id}&server=${server}&apikey=${btc}`).then(res => res.json());
      if (!ml.status) throw 'Failed to fetch Mobile Legends data';
      let result = ml.result.data.stalk_info;
      let shopData = ml.result.data.categorized_shop;
      let caption = `*M O B I L E  L E G E N D S  (V2)*\n\n`;
      caption += `*User ID:* ${result.user_id}\n`;
      caption += `*Server:* ${result.zone_id}\n`;
      caption += `*Nickname:* ${result.nickname}\n`;
      caption += `*Country:* ${result.region_name || result.region_code}${result.region_flag ? ' ' + result.region_flag : ''}\n\n`;
      caption += `*Diamond Packs:*\n`;
      result.shop_data.diamond.goods.forEach(good => {
        caption += `- ${good.title}: ${good.limits.reached ? 'Reached' : 'Available'}, Inventory: ${good.limits.inventory}\n`;
      });
      caption += `\n*Event Packs:*\n`;
      result.shop_data.event.goods.forEach(good => {
        caption += `- ${good.title}: ${good.limits.reached ? 'Reached' : 'Available'}, Inventory: ${good.limits.inventory}\n`;
      });
      caption += `\n*Weekly Pass:*\n`;
      shopData.weeklyPass.items.forEach(item => {
        caption += `- ${item.title}: ${item.limits.reached_limit ? 'Reached' : 'Available'}\n`;
      });
      caption += `\n*Diamond Packs (Categorized):*\n`;
      shopData.diamondPacks.items.forEach(item => {
        caption += `- ${item.title}: ${item.limits.reached_limit ? 'Reached' : 'Available'}\n`;
      });
      caption += `\n*First Charge Bonus:*\n`;
      shopData.firstCharge.items.forEach(item => {
        caption += `- ${item.title}: ${item.limits.reached_limit ? 'Reached' : 'Available'}\n`;
      });
      caption += `\n*Special Offers:*\n`;
      if (shopData.specialOffers.items.length === 0) {
        caption += `- No special offers available\n`;
      } else {
        shopData.specialOffers.items.forEach(item => {
          caption += `- ${item.title}: ${item.limits.reached_limit ? 'Reached' : 'Available'}\n`;
        });
      }
      caption += `\n*Other Items:*\n`;
      if (shopData.other.items.length === 0) {
        caption += `- No other items available\n`;
      } else {
        shopData.other.items.forEach(item => {
          caption += `- ${item.title}: ${item.limits.reached_limit ? 'Reached' : 'Available'}\n`;
        });
      }
      await conn.reply(m.chat, caption, m);
    } catch (e) {
      console.log(e);
      throw eror;
    }
  }
  if (command == 'mlstalk3') {
    if (!text) throw `Contoh: ${usedPrefix + command} 1242830115|13999`;
    m.reply(wait);
    let [id, server] = text.split('|').map(v => (v || '').trim());
    if (!id || !server) throw `Format salah. Contoh: ${usedPrefix + command} 1242830115|13999`;
    try {
      let res = await fetch(`https://api.botcahx.eu.org/api/stalk/ml-v3?id=${encodeURIComponent(id)}&server=${encodeURIComponent(server)}&apikey=${btc}`).then(r => r.json());
      if (!res.status || !res.result) throw (res.message || 'Akun tidak ditemukan, periksa ID dan server');
      let { profile, stats } = res.result;

      const waktu = (detik) => (detik ? new Date(detik * 1000).toLocaleString('id-ID', { timeZone: 'Asia/Jakarta' }) + ' WIB' : '');
      const tanggal = (iso) => (iso ? new Date(iso).toLocaleString('id-ID', { timeZone: 'Asia/Jakarta' }) + ' WIB' : '');
      const baris = (label, value) => {
        if (value === null || value === undefined || value === '' || (Array.isArray(value) && value.length === 0)) return '';
        return `• ${label}: ${value}\n`;
      };
      const judul = (t) => `\n*${t}*\n`;
      const durasi = (s) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
      const kubu = (n) => ({ red: 'Merah', blue: 'Biru' }[n] || n);
      const rinci = (obj) => Object.values(obj).filter(v => v !== null && v !== undefined && typeof v !== 'object').join(' | ') || '-';

      let caption = `*M O B I L E  L E G E N D S  (V3)*\n`;
      caption += baris('Nama', profile.name);
      caption += baris('ID', profile.roleId);
      caption += baris('Server', profile.zoneId);

      caption += judul('PROFIL');
      caption += baris('Level', `${profile.level}${profile.levelLegacy ? ` (legacy ${profile.levelLegacy})` : ''}`);
      if (profile.rank) caption += baris('Rank', `${profile.rank.fullName} - ${profile.rank.stars} bintang`);
      if (profile.highestRank) caption += baris('Rank Tertinggi', `${profile.highestRank.fullName} - ${profile.highestRank.stars} bintang`);
      caption += baris('Rank Point', profile.rankPoints === null || profile.rankPoints === undefined ? '' : `${profile.rankPoints} (tertinggi ${profile.highestRankPoints || 0})`);
      caption += baris('PVP Rank', profile.pvpRank);
      caption += baris('Total Match', profile.totalMatches);
      caption += baris('Battle Likes', profile.battleLikes);
      caption += baris('Followers', profile.followers);
      caption += baris('Following', profile.following);
      caption += baris('Likes', profile.likes);
      caption += baris('Pengunjung', profile.watcherNum);
      caption += baris('Hero Dimiliki', profile.heroCount);
      caption += baris('Skin Dimiliki', profile.skinCount);
      caption += baris('Achievement', profile.achievementScore);
      caption += baris('Credit Score', profile.creditScore);
      caption += baris('Gender', profile.genderName);
      caption += baris('Status', profile.statusName);
      caption += baris('Akun Resmi', profile.certified ? 'Ya' : 'Tidak');
      caption += baris('Verifikasi', profile.verification);
      caption += baris('Region', `${profile.regionName || ''}${profile.countryCode ? ` (${profile.countryCode.toUpperCase()})` : ''}`);
      caption += baris('Tim', profile.teamId && profile.teamId !== '0' ? profile.teamId : '');
      caption += baris('Status Login Terakhir', waktu(profile.lastLogin));
      if (profile.title && Array.isArray(profile.title['3']) && profile.title['3'][0]) {
        const bagian = String(profile.title['3'][0]).split('|');
        caption += baris('Gelar', `${bagian[2] || bagian[1] || '-'}${profile.title['2'] ? ` (sampai ${waktu(profile.title['2'])})` : ''}`);
      }
      if (profile.nameDisplay) {
        caption += baris('Gelar Aktif', profile.nameDisplay.title);
        caption += baris('Tag Nama', profile.nameDisplay.tag);
      }
      if (profile.mcl) {
        caption += baris('MCL Weekly', profile.mcl.weekly && profile.mcl.weekly.length ? profile.mcl.weekly.join(', ') : '');
        caption += baris('MCL Season', profile.mcl.season && profile.mcl.season.length ? profile.mcl.season.join(', ') : '');
      }
      caption += baris('Terdaftar', profile.registeredAtWib || tanggal(profile.registeredAt));
      caption += baris('Dibuat (perkiraan)', tanggal(profile.createdAtGuess || profile.firstSeenAt));
      caption += baris('Umur Akun', profile.accountAge ? profile.accountAge.text : '');
      caption += baris('Skin Pertama', profile.firstUnlock && profile.firstUnlock.skinId ? `${profile.firstUnlock.skinId}${profile.firstUnlock.tag4 ? ` (${tanggal(profile.firstUnlock.tag4.iso)})` : ''}` : '');

      caption += judul(`KOLEKSI SKIN (${profile.skinCount || 0})`);
      if (profile.collection) {
        caption += baris('Level Koleksi', `${profile.collection.levelName} (${profile.collection.level})`);
        caption += baris('Poin Koleksi', `${profile.collection.points}/${profile.collection.nextLevelPoints}`);
        if (profile.collection.qualities) caption += baris('Kualitas', `${profile.collection.qualities.common} common, ${profile.collection.qualities.exceptional} exceptional`);
        caption += baris('Kualitas Maksimal', profile.collection.maxedQualities);
        caption += baris('Season Koleksi', profile.collection.season);
      }
      if (Array.isArray(profile.ownedSkins) && profile.ownedSkins.length) {
        profile.ownedSkins.forEach((skin, i) => {
          if (!skin.hero && !skin.name) {
            caption += `${i + 1}. Skin ${skin.id} (detail tidak tersedia)\n`;
            return;
          }
          const ket = [skin.rarity, skin.label].filter(Boolean).join(' / ');
          caption += `${i + 1}. ${skin.hero} - ${skin.name}${ket ? ` (${ket})` : ''}\n`;
        });
      } else {
        caption += `- (kosong)\n`;
      }

      if (profile.emblem && profile.emblem['0'] && profile.emblem['0'].length) {
        caption += judul('EMBLEM');
        profile.emblem['0'].forEach((em, i) => {
          caption += `• Emblem ${i + 1}: level ${em['1']}, poin ${em['4']}\n`;
          if (Array.isArray(em['3']) && em['3'].length) {
            caption += `   Talent: ${em['3'].map(t => `${t['0']} (${t['1']})`).join(', ')}\n`;
          }
          if (em['2'] && em['2']['1']) caption += `   Bonus: ${em['2']['1']}\n`;
        });
      }

      if (Array.isArray(profile.visitors) && profile.visitors.length) {
        caption += judul('PENGUNJUNG PROFIL');
        profile.visitors.forEach((v, i) => {
          caption += `${i + 1}. ${v.roleId} (server ${v.zoneId}) - level ${v.level}\n`;
        });
      }

      if (Array.isArray(profile.affinity) && profile.affinity.length) {
        caption += judul('AFFINITY');
        profile.affinity.forEach((a, i) => {
          caption += `${i + 1}. ${typeof a === 'object' ? rinci(a) : a}\n`;
        });
      }
      if (Array.isArray(res.result.history) && res.result.history.length) {
        caption += judul('HISTORY');
        res.result.history.forEach((h, i) => {
          caption += `${i + 1}. ${typeof h === 'object' ? rinci(h) : h}\n`;
        });
      }
      if (res.result.errors && Object.keys(res.result.errors).length) {
        caption += judul('CATATAN API');
        Object.keys(res.result.errors).forEach(k => {
          caption += `• ${k}: ${res.result.errors[k]}\n`;
        });
      }

      caption += judul('STATISTIK');
      caption += baris('Total Match', stats.totalMatches);
      caption += baris('Menang', stats.wins);
      caption += baris('Kalah', stats.losses);
      caption += baris('Winrate', `${stats.winRate}%`);
      caption += baris('Match Minggu Ini', stats.weekMatches);
      caption += baris('Reputasi', stats.reputation);
      caption += baris('MVP', stats.mvp);
      caption += baris('Kalah tapi MVP', stats.loseMvp);
      caption += baris('Poin Mingguan', stats.weekScore);
      if (stats.kills) {
        caption += baris('Double Kill', stats.kills.double);
        caption += baris('Triple Kill', stats.kills.triple);
        caption += baris('Quadra Kill', stats.kills.quadra);
        caption += baris('Penta Kill', stats.kills.penta);
        caption += baris('Kill 5+', stats.kills.overFive);
      }
      if (stats.avg) {
        caption += baris('Rata-rata KDA', stats.avg.kda);
        caption += baris('Rata-rata Bantuan', stats.avg.join);
        caption += baris('Rata-rata Gold', stats.avg.money);
        caption += baris('Rata-rata Damage', stats.avg.damage);
        caption += baris('Rata-rata Damage Diterima', stats.avg.taken);
        caption += baris('Rata-rata Damage Tower', stats.avg.tower);
      }

      if (Array.isArray(stats.topHeroes) && stats.topHeroes.length) {
        caption += judul('HERO TERBAIK');
        stats.topHeroes.forEach((h, i) => {
          caption += `${i + 1}. ${h.hero} - ${h.matches} match, ${h.wins} menang (${h.winRate}%)\n`;
          if (h.skinName) caption += `   Skin: ${h.skinName}${h.skinId ? ` (ID ${h.skinId})` : ''}\n`;
        });
      }

      if (Array.isArray(stats.heroes) && stats.heroes.length) {
        caption += judul(`SEMUA HERO (${stats.heroCount || stats.heroes.length})`);
        stats.heroes.forEach((h, i) => {
          caption += `${i + 1}. ${h.hero} - ${h.matches} match, ${h.wins} menang`;
          caption += h.skinName ? ` | Skin: ${h.skinName}\n` : `\n`;
        });
      }

      if (Array.isArray(stats.matches) && stats.matches.length) {
        caption += judul('MATCH TERAKHIR');
        stats.matches.forEach((mt, i) => {
          const d = mt.detail || {};
          caption += `\n${i + 1}. ${mt.result === 'win' ? 'MENANG' : 'KALAH'} - ${mt.pvpTypeName} - ${durasi(mt.duration)}\n`;
          caption += baris('Waktu', waktu(mt.time));
          caption += baris('Kubu Menang', kubu(mt.winCampName));
          caption += baris('Hero', `${d.hero} (ID ${d.heroId})`);
          caption += baris('KDA', `${d.kills || 0}/${d.deaths || 0}/${d.assists || 0}`);
          caption += baris('Camp', kubu(d.campName));
          caption += baris('Gold', d.money);
          caption += baris('Monster', d.monsters);
          caption += baris('Damage Hero', d.heroDamage);
          caption += baris('Damage Tower', d.towerDamage);
          caption += baris('Kill Beruntun Terbaik', d.maxKillNoDeath);
          const item = Array.isArray(d.equipment) ? d.equipment.filter(v => v) : [];
          if (item.length) caption += baris('Item', item.join(', '));
        });
      }

      if (stats.byType) {
        const modeAda = Object.keys(stats.byType).filter(k => stats.byType[k].matches > 0);
        if (modeAda.length) {
          caption += judul('REKAP PER MODE');
          modeAda.forEach(k => {
            const t = stats.byType[k];
            caption += `\n• ${t.mode} - ${t.matches} match, ${t.wins} menang, ${t.mvp} MVP\n`;
            if (t.avg) {
              caption += `   KDA ${t.avg.kda} | Bantuan ${t.avg.join} | Gold ${t.avg.money}\n`;
              caption += `   Damage ${t.avg.damage} | Diterima ${t.avg.taken} | Tower ${t.avg.tower}\n`;
            }
          });
        }
      }

      await conn.reply(m.chat, caption, m);
    } catch (e) {
      console.log(e);
      throw (typeof e === 'string' ? e : eror);
    }
  }
  if (command == 'supersusstalk') {
    if (!text) throw `Example : ${usedPrefix + command} 20431364`;
    m.reply(wait);
    try {
      let sus = await fetch(`https://api.botcahx.eu.org/api/stalk/supersus?id=${text}&apikey=${btc}`).then(res => res.json());
      let results = sus.result;
      let caption = `*S U P E R S U S*\n\n`;
      caption += `*ID:* ${results.id}\n`;
      caption += `*Name:* ${results.name}\n`;
      caption += `*Account:* ${results.account}\n`;
      caption += `*User ID:* ${results.userId}\n`;
      caption += `*Space ID:* ${results.spaceId}\n`;
      caption += `*Sex:* ${results.sex}\n`;
      caption += `*Cup Number:* ${results.cupNum}\n`;
      caption += `*Bind Type:* ${results.bindType}\n`;
      caption += `*Head ID:* ${results.headId}\n`;
      caption += `*Head URL:* ${results.headUrl}\n`;
      caption += `*Device:* ${results.device}\n`;
      await conn.reply(m.chat, caption, m);
    } catch (e) {
      console.log(e);
      throw eror;
    }
  }
  if (command == 'npmstalk') {
    if (!text) throw `Example : ${usedPrefix + command} tiktokdl`;
    m.reply(wait);
    try {
      let npm = await fetch(`https://api.botcahx.eu.org/api/stalk/npm?name=${text}&apikey=${btc}`).then(res => res.json());
      let caption = `*N P M S T A L K*\n\n`;
      caption += `*ID:* ${npm.result._id}\n`;
      caption += `*Name:* ${npm.result.name}\n`;
      caption += `*Description:* ${npm.result.description}\n`;
      caption += `*Main:* ${npm.result.main}\n`;
      caption += `*License:* ${npm.result.license}\n`;
      caption += `*Homepage:* ${npm.result.homepage}\n`;
      caption += `*Keywords:* ${npm.result.keywords}\n`;
      caption += `*Repository:* ${npm.result.repository.url}\n`;
      caption += `*Bugs:* ${npm.result.bugs.url}\n`;
      let versions = npm.result.versions;
      for (let version in versions) {
        let v = versions[version];
        caption += `\n*Version: ${v.version}*\n`;
        caption += `*Description:* ${v.description}\n`;
        caption += `*Main:* ${v.main}\n`;
        caption += `*License:* ${v.license}\n`;
        caption += `*Homepage:* ${v.homepage}\n`;
        caption += `*Keywords:* ${v.keywords}\n`;
        caption += `*Repository:* ${v.repository.url}\n`;
        caption += `*Bugs:* ${v.bugs.url}\n`;
      }
      await conn.reply(m.chat, caption, m);
    } catch (e) {
      throw eror;
    }
  }
  if (command == 'repostalk') {
    if (!text) throw `Example : ${usedPrefix + command} RTXZY-MD`;
    m.reply(wait);
    try {
      let repo = await fetch(`https://api.botcahx.eu.org/api/stalk/repo?repo=${text}&apikey=${btc}`).then(res => res.json());
      let caption = `*R E P O S T A L K*\n\n`;
      caption += `*ID:* ${repo.result.items[0].id}\n`;
      caption += `*Node ID:* ${repo.result.items[0].nodeId}\n`;
      caption += `*Nama Repo:* ${repo.result.items[0].nameRepo}\n`;
      caption += `*Nama Lengkap Repo:* ${repo.result.items[0].fullNameRepo}\n`;
      caption += `*URL Repo:* ${repo.result.items[0].url_repo}\n`;
      caption += `*Deskripsi:* ${repo.result.items[0].description}\n`;
      caption += `*URL Git:* ${repo.result.items[0].git_url}\n`;
      caption += `*URL SSH:* ${repo.result.items[0].ssh_url}\n`;
      caption += `*URL Clone:* ${repo.result.items[0].clone_url}\n`;
      caption += `*URL SVN:* ${repo.result.items[0].svn_url}\n`;
      caption += `*Homepage:* ${repo.result.items[0].homepage}\n`;
      caption += `*Stargazers:* ${repo.result.items[0].stargazers}\n`;
      caption += `*Watchers:* ${repo.result.items[0].watchers}\n`;
      caption += `*Forks:* ${repo.result.items[0].forks}\n`;
      caption += `*Default Branch:* ${repo.result.items[0].defaultBranch}\n`;
      caption += `*Bahasa:* ${repo.result.items[0].language}\n`;
      caption += `*Private:* ${repo.result.items[0].isPrivate}\n`;
      caption += `*Fork:* ${repo.result.items[0].isFork}\n`;
      caption += `*Created At:* ${repo.result.items[0].createdAt}\n`;
      caption += `*Updated At:* ${repo.result.items[0].updatedAt}\n`;
      caption += `*Pushed At:* ${repo.result.items[0].pushedAt}\n`;
      caption += `*Author Username:* ${repo.result.items[0].author.username}\n`;
      caption += `*Author ID:* ${repo.result.items[0].author.id_user}\n`;
      caption += `*Author Avatar URL:* ${repo.result.items[0].author.avatar_url}\n`;
      caption += `*Author GitHub URL:* ${repo.result.items[0].author.user_github_url}\n`;
      caption += `*Author Type:* ${repo.result.items[0].author.type}\n`;
      caption += `*Is Site Admin:* ${repo.result.items[0].author.isSiteAdmin}\n`;
      await conn.reply(m.chat, caption, m);
    } catch (error) {
      throw eror;
    }
  }
  if (command == 'genshinstalk' || command == 'stalkgenshin') {
    if (!text) throw `Example : ${usedPrefix + command} 843829161`;
    m.reply(wait);
    try {
      let genshin = await fetch(`https://api.botcahx.eu.org/api/stalk/genshin?id=${text}&apikey=${btc}`).then(res => res.json());
      if (!genshin.status) throw 'Failed to fetch Genshin Impact data';
      let result = genshin.result[0];
      let caption = `*G E N S H I N  I M P A C T*\n\n`;
      caption += `*Nickname:* ${result.nickname}\n`;
      caption += `*UID:* ${result.uid}\n`;
      caption += `*Level:* ${result.level}\n`;
      caption += `*World Level:* ${result.worldLevel}\n`;
      caption += `*Achievement:* ${result.achievement}\n`;
      caption += `*Card ID:* ${result.cardId}\n`;
      caption += `*Spiral Abyss:* ${result.spiralAbyss}\n`;
      caption += `*Detail:* ${result.detail}\n`;
      await conn.reply(m.chat, caption, m);
    } catch (e) {
      console.log(e);
      throw eror;
    }
  }
  if (command == 'hokstalk') {
    if (!text) throw `Example: ${usedPrefix + command} 6467015277108375938`;
    m.reply(wait);
    try {
      let { result } = await fetch(`https://api.botcahx.eu.org/api/stalk/hok?id=${text}&apikey=${btc}`).then(res => res.json());
      if (!result.ok) throw 'Player not found!';
      conn.reply(m.chat, result.name, m);
    } catch (e) {
      throw eror;
    }
  }
  if (command == 'robloxstalk') {
    if (!text) throw `Example: ${usedPrefix + command} betabotzz`;
    m.reply(wait);
    try {
      let roblox = await fetch(`https://api.botcahx.eu.org/api/stalk/roblox?username=${text}&apikey=${btc}`).then(res => res.json());
      if (!roblox.result) throw 'Failed to fetch Roblox data';
      let result = roblox.result;
      let caption = `*R O B L O X  S T A L K*\n\n`;
      caption += `*Username:* ${result.account.username}\n`;
      caption += `*Display Name:* ${result.account.displayName}\n`;
      caption += `*Description:* ${result.account.description}\n`;
      caption += `*Created:* ${result.account.created}\n`;
      caption += `*Is Banned:* ${result.account.isBanned}\n`;
      caption += `*Has Verified Badge:* ${result.account.hasVerifiedBadge}\n`;
      caption += `*Presence:*\n`;
      caption += `- Is Online: ${result.presence.isOnline}\n`;
      caption += `- Last Online: ${result.presence.lastOnline}\n`;
      caption += `- Recent Game: ${result.presence.recentGame}\n\n`;
      caption += `*Stats:*\n`;
      caption += `- Friend Count: ${result.stats.friendCount}\n`;
      caption += `- Followers: ${result.stats.followers}\n`;
      caption += `- Following: ${result.stats.following}\n\n`;
      caption += `*Badges:*\n`;
      if (result.badges.length === 0) {
        caption += `- No badges available\n`;
      } else {
        result.badges.forEach(badge => {
          caption += `- ${badge.name}: ${badge.description} (Icon ID: ${badge.iconImageId})\n`;
        });
      }
      caption += `\n*Friend List:*\n`;
      if (result.friendList.length === 0) {
        caption += `- No friends available\n`;
      } else {
        result.friendList.forEach(friend => {
          caption += `- ${friend.name} (${friend.displayName}): ID ${friend.id}\n`;
        });
      }
      await conn.sendFile(m.chat, result.account.profilePicture, "profile.png", caption, m);
    } catch (e) {
      console.log(e);
      throw eror;
    }
  }
}

handler.command = handler.help = ['ffstalk', 'mlstalk', 'mlstalk2', 'mlstalk3', 'supersusstalk', 'npmstalk', 'repostalk', 'genshinstalk', 'stalkgenshin', 'hokstalk', 'robloxstalk'];
handler.tags = ['stalk'];
handler.limit = true;

export default handler;
