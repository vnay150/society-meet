export const topics = [
  "Cricket",
  "Music",
  "Gaming",
  "Art",
  "Books",
  "Photography",
  "Cycling",
  "Coding",
  "Football",
  "Movies",
] as const;
export const reasons = [
  "Harassment",
  "Asking for contact details",
  "Spam",
  "Inappropriate content",
  "Other",
];
export type Profile = {
  id: string;
  name: string;
  bio: string;
  face: number;
  topics: string[];
};
export type Status = "friend" | "incoming" | "sent" | "new" | "blocked";
export type Person = Profile & {
  status: Status;
  admin?: boolean;
  unread?: number;
  last?: string;
  time?: number;
};
export type Message = { id: number; mine: boolean; body: string; at: number };
export type Report = {
  id: string;
  target: string;
  name: string;
  reason: string;
};
export type Room = {
  label: string;
  admin: boolean;
  invite?: string;
  expires?: number;
  me: Profile;
  people: Person[];
  reports: Report[];
};
export function contacts(s: string) {
  const v = s.normalize("NFKC").replace(/[\u200b-\u200f\ufeff]/g, "");
  return /@|(?:https?:|www\.|\b\w+\.(?:in|io|com|org|net|me|gg|app|dev|co|xyz)\b)|(?:\p{N}[\s.,()+_-]*){6}|(?:\b(?:whats?app|telegram|snapchat|instagram|phone number|home address|live location)\b)|[-+]?\d{1,3}\.\d{3,}\s*[, ]\s*[-+]?\d{1,3}\.\d{3,}/iu.test(
    v,
  );
}
export function profileError(p: Profile) {
  if (
    typeof p.name !== "string" ||
    !/^[\p{L}\p{M}][\p{L}\p{M} .'-]{1,19}$/u.test(p.name.trim())
  )
    return "Choose a nickname with 2–20 letters.";
  if (typeof p.bio !== "string" || p.bio.length > 92 || contacts(p.bio))
    return "Keep your bio short, without contact details or links.";
  if (!Number.isInteger(p.face) || p.face < 0 || p.face > 11)
    return "Pick an avatar.";
  if (
    !Array.isArray(p.topics) ||
    p.topics.length < 1 ||
    p.topics.length > 5 ||
    p.topics.some((t) => !(topics as readonly string[]).includes(t)) ||
    new Set(p.topics).size !== p.topics.length
  )
    return "Choose 1–5 interests.";
  return "";
}
export function messageError(s: string) {
  if (typeof s !== "string" || !s.trim() || s.length > 600)
    return "Write a message of 1–600 characters.";
  if (contacts(s))
    return "Keep contact details, links and locations out of chat.";
  return "";
}
export const sampleMe: Profile = {
  id: "you",
  name: "Sunny",
  face: 9,
  topics: ["Cricket", "Music", "Art", "Gaming", "Cycling"],
  bio: "Up for a game or a good playlist.",
};
const person = (
  id: string,
  face: number,
  name: string,
  bio: string,
  topics: string[],
  status: Status = "new",
): Person => ({ id, face, name, bio, topics, status });
export const sampleRoom: Room = {
  label: "Gulmohar Club",
  admin: false,
  me: sampleMe,
  reports: [],
  people: [
    person(
      "a",
      0,
      "Aarav",
      "Gully cricket after class and a playlist for every mood.",
      ["Cricket", "Music", "Gaming"],
    ),
    person(
      "b",
      1,
      "Meera",
      "Usually sketching buildings or getting lost in a good book.",
      ["Art", "Books", "Music"],
    ),
    person(
      "c",
      2,
      "Kabir",
      "Weekend cycling, street photos and finding the best chai.",
      ["Cycling", "Photography", "Cricket"],
    ),
    person(
      "d",
      3,
      "Anaya",
      "Any co-op game fans here? I also build tiny web games.",
      ["Gaming", "Coding", "Art"],
      "incoming",
    ),
    person(
      "e",
      4,
      "Rohan",
      "Football enthusiast. Always up for a movie recommendation.",
      ["Football", "Movies", "Gaming"],
      "friend",
    ),
    person(
      "f",
      5,
      "Zoya",
      "Indie music, long bike rides and sunset pictures.",
      ["Music", "Cycling", "Photography"],
    ),
    person(
      "g",
      6,
      "Vihaan",
      "Reading sci-fi and learning to code, one bug at a time.",
      ["Books", "Coding", "Cricket"],
    ),
    person(
      "h",
      7,
      "Isha",
      "Ask me about film cameras and my favourite comic books.",
      ["Photography", "Books", "Art"],
    ),
    person(
      "i",
      8,
      "Dev",
      "Learning guitar. Looking for more people to jam with.",
      ["Music", "Football", "Movies"],
    ),
  ],
};
