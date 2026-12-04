import axios from 'axios';

const REFERER = 'https://www.xiaohongshu.com/';
const USER_AGENT = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36';

let handler = async (m, { conn, text, usedPrefix, command }) => {
    if (!text) throw `Masukkan URL!\n\nContoh:\n${usedPrefix + command} http://xhslink.com/o/21DKXV988zp`;
    if (!text.match(/xhslink|xiaohongshu|rednote/gi)) throw `URL Tidak Valid!`;

    m.reply(wait);

    const res = await axios.get(`https://api.botcahx.eu.org/api/download/rednote?url=${text}&apikey=${btc}`);
    const result = res.data?.result;
    const media = result?.media;
    if (!media) throw `Gagal mengambil data!`;

    const title = result.metadata?.title || 'No title';

    if (media.videoUrl) {
        const videoBuf = await fetchBuffer(media.videoUrl);
        await conn.sendMessage(
            m.chat,
            {
                video: videoBuf,
                mimetype: 'video/mp4',
                caption: `*Title:* ${title}`,
            },
            { quoted: m }
        );
    } else if (media.images && media.images.length > 0) {
        for (let i = 0; i < media.images.length; i++) {
            const imgBuf = await fetchBuffer(media.images[i]);
            await conn.sendMessage(
                m.chat,
                {
                    image: imgBuf,
                    caption: i === 0 ? `*Title:* ${title}` : undefined,
                },
                { quoted: m }
            );
            if (i < media.images.length - 1) await sleep(1500);
        }
    } else {
        throw `Konten tidak ditemukan!`;
    }
};

handler.help = ['xiaohongshu', 'rednote'];
handler.command = /^(xiaohongshu|xhs|xhsdl|rednote)$/i;
handler.tags = ['downloader'];
handler.limit = true;
handler.premium = false;

export default handler;

function sleep(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
}

async function fetchBuffer(url, defaultReferer = REFERER) {
    const referers = [
        defaultReferer,
        'https://www.xiaohongshu.com/',
        'https://www.rednote.com/',
        'https://rednote.com/',
    ];

    let lastErr;
    for (const ref of referers) {
        try {
            const res = await axios.get(url, {
                responseType: 'arraybuffer',
                timeout: 30000,
                headers: {
                    Referer: ref,
                    Origin: ref.replace(/\/$/, ''),
                    'User-Agent': USER_AGENT,
                    Accept: 'image/avif,image/webp,image/apng,image/svg+xml,image/*,video/*,*/*;q=0.8',
                    'Accept-Language': 'en-US,en;q=0.9',
                },
                maxRedirects: 5,
                validateStatus: s => s >= 200 && s < 400,
            });
            const buf = Buffer.from(res.data);
            if (!buf.length) throw new Error('Buffer kosong');
            return buf;
        } catch (err) {
            lastErr = err;
        }
    }
    throw new Error(`Gagal mengunduh media: ${lastErr?.message || 'unknown'}`);
}
