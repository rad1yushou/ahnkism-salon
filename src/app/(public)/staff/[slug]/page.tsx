import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { buildMetadata } from '@/lib/metadata';
import { getStaffPage } from '@/lib/staff-page';
import Breadcrumb from '@/components/seo/Breadcrumb';
import StaffPresentation from '@/components/staff/StaffPresentation';

export const dynamic = 'force-dynamic';
type Props = { params: Promise<{ slug: string }> };
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const data = await getStaffPage(slug);
  if (!data) return { title:'スタッフが見つかりません', robots:{ index:false, follow:false } };
  return buildMetadata({ title:`${data.member.name}｜${data.member.salonName}のスタイリスト`,
    description: [data.content?.profile.strengths, data.content?.profile.concerns, data.member.bio].filter(Boolean).join(' ').replace(/\s+/g,' ').slice(0,160),
    path:`/staff/${encodeURIComponent(slug)}` });
}
export default async function StaffDetailPage({ params }: Props) {
  const { slug } = await params;
  const data = await getStaffPage(slug);
  if (!data) notFound();
  return <><div className="pt-20"><Breadcrumb items={[{name:'スタッフ一覧',path:'/staff'},{name:data.member.name,path:`/staff/${encodeURIComponent(slug)}`}]} /></div>
    <StaffPresentation {...data} />
  </>;
}
