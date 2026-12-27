import 'server-only';
import { cache } from 'react';
import { getStaffBySlug, type StaffMember } from '@/constants/staff';
import { SALONS } from '@/constants/salons';
import { createPublicSupabaseClient } from '@/lib/supabase/public';
import { readPublication, safeImage, type PublicStaffContent, type StaffMedia } from '@/lib/staff-publication';

export type StaffPageData = { member: StaffMember; content: PublicStaffContent | null; media: StaffMedia[]; alternatives: StaffMember[] };
export const STAFF_COLUMNS = 'id, slug, name, name_kana, role, salon_slug, bio, specialties, recommended_menu, instagram_url, tiktok_url, booking_url, image_url';
type StaffRow = { slug: string; name: string; name_kana: string | null; role: string | null; salon_slug: string | null; bio: string | null; specialties: string[] | null; recommended_menu: string | null; instagram_url: string | null; tiktok_url: string | null; booking_url: string | null; image_url: string | null };
export function staffFromRow(r: StaffRow): StaffMember {
  return { slug: r.slug, name: r.name, nameKana: r.name_kana ?? '', role: r.role ?? '', salonSlug: r.salon_slug ?? '',
    salonName: SALONS.find(s => s.slug === r.salon_slug)?.name ?? '', bio: r.bio ?? '', specialties: r.specialties ?? [],
    recommendedMenu: r.recommended_menu ?? undefined, instagramUrl: r.instagram_url ?? undefined,
    tiktokUrl: r.tiktok_url ?? undefined, bookingUrl: r.booking_url ?? undefined, imageUrl: safeImage(r.image_url),
  };
}

export const getStaffPage = cache(async (slug: string): Promise<StaffPageData | null> => {
  const db = createPublicSupabaseClient();
  if (!db) {
    const member = getStaffBySlug(slug);
    return member ? { member, content: null, media: [], alternatives: [] } : null;
  }
  const staff = await db.from('staff').select(STAFF_COLUMNS).eq('slug', slug).eq('is_active', true).maybeSingle();
  if (staff.error) throw new Error('スタッフ情報を取得できませんでした。');
  // Never revive an inactive/deleted CMS record with sample constants.
  if (!staff.data) return null;
  const [publication, mediaResult] = await Promise.all([
    db.from('staff_page_publications').select('content').eq('staff_id', staff.data.id).maybeSingle(),
    db.from('staff_media').select('media_url, media_type, alt').eq('staff_slug', slug).eq('is_active', true).order('sort_order', { ascending: true }),
  ]);
  // Migration may be pending; existing profiles remain usable without draft access.
  const content = publication.error ? null : readPublication(publication.data?.content);
  const media: StaffMedia[] = (mediaResult.data ?? []).filter(m => safeImage(m.media_url) && ['image','video'].includes(m.media_type)) as StaffMedia[];
  let alternatives: StaffMember[] = [];
  if (content?.profile.alternativeStaffIds.length) {
    const result = await db.from('staff').select(STAFF_COLUMNS).in('id', content.profile.alternativeStaffIds).eq('is_active', true);
    alternatives = (result.data ?? []).filter(r => r.slug !== slug).map(staffFromRow);
  }
  return { member: staffFromRow(staff.data), content, media, alternatives };
});
