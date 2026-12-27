import Link from 'next/link';
import Image from 'next/image';
import Container from '@/components/ui/Container';
import SectionTitle from '@/components/ui/SectionTitle';
import Button from '@/components/ui/Button';
import { MENUS } from '@/constants/menus';
import type { StaffMember } from '@/constants/staff';
import { referenceLines, safeHref, safeImage, type PublicStaffContent, type PublicCase, type StaffMedia } from '@/lib/staff-publication';
import StaffMediaView from './StaffMediaView';

type Props = { member: StaffMember; content: PublicStaffContent | null; media: StaffMedia[]; alternatives: StaffMember[] };
const paragraph = 'whitespace-pre-line break-words text-sm font-light leading-8 text-stone-600';
const section = 'scroll-mt-28 py-12 sm:py-16';
export const storyPath = (slug: string, id: string) => `/staff/${encodeURIComponent(slug)}/stories/${encodeURIComponent(id)}`;

function Text({ children }: { children: string }) { return <p className={paragraph}>{children}</p>; }
function Reference({ href, children }: { href: string; children: React.ReactNode }) {
  const safe = safeHref(href);
  if (!safe) return null;
  return <Button href={safe} external={!safe.startsWith('/')} variant="outline" className="max-w-full whitespace-normal break-words text-center">{children}</Button>;
}
function MenuName({ href }: { href: string }) {
  const path = safeHref(href);
  const item = MENUS.find(m => path === `/menu/${m.slug}`);
  return <>{item?.name ?? (path?.startsWith('/') ? 'メニュー・料金の詳細' : '料金・メニューを確認する')} ↗</>;
}
export function StaffBooking({ member, content }: Pick<Props, 'member' | 'content'>) {
  const p = content?.profile;
  const bookable = !/アシスタント|レセプション/.test(member.role);
  const booking = safeHref(member.bookingUrl);
  return <div className="space-y-5" data-cta-location="staff" data-salon-slug={member.salonSlug}>
    {p?.availability === 'paused' ? <p className="text-sm leading-7 text-stone-600">現在、新規のお客様の受付を停止しています。</p>
      : bookable && <div><Button href={booking || '/salon'} external={!!booking && !booking.startsWith('/')} className="max-w-full whitespace-normal text-center">
        {booking ? `${member.name}を指名して予約する` : '店舗の予約ページを確認する'}
      </Button>{p?.availability === 'consult' && <p className="mt-3 text-xs text-stone-500">新規のお客様は、事前にご相談ください。</p>}</div>}
    {p?.bookingAdvice && <Text>{p.bookingAdvice}</Text>}
  </div>;
}

