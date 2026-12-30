/**
 * The checked list: quotes that may carry a person's name. Each was compared word for word with the book
 * it comes from, in the public-domain text at Project Gutenberg (`npm run quotes:check` does it again).
 * A quote from memory, or from a quotes site, does not go in here: most famous ones were never said.
 */
import type { QuoteKind } from "./model.ts";

/** Whose words, the book, and its Project Gutenberg number. */
export const BOOKS = {
  med: { by: "Marcus Aurelius", book: "Meditations", gutenberg: [15877,2680] },
  epi: { by: "Epictetus", book: "Discourses and Enchiridion", gutenberg: [10661,45109,4135] },
  sen: { by: "Seneca", book: "Morals", gutenberg: [56075,3794,64576] },
  em1: { by: "Ralph Waldo Emerson", book: "Essays", gutenberg: [2944,2945,16643] },
  wal: { by: "Henry David Thoreau", book: "Walden", gutenberg: [205] },
  whi: { by: "Walt Whitman", book: "Leaves of Grass", gutenberg: [1322] },
  tao: { by: "Lao Tzu", book: "Tao Te Ching", gutenberg: [216] },
  con: { by: "Confucius", book: "Analects", gutenberg: [3330,4094] },
  pud: { by: "Mark Twain", book: "Pudd’nhead Wilson", gutenberg: [102] },
  ear: { by: "Oscar Wilde", book: "The Importance of Being Earnest", gutenberg: [844] },
  win: { by: "Oscar Wilde", book: "Lady Windermere’s Fan", gutenberg: [790] },
  dor: { by: "Oscar Wilde", book: "The Picture of Dorian Gray", gutenberg: [174] },
  pri: { by: "Jane Austen", book: "Pride and Prejudice", gutenberg: [1342,42671] },
  man: { by: "Jane Austen", book: "Mansfield Park", gutenberg: [141] },
  emm: { by: "Jane Austen", book: "Emma", gutenberg: [158] },
  thr: { by: "Jerome K. Jerome", book: "Three Men in a Boat", gutenberg: [308] },
  idl: { by: "Jerome K. Jerome", book: "Idle Thoughts of an Idle Fellow", gutenberg: [849] },
  dic: { by: "Emily Dickinson", book: "Poems", gutenberg: [12242] },
  gib: { by: "Kahlil Gibran", book: "The Prophet", gutenberg: [58585] },
  tag: { by: "Rabindranath Tagore", book: "Stray Birds", gutenberg: [6524] },
  sha: { by: "William Shakespeare", book: "Complete Works", gutenberg: [100] },
  che: { by: "G. K. Chesterton", book: "Tremendous Trifles", gutenberg: [8092] },
  ort: { by: "G. K. Chesterton", book: "Orthodoxy", gutenberg: [130,16769] },
  wro: { by: "G. K. Chesterton", book: "What’s Wrong with the World", gutenberg: [1717] },
  jan: { by: "Charlotte Brontë", book: "Jane Eyre", gutenberg: [1260] },
  mid: { by: "George Eliot", book: "Middlemarch", gutenberg: [145] },
  lit: { by: "Louisa May Alcott", book: "Little Women", gutenberg: [514] },
  ann: { by: "L. M. Montgomery", book: "Anne of Green Gables", gutenberg: [45] },
  win2: { by: "Kenneth Grahame", book: "The Wind in the Willows", gutenberg: [289] },
  vir: { by: "Robert Louis Stevenson", book: "Virginibus Puerisque", gutenberg: [386] },
  don: { by: "Robert Louis Stevenson", book: "Travels with a Donkey", gutenberg: [535] },
  boo: { by: "Booker T. Washington", book: "Up from Slavery", gutenberg: [2376] },
  fra: { by: "Benjamin Franklin", book: "Autobiography", gutenberg: [20203,148] },
  ali: { by: "Lewis Carroll", book: "Alice’s Adventures in Wonderland", gutenberg: [11] },
  sec: { by: "Frances Hodgson Burnett", book: "The Secret Garden", gutenberg: [113] },
  kel: { by: "Helen Keller", book: "The Story of My Life", gutenberg: [2397] },
  opt: { by: "Helen Keller", book: "Optimism", gutenberg: [31622] },
  ras: { by: "Samuel Johnson", book: "Rasselas", gutenberg: [652] },
} as const satisfies Record<string, { by: string; book: string; gutenberg: number[] }>;

export type CheckedQuote = { id: string; kind: QuoteKind; text: string; by: string; source: keyof typeof BOOKS };
const list = (kind: QuoteKind, rows: [keyof typeof BOOKS, string][]) =>
  rows.map(([source, text], i): CheckedQuote => ({ id: `${kind}-${i + 1}`, kind, text, by: BOOKS[source].by, source }));

