require("dotenv").config();
const TelegramBot = require("node-telegram-bot-api");
const axios = require("axios");

const bot = new TelegramBot(process.env.BOT_TOKEN, { polling: true });

const TMDB_BASE_URL = "https://api.themoviedb.org/3";
const API_KEY = process.env.TMDB_API_KEY;

console.log("✅ MovieFather Bot is running...");

// /start command
bot.onText(/\/start/, (msg) => {
  bot.sendMessage(
    msg.chat.id,
    "🎬 Welcome to MovieFather!\n\nType any movie name to get full details + trailer."
  );
});

// /popular command
bot.onText(/\/popular/, async (msg) => {
  try {
    const res = await axios.get(`${TMDB_BASE_URL}/movie/popular`, {
      params: { api_key: API_KEY },
    });

    const movies = res.data.results.slice(0, 5);

    let text = "🔥 Popular Movies:\n\n";
    movies.forEach((m, i) => {
      text += `${i + 1}. ${m.title} ⭐ ${m.vote_average}\n`;
    });

    bot.sendMessage(msg.chat.id, text);
  } catch (err) {
    bot.sendMessage(msg.chat.id, "❌ Error fetching popular movies.");
  }
});

// Movie search handler
bot.on("message", async (msg) => {
  if (!msg.text || msg.text.startsWith("/")) return;

  const chatId = msg.chat.id;
  const query = msg.text;

  try {
    // Search movie
    const searchRes = await axios.get(`${TMDB_BASE_URL}/search/movie`, {
      params: {
        api_key: API_KEY,
        query: query,
      },
    });

    const movie = searchRes.data.results[0];

    if (!movie) {
      return bot.sendMessage(chatId, "❌ Movie not found.");
    }

    const posterUrl = movie.poster_path
      ? `https://image.tmdb.org/t/p/w500${movie.poster_path}`
      : null;

    // Get trailer
    const videoRes = await axios.get(
      `${TMDB_BASE_URL}/movie/${movie.id}/videos`,
      {
        params: { api_key: API_KEY },
      }
    );

    // Try to find proper trailer first
    let trailer = videoRes.data.results.find(
      (vid) => vid.type === "Trailer" && vid.site === "YouTube"
    );

    // Fallback: any YouTube video
    if (!trailer) {
      trailer = videoRes.data.results.find(
        (vid) => vid.site === "YouTube"
      );
    }

    const trailerUrl = trailer
      ? `https://www.youtube.com/watch?v=${trailer.key}`
      : "Trailer not available";

    const caption =
      `🎬 ${movie.title}\n` +
      `⭐ Rating: ${movie.vote_average}\n` +
      `📅 Release: ${movie.release_date || "N/A"}\n\n` +
      `📝 ${movie.overview || "No overview available."}\n\n` +
      `🎥 Trailer:\n${trailerUrl}`;

    if (posterUrl) {
      bot.sendPhoto(chatId, posterUrl, {
        caption: caption,
      });
    } else {
      bot.sendMessage(chatId, caption);
    }
  } catch (error) {
    console.error(error.message);
    bot.sendMessage(chatId, "❌ Error fetching movie data.");
  }
});