export default function StaffPresentation({ member, content, media, alternatives, sectionPrefix = '', onPreviewStory }: Props & { sectionPrefix?:string; onPreviewStory?:(story:PublicCase)=>void }) {
  const p = content?.profile;
  const cases = content?.cases ?? [];
  const image = safeImage(member.imageUrl);
  const concerns = p?.concerns.split('\n').map(s => s.trim()).filter(Boolean) ?? [];
  const menus = referenceLines(p?.menuUrls ?? '');
  const hasMenu = menus.length > 0 || safeHref(p?.priceSource) || p?.priceConditions || member.recommendedMenu;
  const hasFirstVisit = p?.firstVisit || p?.faq || p?.limitations || p?.homeCare;
  const social = [{ name:'Instagram', href:safeHref(member.instagramUrl) }, { name:'TikTok', href:safeHref(member.tiktokUrl) }].filter(s => s.href);
  return <>
    <section className="py-12 sm:py-20">
      <Container>
        <div className={`grid items-center gap-8 sm:gap-14 ${image ? 'sm:grid-cols-[1.3fr_0.8fr]' : ''}`}>
          <div className="min-w-0">
            <p className="mb-4 text-xs font-light tracking-[0.3em] text-[#C9A96E]">{member.salonName}</p>
            <div className="mb-6 flex items-center gap-5">
              {image && <div className="relative h-24 w-20 shrink-0 overflow-hidden bg-stone-100 sm:hidden"><Image src={image} alt={member.name} fill sizes="80px" className="object-cover" /></div>}
              <div><h1 className="text-3xl font-light tracking-wider text-stone-800 sm:text-4xl">{member.name}</h1>
                {member.nameKana && <p className="mt-2 text-xs text-stone-500">{member.nameKana}</p>}
                {member.role && <p className="mt-2 text-sm font-light text-stone-500">{member.role}</p>}</div>
            </div>
            {p?.strengths && <p className="mb-6 whitespace-pre-line break-words text-xl font-light leading-relaxed text-stone-800 sm:text-2xl">{p.strengths}</p>}
            {member.bio && <Text>{member.bio}</Text>}
            {member.specialties.length > 0 && <ul className="mt-6 flex flex-wrap gap-2">{member.specialties.map((s,i) => <li key={i} className="border border-stone-200 px-3 py-1 text-xs text-stone-600">{s}</li>)}</ul>}
            <div className="mt-8"><StaffBooking member={member} content={content} /></div>
            {social.length > 0 && <div className="mt-5 flex flex-wrap gap-5">{social.map(s => <a key={s.name} href={s.href} target="_blank" rel="noopener noreferrer" className="py-2 text-xs tracking-wider text-stone-500 underline underline-offset-4">{s.name} ↗</a>)}</div>}
          </div>
          {image && <div className="relative hidden aspect-[4/5] overflow-hidden bg-stone-100 sm:block"><Image src={image} alt={member.name} fill sizes="(min-width: 640px) 360px, 80px" className="object-cover" /></div>}
        </div>
      </Container>
    </section>
    {(concerns.length > 0 || cases.length > 0 || hasMenu || hasFirstVisit) && <nav aria-label="担当者ページの案内" className="border-y border-stone-200 bg-stone-50">
      <Container><div className="flex flex-wrap justify-center">{[
        { id:'concerns', label:'相談できること', show:concerns.length > 0 },
        { id:'stories', label:'施術実例', show:cases.length > 0 },
        { id:'menu', label:'メニュー・料金', show:hasMenu },
        { id:'first-visit', label:'初めての方へ', show:hasFirstVisit },
      ].filter(n=>n.show).map(n=><a key={n.id} href={`#${sectionPrefix}${n.id}`} className="px-5 py-4 text-xs font-light tracking-wider text-stone-600 hover:text-[#b8964f]">{n.label}</a>)}</div></Container>
    </nav>}
    {(concerns.length > 0 || p?.consultation || p?.serviceScope) && <section id={`${sectionPrefix}concerns`} className={section}><Container>
      <SectionTitle label="Your concerns" title="こんなお悩み、ご相談ください。" />
      {concerns.length > 0 && <ul className="grid gap-6 sm:grid-cols-3">{concerns.map((text,i)=><li key={i} className="border-t border-stone-200 pt-5"><span aria-hidden="true" className="mb-3 block text-xs tracking-widest text-[#C9A96E]">{String(i+1).padStart(2,'0')}</span><Text>{text}</Text></li>)}</ul>}
      {p?.consultation && <div className="mt-10 border-l-2 border-[#C9A96E] pl-5"><h3 className="mb-3 text-base font-light text-stone-800">施術を選ぶときに大切にしていること</h3><Text>{p.consultation}</Text></div>}
      {p?.serviceScope && <div className="mt-8"><h3 className="mb-2 text-sm font-medium text-stone-700">対応できる施術</h3><Text>{p.serviceScope}</Text></div>}
    </Container></section>}
    {cases.length > 0 && <section id={`${sectionPrefix}stories`} className={section+' bg-stone-50'}><Container>
      <SectionTitle label="Style stories" title="写真の、その先まで。" description="髪の状態や施術を選んだ理由とともに、担当した実例をご紹介します。" />
      <div className="grid gap-x-6 gap-y-10 sm:grid-cols-2">{cases.map(c=>{
        const asset=media.find(m=>referenceLines(c.mediaUrls).includes(m.media_url));
        const card = <>
          {asset && <StaffMediaView media={asset} description={c.title} playable={false} />}
          <div className="p-5 sm:p-6"><p className="mb-3 text-xs text-[#b8964f]">{c.menu}</p><h3 className="mb-3 break-words text-lg font-light leading-relaxed text-stone-800">{c.title}</h3>
            <p className="mb-5 line-clamp-3 whitespace-pre-line break-words text-sm font-light leading-7 text-stone-500">{c.concern}</p><span className="text-xs tracking-wider text-stone-700">実例の詳細を見る →</span></div>
        </>;
        return <article key={c.id} className="min-w-0 bg-white">{onPreviewStory
          ? <button type="button" className="block w-full text-left" onClick={()=>onPreviewStory(c)} aria-label={`${c.title}の詳細をプレビュー`}>{card}</button>
          : <Link href={storyPath(member.slug,c.id)} className="block" aria-label={`${c.title}の詳細を見る`}>{card}</Link>}</article>;
      })}</div>
    </Container></section>}
    {media.length > 0 && <section className={section}><Container><SectionTitle label="Gallery" title="施術ギャラリー" />
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">{media.slice(0,4).map(m=><StaffMediaView key={m.media_url} media={m} description={`${member.name}の施術ギャラリー`} autoPlay />)}</div>
    </Container></section>}
    {hasMenu && <section id={`${sectionPrefix}menu`} className={section+' border-t border-stone-200'}><Container>
      <SectionTitle label="Menu & price" title="内容と条件を確認してから、予約。" />
      {member.recommendedMenu && <div className="mb-6"><h3 className="mb-2 text-sm font-medium text-stone-700">おすすめメニュー</h3><Text>{member.recommendedMenu}</Text></div>}
      {menus.length > 0 && <div className="flex flex-wrap gap-4">{menus.map(url=><Reference key={url} href={url}><MenuName href={url} /></Reference>)}</div>}
      {p?.priceSource && <div className="mt-5"><Reference href={p.priceSource}>現在の料金・適用条件を確認する ↗</Reference></div>}
      {p?.priceConditions && <div className="mt-6"><Text>{p.priceConditions}</Text></div>}
      {p?.priceCheckedOn && <p className="mt-3 text-xs text-stone-500">料金情報の確認日：{p.priceCheckedOn}</p>}
    </Container></section>}
    {hasFirstVisit && <section id={`${sectionPrefix}first-visit`} className={section+' bg-stone-50'}><Container>
      <SectionTitle label="First visit" title="初めてでも、相談しやすいように。" />
      {p?.firstVisit && <div className="mb-6"><Text>{p.firstVisit}</Text></div>}
      <div className="divide-y divide-stone-200 border-y border-stone-200">{[
        { title:'事前に相談していただきたいこと', text:p?.limitations }, { title:'自宅でのお手入れ・再現のサポート', text:p?.homeCare }, { title:'よくある相談と回答', text:p?.faq },
      ].filter(f=>f.text).map(f=><details key={f.title} className="py-5"><summary className="cursor-pointer text-sm font-light leading-7 text-stone-800">{f.title}</summary><div className="mt-4"><Text>{f.text!}</Text></div></details>)}</div>
    </Container></section>}
    <section className={section}><Container><SectionTitle label="Your next style" title={`${member.name}へのご予約・ご相談`} /><StaffBooking member={member} content={content} />
      {alternatives.length > 0 && <div className="mt-10 border-t border-stone-200 pt-7"><h3 className="mb-3 text-base font-light text-stone-800">ほかの担当者も見てみる</h3><p className="mb-4 text-xs leading-6 text-stone-500">相談に対応する担当者の候補です。空き状況は各予約ページでご確認ください。</p><div className="flex flex-wrap gap-3">{alternatives.map(a=><Button key={a.slug} href={`/staff/${encodeURIComponent(a.slug)}`} variant="ghost">{a.name} →</Button>)}</div></div>}
    </Container></section>
  </>;
}

