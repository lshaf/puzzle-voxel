import { pick } from "../../kit.js";
import { C } from "./palette.js";
import { P } from "./layout.js";
import { birdSong, whoosh, trickle, cricket, chimes, splash } from "./sfx.js";

const LEAVES = [...C.leaf, ...C.leafHi, C.bambooOld[0]];
const DEW = [0xffffff, 0xfff6d8, 0xe0f6ff];

export function addAmbient(world) {
  const s = world.state, fx = world.fx;
  let lu = null;
  const near = (x, z, d) => Math.hypot(lu.x - x, lu.y - z) < d;
  let leafCd = 0, dewCd = 0, chirpCd = 4, windCd = 8, dripCd = 3, crickCd = 5, splashCd = 7, gustT = 0;

  return function tick(dt, t, lumi, awake) {
    gustT += dt;
    const breeze = 0.5 + 0.5 * Math.sin(gustT * 0.31) * Math.sin(gustT * 0.17 + 1);
    leafCd -= dt;
    if (leafCd <= 0) {
      leafCd = 0.28 - breeze * 0.12 - s.celebrate * 0.1;
      const petal = s.dawn > 0 && Math.random() < 0.5;
      fx.leaf.emit(-10 + Math.random() * 120, 50 + Math.random() * 30, 10 + Math.random() * 140, 6 + breeze * 8, -3 - Math.random() * 2, (Math.random() - 0.3) * 3, petal ? 0.8 : 1 + Math.random() * 0.5, 12, petal ? pick(C.blossom, Math.random()) : pick(LEAVES, Math.random()));
    }
    dewCd -= dt;
    if (dewCd <= 0) {
      dewCd = 0.18;
      const x = 10 + Math.random() * 220, z = 44 + Math.random() * 112, g = world.groundAt(x, z);
      if (g >= 0) fx.spark.emit(x, g + 0.8, z, 0, 0.6, 0, 0.35 + Math.random() * 0.3, 0.9, pick(DEW, Math.random()));
    }
    if (!awake) return;
    lu = lumi;
    chirpCd -= dt;
    if (chirpCd < 0) {
      chirpCd = 6 + Math.random() * 8;
      birdSong(2 + Math.floor(Math.random() * 3), 0, 0.8 + Math.random() * 0.5);
    }
    windCd -= dt;
    if (windCd < 0) {
      windCd = 9 + Math.random() * 9;
      whoosh();
      if (near(P.CHIMES[0], P.CHIMES[1], 90)) {
        s.chime = Math.max(s.chime, 0.4);
        chimes();
      }
    }
    dripCd -= dt;
    if (dripCd < 0) {
      dripCd = 2.5 + Math.random() * 2;
      if (near(P.SPOUT[0], P.SPOUT[1], 70)) trickle();
    }
    crickCd -= dt;
    if (crickCd < 0) {
      crickCd = 3 + Math.random() * 4;
      const c = s.cricket;
      if (near(c.x, c.z, 80)) {
        cricket();
        if (c.where === "grass") c.hop = 1;
      }
    }
    splashCd -= dt;
    if (splashCd < 0) {
      splashCd = 5 + Math.random() * 6 + s.calm * 6;
      if (near(112, 136, 90)) splash();
    }
  };
}
