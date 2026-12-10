// ─────────────────────────────────────────────────────────────────────────────
// Server-only member allocation lookup against the house Google Sheet.
//
// Expected sheet columns:
//   Student_Email   Term   Allocated_House   Allocated_Region
//   26ds2000013@ds.study.iitm.ac.in   26DS   Kaziranga House   Chandigarh Region
//
// Supports either:
//   1. Private sheet via scripts/allocations-sheet.gs (SHEET_ALLOCATIONS_URL +
//      SHEET_ALLOCATIONS_SECRET) — fast single-email POST lookup.
//   2. Published CSV / public sheet URL (SHEET_ALLOCATIONS_URL).
// ─────────────────────────────────────────────────────────────────────────────
import Papa from 'papaparse';
import { normalizeAllocatedRegion } from '@/lib/portal/regions';

if (typeof window !== 'undefined') {
  throw new Error('lib/allocations is server-only and must never run in the browser.');
}

export interface AllocationRecord {
  email: string;
  term: string;
  allocatedHouse: string;
  allocatedRegion: string;
  region: string;
}

export type AllocationCheckResult =
  | { status: 'APPROVED'; record: AllocationRecord }
  | { status: 'DECLINED_NOT_FOUND'; message: string }
  | { status: 'DECLINED_WRONG_HOUSE'; record: AllocationRecord; message: string }
  | { status: 'UNCONFIGURED'; message: string }
  | { status: 'ERROR'; message: string };

function isAppsScriptUrl(rawUrl: string): boolean {
  try {
    const host = new URL(rawUrl.trim()).hostname.toLowerCase();
    return host === 'script.google.com' || host === 'script.googleusercontent.com';
  } catch {
    return false;
  }
}

/** Normalizes a Google Sheet share/pubhtml/export URL into a CSV download URL. */
export function resolveAllocationsCsvUrl(rawUrl: string): string {
  const trimmed = rawUrl.trim();
  if (!trimmed) return '';

  try {
    const u = new URL(trimmed);
    const isGoogleSheets = u.hostname.includes('docs.google.com') && u.pathname.includes('/spreadsheets/');
    if (!isGoogleSheets) return trimmed;

    // Already a CSV export or published CSV link.
    if (u.searchParams.get('output') === 'csv' || u.searchParams.get('format') === 'csv') {
      return u.toString();
    }

    // Published link (/d/e/.../pubhtml or /d/e/.../pub)
    if (u.pathname.includes('/d/e/')) {
      u.pathname = u.pathname.replace(/\/pubhtml$/, '/pub');
      if (!u.pathname.endsWith('/pub')) {
        u.pathname = u.pathname.replace(/\/[^/]*$/, '/pub');
      }
      u.searchParams.set('output', 'csv');
      if (!u.searchParams.has('single')) u.searchParams.set('single', 'true');
      return u.toString();
    }

    // Standard sheet link (/d/<id>/edit#gid=0 or /d/<id>/view...)
    const idMatch = u.pathname.match(/\/spreadsheets\/d\/([a-zA-Z0-9-_]+)/);
    if (idMatch) {
      const gidFromHash = u.hash.match(/gid=(\d+)/)?.[1];
      const gid = u.searchParams.get('gid') || gidFromHash;
      const exportUrl = new URL(`https://docs.google.com/spreadsheets/d/${idMatch[1]}/export`);
      exportUrl.searchParams.set('format', 'csv');
      if (gid) exportUrl.searchParams.set('gid', gid);
      return exportUrl.toString();
    }

    return trimmed;
  } catch {
    return trimmed;
  }
}

function normalizeHeader(key: string): string {
  return key.trim().toLowerCase().replace(/[\s-]+/g, '_');
}

function pickCell(row: Record<string, unknown>, candidates: string[]): string {
  const entries = Object.entries(row);
  for (const candidate of candidates) {
    const found = entries.find(([k]) => normalizeHeader(k) === candidate);
    if (found && found[1] != null) {
      const value = String(found[1]).trim();
      if (value) return value;
    }
  }
  return '';
}

export function isKazirangaHouse(house: string): boolean {
  const clean = house.trim().toLowerCase();
  return clean === 'kaziranga house' || clean === 'kaziranga';
}

function buildRecord(raw: {
  email: string;
  term: string;
  allocatedHouse: string;
  allocatedRegion: string;
}): AllocationRecord {
  const allocatedRegion = raw.allocatedRegion.trim();
  return {
    email: raw.email.trim().toLowerCase(),
    term: raw.term.trim(),
    allocatedHouse: raw.allocatedHouse.trim(),
    allocatedRegion,
    region: normalizeAllocatedRegion(allocatedRegion),
  };
}

