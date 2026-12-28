import { isObject, UUID, validReference, type StaffCaseDraft, type StaffEditorContent } from '@/lib/admin/staff-editor';

// Explicit allowlists: internal planning, permission records and material notes never leave the editor.
export const PUBLIC_PROFILE_KEYS = ['concerns', 'strengths', 'serviceScope', 'consultation', 'limitations', 'homeCare', 'menuUrls', 'priceSource', 'priceCheckedOn', 'priceConditions', 'availability', 'bookingAdvice', 'firstVisit', 'faq'] as const;
export const PUBLIC_CASE_KEYS = ['title', 'performedOn', 'concern', 'hairCondition', 'history', 'menu', 'reason', 'result', 'finishing', 'homeCare', 'historicalPrice', 'duration', 'mediaUrls', 'blogUrl'] as const;
export const PUBLIC_HERO_KEYS = ['heroTitle', 'heroLead'] as const;
export const PUBLIC_PHOTO_ROLE_KEYS = ['beforeImageUrl', 'afterImageUrl'] as const;
export type PublicProfile = Record<typeof PUBLIC_PROFILE_KEYS[number], string> & Partial<Record<typeof PUBLIC_HERO_KEYS[number], string>> & { alternativeStaffIds: string[] };
export type PublicCase = Record<typeof PUBLIC_CASE_KEYS[number], string> & Partial<Record<typeof PUBLIC_PHOTO_ROLE_KEYS[number], string>> & { id: string };
export type PublicStaffContent = { version: 1; profile: PublicProfile; cases: PublicCase[] };
export type StaffMedia = { media_url: string; media_type: 'image' | 'video'; alt: string | null };

export function referenceLines(text: string): string[] {
  return [...new Set(text.split('\n').map(s => s.trim()).filter(s => s && validReference(s)))];
}
export function safeHref(value?: string | null) {
  const url = value?.trim();
  if (!url || !validReference(url)) return undefined;
  const parsed = new URL(url, 'https://www.ahnkism.com');
  return ['https://www.ahnkism.com', 'https://ahnkism.com'].includes(parsed.origin)
    ? parsed.pathname + parsed.search + parsed.hash : parsed.href;
}
export function safeImage(value?: string | null): string | undefined {
  const href = safeHref(value);
  if (!href) return undefined;
  if (href.startsWith('/') && !href.startsWith('/api/') && !href.includes('?')) return href;
  try {
    const url = new URL(href);
    if (/^[a-z0-9-]+\.supabase\.co$/.test(url.hostname) && url.pathname.startsWith('/storage/v1/object/public/')) return href;
  } catch { /* An unsupported image is omitted. */ }
  return undefined;
}
export function caseReadiness(item: StaffCaseDraft, media: StaffMedia[]): string[] {
  const missing = (['title', 'concern', 'hairCondition', 'menu', 'reason', 'result', 'finishing'] as const)
    .filter(key => !item[key].trim());
  const names: Record<string, string> = { title:'タイトル', concern:'悩み・希望', hairCondition:'髪の状態', menu:'メニュー', reason:'施術を選んだ理由', result:'仕上がり', finishing:'仕上げ条件' };
  const errors = missing.map(key => `${names[key]}が未入力`);
  if (item.consent !== 'confirmed' || !item.consentDate || !item.consentBy.trim() || !item.consentScope.trim()) errors.push('掲載許可が未確認');
  const urls = referenceLines(item.mediaUrls);
  if (!urls.length || urls.some(url => !safeImage(url) || !media.some(m => m.media_url === url))) errors.push('本人の公開ギャラリーに登録した写真・動画が必要');
  if ((item.beforeImageUrl?.trim() || item.afterImageUrl?.trim()) && !caseImagePair(item, media)) errors.push('BEFOREとAFTERには、この実例の素材URLに含まれる別々の写真をセットで指定');
  return errors;
}
/** A pair is explicit and consent-scoped; never infer before/after from gallery order. */
export function caseImagePair(item: Pick<PublicCase, 'mediaUrls' | 'beforeImageUrl' | 'afterImageUrl'>, media: StaffMedia[]): [StaffMedia, StaffMedia] | null {
  const before = item.beforeImageUrl?.trim(), after = item.afterImageUrl?.trim();
  if (!before || !after || before === after) return null;
  const urls = referenceLines(item.mediaUrls);
  if (![before, after].every(url => urls.includes(url) && safeImage(url))) return null;
  const a = media.find(m => m.media_url === before && m.media_type === 'image');
  const b = media.find(m => m.media_url === after && m.media_type === 'image');
  return a && b ? [a, b] : null;
}
export function projectPublication(content: StaffEditorContent, selectedIds: string[]): PublicStaffContent {
  return { version: 1,
    profile: { ...Object.fromEntries([...PUBLIC_PROFILE_KEYS, ...PUBLIC_HERO_KEYS].map(key => [key, (content.profile[key] ?? '').trim()])) as Record<typeof PUBLIC_PROFILE_KEYS[number] | typeof PUBLIC_HERO_KEYS[number], string>, alternativeStaffIds: [...content.profile.alternativeStaffIds] },
    cases: content.cases.filter(c => selectedIds.includes(c.id)).map(c => ({ id: c.id,
      ...Object.fromEntries([...PUBLIC_CASE_KEYS, ...PUBLIC_PHOTO_ROLE_KEYS].map(key => [key, (c[key] ?? '').trim()])) as Record<typeof PUBLIC_CASE_KEYS[number], string> })),
  };
}

/** Fail closed for malformed publication data; never pass through additional JSON fields. */
export function readPublication(value: unknown): PublicStaffContent | null {
  if (!isObject(value) || value.version !== 1 || !isObject(value.profile) || !Array.isArray(value.cases) || value.cases.length > 50) return null;
  const p = value.profile;
  if (PUBLIC_HERO_KEYS.some(key => Object.hasOwn(p, key) && (typeof p[key] !== 'string' || (p[key] as string).length > (key === 'heroTitle' ? 140 : 500)))) return null;
  if (PUBLIC_PROFILE_KEYS.some(key => typeof p[key] !== 'string' || (p[key] as string).length > 5000) || !Array.isArray(p.alternativeStaffIds) || p.alternativeStaffIds.length > 5 || p.alternativeStaffIds.some(id => typeof id !== 'string' || !UUID.test(id))) return null;
  const cases: PublicCase[] = [];
  const ids = new Set<string>();
  for (const c of value.cases) {
    if (!isObject(c) || typeof c.id !== 'string' || !UUID.test(c.id) || ids.has(c.id) || PUBLIC_CASE_KEYS.some(key => typeof c[key] !== 'string' || (c[key] as string).length > 5000)) return null;
    ids.add(c.id);
    if (PUBLIC_PHOTO_ROLE_KEYS.some(key => Object.hasOwn(c, key) && (typeof c[key] !== 'string' || (c[key] as string).length > 3000))) return null;
    cases.push({ id: c.id, ...Object.fromEntries([...PUBLIC_CASE_KEYS, ...PUBLIC_PHOTO_ROLE_KEYS].map(key => [key, c[key] ?? ''])) } as PublicCase);
  }
  return { version: 1, profile: { ...Object.fromEntries([...PUBLIC_PROFILE_KEYS, ...PUBLIC_HERO_KEYS].map(key => [key, p[key] ?? ''])), alternativeStaffIds: [...p.alternativeStaffIds] } as PublicProfile, cases };
}
