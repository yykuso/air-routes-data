import test from "node:test";
import assert from "node:assert/strict";
import { parseCsv } from "./csv.mjs";

test("引用符・カンマ・改行・BOM を含む CSV", () => {
  assert.deepEqual(parseCsv('\uFEFFa,b\r\n"x, ""y""","1\n2"\r\nz,\r\n'), [{ a: 'x, "y"', b: "1\n2" }, { a: "z", b: "" }]);
});
