import { describe, expect, it } from "vitest";

import { formatPhone } from "./phone";

describe("номер телефона", () => {
  it("разбивается на группы по мере набора и стирается без помех", () => {
    expect(formatPhone("+7")).toBe("+7");
    expect(formatPhone("+77001")).toBe("+7 700 1");
    expect(formatPhone("+7 700 ")).toBe("+7 700");
    expect(formatPhone("+7 700 123 45 678")).toBe("+7 700 123 45 67");
  });

  it("с восьмёркой, без кода и с кодом дважды — один вид", () => {
    const same = "+7 700 123 45 67";
    expect(formatPhone("87001234567")).toBe(same);
    expect(formatPhone("7001234567")).toBe(same);
    expect(formatPhone("+7 87001234567")).toBe(same);
    expect(formatPhone("+7 +7 700 123-45-67")).toBe(same);
  });

  it("незаконченное и чужое не портит", () => {
    expect(formatPhone("8700")).toBe("8700");
    expect(formatPhone("+49 151")).toBe("+49 151");
  });
});
