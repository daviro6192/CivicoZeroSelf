import { BadRequestException } from '@nestjs/common';
import { ParsedBankStatement } from './bank-statement-shared';
import { parseCsvStatement } from './bank-statement-csv.parser';
import { parseCbiStatement, isCbiStatement } from './bank-statement-cbi.parser';

export interface StatementFile {
  buffer: Buffer;
  originalname: string;
}

function extension(name: string): string {
  const dot = name.lastIndexOf('.');
  return dot >= 0 ? name.slice(dot + 1).toLowerCase() : '';
}

async function xlsxToCsv(buffer: Buffer): Promise<string> {
  const xlsx = await import('xlsx');
  const workbook = xlsx.read(buffer, { type: 'buffer' });
  const parts = workbook.SheetNames.map((name) => {
    const sheet = workbook.Sheets[name];
    return sheet ? xlsx.utils.sheet_to_csv(sheet) : '';
  });
  return parts.join('\n');
}

function stripBom(buffer: Buffer): Buffer {
  if (buffer.length >= 3 && buffer[0] === 0xef && buffer[1] === 0xbb && buffer[2] === 0xbf) {
    return buffer.subarray(3);
  }
  return buffer;
}

// Decode a statement text buffer tolerating a UTF-8 BOM and the legacy latin1 /
// windows-1252 encodings still produced by many italian home-banking exports:
// if a UTF-8 decode yields replacement characters we fall back to latin1.
function decodeStatementBuffer(buffer: Buffer): string {
  const stripped = stripBom(buffer);
  const utf8 = stripped.toString('utf8');
  return utf8.includes('�') ? stripped.toString('latin1') : utf8;
}

async function parseXlsx(buffer: Buffer): Promise<ParsedBankStatement> {
  if (buffer.length === 0) {
    throw new BadRequestException('EMPTY_STATEMENT_FILE');
  }
  try {
    return parseCsvStatement(await xlsxToCsv(buffer));
  } catch (err) {
    if (err instanceof BadRequestException) {
      throw err;
    }
    throw new BadRequestException('INVALID_STATEMENT_FILE');
  }
}

// Dispatch a bank statement file to the right deterministic parser.
export async function parseBankStatementFile(file: StatementFile): Promise<ParsedBankStatement> {
  const ext = extension(file.originalname);
  if (ext === 'xls' || ext === 'xlsx') {
    return parseXlsx(file.buffer);
  }
  if (file.buffer.length === 0) {
    throw new BadRequestException('EMPTY_STATEMENT_FILE');
  }
  const text = decodeStatementBuffer(file.buffer);
  if (ext === 'cbi' || isCbiStatement(text)) {
    return parseCbiStatement(text);
  }
  if (ext === 'csv' || ext === 'txt' || ext === '') {
    return parseCsvStatement(text);
  }
  throw new BadRequestException('UNSUPPORTED_STATEMENT_FORMAT');
}
