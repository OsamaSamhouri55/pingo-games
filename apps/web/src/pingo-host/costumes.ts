// Pingo costumes (batch 3), extracted verbatim from pingo-states-batch3/svg. Each is a layer: a head piece, a body
// piece, or a right-arm pose with its prop. They are composed onto the state; full drawings are never copied.
export const COSTUME_PARTS = {
  mafiaHead: `<g id="costume-head"><rect x="93" y="111" width="24" height="16" rx="7" fill="#1c1c1c" stroke="#1c1c1c" stroke-width="3"/><rect x="123" y="111" width="24" height="16" rx="7" fill="#1c1c1c" stroke="#1c1c1c" stroke-width="3"/><path d="M117 117 Q120 114 123 117" stroke="#1c1c1c" stroke-width="3" fill="none"/><path d="M97 115 l7 0 M127 115 l7 0" stroke="#9a9a9a" stroke-width="2.4" stroke-linecap="round"/></g>`,
  mafiaBody: `<path d="M80 150 Q96 146 104 154 L100 230 Q86 232 72 226 C72 202 74 178 80 150 Z" fill="#2b2b2b" stroke="#1c1c1c" stroke-width="4" stroke-linejoin="round"/><path d="M160 150 Q144 146 136 154 L140 230 Q154 232 168 226 C168 202 166 178 160 150 Z" fill="#2b2b2b" stroke="#1c1c1c" stroke-width="4" stroke-linejoin="round"/><path d="M104 154 L100 230" stroke="#d9a441" stroke-width="3.2" stroke-linecap="round"/><path d="M136 154 L140 230" stroke="#d9a441" stroke-width="3.2" stroke-linecap="round"/>`,
  whoamiHead: `<g id="costume-head"><g transform="rotate(-6 120 84)"><rect x="100" y="64" width="40" height="32" rx="5" fill="#FFFDF8" stroke="#1c1c1c" stroke-width="3.6"/><g transform="translate(240 0) scale(-1 1)"><path d="M114 75 q0 -6 6 -6 q6 0 6 6 q0 5 -6 7 v4" stroke="#b3202a" stroke-width="3.6" fill="none" stroke-linecap="round"/><circle cx="120" cy="91" r="2.4" fill="#b3202a"/></g></g></g>`,
  dakheelArm: `<path d="M152 160 Q178.0 202.0 176 180" stroke="#1c1c1c" stroke-width="22" fill="none" stroke-linecap="round" stroke-linejoin="round"/><path d="M152 160 Q178.0 202.0 176 180" stroke="#FFFDF8" stroke-width="12" fill="none" stroke-linecap="round" stroke-linejoin="round"/><path d="M176 180 L166 150" stroke="#1c1c1c" stroke-width="7" stroke-linecap="round"/><path d="M176 180 L166 150" stroke="#8a5a2b" stroke-width="3.5" stroke-linecap="round"/><circle cx="160" cy="132" r="19" fill="#d8eef8" fill-opacity=".55" stroke="#1c1c1c" stroke-width="5"/><circle cx="160" cy="132" r="15" fill="none" stroke="#d9a441" stroke-width="2.5"/><path d="M151 124 q4 -5 10 -5" stroke="#fff" stroke-width="3" fill="none" stroke-linecap="round"/><path d="M169 171 q7 4 14 0" stroke="#d9a441" stroke-width="2.6" fill="none" stroke-linecap="round"/><circle cx="176" cy="180" r="9.5" fill="#f2d3a8" stroke="#1c1c1c" stroke-width="4.5"/>`,
  quizArm: `<path d="M152 160 Q169.0 200.0 158 176" stroke="#1c1c1c" stroke-width="22" fill="none" stroke-linecap="round" stroke-linejoin="round"/><path d="M152 160 Q169.0 200.0 158 176" stroke="#FFFDF8" stroke-width="12" fill="none" stroke-linecap="round" stroke-linejoin="round"/><path d="M158 176 L148 146" stroke="#1c1c1c" stroke-width="10" stroke-linecap="round"/><path d="M158 176 L148 146" stroke="#3a3a3a" stroke-width="5" stroke-linecap="round"/><circle cx="145" cy="138" r="11" fill="#555" stroke="#1c1c1c" stroke-width="4"/><path d="M137 135 h16 M138 140 h14 M141 131 h8" stroke="#888" stroke-width="1.6"/><rect x="143" y="149" width="8" height="5" rx="1.5" fill="#d9a441" stroke="#1c1c1c" stroke-width="1.6" transform="rotate(-18 147 151)"/><path d="M151 167 q7 4 14 0" stroke="#d9a441" stroke-width="2.6" fill="none" stroke-linecap="round"/><circle cx="158" cy="176" r="9.5" fill="#f2d3a8" stroke="#1c1c1c" stroke-width="4.5"/>`,
  drawingArm: `<path d="M152 160 Q194.0 169.0 192 150" stroke="#1c1c1c" stroke-width="22" fill="none" stroke-linecap="round" stroke-linejoin="round"/><path d="M152 160 Q194.0 169.0 192 150" stroke="#FFFDF8" stroke-width="12" fill="none" stroke-linecap="round" stroke-linejoin="round"/><g transform="rotate(-35 192 150)"><rect x="188" y="112" width="9" height="40" rx="2" fill="#d9a441" stroke="#1c1c1c" stroke-width="3"/><path d="M188 112 L192.5 100 L197 112 Z" fill="#f2d3a8" stroke="#1c1c1c" stroke-width="3" stroke-linejoin="round"/><path d="M191 104 L192.5 100 L194 104 Z" fill="#1c1c1c"/><rect x="188" y="148" width="9" height="6" fill="#b3202a" stroke="#1c1c1c" stroke-width="2.4"/></g><path d="M185 160 q7 -4 14 0" stroke="#d9a441" stroke-width="2.6" fill="none" stroke-linecap="round"/><circle cx="192" cy="150" r="9.5" fill="#f2d3a8" stroke="#1c1c1c" stroke-width="4.5"/>`,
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
      if (p.getAttribute("stroke") === "#FFFDF8") p.setAttribute("stroke", "#2b2b2b");
    });
  } else if (costume === "whoami") {
    root.querySelector("#head")?.append(...elementsOf(COSTUME_PARTS.whoamiHead));
  } else if (RESTING_STATES.has(state)) {
    const arm = root.querySelector("#arm-right");
    const prop = costume === "dakheel" ? COSTUME_PARTS.dakheelArm : costume === "quiz" ? COSTUME_PARTS.quizArm : COSTUME_PARTS.drawingArm;
    if (arm) arm.replaceChildren(...elementsOf(prop));
  }
}
