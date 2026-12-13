/// The picker's quick reactions, in order.
export const quickEmoji: readonly string[] = ["👍", "❤️", "😂", "🎉", "😮", "🙏"];

const groups: readonly (readonly [string, string])[] = [
  ["Smileys & people", "😀 grinning face|😃 grinning face with big eyes|😄 grinning face with smiling eyes|😁 beaming face with smiling eyes|😆 grinning squinting face|🥹 face holding back tears|😅 grinning face with sweat|🤣 rolling on the floor laughing|😂 face with tears of joy|🙂 slightly smiling face|😉 winking face|😊 smiling face with smiling eyes|😇 smiling face with halo|🥰 smiling face with hearts|😍 smiling face with heart-eyes|🤩 star-struck|😘 face blowing a kiss|😋 face savoring food|😛 face with tongue|🤔 thinking face|🫡 saluting face|🤗 smiling face with open hands|😐 neutral face|😶 face without mouth|🙄 face with rolling eyes|😏 smirking face|😴 sleeping face|🤓 nerd face|😎 smiling face with sunglasses|🥳 partying face|😌 relieved face|🤯 exploding head|😭 loudly crying face|😮 face with open mouth|😢 crying face|😡 enraged face|👍 thumbs up|👎 thumbs down|👏 clapping hands|🙌 raising hands|🙏 folded hands|👋 waving hand|💪 flexed biceps|👀 eyes"],
  ["Animals & nature", "🐶 dog face|🐱 cat face|🦊 fox|🐻 bear|🐼 panda|🐸 frog|🐵 monkey face|🦄 unicorn|🐝 honeybee|🦋 butterfly|🌱 seedling|🌸 cherry blossom|🌻 sunflower|🌈 rainbow|☀️ sun|🌙 crescent moon"],
  ["Food & drink", "☕ hot beverage|🍕 pizza|🍔 hamburger|🌮 taco|🍣 sushi|🍩 doughnut|🍪 cookie|🎂 birthday cake|🍎 red apple|🍌 banana|🍓 strawberry|🥑 avocado|🍿 popcorn|🍺 beer mug|🍷 wine glass|🥂 clinking glasses"],
  ["Activities", "🎉 party popper|🎊 confetti ball|🎈 balloon|🎁 wrapped gift|🏆 trophy|🥇 1st place medal|⚽ soccer ball|🎮 video game"],
  ["Objects", "💡 light bulb|📌 pushpin|📎 paperclip|🔒 locked|🔑 key|🛠️ hammer and wrench|💻 laptop|🚀 rocket"],
  ["Symbols", "❤️ red heart|💯 hundred points|🔥 fire|✨ sparkles|⭐ star|✅ check mark button|❌ cross mark|⚠️ warning|❓ red question mark|➕ plus"],
];

const pair = (s: string): [string, string] => {
  const at = s.indexOf(" ");
  return [s.slice(0, at), s.slice(at + 1)];
};

/// Unicode's emoji groups the picker draws, Smileys & people first: each group's name and its emoji with their CLDR names.
export const emojiGroups: readonly { name: string; emoji: readonly (readonly [string, string])[] }[] = groups.map(([name, all]) => ({ name, emoji: all.split("|").map(pair) }));

const names = new Map(emojiGroups.flatMap((g) => g.emoji));

/// An emoji's CLDR name, or "" for one the picker does not know.
export const emojiName = (e: string): string => names.get(e) ?? "";

/// The picker's groups whose emoji's name or the emoji itself holds `q` (any case); every group for an empty `q`.
export const emojiFound = (q: string) => {
  const k = q.trim().toLowerCase();
  if (!k) return emojiGroups;
  return emojiGroups.map((g) => ({ name: g.name, emoji: g.emoji.filter(([e, n]) => n.includes(k) || e === k) })).filter((g) => g.emoji.length > 0);
};
