"use client";

import Image from "next/image";
import { useCallback, useRef } from "react";
import FlashStage, { type SceneContext } from "../flash/FlashStage";
import {
  Clip,
  Shape,
  TextField,
  tween,
  type DisplayObject,
} from "../flash/player";
import { burbank, comicrazy } from "../fonts";
import { flyers } from "./flyers";

// The 2011 clubpenguin.com home page scene (assets/swf/homepage/WwwSceneSwfHomepageScene_2.swf). The movie built
// itself in ActionScript; this is that code (MainMediator and the views/ classes) ported, with two changes:
// nothing is clickable but the badge, and the bubble text comes from here instead of an XML file.

export const SCENE_W = 2560;
export const SCENE_H = 510;
/** Where the badge sits on the stage, for the HTML link laid over it. */
export const BADGE = { x: 974, y: 392, r: 44 };

export interface HomeLines {
  /** The penguin in front with the mail bag. */
  front: string;
  /** The penguin by the puffle artist: the next of these each time it is pointed at, round and round. */
  side: [string, ...string[]];
  /** The two penguins chatting at the back, taking turns: first, second, first, second. */
  chat: [string, string, string, string];
  /** Two short lines on the badge. */
  badge: [string, string];
}

const SVG_NS = "http://www.w3.org/2000/svg";

/** Put a line in a penguin's speech bubble, centered on the bubble like the original did. */
function say(clip: Clip, text: string, nudge = 0) {
  const tf = clip.find<TextField>("speechBubble.textField");
  if (!tf) return;
  tf.text = text;
  tf.y = -(tf.height / 2 - nudge);
}

function build(
  { stage, movies: [movie], reducedMotion }: SceneContext,
  lines: HomeLines,
  badgeHover: { current: ((on: boolean) => void) | null },
) {
  const bg = stage.root.addChild(stage.create(movie, "MainBackground"));
  bg.x = SCENE_W / 2;
  const island = stage.root.addChild(
    stage.create<Clip>(movie, "IslandGraphic"),
  );
  island.x = SCENE_W / 2;
  const offs: (() => void)[] = [];
  const hover = (o: DisplayObject, enter: () => void, leave?: () => void) => {
    offs.push(o.on("pointerenter", enter));
    if (leave) offs.push(o.on("pointerleave", leave));
  };

  // Rockhopper's ship: "Yarr!" when you point at it
  const migrator = island.get("migrator");
  const yarr = migrator.get("migrator.yarrAnim");
  yarr.addFrameScript(1, () => yarr.stop());
  yarr.gotoAndStop(1);
  hover(migrator, () => yarr.play());

  // the starfish turns over
  const starfish = island.get("starfish");
  starfish.addFrameScript(1, () => starfish.stop());
  starfish.gotoAndStop(1);
  hover(starfish, () =>
    starfish.currentFrame < 3 ? starfish.nextFrame() : starfish.gotoAndStop(1),
  );

  // the puffle artist paints
  const artist = island.get("puffleArtist");
  artist.addFrameScript(1, () => artist.stop());
  artist.gotoAndStop(1);
  hover(artist, () => artist.play());

  // the secret agent pops out of the lighthouse (on a click in the original)
  const agent = island.get("lighthouse.secretAgentPenguin");
  agent.addFrameScript(1, () => agent.stop());
  agent.addFrameScript(77, () => agent.gotoAndStop(58));
  agent.gotoAndStop(1);
  hover(agent, () => agent.play());

  // the badge (an "unlock items online" sticker in the original), blank, with our own two lines on it
  const badge = island.get("redeemIcon");
  badge.gotoAndStop(1);
  const label = document.createElementNS(SVG_NS, "text") as SVGTextElement;
  label.setAttribute("text-anchor", "middle");
  label.setAttribute("font-family", burbank.style.fontFamily);
  label.setAttribute("font-weight", "700");
  label.setAttribute("fill", "#fff");
  label.setAttribute("stroke", "#062a5c");
  label.setAttribute("stroke-width", "3");
  label.setAttribute("stroke-linejoin", "round");
  label.setAttribute("paint-order", "stroke");
  lines.badge.forEach((t, i) => {
    const s = document.createElementNS(SVG_NS, "tspan");
    s.setAttribute("x", "0");
    s.setAttribute("y", String(i === 0 ? -3 : 12));
    s.setAttribute("font-size", i === 0 ? "15" : "11");
    s.textContent = t;
    label.appendChild(s);
  });
  badge.addChild(new Shape(stage, label));
  let badgeTween: (() => void) | null = null;
  badgeHover.current = (on) => {
    badgeTween?.();
    const s = on ? 1.2 : 1;
    if (reducedMotion) badge.scaleX = badge.scaleY = s;
    else badgeTween = tween(badge, { scaleX: s, scaleY: s }, 0.3);
  };
  offs.push(() => (badgeHover.current = null));

  // the penguin up front: points at you and talks
  const front = island.get("videoPenguin");
  let idle: ReturnType<typeof setTimeout> | undefined;
  const fidget = () => {
    clearTimeout(idle);
    if (!reducedMotion)
      idle = setTimeout(
        () => front.gotoAndPlay(3),
        2000 + Math.random() * 4000,
      );
  };
  front.addFrameScript(1, () => {
    front.stop();
    fidget();
  });
  front.addFrameScript(2, () => say(front, lines.front, 2.5));
  front.addFrameScript(30, () => front.gotoAndStop(1));
  front.gotoAndStop(1);
  hover(
    front,
    () => {
      clearTimeout(idle);
      front.gotoAndStop(2);
    },
    () => front.gotoAndStop(1),
  );
  offs.push(() => clearTimeout(idle));

  // the penguin by the artist: a different hint each time
  const side = island.get("communityPenguin");
  let hint = 0;
  side.addFrameScript(1, () => side.stop());
  side.addFrameScript(2, () => say(side, lines.side[hint]));
  side.gotoAndStop(1);
  hover(
    side,
    () => side.gotoAndStop(2),
    () => {
      side.gotoAndStop(1);
      hint = (hint + 1) % lines.side.length;
    },
  );

  // the two at the back chat in turns
  const pair = island.get("blogPenguins");
  let turn = 0;
  const chat = () => {
    say(pair, lines.chat[turn]);
    turn = (turn + 1) % 4;
  };
  pair.addFrameScript(1, () => pair.stop());
  for (const f of [3, 66, 154, 211]) pair.addFrameScript(f, chat);
  pair.gotoAndStop(1);
  if (reducedMotion) {
    // no animation: show the first line while pointed at
    hover(
      pair,
      () => pair.gotoAndStop(3),
      () => pair.gotoAndStop(1),
    );
  } else hover(pair, () => pair.play());

  // in the background, in turns: a hydro hopper both ways, the green puffle, the jetpack penguin
  offs.push(
    flyers(
      stage,
      movie,
      {
        hopper: island.get("hydroHopper"),
        puffle: island.get("greenpuffle"),
        jet: island.get("jetpackPenguin"),
      },
      reducedMotion,
    ),
  );
  return () => offs.forEach((f) => f());
}

