import { describe, it, expect } from "vitest";
import { PassThrough } from "stream";
import ExcelJS from "exceljs";
import {
  sanitizeCell,
  fileSafe,
  createStreamingWorkbook,
} from "../src/services/excelExportService.js";

async function build(columns, records) {
  const stream = new PassThrough();
  const chunks = [];
  stream.on("data", (c) => chunks.push(c));
  const done = new Promise((r) => stream.on("end", r));
  const sheet = createStreamingWorkbook(stream, {
    sheetName: "Test",
    columns,
  });
  records.forEach((r) => sheet.addRow(r));
  await sheet.finish([["Records exported", sheet.rowCount]]);
  await done;
  const wb = new ExcelJS.Workbook();
  await wb.xlsx.load(Buffer.concat(chunks));
  return wb;
}

describe("sanitizeCell (formula injection)", () => {
  it.each(["=1+1", "+cmd|' /C calc'!A0", "-2+3", "@SUM(A1)", "\t=1"])(
    "neutralises %j",
    (payload) => {
      expect(sanitizeCell(payload).startsWith("'")).toBe(true);
    },
  );

  it("keeps normal text and phone numbers readable", () => {
    expect(sanitizeCell("Ravi Kumar")).toBe("Ravi Kumar");
    expect(sanitizeCell("+91 98765 43210")).toBe("+91 98765 43210");
  });

  it("strips control characters and passes non-strings through", () => {
    expect(sanitizeCell("a\u0000b")).toBe("ab");
    expect(sanitizeCell(5)).toBe(5);
    expect(sanitizeCell(null)).toBe(null);
  });
});

describe("fileSafe", () => {
  it("produces ASCII-only fragments", () => {
    expect(fileSafe("Full Stack / MERN!")).toBe("Full_Stack_MERN");
    expect(fileSafe("***", "All")).toBe("All");
  });
});

describe("createStreamingWorkbook", () => {
  const columns = [
    { header: "S.No", key: "serial", width: 8 },
    { header: "Name", key: "name", width: 30 },
    { header: "Joined", key: "joined", width: 16, type: "date" },
  ];

  it("writes headers, frozen pane, autofilter, widths and real dates", async () => {
    const wb = await build(columns, [
      { serial: 1, name: '=HYPERLINK("http://evil")', joined: "2026-03-05" },
      { serial: 2, name: "Asha", joined: null },
    ]);
    const ws = wb.getWorksheet("Test");

    expect(ws.getRow(1).values.slice(1)).toEqual(["S.No", "Name", "Joined"]);
    expect(ws.views[0]).toMatchObject({ state: "frozen", ySplit: 1 });
    expect(ws.autoFilter).toBeTruthy();
    expect(ws.getColumn(2).width).toBe(30);

    expect(ws.getCell("B2").value).toBe('\'=HYPERLINK("http://evil")');
    expect(ws.getCell("C2").value).toBeInstanceOf(Date);
    expect(ws.getCell("C2").numFmt).toBe("dd-mmm-yyyy");
    expect(ws.getCell("C3").value).toBeNull();
    expect(wb.getWorksheet("Export Info")).toBeTruthy();
  });
});