/** Fetches and parses all allocation rows from a CSV SHEET_ALLOCATIONS_URL without stale caching. */
export async function fetchAllocations(): Promise<AllocationRecord[]> {
  const rawUrl = (process.env.SHEET_ALLOCATIONS_URL || '').trim();
  const csvUrl = resolveAllocationsCsvUrl(rawUrl);
  if (!csvUrl) {
    throw new Error('SHEET_ALLOCATIONS_URL_UNCONFIGURED');
  }
  if (isAppsScriptUrl(csvUrl)) {
    throw new Error('Apps Script allocation endpoints only support single-email POST lookup via lookupAllocation().');
  }

  const res = await fetch(csvUrl, { redirect: 'follow', cache: 'no-store' });
  if (!res.ok) {
    throw new Error(`Failed to fetch allocation sheet (HTTP ${res.status})`);
  }

  const csvText = await res.text();
  if (!csvText.trim()) {
    return [];
  }

  // Guard against Google returning an HTML sign-in page for a private sheet.
  if (/^\s*<!doctype html/i.test(csvText) || /^\s*<html/i.test(csvText)) {
    throw new Error(
      'Allocation sheet returned HTML instead of CSV. Use scripts/allocations-sheet.gs for private sheets, or publish/share the sheet.'
    );
  }

  const parsed = Papa.parse<Record<string, unknown>>(csvText, {
    header: true,
    skipEmptyLines: true,
  });

  const records: AllocationRecord[] = [];
  for (const row of parsed.data) {
    const email = pickCell(row, ['student_email', 'email', 'iitm_email', 'studentemail']).toLowerCase();
    if (!email) continue;

    records.push(
      buildRecord({
        email,
        term: pickCell(row, ['term', 'academic_term', 'batch']),
        allocatedHouse: pickCell(row, ['allocated_house', 'house', 'allocatedhouse']),
        allocatedRegion: pickCell(row, ['allocated_region', 'region', 'allocatedregion']),
      })
    );
  }

  return records;
}

async function lookupViaAppsScript(rawUrl: string, cleanEmail: string): Promise<AllocationRecord | null> {
  const u = new URL(rawUrl);
  const urlSecret = u.searchParams.get('secret') || '';
  const secret = (process.env.SHEET_ALLOCATIONS_SECRET || urlSecret).trim();
  u.searchParams.delete('secret');

  const res = await fetch(u.toString(), {
    method: 'POST',
    // text/plain keeps Apps Script from requiring a CORS preflight; doPost parses JSON.
    headers: { 'Content-Type': 'text/plain;charset=utf-8' },
    body: JSON.stringify({ secret, email: cleanEmail }),
    redirect: 'follow',
    cache: 'no-store',
  });

  if (!res.ok) {
    throw new Error(`Apps Script returned HTTP ${res.status}`);
  }

  const rawText = await res.text();
  if (/^\s*<!doctype html/i.test(rawText) || /^\s*<html/i.test(rawText)) {
    throw new Error('Allocation Apps Script returned HTML. Make sure the Web app is deployed with "Who has access: Anyone".');
  }

  const data = JSON.parse(rawText) as {
    ok?: boolean;
    found?: boolean;
    error?: string;
    record?: { email?: string; term?: string; allocatedHouse?: string; allocatedRegion?: string };
  };

  if (!data?.ok) {
    throw new Error(data?.error || 'Allocation Apps Script failed.');
  }
  if (!data.found || !data.record) {
    return null;
  }

  return buildRecord({
    email: data.record.email || cleanEmail,
    term: data.record.term || '',
    allocatedHouse: data.record.allocatedHouse || '',
    allocatedRegion: data.record.allocatedRegion || '',
  });
}

function evaluateAllocation(cleanEmail: string, match: AllocationRecord | null | undefined): AllocationCheckResult {
  if (!match) {
    return {
      status: 'DECLINED_NOT_FOUND',
      message: `${cleanEmail} is not listed in the Kaziranga House allocation sheet.`,
    };
  }

  if (!isKazirangaHouse(match.allocatedHouse)) {
    const houseNote = match.allocatedHouse
      ? `Your allocation sheet entry is for ${match.allocatedHouse}.`
      : 'Your allocation sheet entry does not assign you to Kaziranga House.';
    return {
      status: 'DECLINED_WRONG_HOUSE',
      record: match,
      message: `Access declined. ${houseNote} This portal is only for Kaziranga House members.`,
    };
  }

  return { status: 'APPROVED', record: match };
}

/**
 * Checks whether an IITM email is approved for Kaziranga House in the Google Sheet.
 * When the sheet contains multiple rows for the same email (e.g. appended by term),
 * the last row wins.
 */
export async function lookupAllocation(email: string): Promise<AllocationCheckResult> {
  const cleanEmail = email.trim().toLowerCase();
  if (!cleanEmail) {
    return { status: 'DECLINED_NOT_FOUND', message: 'No email address provided.' };
  }

  const rawUrl = (process.env.SHEET_ALLOCATIONS_URL || '').trim();
  if (!rawUrl) {
    return {
      status: 'UNCONFIGURED',
      message: 'House allocation sheet is not configured on the server (SHEET_ALLOCATIONS_URL).',
    };
  }

  try {
    if (isAppsScriptUrl(rawUrl)) {
      const match = await lookupViaAppsScript(rawUrl, cleanEmail);
      return evaluateAllocation(cleanEmail, match);
    }

    const rows = await fetchAllocations();
    // Last matching row in the sheet takes precedence for updated terms/allocations.
    let match: AllocationRecord | undefined;
    for (const row of rows) {
      if (row.email === cleanEmail) {
        match = row;
      }
    }
    return evaluateAllocation(cleanEmail, match);
  } catch (err: any) {
    if (err?.message === 'SHEET_ALLOCATIONS_URL_UNCONFIGURED') {
      return {
        status: 'UNCONFIGURED',
        message: 'House allocation sheet is not configured on the server (SHEET_ALLOCATIONS_URL).',
      };
    }
    console.error('[allocations] failed to read sheet:', err);
    return {
      status: 'ERROR',
      message: 'Could not verify your details against the house allocation sheet right now. Please try again.',
    };
  }
}
