// ARCH-022: the game message carries a game view, not any value. This file is checked by tsc (CI typecheck):
// the @ts-expect-error line must fail to compile, so a wire message with a non-view payload is a type error.
import type { ServerMessage } from "./index";

// @ts-expect-error a number is not a game view
export const notAView: ServerMessage = { type: "game", view: 42 };
