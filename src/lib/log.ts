/**
 * One JSON object per line on stdout/stderr, which every host's log collector
 * understands. Never pass secrets or full upstream URLs (they carry API keys).
 */
type Fields = Record<string, unknown>;

function serialize(value: unknown): unknown {
  if (!(value instanceof Error)) return value;
  return { name: value.name, message: value.message, stack: value.stack };
}

function write(level: "info" | "warn" | "error", event: string, fields: Fields) {
  const line = JSON.stringify({
    time: new Date().toISOString(),
    level,
    event,
    ...Object.fromEntries(Object.entries(fields).map(([k, v]) => [k, serialize(v)])),
  });
  (level === "info" ? console.log : level === "warn" ? console.warn : console.error)(
    line,
  );
}

export const log = {
  info: (event: string, fields: Fields = {}) => write("info", event, fields),
  warn: (event: string, fields: Fields = {}) => write("warn", event, fields),
  error: (event: string, fields: Fields = {}) => write("error", event, fields),
};
