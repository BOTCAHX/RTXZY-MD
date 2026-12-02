import fetch from 'node-fetch';
 
let handler = async (m, { conn, text, usedPrefix }) => {
    if (!text) throw 'Enter Title / Link From YouTube!';
    try {
        await m.reply(wait)
        const look = await fetch(`https://api.botcahx.eu.org/api/search/yts?apikey=${btc}&query=${encodeURIComponent(text)}`).then(r => r.json());
        const convert = look.result?.[0];
        if (!convert) throw 'Video/Audio Tidak Ditemukan';
        const url = `https://www.youtube.com/watch?v=${convert.videoId}`;
        const detik = String(convert.duration).split(':').reduce((a, b) => a * 60 + Number(b), 0);
        if (detik >= 3600) {
            return conn.reply(m.chat, 'Video is longer than 1 hour!', m);
        } else {
            let audioUrl;
            try {
                const res = await fetch(`https://api.botcahx.eu.org/api/dowloader/yt?url=${url}&apikey=${btc}`);
                try {
                    audioUrl = await res.json();
                } catch (e) {
                    conn.reply(m.chat, eror, m)
                }
                
            } catch (e) {
                conn.reply(m.chat, eror, m)
                return;
            }
 
            let caption = '';
            caption += `∘ Title : ${convert.title}\n`;
            caption += `∘ Ext : Search\n`;
            caption += `∘ ID : ${convert.videoId}\n`;
            caption += `∘ Duration : ${convert.duration}\n`;
            caption += `∘ Viewers : ${convert.views}\n`;
            caption += `∘ Upload At : ${convert.published_at}\n`;
            caption += `∘ Author : ${convert.author.name}\n`;
            caption += `∘ Channel : ${convert.author.url}\n`;
            caption += `∘ Url : ${url}\n`;
            caption += `∘ Description : ${convert.description}\n`;
            caption += `∘ Thumbnail : ${convert.thumbnail}`;

            await conn.sendMessage(m.chat, { image: { url: convert.thumbnail }, caption: caption, mentions: [m.sender] }, { quoted: m });
 
            await conn.sendMessage(m.chat, {
                audio: {
                    url: audioUrl.result.mp3
                },
                mimetype: 'audio/mpeg',
            }, {
                quoted: m
            });
        }
    } catch (e) {
        conn.reply(m.chat, eror, m)
    }
};
 
handler.command = handler.help = ['play', 'song', 'ds'];
handler.tags = ['downloader'];
handler.exp = 0;
handler.limit = true;
handler.premium = false;
 
export default handler;
