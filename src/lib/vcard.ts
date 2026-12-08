import type { NfcCardConfig } from '../types';

/**
 * Generates and downloads a standard vCard (.vcf) file for the configured business card.
 */
export function downloadBusinessVCard(card: NfcCardConfig): void {
  const cleanPhone = (card.contactPhone ?? '').replace(/[^\d+]/g, '');
  const websiteLink = card.extraLinks.find((l) => l.enabled && l.platform === 'website')?.url ?? `https://tapwithdev.in/${card.slug}`;

  const lines = [
    'BEGIN:VCARD',
    'VERSION:3.0',
    `FN:${card.businessName}`,
    `ORG:${card.businessName}`,
    `TITLE:${card.category}`,
    cleanPhone ? `TEL;TYPE=CELL:${cleanPhone}` : '',
    card.contactEmail ? `EMAIL:${card.contactEmail}` : '',
    card.location ? `ADR;TYPE=WORK:;;${card.location}` : '',
    `URL:${websiteLink}`,
    card.tagline ? `NOTE:${card.tagline}` : '',
    'END:VCARD',
  ]
    .filter(Boolean)
    .join('\r\n');

  const blob = new Blob([lines], { type: 'text/vcard;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = `${card.slug || 'contact'}.vcf`;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  URL.revokeObjectURL(url);
}
