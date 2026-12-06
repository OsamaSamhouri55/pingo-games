// The message for each error code the server can send (ARCH-021). Every code has an entry: the compiler rejects a new
// code in ERROR_CODES that has no entry here. A code that has no message of its own uses the generic one, on purpose.
import type { ErrorCode } from "@pingo/shared/light";
import type { STRINGS } from "./i18n";

type Strings = (typeof STRINGS)[keyof typeof STRINGS];
type MessageKey = "needMore" | "tooManyRoles" | "noMafia" | "pickNarrator" | "tooManyMafia" | "notHost" | "errorLockout" | "errorNotEnoughQuestions" | "errorGeneric";

const KEY: Record<ErrorCode, MessageKey> = {
  admin_not_configured: "errorGeneric", bad_categories: "errorGeneric", bad_category: "errorGeneric", bad_json: "errorGeneric",
  dictionary_unavailable: "errorGeneric",
  game_not_public: "errorGeneric",
  bad_narrator: "pickNarrator", bad_password: "errorGeneric", bad_request: "errorGeneric", bad_state: "errorGeneric",
  bad_username: "errorGeneric", confirm_required: "errorGeneric", google_exchange_failed: "errorGeneric",
  google_not_configured: "errorGeneric", invalid_message: "errorGeneric", invalid_name: "errorGeneric", login_required: "errorGeneric",
  no_game: "errorGeneric", no_mafia: "noMafia", no_rounds: "errorGeneric", not_allowed: "notHost",
  not_enough_questions: "errorNotEnoughQuestions", not_found: "errorGeneric", not_joined: "errorGeneric", not_logged_in: "errorGeneric",
  room_full: "errorGeneric", server_error: "errorGeneric", too_few_players: "needMore", too_many_attempts: "errorLockout",
  too_many_mafia: "tooManyMafia", too_many_players: "needMore", too_many_roles: "tooManyRoles", too_many_rounds: "errorGeneric",
  username_taken: "errorGeneric", wrong_credentials: "errorGeneric", wrong_pin: "errorGeneric",
};

export const errorKey = (code: string): MessageKey => (Object.prototype.hasOwnProperty.call(KEY, code) ? KEY[code as ErrorCode] : "errorGeneric");
export const errorText = (t: Strings, code: string): string => t[errorKey(code)];
