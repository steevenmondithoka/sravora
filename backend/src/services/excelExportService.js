import ExcelJS from "exceljs";

/**
 * Excel export helpers (SRAVORA).
 *
 * - Streams the workbook straight into a writable (the HTTP response) so large
 *   exports never sit fully in memory.
 * - Every user-controlled string passes through sanitizeCell() to neutralise
 *   spreadsheet formula injection (CSV/Excel "=cmd|..." style payloads).
 */

export const XLSX_MIME =
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";

const BRAND_NAVY = "FF101827";
const BRAND_BLUE = "FF526BFF";
const DATE_FORMAT = "dd-mmm-yyyy";
const DATETIME_FORMAT = "dd-mmm-yyyy hh:mm";

// A pure phone-number-like value ("+91 98765 43210") is harmless and should
// stay readable, so it is the one exception to the leading-character rule.
const PHONE_LIKE = /^\+?[\d\s().-]{6,25}$/;
// eslint-disable-next-line no-control-regex
const CONTROL_CHARS = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g;

export function sanitizeCell(value) {
  if (typeof value !== "string") return value;
  let text = value.replace(CONTROL_CHARS, "");
  if (/^[=+\-@\t\r]/.test(text) && !PHONE_LIKE.test(text)) {
    text = `'${text}`;
  }
  // Excel hard limit per cell
  return text.length > 32000 ? text.slice(0, 32000) : text;
}

function toDate(value) {
  if (!value) return null;
  const d = value instanceof Date ? value : new Date(value);
  return Number.isNaN(d.getTime()) ? null : d;
}

/** Make a safe, ASCII-only file-name fragment. */
export function fileSafe(text, fallback = "All") {
  const cleaned = String(text || "")
    .normalize("NFKD")
    .replace(/[^A-Za-z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "")
    .slice(0, 40);
  return cleaned || fallback;
}

/**
 * column: { header, key, width, type?: "text" | "date" | "datetime" }
 * Dates are written as real Excel dates, never as strings.
 */
export function createStreamingWorkbook(
  stream,
  { sheetName, columns, creator = "SRAVORA Technologies" },
) {
  const workbook = new ExcelJS.stream.xlsx.WorkbookWriter({
    stream,
    useStyles: true,
    useSharedStrings: true,
  });
  workbook.creator = creator;
  workbook.created = new Date();

  const sheet = workbook.addWorksheet(sheetName, {
    views: [{ state: "frozen", ySplit: 1 }],
  });

  sheet.columns = columns.map((col) => {
    const numFmt =
      col.type === "date"
        ? DATE_FORMAT
        : col.type === "datetime"
          ? DATETIME_FORMAT
          : undefined;
    return {
      header: col.header,
      key: col.key,
      width: col.width || 18,
      style: numFmt
        ? { numFmt, alignment: { vertical: "top" } }
        : { alignment: { vertical: "top", wrapText: false } },
    };
  });

  sheet.autoFilter = {
    from: { row: 1, column: 1 },
    to: { row: 1, column: columns.length },
  };

  const headerRow = sheet.getRow(1);
  headerRow.height = 24;
  headerRow.eachCell((cell) => {
    cell.font = { bold: true, color: { argb: "FFFFFFFF" }, size: 11 };
    cell.fill = {
      type: "pattern",
      pattern: "solid",
      fgColor: { argb: BRAND_NAVY },
    };
    cell.alignment = { vertical: "middle", horizontal: "left" };
    cell.border = { bottom: { style: "medium", color: { argb: BRAND_BLUE } } };
  });
  headerRow.commit();

  let rowCount = 0;

  return {
    get rowCount() {
      return rowCount;
    },
    addRow(record) {
      const out = {};
      for (const col of columns) {
        const raw = record[col.key];
        if (col.type === "date" || col.type === "datetime") {
          out[col.key] = toDate(raw);
        } else if (raw === null || raw === undefined) {
          out[col.key] = "";
        } else {
          out[col.key] = sanitizeCell(raw);
        }
      }
      sheet.addRow(out).commit();
      rowCount += 1;
    },
    /** Finish the data sheet, append a small info sheet and close the file. */
    async finish(infoRows = []) {
      sheet.commit();
      if (infoRows.length > 0) {
        const info = workbook.addWorksheet("Export Info");
        info.columns = [
          { header: "Item", key: "item", width: 26 },
          { header: "Value", key: "value", width: 60 },
        ];
        info.getRow(1).font = { bold: true };
        info.getRow(1).commit();
        for (const [item, value] of infoRows) {
          info
            .addRow({ item, value: sanitizeCell(String(value ?? "")) })
            .commit();
        }
        info.commit();
      }
      await workbook.commit();
    },
  };
}

/**
 * Iterate a collection in _id-ordered chunks (no skip(), no giant arrays).
 * `build` is optional and receives the whole chunk, so related documents can
 * be looked up once per chunk instead of once per row.
 */
export async function* chunkedFind(
  Model,
  filter = {},
  { select = "", size = 500 } = {},
) {
  let lastId = null;
  for (;;) {
    const query = lastId ? { ...filter, _id: { $gt: lastId } } : { ...filter };
    const docs = await Model.find(query)
      .select(select)
      .sort({ _id: 1 })
      .limit(size)
      .lean();
    if (!docs.length) return;
    yield docs;
    lastId = docs[docs.length - 1]._id;
    if (docs.length < size) return;
  }
}