export function StaffStory({ member, content, media, story, onBack }: Pick<Props,'member'|'content'|'media'> & { story: PublicCase; onBack?:()=>void }) {
  const assets=referenceLines(story.mediaUrls).flatMap(url=>{const m=media.find(m=>m.media_url===url);return m?[m]:[];});
  const rows=[['髪質・毛量・長さ',story.hairCondition],['施術履歴',story.history],['来店時の悩み・希望',story.concern],['選んだメニュー',story.menu],['仕上がり・変化',story.result],['仕上げの条件',story.finishing],['当時の料金・適用条件',story.historicalPrice],['所要時間',story.duration],['自宅でのお手入れ',story.homeCare]];
  return <article className="py-12 sm:py-16"><Container narrow>
    <p className="mb-3 text-xs tracking-[0.3em] text-[#C9A96E]">STYLE STORY / {member.name}</p>
    <h1 className="mb-6 break-words text-2xl font-light leading-relaxed tracking-wider text-stone-800 sm:text-3xl">{story.title}</h1>
    {story.performedOn && <p className="mb-5 text-xs text-stone-500">施術日：{story.performedOn}</p>}
    <div className="grid gap-4 sm:grid-cols-2">{assets.map(m=><StaffMediaView key={m.media_url} media={m} description={story.title} />)}</div>
    <div className="my-10 border-l-2 border-[#C9A96E] bg-stone-50 p-6"><h2 className="mb-3 text-lg font-light text-stone-800">なぜ、この施術を選んだか。</h2><p className="mb-4 text-xs text-[#b8964f]">担当：{member.name}</p><Text>{story.reason}</Text></div>
    <dl className="divide-y divide-stone-200 border-y border-stone-200">{rows.filter(([,value])=>value).map(([label,value])=><div key={label} className="py-5"><dt className="mb-2 text-xs font-medium text-stone-500">{label}</dt><dd><Text>{value}</Text></dd></div>)}</dl>
    <p className="my-6 text-xs leading-7 text-stone-500">髪質・施術履歴・仕上げ方によって結果は異なります。実例の料金は施術当時の記録です。現在の料金・適用条件はメニュー・予約ページでご確認ください。</p>
    {story.blogUrl && <div className="mb-6"><Reference href={story.blogUrl}>関連する記事を読む ↗</Reference></div>}
    <StaffBooking member={member} content={content} />
    <div className="mt-6"><Button href={onBack?undefined:`/staff/${encodeURIComponent(member.slug)}`} onClick={onBack} variant="ghost">← {member.name}のページへ戻る</Button></div>
  </Container></article>;
}
