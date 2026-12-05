// Pingo costumes (batch 3). Each costume is a layer from pingo-states-batch3/svg, extracted verbatim into costume/*.svg:
// a head piece, a body piece, or a right-arm pose with its prop. They are composed onto the state; full drawings are never copied.
import mafiaHeadSvg from "./costume/mafia-head.svg?raw";
import mafiaBodySvg from "./costume/mafia-body.svg?raw";
import whoamiHeadSvg from "./costume/whoami-head.svg?raw";
import dakheelArmSvg from "./costume/dakheel-arm.svg?raw";
import quizArmSvg from "./costume/quiz-arm.svg?raw";
import drawingArmSvg from "./costume/drawing-arm.svg?raw";
import mafiaSleeve from "./costume/mafia-sleeve.json";
import oneHintHeadSvg from "./costume/one-hint-head.svg?raw";
import wordChainBodySvg from "./costume/word-chain-body.svg?raw";
import fiveRightBodySvg from "./costume/five-right-body.svg?raw";
import answerRightBodySvg from "./costume/answer-right-body.svg?raw";
import charadesArmSvg from "./costume/charades-arm.svg?raw";
import filllistArmSvg from "./costume/fill-list-arm.svg?raw";
import lettersArmSvg from "./costume/letters-arm.svg?raw";
import scaleArmSvg from "./costume/scale-arm.svg?raw";
import auctionArmSvg from "./costume/auction-arm.svg?raw";
import cipherArmSvg from "./costume/cipher-arm.svg?raw";
import secretCabinetArmSvg from "./costume/secret-cabinet-arm.svg?raw";

// A layer is the file's content: the drawing's own elements, without the root <svg>.
const layer = (svg: string) => svg.replace(/^[\s\S]*?<svg[^>]*>/, "").replace(/<\/svg>\s*$/, "");
const COSTUME_PARTS = {
  mafiaHead: layer(mafiaHeadSvg),
  mafiaBody: layer(mafiaBodySvg),
  whoamiHead: layer(whoamiHeadSvg),
  dakheelArm: layer(dakheelArmSvg),
  quizArm: layer(quizArmSvg),
  drawingArm: layer(drawingArmSvg),
  oneHintHead: layer(oneHintHeadSvg),
  wordChainBody: layer(wordChainBodySvg),
  fiveRightBody: layer(fiveRightBodySvg),
  answerRightBody: layer(answerRightBodySvg),
  charadesArm: layer(charadesArmSvg),
  filllistArm: layer(filllistArmSvg),
  lettersArm: layer(lettersArmSvg),
  scaleArm: layer(scaleArmSvg),
  auctionArm: layer(auctionArmSvg),
  cipherArm: layer(cipherArmSvg),
  secretCabinetArm: layer(secretCabinetArmSvg),
} as const;

export type CostumeId = "none" | "mafia" | "whoami" | "dakheel" | "quiz" | "drawing" | "onehint" | "wordchain" | "fiveright" | "answerright"
  | "charades" | "filllist" | "letters" | "scale" | "auction" | "cipher" | "secretcabinet";

// The game that is on sets the costume; the lobby and the main menu have none (see screens/host.tsx).
export const COSTUME_FOR_GAME: Record<string, CostumeId> = {
  mafia: "mafia", mafiaApp: "mafia", dakheel: "dakheel", whoAmI: "whoami", boardQuiz: "quiz", drawing: "drawing",
  oneHint: "onehint", wordChain: "wordchain", fiveRight: "fiveright", seenJeem: "answerright",
  charades: "charades", fillList: "filllist", letters: "letters", scale: "scale", auction: "auction", cipher: "cipher",
  secretHitler: "secretcabinet",
};

// The hand prop each costume holds, with the arm pose it needs. Shown in resting states only.
const HAND_PROP: Partial<Record<CostumeId, string>> = {
  dakheel: COSTUME_PARTS.dakheelArm, quiz: COSTUME_PARTS.quizArm, drawing: COSTUME_PARTS.drawingArm,
  charades: COSTUME_PARTS.charadesArm, filllist: COSTUME_PARTS.filllistArm, letters: COSTUME_PARTS.lettersArm,
  scale: COSTUME_PARTS.scaleArm, auction: COSTUME_PARTS.auctionArm, cipher: COSTUME_PARTS.cipherArm,
  secretcabinet: COSTUME_PARTS.secretCabinetArm,
};

// States in which the right arm rests on the knee, so a hand prop can show. The others move the arm (wave, cheer, think, bored).
export const RESTING_STATES: ReadonlySet<string> = new Set(["idle", "waiting", "tense", "happy", "happyB", "oops", "sleep"]);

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
  } else if (costume === "onehint") {
    root.querySelector("#head")?.append(...elementsOf(COSTUME_PARTS.oneHintHead));
  } else if (costume === "wordchain" || costume === "fiveright" || costume === "answerright") {
    // A body piece: it sits over the body and under the arms.
    const body = root.querySelector("#body") ?? root.querySelector("#legs");
    const armLeft = root.querySelector("#arm-left");
    const part = costume === "wordchain" ? COSTUME_PARTS.wordChainBody : costume === "fiveright" ? COSTUME_PARTS.fiveRightBody : COSTUME_PARTS.answerRightBody;
    if (body?.parentNode && armLeft) for (const el of elementsOf(part)) body.parentNode.insertBefore(el, armLeft);
  } else if (RESTING_STATES.has(state)) {
    // The prop arm is drawn last, on top of the head: in the drawing the head covers the right arm, which would hide
    // a magnifier, a gavel or a mic held up by the face. The group keeps its id, so the costume's arm motion still applies.
    const prop = HAND_PROP[costume];
    const arm = root.querySelector("#arm-right");
    if (arm && prop) {
      const group = document.createElementNS(NS, "g");
      group.setAttribute("id", "arm-right");
      group.append(...elementsOf(prop));
      arm.remove();
      root.append(group);
    }
  }
}
