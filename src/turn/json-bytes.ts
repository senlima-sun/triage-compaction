const encoder = new TextEncoder();

/** UTF-8 bytes of the JSON text, as the host counts the store. */
export const jsonBytes = (value: unknown): number =>
  encoder.encode(JSON.stringify(value ?? null)).length;
