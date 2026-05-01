export const CONTRACT_SCHEMA_VERSION = 1;

export type CliErrorCode =
  | "BROWSER_SETUP_REQUIRED"
  | "COMMAND_FAILED"
  | "DECK_NOT_FOUND"
  | "INVALID_INPUT"
  | "MANIFEST_INVALID"
  | "SLIDE_NOT_FOUND";

export type CliErrorDetails = Record<string, unknown>;

export class WebslidesError extends Error {
  code: CliErrorCode;
  details?: CliErrorDetails;

  constructor(code: CliErrorCode, message: string, details?: CliErrorDetails) {
    super(message);
    this.name = "WebslidesError";
    this.code = code;
    this.details = details;
  }
}

export type SuccessEnvelope<T> = {
  schemaVersion: typeof CONTRACT_SCHEMA_VERSION;
  ok: true;
  data: T;
};

export type ErrorEnvelope = {
  schemaVersion: typeof CONTRACT_SCHEMA_VERSION;
  ok: false;
  error: {
    code: CliErrorCode;
    message: string;
    details?: CliErrorDetails;
  };
};

export function successEnvelope<T>(data: T): SuccessEnvelope<T> {
  return {
    schemaVersion: CONTRACT_SCHEMA_VERSION,
    ok: true,
    data,
  };
}

export function errorEnvelope(error: unknown): ErrorEnvelope {
  const normalized = normalizeError(error);
  return {
    schemaVersion: CONTRACT_SCHEMA_VERSION,
    ok: false,
    error: {
      code: normalized.code,
      message: normalized.message,
      details: normalized.details,
    },
  };
}

export function normalizeError(error: unknown): WebslidesError {
  if (error instanceof WebslidesError) {
    return error;
  }

  const message = error instanceof Error ? error.message : String(error);
  if (message.includes("browserType.launch")) {
    return new WebslidesError("BROWSER_SETUP_REQUIRED", message, {
      setupCommand: "npm run playwright:install",
      hint: "Install Playwright Chromium before running screenshot, inspect, or export commands.",
    });
  }
  if (message.includes("no such file") || message.includes("ENOENT")) {
    return new WebslidesError("DECK_NOT_FOUND", message);
  }
  if (message.includes("not found in deck")) {
    return new WebslidesError("SLIDE_NOT_FOUND", message);
  }
  if (message.includes("Identifier") || message.includes("Unknown inspect category") || message.includes("Expected number")) {
    return new WebslidesError("INVALID_INPUT", message);
  }

  return new WebslidesError("COMMAND_FAILED", message);
}
