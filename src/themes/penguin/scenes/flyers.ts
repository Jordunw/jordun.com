import { easeOutQuart, linear, tween, type Clip, type DisplayObject, type Stage } from "../flash/player";
import type { Movie } from "../flash/types";

// The home page scene's background visitors, taking turns (MainMediator.as, HydroHopper.as, GreenPuffle.as and
// JetpackPenguin.as in the 2011 homepage movie): a hydro hopper towing a penguin on a tube across the water, one
// way and then back, then the green puffle, then a penguin with a jetpack, over and over. Positions are relative
// to the middle of the 2560-pixel-wide stage, which the clips cross from edge to edge.

export interface Flyers {
  hopper: Clip;
  puffle: Clip;
  jet: Clip;
}

/** Start the visitors' rounds. `movie` has the JetpackSmoke symbol. Returns the cleanup function. */
export function flyers(stage: Stage, movie: Movie, { hopper, puffle, jet }: Flyers, reducedMotion: boolean): () => void {
  const offs: (() => void)[] = [];

  // the penguin on the tube does a trick when pointed at (clicked, in the original)
  const rider = hopper.get("hydro.waveRider");
  rider.addFrameScript(1, () => rider.stop());
  rider.gotoAndStop(1);
  offs.push(hopper.on("pointerenter", () => rider.play()));
  hopper.setMatrix([-1, 0, 0, 1, -1280, 205]);
  puffle.x = 0;
  puffle.y = 105;
  puffle.visible = false;
  puffle.gotoAndStop(1);
  jet.x = 1280;
  jet.y = 45;
  jet.visible = false;
  jet.gotoAndStop(1);

  let next = 2;
  const done = (clip: Clip) => {
    clip.stop();
    clip.visible = false;
    if (next === 1 || next === 2) {
      hopper.visible = true;
      hopper.setMatrix(next === 1 ? [-1, 0, 0, 1, -1280, 205] : [1, 0, 0, 1, 1280, 205]);
      hopper.gotoAndPlay(1);
      next++;
    } else if (next === 3) {
      puffle.visible = true;
      puffle.x = -1280;
      puffle.gotoAndPlay(1);
      next++;
    } else {
      jet.visible = true;
      jet.x = 1280;
      jet.gotoAndPlay(1);
      next = 1;
    }
  };
  hopper.addFrameScript(250, () => done(hopper));
  puffle.addFrameScript(346, () => done(puffle));

  // the jetpack leaves a smoke trail: sideways, then straight up, then sideways again
  let smoke: { o: DisplayObject; off: (() => void)[] }[] = [];
  let trail: "side" | "up" | null = null;
  const clearSmoke = () => {
    for (const s of smoke) {
      s.off.forEach((f) => f());
      s.o.parent?.removeChild(s.o);
    }
    smoke = [];
    trail = null;
  };
  jet.addFrameScript(1, () => (trail = "side"));
  jet.addFrameScript(133, clearSmoke);
  jet.addFrameScript(136, () => (trail = "up"));
  jet.addFrameScript(174, clearSmoke);
  jet.addFrameScript(176, () => (trail = "side"));
  jet.addFrameScript(270, () => {
    clearSmoke();
    done(jet);
  });
  offs.push(
    stage.onFrame(() => {
      if (!trail || !jet.visible) return;
      const holder = jet.find("jetpackPenguin");
      if (!holder) return;
      if (smoke.length < 25) {
        const puff = holder.addChild(stage.create(movie, "JetpackSmoke"), { bottom: true });
        puff.rotation += Math.random() * 10;
        const to = trail === "side" ? { x: Math.floor(Math.random() * 30) + 80, y: Math.floor(Math.random() * 80) } : { x: Math.floor(Math.random() * 80), y: Math.floor(Math.random() * 30) + 80 };
        const grow = Math.random() + 5;
        smoke.push({ o: puff, off: [tween(puff, to, 1, easeOutQuart), tween(puff, { alpha: 0, scaleX: grow, scaleY: grow }, 1.5, linear)] });
      } else {
        const old = smoke.shift();
        old?.off.forEach((f) => f());
        old?.o.parent?.removeChild(old.o);
      }
    }),
  );

  if (reducedMotion) {
    // hold still: nobody comes by
    hopper.visible = false;
    hopper.stop();
  }
  return () => {
    clearSmoke();
    offs.forEach((f) => f());
  };
}
