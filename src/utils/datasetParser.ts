import Papa from 'papaparse';
import * as XLSX from 'xlsx';
import type { ParsedDataset } from '../types/analytics';

const MAX_FILE_SIZE_BYTES = 50 * 1024 * 1024; // 50 MB

export function getFileExtension(fileName: string): string {
  const parts = fileName.toLowerCase().split('.');
  return parts.length > 1 ? parts[parts.length - 1] : '';
}

export function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 B';
  const units = ['B', 'KB', 'MB', 'GB'];
  const i = Math.min(units.length - 1, Math.floor(Math.log(bytes) / Math.log(1024)));
  const value = bytes / Math.pow(1024, i);
  return `${value >= 10 || i === 0 ? value.toFixed(0) : value.toFixed(1)} ${units[i]}`;
}

function normalizeHeaders(rawHeaders: unknown[]): string[] {
  const seen = new Map<string, number>();
  return rawHeaders.map((h, idx) => {
    const base = String(h ?? '').trim() || `Column_${idx + 1}`;
    const count = seen.get(base) ?? 0;
    seen.set(base, count + 1);
    return count === 0 ? base : `${base}_${count + 1}`;
  });
}

function sanitizeRows(
  headers: string[],
  rawRows: Record<string, unknown>[]
): Record<string, string>[] {
  const cleanRows: Record<string, string>[] = [];
  for (const rawRow of rawRows) {
    if (!rawRow || typeof rawRow !== 'object') continue;
    const row: Record<string, string> = {};
    let hasAnyValue = false;
    for (const h of headers) {
      const val = rawRow[h];
      const str = val === null || val === undefined ? '' : String(val).trim();
      if (str !== '') hasAnyValue = true;
      row[h] = str;
    }
    if (hasAnyValue) {
      cleanRows.push(row);
    }
  }
  return cleanRows;
}

export function parseCsvText(
  csvText: string,
  fileName: string,
  fileSizeBytes?: number
): ParsedDataset {
  const trimmed = csvText.replace(/^\uFEFF/, '').trim();
  if (!trimmed) {
    throw new Error('The uploaded CSV file is empty.');
  }

  const parsed = Papa.parse<Record<string, unknown>>(trimmed, {
    header: true,
    skipEmptyLines: 'greedy',
    dynamicTyping: false,
    transformHeader: (h) => h.trim(),
  });

  if (parsed.errors && parsed.errors.length > 0 && (!parsed.data || parsed.data.length === 0)) {
    throw new Error(`Unable to parse CSV file: ${parsed.errors[0].message}`);
  }

  const rawFields = parsed.meta?.fields ?? [];
  if (rawFields.length === 0) {
    throw new Error('No column headers were detected in this CSV file.');
  }

  const headers = normalizeHeaders(rawFields);
  const rows = sanitizeRows(
    headers,
    parsed.data.map((row) => {
      const mapped: Record<string, unknown> = {};
      rawFields.forEach((orig, idx) => {
        mapped[headers[idx]] = row[orig];
      });
      return mapped;
    })
  );

  if (rows.length === 0) {
    throw new Error('The CSV file contains headers but zero data rows.');
  }

  const warnings: string[] = [];
  if (parsed.errors && parsed.errors.length > 0) {
    warnings.push(
      `${parsed.errors.length} row formatting warning(s) encountered while parsing CSV (e.g., row ${(parsed.errors[0].row ?? 0) + 1}: ${parsed.errors[0].message}).`
    );
  }

  return {
    fileName,
    fileSizeBytes: fileSizeBytes ?? new Blob([csvText]).size,
    fileType: 'csv',
    sheetNames: ['CSV'],
    activeSheet: 'CSV',
    headers,
    rows,
    rowCount: rows.length,
    columnCount: headers.length,
    parseWarnings: warnings,
  };
}

