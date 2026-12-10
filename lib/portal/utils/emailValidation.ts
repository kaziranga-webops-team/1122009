/**
 * Validates official IITM study email addresses.
 * Allows any address on study.iitm.ac.in or its subdomains
 * (e.g. @ds.study.iitm.ac.in, @es.study.iitm.ac.in, @mg.study.iitm.ac.in, @ae.study.iitm.ac.in),
 * while rejecting lookalikes like user@notstudy.iitm.ac.in or user@study.iitm.ac.in.example.com.
 */
const IITM_STUDY_EMAIL_RE = /^[^\s@]+@([a-z0-9-]+\.)*study\.iitm\.ac\.in$/;

export function isIITMEmail(email?: string | null): boolean {
  if (!email || typeof email !== 'string') return false;
  const clean = email.trim().toLowerCase();
  return IITM_STUDY_EMAIL_RE.test(clean);
}