/** Lay a stage-coordinate box over the scene, in percentages of the stage box. */
const pct = (v: number, of: number) => `${(v / of) * 100}%`;

/** The picture shown until the scene loads (scripts/swf/snapshots.py): the middle 1600 pixels of the stage. */
const SNAPSHOT_W = 1600;

/**
 * The scene at its original size (2560 x 510, cropped by the window), scaled down on narrow screens so the island
 * still fits. The badge is a real link laid over the movie, so it works without JavaScript too.
 */
export default function HomeScene({
  lines,
  badge,
}: {
  lines: HomeLines;
  badge?: { href: string; label: string };
}) {
  const badgeHover = useRef<((on: boolean) => void) | null>(null);
  const setup = useCallback(
    (ctx: SceneContext) => build(ctx, lines, badgeHover),
    [lines],
  );
  const grow = (on: boolean) => () => badgeHover.current?.(on);
  return (
    <div className="pg-scene absolute left-1/2 top-0 h-full -translate-x-1/2">
      <FlashStage
        movies={["/penguin/homepage.json"]}
        setup={setup}
        viewBox={`0 0 ${SCENE_W} ${SCENE_H}`}
        fonts={{ CCComicrazy: comicrazy.style.fontFamily }}
        className="absolute inset-0"
        svgClassName="absolute inset-0 h-full w-full"
        fallback={
          <Image
            src="/penguin/homepage.webp"
            alt=""
            width={SNAPSHOT_W}
            height={SCENE_H}
            unoptimized
            priority
            className="absolute top-0 h-full"
            style={{
              left: pct((SCENE_W - SNAPSHOT_W) / 2, SCENE_W),
              width: pct(SNAPSHOT_W, SCENE_W),
            }}
          />
        }
      />
      {badge && (
        <a
          href={badge.href}
          aria-label={badge.label}
          className="absolute rounded-full"
          style={{
            left: pct(BADGE.x - BADGE.r, SCENE_W),
            top: pct(BADGE.y - BADGE.r, SCENE_H),
            width: pct(2 * BADGE.r, SCENE_W),
            height: pct(2 * BADGE.r, SCENE_H),
          }}
          onPointerEnter={grow(true)}
          onPointerLeave={grow(false)}
          onFocus={grow(true)}
          onBlur={grow(false)}
        />
      )}
    </div>
  );
}