/** Only ever added to at the end of a kind: the number is part of a quote's id. */
export const CHECKED: readonly CheckedQuote[] = [
  ...list("motivating", [
    ["med", "If a thing is difficult to be accomplished by thyself, do not think that it is impossible for man."],
    ["em1", "Nothing great was ever achieved without enthusiasm."],
    ["em1", "Trust thyself: every heart vibrates to that iron string."],
    ["em1", "The only way to have a friend is to be one."],
    ["em1", "Always do what you are afraid to do."],
    ["wal", "If you have built castles in the air, your work need not be lost; that is where they should be. Now put the foundations under them."],
    ["wal", "Only that day dawns to which we are awake."],
    ["wal", "To affect the quality of the day, that is the highest of arts."],
    ["whi", "Henceforth I ask not good-fortune, I myself am good-fortune."],
    ["con", "To see what is right and not to do it is want of courage."],
    ["pud", "Courage is resistance to fear, mastery of fear—not absence of fear."],
    ["win", "We are all in the gutter, but some of us are looking at the stars."],
    ["pri", "My courage always rises with every attempt to intimidate me."],
    ["man", "We have all a better guide in ourselves, if we would attend to it, than any other person can be."],
    ["dic", "If I can stop one heart from breaking, I shall not live in vain."],
    ["dic", "We never know how high we are till we are called to rise."],
    ["gib", "Work is love made visible."],
    ["tag", "I cannot choose the best. The best chooses me."],
    ["sha", "Our doubts are traitors, and make us lose the good we oft might win by fearing to attempt."],
    ["sha", "To climb steep hills requires slow pace at first."],
    ["jan", "I am no bird; and no net ensnares me: I am a free human being with an independent will."],
    ["jan", "I would always rather be happy than dignified."],
    ["lit", "I’m not afraid of storms, for I’m learning how to sail my ship."],
    ["ann", "Isn’t it nice to think that tomorrow is a new day with no mistakes in it yet?"],
    ["ann", "Looking forward to things is half the pleasure of them."],
    ["vir", "To travel hopefully is a better thing than to arrive, and the true success is to labour."],
    ["don", "I travel for travel’s sake. The great affair is to move."],
    ["opt", "Optimism is the faith that leads to achievement; nothing can be done without hope."],
    ["opt", "No pessimist ever discovered the secrets of the stars."],
  ]),
  ...list("calm", [
    ["med", "Look within. Within is the fountain of good, and it will ever bubble up, if thou wilt ever dig."],
    ["med", "Very little indeed is necessary for living a happy life."],
    ["em1", "Nothing can bring you peace but yourself."],
    ["wal", "I love a broad margin to my life."],
    ["wal", "Our life is frittered away by detail."],
    ["wal", "A man is rich in proportion to the number of things which he can afford to let alone."],
    ["whi", "I loafe and invite my soul."],
    ["tao", "He who knows other men is discerning; he who knows himself is intelligent."],
    ["man", "To sit in the shade on a fine day and look upon verdure is the most perfect refreshment."],
    ["emm", "There is no charm equal to tenderness of heart."],
    ["thr", "Let your boat of life be light, packed with only what you need."],
    ["gib", "Let there be spaces in your togetherness."],
    ["gib", "Your daily life is your temple and your religion."],
    ["tag", "Rest belongs to the work as the eyelids to the eyes."],
    ["tag", "Let life be beautiful like summer flowers and death like autumn leaves."],
    ["ort", "Angels can fly because they can take themselves lightly."],
    ["win2", "There is nothing—absolute nothing—half so much worth doing as simply messing about in boats."],
    ["vir", "There is no duty we so much underrate as the duty of being happy."],
    ["sec", "Where you tend a rose, my lad, a thistle cannot grow."],
    ["kel", "Everything has its wonders, even darkness and silence, and I learn, whatever state I may be in, therein to be content."],
    ["med", "If thou art pained by any external thing, it is not this thing that disturbs thee, but thy own judgment about it."],
  ]),
  ...list("funny", [
    ["wal", "Beware of all enterprises that require new clothes."],
    ["pud", "Few things are harder to put up with than the annoyance of a good example."],
    ["pud", "It is easy to find fault, if one has that disposition."],
    ["pud", "Nothing so needs reforming as other people’s habits."],
    ["ear", "I never travel without my diary. One should always have something sensational to read in the train."],
    ["ear", "The truth is rarely pure and never simple."],
    ["ear", "I hope you have not been leading a double life, pretending to be wicked and being really good all the time."],
    ["win", "I can resist everything except temptation."],
    ["dor", "The only way to get rid of a temptation is to yield to it."],
    ["pri", "For what do we live, but to make sport for our neighbours, and laugh at them in our turn?"],
    ["thr", "I like work: it fascinates me. I can sit and look at it for hours."],
    ["idl", "It is impossible to enjoy idling thoroughly unless one has plenty of work to do."],
    ["sha", "Better a witty fool than a foolish wit."],
    ["wro", "If a thing is worth doing, it is worth doing badly."],
    ["win2", "The best part of a holiday is perhaps not so much to be resting yourself, as to see all the other fellows busy working."],
  ]),
  ...list("stoic", [
    ["med", "If it is not right, do not do it: if it is not true, do not say it."],
    ["med", "The mind which is free from passions is a citadel."],
    ["med", "The universe is transformation: life is opinion."],
    ["epi", "Men are disturbed not by the things which happen, but by the opinions about the things."],
    ["epi", "Seek not that the things which happen should happen as you wish; but wish the things which happen to be as they are, and you will have a tranquil flow of life."],
    ["wal", "As if you could kill time without injuring eternity."],
    ["tao", "He who overcomes others is strong; he who overcomes himself is mighty."],
    ["con", "What the superior man seeks, is in himself. What the mean man seeks, is in others."],
    ["tag", "If you shut your door to all errors truth will be shut out."],
    ["sha", "There is nothing either good or bad, but thinking makes it so."],
    ["jan", "Life appears to me too short to be spent in nursing animosity or registering wrongs."],
  ]),
  ...list("discipline", [
    ["med", "In the morning when thou risest unwillingly, let this thought be present: I am rising to the work of a human being."],
    ["med", "Occupy thyself with few things, says the philosopher, if thou wouldst be tranquil."],
    ["epi", "Every habit and faculty is maintained and increased by the corresponding actions."],
    ["epi", "If you would be a good reader, read; if a writer, write."],
    ["em1", "The reward of a thing well done, is to have done it."],
    ["tao", "The journey of a thousand li commenced with a single step."],
    ["con", "When you have faults, do not fear to abandon them."],
    ["pud", "Habit is habit, and not to be flung out of the window by any man, but coaxed down-stairs a step at a time."],
    ["win", "Experience is the name every one gives to their mistakes."],
    ["boo", "Success is to be measured not so much by the position that one has reached in life as by the obstacles which he has overcome while trying to succeed."],
    ["fra", "Lose no time; be always employ’d in something useful."],
    ["fra", "Resolve to perform what you ought; perform without fail what you resolve."],
    ["ras", "Great works are performed not by strength, but perseverance."],
  ]),
  ...list("gratitude", [
    ["med", "Think not so much of what thou hast not as of what thou hast."],
    ["sen", "He that would be truly happy, must think his own lot best."],
    ["wal", "However mean your life is, meet it and live it; do not shun it and call it hard names."],
    ["whi", "To me every hour of the light and dark is a miracle."],
    ["pri", "Think only of the past as its remembrance gives you pleasure."],
    ["gib", "You give but little when you give of your possessions. It is when you give of yourself that you truly give."],
    ["tag", "If you shed tears when you miss the sun, you also miss the stars."],
    ["tag", "We read the world wrong and say that it deceives us."],
    ["sha", "I can no other answer make but thanks, and thanks; and ever thanks."],
    ["sha", "How far that little candle throws his beams! So shines a good deed in a naughty world."],
    ["mid", "What do we live for, if it is not to make life less difficult to each other?"],
    ["ann", "I’m so glad I live in a world where there are Octobers."],
    ["fra", "Human felicity is produced not so much by great pieces of good fortune that seldom happen, as by little advantages that occur every day."],
  ]),
  ...list("creativity", [
    ["em1", "A foolish consistency is the hobgoblin of little minds."],
    ["wal", "If a man does not keep pace with his companions, perhaps it is because he hears a different drummer."],
    ["con", "Learning without thought is labour lost; thought without learning is perilous."],
    ["tag", "Every child comes with the message that God is not yet discouraged of man."],
    ["che", "The world will never starve for want of wonders; but only for want of wonder."],
    ["ann", "Isn’t it splendid to think of all the things there are to find out about?"],
    ["ali", "It’s no use going back to yesterday, because I was a different person then."],
  ]),
];

/** A quote with only its words left, so a changed comma or capital is still the same quote. */
export const plain = (s: string): string => s.normalize("NFKD").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
const byWords = new Map(CHECKED.map((q) => [plain(q.text), q]));
export const checkedLike = (text: string): CheckedQuote | undefined => byWords.get(plain(text));

/** The checked quotes of these kinds; all of them when no kind is chosen. */
export const ofKinds = (kinds: readonly QuoteKind[]): CheckedQuote[] => CHECKED.filter((q) => !kinds.length || kinds.includes(q.kind));

/** One from the list for a day: the same one each time it is asked, and none of `avoid` while there are others. */
export function pickChecked(kinds: readonly QuoteKind[], date: string, avoid: readonly string[] = []): CheckedQuote {
  const pool = ofKinds(kinds);
  const not = new Set(avoid.map(plain));
  const fresh = pool.filter((q) => !not.has(plain(q.text)));
  const from = fresh.length ? fresh : pool;
  let h = 0x811c9dc5;
  for (const c of date) h = Math.imul(h ^ c.charCodeAt(0), 0x01000193) >>> 0;
  return from[h % from.length];
}
