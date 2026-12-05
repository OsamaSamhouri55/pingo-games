// Pingo costumes (batch 3). Each costume is a layer from pingo-states-batch3/svg, extracted verbatim into costume/*.svg:
// a head piece, a body piece, or a right-arm pose with its prop. They are composed onto the state; full drawings are never copied.
import mafiaHeadSvg from "./costume/mafia-head.svg?raw";
import mafiaBodySvg from "./costume/mafia-body.svg?raw";
import whoamiHeadSvg from "./costume/whoami-head.svg?raw";
import dakheelArmSvg from "./costume/dakheel-arm.svg?raw";
import quizArmSvg from "./costume/quiz-arm.svg?raw";
import drawingArmSvg from "./costume/drawing-arm.svg?raw";
import mafiaSleeve from "./costume/mafia-sleeve.json";

// A layer is the file's content: the drawing's own elements, without the root <svg>.
const layer = (svg: string) => svg.replace(/^[\s\S]*?<svg[^>]*>/, "").replace(/<\/svg>\s*$/, "");
const COSTUME_PARTS = {
  mafiaHead: layer(mafiaHeadSvg),
  mafiaBody: layer(mafiaBodySvg),
  whoamiHead: layer(whoamiHeadSvg),
  dakheelArm: layer(dakheelArmSvg),
  quizArm: layer(quizArmSvg),
  drawingArm: layer(drawingArmSvg),
} as const;

export type CostumeId = "none" | "mafia" | "whoami" | "dakheel" | "quiz" | "drawing";

// The game that is on sets the costume; the lobby and the main menu have none (see screens/host.tsx).
export const COSTUME_FOR_GAME: Record<string, CostumeId> = {
  mafia: "mafia", mafiaApp: "mafia", dakheel: "dakheel", whoAmI: "whoami", boardQuiz: "quiz", drawing: "drawing",
};

// States in which the right arm rests on the knee, so a hand prop can show. The others move the arm (wave, cheer, think, bored).
export const RESTING_STATES: ReadonlySet<string> = new Set(["idle", "waiting", "tense", "happy", "oops", "sleep"]);

const NS = "http://www.w3.org/2000/svg";
function elementsOf(markup: string): Element[] {
  const holder = document.createElementNS(NS, "svg");
  holder.innerHTML = markup;
  return Array.from(holder.children);
}

// Composes the costume onto the state's drawing. Head pieces go inside #head (they move with it), the Mafia cloak
// goes between the body and the arms, the Mafia sleeves change colour, and a hand prop replaces the right arm in
// resting states only.
export function applyCostume(root: Element, costume: CostumeId, state: string): void {
  if (costume === "none") return;
  if (costume === "mafia") {
    root.querySelector("#head")?.append(...elementsOf(COSTUME_PARTS.mafiaHead));
    const body = root.querySelector("#body");
    const armLeft = root.querySelector("#arm-left");
    if (body?.parentNode && armLeft) for (const el of elementsOf(COSTUME_PARTS.mafiaBody)) body.parentNode.insertBefore(el, armLeft);
    root.querySelectorAll("#arm-left path, #arm-right path").forEach((p) => {
      if (p.getAttribute("stroke") === mafiaSleeve.from) p.setAttribute("stroke", mafiaSleeve.to);
    });
  } else if (costume === "whoami") {
    root.querySelector("#head")?.append(...elementsOf(COSTUME_PARTS.whoamiHead));
  } else if (RESTING_STATES.has(state)) {
    const arm = root.querySelector("#arm-right");
    const prop = costume === "dakheel" ? COSTUME_PARTS.dakheelArm : costume === "quiz" ? COSTUME_PARTS.quizArm : COSTUME_PARTS.drawingArm;
    if (arm) arm.replaceChildren(...elementsOf(prop));
  }
}
