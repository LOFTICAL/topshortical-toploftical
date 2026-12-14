import { createServer } from "node:http";
import { WordBomb } from "@wordbombio/sdk";

const phrases: Record<string, { hello: string; gg: string; other: string[] }> = {
  en: { hello: "hey {name}!", gg: "gg, well played", other: ["nice one 👀", "haha", "good luck everyone!"] },
  vi: { hello: "chào {name}!", gg: "gg, chơi hay lắm", other: ["hay đó 👀", "haha", "chúc mọi người may mắn!"] },
  es: { hello: "¡hola {name}!", gg: "gg, bien jugado", other: ["qué bueno 👀", "jaja", "¡suerte a todos!"] },
  fr: { hello: "salut {name} !", gg: "gg, bien joué", other: ["pas mal 👀", "haha", "bonne chance à tous !"] },
  tr: { hello: "selam {name}!", gg: "gg, iyi oynadın", other: ["güzel 👀", "haha", "herkese bol şans!"] },
};
const greetings = ["hi", "hello", "hey", "chào", "hola", "salut", "bonjour", "selam", "merhaba"];

const bot = await WordBomb.connect({
  typing: { speed: 300, jitter: 0.25 },
  autoplay: { thinkMs: [600, 1800] }, // plays by itself
  acceptFriends: true,
  followInvites: true,
});

const lastReply = new Map<string, number>(); // per room

bot.on("chat.message", (m) => {
  if (!m.from || m.from.isMe || m.from.isBot || m.whisper) return;

  if (m.text === "!start" && m.room.isHost) {
    m.room.start();
    return;
  }

  if (Date.now() - (lastReply.get(m.room.id) ?? 0) < 5000) return; // don't spam
  lastReply.set(m.room.id, Date.now());

  const say = phrases[m.from.language.slice(0, 2)] ?? phrases.en!;
  const words = m.text.normalize("NFC").toLowerCase().split(/[^\p{L}\p{M}]+/u);

  if (words.some((w) => greetings.includes(w))) m.reply(say.hello.replace("{name}", m.from.name));
  else if (words.includes("gg")) m.reply(say.gg);
  else m.reply(say.other[Math.floor(Math.random() * say.other.length)]!);
});

bot.on("error", (e) => console.error(e));

if (bot.capabilities.seat) {
  const room = await bot.rooms.create({ mode: 0, multiLanguage: true });
  console.log(`Join room ${room.id}. Type !start in chat to begin.`);
} else {
  console.log("Turn Bot on in your application's Settings page.");
}

// Small web page so free hosting can check the bot is alive
createServer((_, res) => res.end("ok")).listen(Number(process.env.PORT ?? 3000), "0.0.0.0");
