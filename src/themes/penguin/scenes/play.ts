// The play on the stage (the Town on the map): penguins in costume, standing about the Fairy Fables stage, and the
// pairs' scenes, acted one pair at a time, over and over. Everything about the show is set here; StageScene.tsx
// puts it on.
//
// Costumes are clothing items from the game, converted like the other movies: add the item's SWF to
// scripts/swf/movies.json (copy one of the "clothes/..." entries) and run `node scripts/swf/convert.mjs`. It lands
// in public/penguin/clothes/<name>.json; put <name> in an actor's `wearing`.

/** The slots a penguin wears things in, bottom to top, the order the game drew them in. */
export const SLOTS = ["feet", "hand", "body", "neck", "face", "head"] as const;
export type Slot = (typeof SLOTS)[number];

/** Which way a penguin faces: the game's eight standing frames. */
export const FACING = { down: 1, downLeft: 2, left: 3, upLeft: 4, up: 5, upRight: 6, right: 7, downRight: 8 } as const;
export type Facing = keyof typeof FACING;

/** The game's penguin colors. An actor can also use any "#rrggbb". */
export const COLORS = {
  blue: "#003366",
  green: "#009900",
  pink: "#ff3399",
  black: "#333333",
  red: "#cc0000",
  orange: "#ff6600",
  yellow: "#ffcc00",
  darkPurple: "#660099",
  brown: "#996600",
  peach: "#ff6666",
  darkGreen: "#006600",
  lightBlue: "#0099cc",
  lime: "#8ae302",
  gray: "#93a0a4",
  aqua: "#02a797",
  arcticWhite: "#f0f0ff",
  tan: "#d2b48c"
} as const;

export interface Actor {
  /** Shown under the penguin, like a player's name in the game. */
  name: string;
  color: keyof typeof COLORS | `#${string}`;
  /** Clothing, by slot: the names of converted items in public/penguin/clothes/. */
  wearing?: Partial<Record<Slot, string>>;
  /** Where the penguin's feet are, in stage pixels (the room is 760 x 480). */
  x: number;
  y: number;
  facing: Facing;
}

export interface Line {
  /** The actor saying it: a key of CAST. */
  by: keyof typeof CAST;
  text: string;
  /** How long it stays up, in seconds, in place of what TIMING works out. */
  seconds?: number;
}

/** How the show is paced, in seconds. */
export const TIMING = {
  /** Before the first line: on arriving, and after a press on the switchbox. */
  start: 1,
  /** A line stays up this long, plus `perLetter` for each letter in it... */
  line: 1.5,
  perLetter: 0.06,
  /** ...and then there is this pause before the next line. */
  betweenLines: 0.4,
  /** The pause after one pair's scene before the next pair starts. */
  betweenScenes: 2.5,
};

/**
 * The Switchbox 3000 in front of the stage. The play runs through once, every scene in order; after that, each
 * round button acts one scene on its own (by its place in SCENES: 0 is the first), and the lever starts the whole
 * play over. A press stops whatever is being acted.
 */
export const SWITCHBOX = { blue: 0, purple: 1, red: 2 };

export const CAST = {
  // center stage, on the grass
  buttercup: {
    name: "Buttercup",
    color: "lightBlue",
    wearing: { head: "casualclassic_head", body: "queensdress_body", feet: "redbikershoes_feet" },
    x: 305,
    y: 234,
    facing: "downRight",
  },
  westley: {
    name: "Westley",
    color: "tan",
    wearing: { head: "piratebandana_head", face: "catburglar_face", body: "catburglar_body", hand: "rapier_hand", feet: "blackdressshoes_feet" },
    x: 370,
    y: 252,
    facing: "downLeft",
  },
  // stage left, by the armchair: no costumes yet
  father: { name: "Grandfather", color: "arcticWhite", x: 280, y: 160, facing: "downLeft" },
  son: { name: "Grandson", color: "green", x: 210, y: 180, facing: "downRight" },
  // stage right, by the tower: no costumes yet
  inigo: { 
    name: "Inigo Montoya", 
    color: "brown", 
    wearing: { hand: "rapier_hand" },
    x: 580, 
    y: 133, 
    facing: "downLeft" 
  },
  rugen: { 
    name: "Count Rugen", 
    color: "darkPurple", 
    wearing: { hand: "rapier_hand" },
    x: 535, 
    y: 125, 
    facing: "downRight" 
  },
} satisfies Record<string, Actor>;

/** Each pair's scene, in the order they are acted: filler lines for now. */
export const SCENES: Line[][] = [
  [
    { by: "father", text: "The Princess Bride, by S. Morgenstern. Chapter 1." },
    { by: "father", text: "Buttercup was raised on a small farm in the country of Florin." },
    { by: "father", text: "Her favorite pastimes were riding her horse,"},
    { by: "father", text: "and tormenting the farmboy that worked there."},
    { by: "father", text: "His name was Westley, but she never called him that."},
    { by: "father", text: "Isn't that a wonderful beginning?" },
    { by: "son", text: "(Sarcastically) Yeah, it's realllyyy good."}
  ],
  [
    { by: "westley", text: "Your pig fiancé is too late." },
    { by: "westley", text: "A few more steps, and we'll be safe in the fire swamp." },
    { by: "buttercup", text: "We'll never survive!" },
    { by: "westley", text: "Nonsense." },
    { by: "westley", text: "You're only saying that because no one ever has." },
  ],
  [
    { by: "inigo", text: "Hello. My name is Inigo Montoya." },
    { by: "inigo", text: "You killed my father. Prepare to die." },
    // { by: "rugen", text: "And one for the six-fingered man.", seconds: 4 },
  ],
];
