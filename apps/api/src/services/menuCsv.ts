import type {
  Category,
  CsvImportError,
  ItemCreateInput,
  MenuCategory,
} from "@quickmenu/shared";
import { itemCreateSchema } from "@quickmenu/shared";

/**
 * Menu CSV export/import (08A Part G).
 *
 * Fixed header, UTF-8, RFC 4180 quoting. Cells that start with `=`, `+`, `-` or
 * `@` are prefixed with a quote on export so a spreadsheet never evaluates menu
 * text as a formula (CSV injection); import removes that guard again.
 */

export const MENU_CSV_HEADER = [
  "category",
  "name",
  "description",
  "base_price",
  "is_available",
  "dietary_tags",
  "allergens",
  "variants",
  "display_order",
] as const;

export const MAX_IMPORT_ROWS = 1_000;

const FORMULA_PREFIX = /^[=+\-@]/;

function protectFormula(value: string): string {
  return FORMULA_PREFIX.test(value) ? `'${value}` : value;
}

function unprotectFormula(value: string): string {
  return value.startsWith("'") && FORMULA_PREFIX.test(value.slice(1)) ? value.slice(1) : value;
}

/** RFC 4180 cell: quote when needed, double embedded quotes. */
export function escapeCsvCell(value: string | number | boolean | null): string {
  const text = protectFormula(value === null ? "" : String(value));
  return /[",\r\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}

export function menuToCsv(categories: MenuCategory[]): string {
  const lines = [MENU_CSV_HEADER.join(",")];
  for (const category of categories) {
    for (const item of category.items) {
      const variants = JSON.stringify(
        item.variants.map((variant) => ({ name: variant.name, price: variant.price }))
      );
      lines.push(
        [
          category.name,
          item.name,
          item.description ?? "",
          item.basePrice.toFixed(2),
          item.isAvailable ? "true" : "false",
          item.dietaryTags.join(";"),
          item.allergens.join(";"),
          variants,
          item.displayOrder,
        ]
          .map(escapeCsvCell)
          .join(",")
      );
    }
  }
  // The BOM makes Excel read the file as UTF-8; parseCsv strips it again.
  return `\uFEFF${lines.join("\r\n")}\r\n`;
}

/** Minimal RFC 4180 parser: quotes, doubled quotes, CRLF and LF. */
export function parseCsv(text: string): string[][] {
  const source = text.startsWith("\uFEFF") ? text.slice(1) : text;
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = "";
  let quoted = false;

  for (let index = 0; index < source.length; index += 1) {
    const char = source[index]!;
    if (quoted) {
      if (char === '"') {
        if (source[index + 1] === '"') {
          cell += '"';
          index += 1;
        } else {
          quoted = false;
        }
      } else {
        cell += char;
      }
      continue;
    }
    if (char === '"') {
      quoted = true;
    } else if (char === ",") {
      row.push(cell);
      cell = "";
    } else if (char === "\n") {
      row.push(cell);
      rows.push(row);
      row = [];
      cell = "";
    } else if (char !== "\r") {
      cell += char;
    }
  }

  if (cell.length > 0 || row.length > 0) {
    row.push(cell);
    rows.push(row);
  }

  // Ignore the blank line left by a trailing newline.
  while (rows.length > 0 && rows[rows.length - 1]!.every((value) => value.trim() === "")) {
    rows.pop();
  }
  return rows;
}

export interface ParsedImport {
  rows: Array<{ row: number; input: ItemCreateInput }>;
  errors: CsvImportError[];
  totalRows: number;
}

function splitTags(value: string): string[] {
  return value
    .split(";")
    .map((part) => part.trim())
    .filter(Boolean);
}

function parseBoolean(value: string): boolean | null {
  const normalized = value.trim().toLowerCase();
  if (["true", "1", "yes", "y"].includes(normalized)) return true;
  if (["false", "0", "no", "n", ""].includes(normalized)) return false;
  return null;
}

/**
 * Validates every row with the same `itemCreateSchema` the single-item endpoint
 * uses, so CSV cannot bypass a rule. Categories are matched by name.
 */
export function parseMenuCsv(text: string, categories: Category[]): ParsedImport {
  const parsedRows = parseCsv(text);
  const errors: CsvImportError[] = [];
  const rows: ParsedImport["rows"] = [];

  if (parsedRows.length === 0) {
    return {
      rows,
      totalRows: 0,
      errors: [{ row: 1, field: "file", issue: "The file is empty." }],
    };
  }

  const header = parsedRows[0]!.map((cell) => cell.trim());
  if (
    header.length !== MENU_CSV_HEADER.length ||
    MENU_CSV_HEADER.some((name, index) => header[index] !== name)
  ) {
    return {
      rows,
      totalRows: 0,
      errors: [
        {
          row: 1,
          field: "header",
          issue: `Expected the header: ${MENU_CSV_HEADER.join(",")}`,
        },
      ],
    };
  }

  const dataRows = parsedRows.slice(1);
  if (dataRows.length > MAX_IMPORT_ROWS) {
    return {
      rows,
      totalRows: dataRows.length,
      errors: [
        {
          row: MAX_IMPORT_ROWS + 2,
          field: "file",
          issue: `At most ${MAX_IMPORT_ROWS} rows can be imported at once.`,
        },
      ],
    };
  }

  const categoryByName = new Map(
    categories.map((category) => [category.name.trim().toLowerCase(), category.id])
  );

  dataRows.forEach((cells, index) => {
    const rowNumber = index + 2; // header is row 1
    const fail = (field: string, issue: string): void => {
      errors.push({ row: rowNumber, field, issue });
    };

    if (cells.length !== MENU_CSV_HEADER.length) {
      fail("row", `Expected ${MENU_CSV_HEADER.length} columns, found ${cells.length}.`);
      return;
    }

    const [
      categoryName,
      name,
      description,
      basePrice,
      isAvailable,
      dietaryTags,
      allergens,
      variants,
      displayOrder,
    ] = cells.map(unprotectFormula) as [
      string,
      string,
      string,
      string,
      string,
      string,
      string,
      string,
      string,
    ];

    const categoryId = categoryByName.get(categoryName.trim().toLowerCase());
    if (!categoryId) {
      fail("category", `Unknown category "${categoryName}". Create it first.`);
    }

    const available = parseBoolean(isAvailable);
    if (available === null) fail("is_available", "Use true or false.");

    const price = Number(basePrice);
    if (basePrice.trim() === "" || !Number.isFinite(price)) {
      fail("base_price", "Enter a price such as 450.00.");
    }

    let parsedVariants: unknown = [];
    try {
      parsedVariants = variants.trim() === "" ? [] : JSON.parse(variants);
    } catch {
      fail("variants", 'Use a JSON array such as [{"name":"Large","price":650}].');
    }

    const order = displayOrder.trim() === "" ? 0 : Number(displayOrder);
    if (!Number.isInteger(order) || order < 0 || order > 10_000) {
      fail("display_order", "Use a whole number between 0 and 10000.");
    }

    const candidate = {
      categoryId: categoryId ?? "00000000-0000-0000-0000-000000000000",
      name: name.trim(),
      description: description.trim() === "" ? null : description.trim(),
      basePrice: Number.isFinite(price) ? price : -1,
      isAvailable: available ?? false,
      dietaryTags: splitTags(dietaryTags),
      allergens: splitTags(allergens),
      displayOrder: Number.isInteger(order) ? order : 0,
      variants: Array.isArray(parsedVariants) ? parsedVariants : [],
    };

    const result = itemCreateSchema.safeParse(candidate);
    if (!result.success) {
      for (const issue of result.error.issues) {
        fail(issue.path.join(".") || "row", issue.message);
      }
      return;
    }

    if (categoryId) rows.push({ row: rowNumber, input: result.data });
  });

  return { rows, errors, totalRows: dataRows.length };
}
