const express = require("express");
const cors = require("cors");
const path = require("path");
const fs = require("fs");
const os = require("os");
const ytDlpExec = require("yt-dlp-exec");
const axios = require("axios");

const app = express();
app.use(cors());

// API keys rotation
const API_KEYS = [
    "AIzaSyCKalRjdai_kTTy9EDJXUMcxTZWgTAtJ4Y",
    "AIzaSyCeidOGnq2B7YqYqOcTnyppzdsup8ExYA",
    "AIzaSyA8u1ouSeByriv4gQMaPDqcD-I3qYfkKkU",
    "AIzaSyBWNZ8AH57qIpzLx0-2vLPQJJ3c-Y553og",
    "AIzaSyBuydWvV3vKXAP23b71-Lyu0wj2q7U48oc"
];
let keyIndex = 0;
function getNextKey() {
    const key = API_KEYS[keyIndex];
    keyIndex = (keyIndex + 1) % API_KEYS.length;
    return key;
}

// --- Search Endpoint ---
app.get("/search", async (req, res) => {
    const query = req.query.q;
    if (!query) return res.status(400).json({ error: "Missing query" });

    try {
        const apiKey = getNextKey();
        const url = `https://www.googleapis.com/youtube/v3/search?part=snippet&type=video&maxResults=20&q=${encodeURIComponent(query)}&key=${apiKey}`;
        const { data } = await axios.get(url);
        res.json(data.items);
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: "Search failed", details: err.message });
    }
});

// --- Download MP4 ---
app.get("/download/mp4", async (req, res) => {
    const videoId = req.query.id;
    if (!videoId) return res.status(400).send("Missing video ID");

    try {
        const title = (await ytDlpExec(`https://www.youtube.com/watch?v=${videoId}`, {
            getTitle: true
        })).trim().replace(/[\/\\?%*:|"<>]/g, "_");

        const tempPath = path.join(os.tmpdir(), `${title}.mp4`);

        await ytDlpExec(`https://www.youtube.com/watch?v=${videoId}`, {
            format: "bestvideo+bestaudio/best",
            mergeOutputFormat: "mp4",
            output: tempPath
        });

        res.download(tempPath, `${title}.mp4`, () => {
            fs.unlink(tempPath, () => {});
        });
    } catch (err) {
        console.error(err);
        res.status(500).send("Download failed");
    }
});

// --- Download MP3 ---
app.get("/download/mp3", async (req, res) => {
    const videoId = req.query.id;
    if (!videoId) return res.status(400).send("Missing video ID");

    try {
        const title = (await ytDlpExec(`https://www.youtube.com/watch?v=${videoId}`, {
            getTitle: true
        })).trim().replace(/[\/\\?%*:|"<>]/g, "_");

        const tempPath = path.join(os.tmpdir(), `${title}.mp3`);

        await ytDlpExec(`https://www.youtube.com/watch?v=${videoId}`, {
            extractAudio: true,
            audioFormat: "mp3",
            output: tempPath
        });

        res.download(tempPath, `${title}.mp3`, () => {
            fs.unlink(tempPath, () => {});
        });
    } catch (err) {
        console.error(err);
        res.status(500).send("Download failed");
    }
});

// --- Start Server ---
const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`✅ Server running on port ${PORT}`));
