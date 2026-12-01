// Every error code the server, the engine and the games can send (ARCH-021). The web app maps each one to a message
// (apps/web/src/lib/errors.ts), and that mapping is checked for completeness by the compiler.
// The list is built from the source: a code built at run time would need adding by hand.
export const ERROR_CODES = [
  "admin_not_configured", "bad_categories", "bad_category", "bad_json", "bad_narrator", "bad_password", "bad_request",
  "bad_state", "bad_username", "confirm_required", "dictionary_unavailable", "game_not_public", "google_exchange_failed", "google_not_configured", "invalid_message",
  "invalid_name", "login_required", "no_game", "no_mafia", "no_rounds", "not_allowed", "not_enough_questions", "not_found",
  "not_joined", "not_logged_in", "room_full", "server_error", "too_few_players", "too_many_attempts", "too_many_mafia",
  "too_many_players", "too_many_roles", "too_many_rounds", "username_taken", "wrong_credentials", "wrong_pin",
] as const;
export type ErrorCode = (typeof ERROR_CODES)[number];
