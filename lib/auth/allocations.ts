// ─────────────────────────────────────────────────────────────────────────────
// Server-only member allocation lookup against the house Google Sheet.
//
// Expected sheet columns:
//   Student_Email   Term   Allocated_House   Allocated_Region
//   26ds2000013@ds.study.iitm.ac.in   26DS   Kaziranga House   Chandigarh Region
//
// Read only through the private Apps Script web app in
// scripts/allocations-sheet.gs (SHEET_ALLOCATIONS_URL = its /exec URL, plus
// SHEET_ALLOCATIONS_SECRET): one email per request, so the sheet of student
// emails is never published.
// ─────────────────────────────────────────────────────────────────────────────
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
    signal: AbortSignal.timeout(12_000),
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
      message: `${cleanEmail} is not on the Kaziranga House list.`,
    };
  }

  if (!isKazirangaHouse(match.allocatedHouse)) {
    const houseNote = match.allocatedHouse
      ? `The house list has ${cleanEmail} in ${match.allocatedHouse}.`
      : `The house list has no house for ${cleanEmail} yet.`;
    return {
      status: 'DECLINED_WRONG_HOUSE',
      record: match,
      message: houseNote,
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
    if (!isAppsScriptUrl(rawUrl)) {
      return {
        status: 'UNCONFIGURED',
        message: 'House allocation sheet must be the Apps Script /exec URL (scripts/allocations-sheet.gs).',
      };
    }
    // The script answers about 30 people at once and turns the rest away for a
    // moment, so a crowd signing in together is asked again after a short wait.
    const match = await lookupViaAppsScript(rawUrl, cleanEmail).catch(async (err) => {
      if (err?.name === 'TimeoutError') throw err;
      await new Promise((done) => setTimeout(done, 600 + Math.random() * 1400));
      return lookupViaAppsScript(rawUrl, cleanEmail);
    });
    return evaluateAllocation(cleanEmail, match);
  } catch (err: any) {
    console.error('[allocations] failed to read sheet:', err);
    return {
      status: 'ERROR',
      message: 'Could not verify your details against the house allocation sheet right now. Please try again.',
    };
  }
}
