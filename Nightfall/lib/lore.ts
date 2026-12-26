export const roles = [
  {
    name: "Vampire",
    reward: "Bottle of blood",
    action: "Drink blood",
    detail: "Drink blood. Get 1 heart.",
    result: "You drank the blood.",
  },
  {
    name: "Witch",
    reward: "Healing spell",
    action: "Cast the spell",
    detail: "Heal your family. Each hurt player gets 1 heart back.",
    result: "You healed your family.",
  },
  {
    name: "Werewolf",
    reward: "Wolf howl",
    action: "Howl",
    detail: "Heal 1 heart. Stop the next bite.",
    result: "Your howl stops the next bite.",
  },
  {
    name: "Human",
    reward: "Magic shield",
    action: "Protect us both",
    detail: "Pick someone. You both heal 1 heart and block the next bite.",
    result: "You made a shield.",
  },
  {
    name: "Seer",
    reward: "Magic eyes",
    action: "See their role",
    detail: "See someone’s role. Heal 1 heart.",
    result: "You saw their secret.",
  },
  {
    name: "Siren",
    reward: "Healing song",
    action: "Sing to them",
    detail: "Heal 1 heart. Give someone 1 heart.",
    result: "You sang to your family.",
  },
  {
    name: "Hybrid",
    reward: "Blood moon",
    action: "Drink blood",
    detail: "Drink blood. Get 1 heart and a shield.",
    result: "You got 1 heart and a shield.",
  },
];
export const ties = [
  "Sibling",
  "Cousin",
  "Parent",
  "Aunt",
  "Uncle",
  "Grandparent",
];
export const levels = [
  {
    name: "Bell Tower",
    task: "Run to the bell",
    foe: "vampire",
    text: "Jump over boxes. Slide under bats.",
    win: "You rang the bell!",
  },
  {
    name: "Village",
    task: "Fight the wolf",
    foe: "werewolf",
    text: "Block the bite. Then hit the wolf. Do it 3 times.",
    win: "You beat the wolf!",
  },
  {
    name: "Big House",
    task: "Chase the thief",
    foe: "vampire",
    text: "Dash to catch the vampire. Jump over boxes.",
    win: "You got the key back!",
  },
];
export const targeted = (role: number) => [3, 4, 5].includes(role);
export type Kind = "lobby" | "play" | "council" | "end";
export type Msg = { id: string; text: string; n: number };
export type Secret = {
  herbs: number[];
  spent: number;
  invited: boolean;
  role: number;
  traitor: boolean;
  level: number;
  solved: boolean;
  hit: string;
  notes: string[];
  prizes: string[];
  seed: number;
  vote: string;
};
export type PublicPlayer = {
  id: string;
  name: string;
  tie: string;
  bot: boolean;
  hp: number;
  ward: boolean;
  level: number;
  voted: boolean;
  role?: number;
  vote?: string;
};
export type View = {
  pages: (string | null)[];
  code: string;
  solo: boolean;
  family: string;
  host: string;
  phase: Kind;
  people: PublicPlayer[];
  me: string;
  private: Secret;
  messages: Msg[];
  villain?: string;
  win?: boolean;
  round: number;
  version: number;
};
export type Session = { code: string; key: string };
