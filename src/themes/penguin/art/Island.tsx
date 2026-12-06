"use client";

import type { ReactNode } from "react";
import { hrefFor, navigate, type PageId } from "../nav";
import { Starburst } from "./Badges";
import { gearPath } from "./Icons";
import Penguin from "./Penguin";

// The home page's hero: an island drawn for this site, whose buildings are links to the subpages.

const INK = "#1b1b1b";
const line = { stroke: INK, strokeWidth: 3, strokeLinejoin: "round" as const, strokeLinecap: "round" as const };

/** A snowy pine; (x, y) is the base of the trunk. */
function Pine({ x, y, s = 1 }: { x: number; y: number; s?: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`} {...line}>
      <rect x="-5" y="-14" width="10" height="16" fill="#7a4a24" />
      <path d="M-30 -12 L 0 -52 L 30 -12 Z" fill="#2f7d4f" />
      <path d="M-24 -38 L 0 -74 L 24 -38 Z" fill="#358a57" />
      <path d="M-17 -62 L 0 -92 L 17 -62 Z" fill="#3c975f" />
      <path d="M-10 -78 L 0 -92 L 10 -78 C 4 -74 -4 -74 -10 -78 Z" fill="#fff" strokeWidth={2} />
      <path d="M-20 -46 C -10 -42 10 -42 20 -46 L 14 -54 L 0 -50 L -14 -54 Z" fill="#fff" strokeWidth={2} />
    </g>
  );
}

/** A label sign centered on (x, y). */
function Sign({ x, y, label }: { x: number; y: number; label: string }) {
  const w = label.length * 8.8 + 28;
  return (
    <g>
      <rect x={x - w / 2} y={y - 15} width={w} height={30} rx={15} fill="rgba(0,30,70,0.3)" transform="translate(0 3)" />
      <rect className="pg-sign-bg" x={x - w / 2} y={y - 15} width={w} height={30} rx={15} fill="#fff" stroke="#023a69" strokeWidth={2.5} />
      <text x={x} y={y + 6} textAnchor="middle" fontSize="17" className="pg-display" fill="#01539c">
        {label}
      </text>
    </g>
  );
}

function Hotspot({ page, label, sign, children }: { page: PageId; label: string; sign: [number, number]; children: ReactNode }) {
  const href = hrefFor(page);
  return (
    <a href={href} onClick={(e) => navigate(e, href)} className="pg-hotspot" aria-label={label}>
      <g className="pg-landmark">{children}</g>
      <Sign x={sign[0]} y={sign[1]} label={label} />
    </a>
  );
}

const ISLAND =
  "M96 372 C 92 336 170 304 270 296 C 340 280 430 272 520 274 C 610 276 700 286 770 300 C 846 316 878 346 872 374 " +
  "C 866 404 800 424 700 432 C 600 442 470 444 360 440 C 250 436 150 424 112 404 C 100 396 97 386 96 372 Z";
const CLIFF =
  "M96 372 C 97 386 100 396 112 404 C 150 424 250 436 360 440 C 470 444 600 442 700 432 C 800 424 866 404 872 374 " +
  "L 868 398 C 860 430 800 452 700 460 C 600 470 470 472 360 468 C 250 464 150 452 112 430 C 100 422 96 410 96 398 Z";

export default function Island({ featured }: { featured?: { href: string; lines: [string, string] } }) {
  return (
    <svg viewBox="40 84 880 396" className="block h-auto w-full" role="group" aria-label="Map of the island">
      {/* water around the island */}
      <ellipse cx="484" cy="420" rx="428" ry="56" fill="#5cc6e6" opacity="0.45" />
      <ellipse cx="484" cy="414" rx="404" ry="46" fill="#8ad8f0" opacity="0.45" />

      {/* hills behind the buildings */}
      <g {...line}>
        <path d="M120 344 C 150 262 205 198 262 172 C 300 160 332 178 360 214 C 386 248 402 286 414 330 Z" fill="#fff" />
        <path d="M262 172 C 300 160 332 178 360 214 C 386 248 402 286 414 330 L 352 330 C 340 272 306 212 262 172 Z" fill="#d6ebf8" stroke="none" />
        <path d="M566 306 C 604 236 662 204 722 200 C 790 204 838 252 858 322 Z" fill="#fff" />
        <path d="M722 200 C 790 204 838 252 858 322 L 800 322 C 790 270 760 226 722 200 Z" fill="#d6ebf8" stroke="none" />
      </g>
      <Pine x={238} y={258} s={0.55} />
      <Pine x={292} y={228} s={0.5} />
      <Pine x={770} y={250} s={0.5} />
      <Pine x={812} y={276} s={0.55} />

      {/* the island */}
      <path d={CLIFF} fill="#8fcbe9" {...line} />
      <path d="M110 412 C 160 436 260 450 360 454 C 480 458 640 454 740 440 C 800 432 846 418 864 400 L 862 410 C 846 430 800 446 740 452 C 640 466 480 470 360 466 C 260 462 160 450 112 426 Z" fill="#5fb0dc" />
      <path d={ISLAND} fill="#f7fcff" {...line} />
      <path d="M120 388 C 170 412 260 424 360 428 C 470 432 600 430 700 420 C 790 412 846 396 866 372 C 860 398 800 420 700 430 C 600 440 470 442 360 438 C 250 434 150 422 116 402 Z" fill="#d9edf9" />

      {/* About: the igloo */}
      <Hotspot page="about" label="About Me" sign={[262, 392]}>
        <g {...line}>
          <path d="M198 354 A 64 62 0 0 1 326 354 Z" fill="#f6fbff" />
          <path d="M206 334 Q 262 320 318 334 M216 312 Q 262 300 308 312 M234 294 Q 262 286 290 294" fill="none" stroke="#a9d2ec" strokeWidth={2.5} />
          <path d="M232 354 V 334 M262 354 V 334 M292 334 V 312 M246 312 V 294 M278 312 V 294 M222 334 V 312" stroke="#a9d2ec" strokeWidth={2.5} />
          <path d="M198 354 A 64 62 0 0 1 326 354 Z" fill="none" />
          <path d="M284 354 L 286 330 C 288 314 330 314 334 330 L 340 354 Z" fill="#f6fbff" />
          <path d="M296 354 L 297 336 C 299 324 324 324 327 336 L 330 354 Z" fill="#2c5378" />
        </g>
      </Hotspot>

      {/* Experience: HQ */}
      <Hotspot page="experience" label="Experience" sign={[410, 110]}>
        <g {...line}>
          <path d="M470 136 V 96" strokeWidth={3} />
          <path d="M470 96 L 502 104 L 470 114 Z" fill="#ff6b4a" />
          <rect x="520" y="198" width="48" height="106" fill="#3f74b2" />
          <rect x="420" y="142" width="100" height="162" fill="#4f87c7" />
          <path d="M414 148 C 414 132 526 132 526 148 L 526 154 C 500 148 440 148 414 154 Z" fill="#fff" />
          <path d="M516 204 C 516 192 572 192 572 204 L 572 208 C 556 204 530 204 516 208 Z" fill="#fff" />
          <rect x="436" y="160" width="68" height="28" rx="6" fill="#ffcc1a" />
          {[432, 458, 484].map((x) => [198, 228, 258].map((y) => <rect key={`${x}-${y}`} x={x} y={y} width="20" height="20" rx="2" fill="#cdeeff" strokeWidth={2} />))}
          {[530, 550].map((x) => [216, 246].map((y) => <rect key={`${x}-${y}`} x={x} y={y} width="12" height="16" rx="2" fill="#cdeeff" strokeWidth={2} />))}
          <path d="M456 304 V 290 C 456 280 484 280 484 290 V 304 Z" fill="#1d4f86" />
        </g>
        <text x="470" y="181" textAnchor="middle" fontSize="21" className="pg-display" fill="#023a69">
          HQ
        </text>
      </Hotspot>

      {/* Projects: the workshop (its chimney smoke stays outside the link, so the link holds still) */}
      <g className="pg-smoke" fill="#eef6fb" opacity="0.85" aria-hidden="true">
        <circle cx="714" cy="184" r="8" />
        <circle cx="722" cy="170" r="10" />
        <circle cx="716" cy="152" r="12" />
      </g>
      <Hotspot page="projects" label="Projects" sign={[628, 168]}>
        <g {...line}>
          <rect x="702" y="200" width="18" height="34" fill="#9a9a9a" />
          <path d="M698 202 C 698 194 724 194 724 202 Z" fill="#fff" />
          <rect x="604" y="244" width="132" height="78" fill="#c07a3e" />
          <path d="M604 262 H 736 M604 280 H 736 M604 298 H 736" stroke="#9a5a28" strokeWidth={2} />
          <path d="M590 252 L 670 192 L 750 252 Z" fill="#8a4b22" />
          <path d="M598 246 L 670 194 L 742 246 L 730 250 C 706 236 634 236 610 250 Z" fill="#fff" />
          <rect x="614" y="270" width="28" height="24" fill="#ffd75e" />
          <path d="M628 270 V 294 M614 282 H 642" strokeWidth={2} />
          <rect x="698" y="270" width="28" height="24" fill="#ffd75e" />
          <path d="M712 270 V 294 M698 282 H 726" strokeWidth={2} />
          <rect x="656" y="292" width="28" height="30" fill="#6b3b16" />
          <path d={gearPath(670, 266, 17, 8)} fill="#c3ccd5" />
          <circle cx="670" cy="266" r="6" fill="#8a4b22" />
        </g>
      </Hotspot>

      {/* Contact: the post office */}
      <Hotspot page="contact" label="Contact" sign={[796, 282]}>
        <g {...line}>
          <rect x="752" y="334" width="86" height="60" fill="#d9473f" />
          <path d="M744 338 L 795 306 L 846 338 Z" fill="#8e2c26" />
          <path d="M750 334 L 795 308 L 840 334 L 830 337 C 812 328 778 328 760 337 Z" fill="#fff" />
          <rect x="776" y="342" width="38" height="24" rx="2" fill="#fff" />
          <path d="M776 342 L 795 357 L 814 342" fill="none" strokeWidth={2.5} />
          <rect x="785" y="370" width="20" height="24" fill="#6b1d18" />
          <path d="M858 398 V 370" strokeWidth={4} />
          <rect x="845" y="348" width="28" height="24" rx="9" fill="#2f6fd0" />
          <path d="M873 352 V 340 H 882 V 346 H 873" fill="#e23b3b" strokeWidth={2} />
        </g>
      </Hotspot>

      {/* trees, snow and the dock in front */}
      <Pine x={150} y={356} s={0.95} />
      <Pine x={372} y={330} s={0.85} />
      <Pine x={586} y={318} s={0.9} />
      {/* a snowman between the igloo and the mascot, and a snow drift */}
      <g {...line} strokeWidth={2.5}>
        <circle cx="374" cy="398" r="15" fill="#fff" />
        <circle cx="374" cy="374" r="11" fill="#fff" />
        <circle cx="374" cy="356" r="8" fill="#fff" />
        <path d="M374 357 L 386 360 L 374 361 Z" fill="#f7a823" strokeWidth={1.5} />
        <circle cx="371" cy="353" r="1.4" fill="#1b1b1b" stroke="none" />
        <circle cx="377" cy="353" r="1.4" fill="#1b1b1b" stroke="none" />
        <path d="M363 372 L 348 362 M385 372 L 400 364" stroke="#7a4a24" strokeWidth={2.5} fill="none" />
        <path d="M366 347 H 382 L 380 336 H 368 Z" fill="#2b2b2b" strokeWidth={2} />
      </g>
      <g {...line}>
        <path d="M842 404 H 912 V 416 H 836 Z" fill="#a8683a" />
        <path d="M860 404 V 416 M878 404 V 416 M896 404 V 416" strokeWidth={2} />
        <path d="M852 416 V 436 M906 416 V 436" strokeWidth={5} />
      </g>

      {/* penguins out and about */}
      <Penguin x={608} y={282} width={50} height={59} color="#f08a24" accessories={["hardhat", "wrench"]} wave />
      <Penguin x={498} y={262} width={44} height={52} color="#3aa84b" accessories={["tie"]} accent="#2f62c0" flip />
      <Penguin x={700} y={346} width={52} height={62} color="#8a55c8" accessories={["mailbag"]} flip />
      <g className="pg-bob">
        <Penguin x={420} y={318} width={112} height={133} color="#2a7fd4" accessories={["scarf"]} wave />
      </g>

      {/* the featured project's sticker */}
      {featured && (
        <a href={featured.href} className="pg-hotspot" aria-label={`New: ${featured.lines.join(" ")}`}>
          <g className="pg-landmark">
            <Starburst cx={116} cy={410} lines={featured.lines} />
          </g>
        </a>
      )}
    </svg>
  );
}

/** Puffy clouds on the horizon at the hero's left and right edges. */
export function Clouds({ side }: { side: "left" | "right" }) {
  return (
    <svg
      viewBox="0 0 420 170"
      aria-hidden="true"
      className={`pointer-events-none absolute top-[26%] hidden w-[420px] lg:block ${side === "left" ? "-left-16" : "-right-16 -scale-x-100"}`}
    >
      <g fill="#fff" stroke="#b9dcf1" strokeWidth="3">
        <circle cx="70" cy="110" r="52" />
        <circle cx="150" cy="84" r="62" />
        <circle cx="240" cy="104" r="48" />
        <circle cx="310" cy="124" r="34" />
      </g>
      <path d="M0 170 V 120 C 60 100 340 110 420 150 V 170 Z" fill="#fff" />
      <path d="M0 132 C 80 116 300 122 420 158" fill="none" stroke="#d6ebf8" strokeWidth="10" />
    </svg>
  );
}
