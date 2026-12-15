import type { Verdict } from "../../utils/review/grading";
import "../../styles/mascot.css";

/** One letter per part: G body, D its shadow; a to d the arched legs, left to right, and e to h the feet. */
const SPRITE = [
  "......GGGGGGDD......",
  ".aa..GGGGGGGDDD..dd.",
  "a..a.GGGGGGGDDD.d..d",
  "a...aGGGGGGGGDDd...d",
  "a....GGGGGGGGDD....d",
  "a.bb.GGGGGGGGDD.cc.d",
  "a.b.bGGGGGGGGDDc.c.d",
  "..b..GGGGGGGGDD..c..",
  "..b..GGGGGGGGDD..c..",
  "..b..GGGGGGGGDD..c..",
  ".....e.f....g.h.....",
  ".....e.f....g.h.....",
];
const EYES_X = [6, 10];

/** What each 3×5 eye shows in black: ^ when right, × when wrong, the pupil otherwise. */
const PUPILS: Record<Verdict, string[]> = {
  right: ["...", ".B.", "B.B", "...", "..."],
  partial: ["...", ".B.", ".B.", ".B.", "..."],
  wrong: ["...", "B.B", ".B.", "B.B", "..."],
};

function pixels(rows: string[], letter: string): string {
  return rows.flatMap((row, y) => [...row].map((pixel, x) => (pixel === letter ? `M${x} ${y}h1v1h-1z` : ""))).join("");
}

const BODY = pixels(SPRITE, "G");
const SHADOW = pixels(SPRITE, "D");
const LEGS = [..."abcdefgh"].map((letter) => ({ letter, path: pixels(SPRITE, letter) }));

/**
 * The app's spider: drops on its thread and celebrates, doubts or glitches depending on the answer.
 * Only decoration, since the card already tells the result. Remount it (key) to play it again.
 */
export default function SpiderMascot({ verdict }: { verdict: Verdict }) {
  return (
    <div className={`mascot mascot--${verdict}`} aria-hidden="true">
      <div className="mascot__drop">
        <span className="mascot__thread" />
        <svg className="mascot__spider" viewBox="0 0 20 12" shapeRendering="crispEdges">
          {LEGS.map(({ letter, path }) => (
            <path key={letter} className={`mascot__leg mascot__leg--${letter}`} d={path} />
          ))}
          <path className="mascot__body" d={BODY} />
          <path className="mascot__shadow" d={SHADOW} />
          {EYES_X.map((x) => (
            <g key={x} transform={`translate(${x} 3)`}>
              <g className="mascot__eye">
                <rect className="mascot__white" width={3} height={5} />
                <path className="mascot__pupil" d={pixels(PUPILS[verdict], "B")} />
              </g>
            </g>
          ))}
        </svg>
      </div>
      {verdict === "right" && Array.from({ length: 8 }, (_, index) => <span key={index} className="mascot__spark" />)}
    </div>
  );
}
