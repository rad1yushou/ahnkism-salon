import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { buildMetadata } from '@/lib/metadata';
import { getStaffPage } from '@/lib/staff-page';
import Breadcrumb from '@/components/seo/Breadcrumb';
import { StaffStory, storyPath } from '@/components/staff/StaffPresentation';

export const dynamic = 'force-dynamic';
type Props = { params: Promise<{ slug: string; caseId: string }> };
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug, caseId } = await params;
  const data = await getStaffPage(slug);
  const story = data?.content?.cases.find(c=>c.id===caseId);
  if (!data || !story) return { title:'実例が見つかりません', robots:{ index:false, follow:false } };
  return buildMetadata({ title:`${story.title}｜${data.member.name}の施術実例`, description:[story.concern,story.reason].join(' ').replace(/\s+/g,' ').slice(0,160), path:storyPath(slug,caseId) });
}
export default async function StaffStoryPage({ params }: Props) {
  const { slug, caseId } = await params;
  const data = await getStaffPage(slug);
  const story = data?.content?.cases.find(c=>c.id===caseId);
  if (!data || !story) notFound();
  return <><div className="pt-20"><Breadcrumb items={[{name:'スタッフ一覧',path:'/staff'},{name:data.member.name,path:`/staff/${encodeURIComponent(slug)}`},{name:story.title,path:storyPath(slug,caseId)}]} /></div>
    <StaffStory member={data.member} content={data.content} media={data.media} story={story} />
  </>;
}
