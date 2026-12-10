import { describe, expect, it } from "vitest";
import { TWO_BYTE_COMMANDS, withHighByte } from "./twoByteCommands";

/* What the firmware does with the numbers it gets (MouseKeysDygma.cpp,
 * QukeysDygma.cpp): reads the first into a byte, then the last one left on the
 * line into a second byte, and combines them. */
const firmwareReads = (request: string): number => {
  const numbers = request.trim().split(/\s+/).slice(1).map(Number);
  const a = numbers[0] & 0xff;
  const b = numbers.length > 1 ? numbers[numbers.length - 1] & 0xff : 0;
  return (b << 8) | a;
};

describe("withHighByte", () => {
  it("adds the high byte to a delay above 255", () => {
    expect(withHighByte("mouse.accelDelay 600")).toBe("mouse.accelDelay 600 2");
  });

  it("makes the firmware store the value Bazecor meant", () => {
    for (const value of [256, 600, 1000, 4095, 65535]) {
      expect(firmwareReads(withHighByte(`mouse.accelDelay ${value}`))).toBe(value);
    }
    // Without it, the high byte is lost: the bug this fixes
    expect(firmwareReads("mouse.accelDelay 600")).toBe(88);
  });

  it("leaves values up to 255 as one number, which the firmware already reads right", () => {
    for (const value of [0, 2, 10, 100, 255]) {
      expect(withHighByte(`mouse.speedDelay ${value}`)).toBe(`mouse.speedDelay ${value}`);
      expect(firmwareReads(`mouse.speedDelay ${value}`)).toBe(value);
    }
  });

  it("covers all four settings the firmware reads this way", () => {
    for (const cmd of TWO_BYTE_COMMANDS) {
      expect(withHighByte(`${cmd} 300`)).toBe(`${cmd} 300 1`);
    }
  });

  it("leaves other commands alone, even with large values", () => {
    expect(withHighByte("capsword.timeout 5000")).toBe("capsword.timeout 5000");
    expect(withHighByte("autoshift.timeout 600")).toBe("autoshift.timeout 600");
    expect(withHighByte("mouse.speed 31")).toBe("mouse.speed 31");
  });

  it("leaves reads, already encoded values and anything unexpected alone", () => {
    expect(withHighByte("mouse.accelDelay")).toBe("mouse.accelDelay");
    expect(withHighByte("mouse.accelDelay 88 2")).toBe("mouse.accelDelay 88 2");
    expect(withHighByte("mouse.accelDelay abc")).toBe("mouse.accelDelay abc");
    expect(withHighByte("mouse.accelDelay -600")).toBe("mouse.accelDelay -600");
    expect(withHighByte("mouse.accelDelay 70000")).toBe("mouse.accelDelay 70000");
  });

  it("accepts stray spaces around the value", () => {
    expect(withHighByte("mouse.wheelDelay  600 ")).toBe("mouse.wheelDelay 600 2");
  });
});