export function parseExcelBuffer(
  buffer: ArrayBuffer,
  fileName: string,
  fileSizeBytes: number,
  requestedSheet?: string
): ParsedDataset {
  if (!buffer || buffer.byteLength === 0) {
    throw new Error('The uploaded Excel file is empty.');
  }

  let workbook: XLSX.WorkBook;
  try {
    workbook = XLSX.read(buffer, { type: 'array', cellDates: true });
  } catch {
    throw new Error('Unable to read this Excel file. It may be corrupted or password-protected.');
  }

  if (!workbook.SheetNames || workbook.SheetNames.length === 0) {
    throw new Error('This Excel workbook contains no worksheets.');
  }

  // Pick requested sheet or first non-empty sheet
  let chosenSheet = requestedSheet && workbook.SheetNames.includes(requestedSheet)
    ? requestedSheet
    : workbook.SheetNames[0];

  const extractSheet = (sheetName: string) => {
    const sheet = workbook.Sheets[sheetName];
    if (!sheet) return null;
    const matrix = XLSX.utils.sheet_to_json<unknown[]>(sheet, {
      header: 1,
      defval: '',
      blankrows: false,
      raw: false,
    });
    if (!matrix || matrix.length < 2) return null;
    const rawHeaderRow = matrix[0] as unknown[];
    const headers = normalizeHeaders(rawHeaderRow);
    const dataRows: Record<string, unknown>[] = [];
    for (let r = 1; r < matrix.length; r++) {
      const arr = matrix[r] as unknown[];
      if (!arr) continue;
      const obj: Record<string, unknown> = {};
      headers.forEach((h, idx) => {
        obj[h] = arr[idx] ?? '';
      });
      dataRows.push(obj);
    }
    const cleanRows = sanitizeRows(headers, dataRows);
    if (cleanRows.length === 0) return null;
    return { headers, rows: cleanRows };
  };

  let extracted = extractSheet(chosenSheet);
  if (!extracted && !requestedSheet) {
    for (const sheetName of workbook.SheetNames) {
      const candidate = extractSheet(sheetName);
      if (candidate) {
        chosenSheet = sheetName;
        extracted = candidate;
        break;
      }
    }
  }

  if (!extracted) {
    throw new Error(
      `Worksheet "${chosenSheet}" is empty or lacks a valid header and data row structure.`
    );
  }

  const ext = getFileExtension(fileName) === 'xls' ? 'xls' : 'xlsx';

  return {
    fileName,
    fileSizeBytes,
    fileType: ext,
    sheetNames: workbook.SheetNames,
    activeSheet: chosenSheet,
    headers: extracted.headers,
    rows: extracted.rows,
    rowCount: extracted.rows.length,
    columnCount: extracted.headers.length,
    parseWarnings: [],
  };
}

export async function parseUploadedFile(
  file: File,
  onProgress?: (pct: number) => void,
  requestedSheet?: string
): Promise<{ parsed: ParsedDataset; rawBuffer?: ArrayBuffer }> {
  const ext = getFileExtension(file.name);
  if (ext !== 'csv' && ext !== 'xlsx' && ext !== 'xls') {
    throw new Error(
      `Unsupported file format ".${ext || 'unknown'}". Please upload a .csv, .xlsx, or .xls file.`
    );
  }

  if (file.size === 0) {
    throw new Error('The selected file is 0 bytes (empty). Please choose a valid dataset.');
  }

  if (file.size > MAX_FILE_SIZE_BYTES) {
    throw new Error(
      `File exceeds the 50 MB client processing limit (${formatBytes(file.size)}). Please upload a smaller file.`
    );
  }

  onProgress?.(20);

  if (ext === 'csv') {
    const text = await file.text();
    onProgress?.(65);
    const parsed = parseCsvText(text, file.name, file.size);
    onProgress?.(100);
    return { parsed };
  }

  const buffer = await file.arrayBuffer();
  onProgress?.(65);
  const parsed = parseExcelBuffer(buffer, file.name, file.size, requestedSheet);
  onProgress?.(100);
  return { parsed, rawBuffer: buffer };
}
