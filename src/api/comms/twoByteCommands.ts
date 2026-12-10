/* Settings that Dygma's firmware reads as two numbers, a low byte and then a
 * high byte, and combines into one 16-bit value (MouseKeys and Qukeys in
 * Kaleidoscope-Dygma, and MouseKeysDygma and QukeysDygma in
 * kaleidoscope_adapter):
 *
 *   uint8_t a, b;  Focus.read(a);  while (!Focus.isEOL()) Focus.read(b);
 *   value = (b << 8) | a;
 *
 * Bazecor sends one number. Up to 255 that is the same thing, but a larger
 * value loses its high byte: 600 ms is stored as 88 ms. */
export const TWO_BYTE_COMMANDS = ["mouse.speedDelay", "mouse.accelDelay", "mouse.wheelDelay", "qukeys.holdTimeout"];

/* Adds the high byte to a request line that sets one of those values above 255.
 *
 * The full value goes first, not just its low byte. The firmware reads that
 * first number into a byte, which keeps exactly its low byte, so the result is
 * the same; and a firmware that reads the setting as one 16-bit number gets the
 * whole value from the first number either way.
 *
 * Takes the line without its trailing newline, in either form callers use:
 * command and value as separate arguments joined by spaces, or already written
 * into the command ("mouse.accelDelay 600"). Any other line is returned as is. */
export const withHighByte = (request: string): string => {
  const parts = request.trim().split(/\s+/);
  if (parts.length !== 2 || !TWO_BYTE_COMMANDS.includes(parts[0]) || !/^\d+$/.test(parts[1])) return request;

  const value = Number(parts[1]);
  if (value <= 255 || value > 0xffff) return request;

  return `${parts[0]} ${value} ${value >> 8}`;
};
