import Link from 'next/link';
import Image from 'next/image';
import Container from '@/components/ui/Container';
import SectionTitle from '@/components/ui/SectionTitle';
import Button from '@/components/ui/Button';
import { MENUS } from '@/constants/menus';
import { staffHero } from '@/constants/staff-headlines';
import type { StaffMember } from '@/constants/staff';
import { caseImagePair, referenceLines, safeHref, safeImage, type PublicStaffContent, type PublicCase, type StaffMedia } from '@/lib/staff-publication';
import StaffMediaView from './StaffMediaView';

type Props = { member: StaffMember; content: PublicStaffContent | null; media: StaffMedia[]; alternatives: StaffMember[] };
const paragraph = 'whitespace-pre-line break-words text-sm font-light leading-8 text-stone-600';
const section = 'scroll-mt-28 py-14 sm:py-20';
const textLink = 'inline-flex min-h-11 w-full items-center justify-between gap-4 border-b border-stone-200 py-3 text-left text-sm text-stone-700 transition-colors hover:text-[#b8964f] focus-visible:outline-2 focus-visible:outline-offset-4';
export const storyPath = (slug: string, id: string) => `/staff/${encodeURIComponent(slug)}/stories/${encodeURIComponent(id)}`;

function Text({ children }: { children: string }) { return <p className={paragraph}>{children}</p>; }
function Reference({ href, children }: { href: string; children: React.ReactNode }) {
  const safe = safeHref(href);
  if (!safe) return null;
  return <Button href={safe} external={!safe.startsWith('/')} variant="outline" className="max-w-full whitespace-normal break-words text-center">{children}</Button>;
}
export function StaffBooking({ member, content, compact = false }: Pick<Props, 'member' | 'content'> & { compact?: boolean }) {
  const p = content?.profile;
  const bookable = !/アシスタント|レセプション/.test(member.role);
  const booking = safeHref(member.bookingUrl);
  return <div className="space-y-5" data-cta-location="staff" data-salon-slug={member.salonSlug}>
    {p?.availability === 'paused' ? <p className="text-sm leading-7 text-stone-600">現在、新規のお客様の受付を停止しています。</p>
      : bookable && <div><Button href={booking || '/salon'} external={!!booking && !booking.startsWith('/')} className="max-w-full whitespace-normal text-center">
        {booking ? `${member.name}を指名して予約する` : '店舗の予約ページを確認する'}
      </Button>{p?.availability === 'consult' && <p className="mt-3 text-xs text-stone-500">新規のお客様は、事前にご相談ください。</p>}</div>}
    {!compact && p?.bookingAdvice && <Text>{p.bookingAdvice}</Text>}
  </div>;
}

function PhotoPair({ pair, title }: { pair: [StaffMedia, StaffMedia]; title: string }) {
  return <div className="grid aspect-video grid-cols-2 gap-px bg-stone-200" aria-label="施術前と施術後の写真">
    {pair.map((m, i) => <figure key={m.media_url} className="relative min-w-0 bg-stone-100">
      <Image src={m.media_url} alt={`${i === 0 ? '施術前' : '施術後'}：${m.alt || title}`} fill sizes="(min-width: 640px) 240px, 45vw" className="object-contain" />
      <figcaption className="absolute bottom-0 left-0 right-0 bg-white/90 px-3 py-2 text-center text-[10px] tracking-[0.2em] text-stone-700">{i === 0 ? 'BEFORE / 施術前' : 'AFTER / 施術後'}</figcaption>
    </figure>)}
  </div>;
}
function Faq({ text }: { text: string }) {
  const blocks = text.trim().split(/\n\s*\n/).filter(Boolean);
  return <>{blocks.map((block, i) => {
    const match = block.match(/^Q[.．：:]\s*(.+)\nA[.．：:]\s*([\s\S]+)$/);
    return <details key={i} className="border-b border-stone-200 py-5">
      <summary className="cursor-pointer text-sm leading-7 text-stone-800">{match ? match[1] : 'よくある相談と回答'}</summary>
      <div className="mt-4"><Text>{match ? match[2] : block}</Text></div>
    </details>;
  })}</>;
}

export default function StaffPresentation({ member, content, media, alternatives, sectionPrefix = '', onPreviewStory }: Props & { sectionPrefix?: string; onPreviewStory?: (story: PublicCase) => void }) {
  const p = content?.profile;
  const cases = content?.cases ?? [];
  const image = safeImage(member.imageUrl);
  const hero = staffHero(member, p);
  const concerns = p?.concerns.split('\n').map(s => s.trim()).filter(Boolean) ?? [];
  const menus = referenceLines(p?.menuUrls ?? '');
  const hasMenu = menus.length > 0 || safeHref(p?.priceSource) || p?.priceConditions || member.recommendedMenu;
  const hasFirstVisit = p?.firstVisit || p?.faq || p?.limitations || p?.homeCare;
  const hasStories = !!p || cases.length > 0 || media.length > 0;
  const social = [{ name: 'Instagram', href: safeHref(member.instagramUrl) }, { name: 'TikTok', href: safeHref(member.tiktokUrl) }].filter(s => s.href);
  const jump = (id: string) => `#${sectionPrefix}${id}`;
  return <>
    <section className="bg-stone-50/60 py-10 sm:py-16">
      <Container><div className={`grid items-center gap-10 sm:gap-14 ${image ? 'sm:grid-cols-[1.35fr_0.85fr]' : ''}`}>
        <div className="min-w-0">
          <p className="mb-6 text-xs font-light tracking-[0.2em] text-[#b8964f]">{member.salonName} / STYLIST</p>
          <h1 className="whitespace-pre-line break-words text-[clamp(1.65rem,3.3vw,2.65rem)] font-light leading-[1.75] tracking-wide text-stone-800">{hero.title}</h1>
          {hero.lead && <p className="mt-7 whitespace-pre-line break-words text-sm font-light leading-8 text-stone-600">{hero.lead}</p>}
          <div className="mt-8 flex items-center gap-4">
            {image && <div className="relative h-20 w-16 shrink-0 overflow-hidden rounded-t-[48%] bg-stone-100 sm:hidden"><Image src={image} alt={member.name} fill sizes="64px" className="object-cover" /></div>}
            <div className="flex min-w-0 flex-wrap items-baseline gap-x-4 gap-y-2"><p className="text-2xl font-light tracking-wider text-stone-800">{member.name}</p><p className="text-xs leading-6 text-stone-500">{member.nameKana && <>{member.nameKana} / </>}{member.role}</p></div>
          </div>
          <div className="mt-7 flex flex-wrap items-start gap-3"><StaffBooking member={member} content={content} compact />
            {hasStories && <Button href={jump(cases.length ? 'stories' : media.length ? 'gallery' : 'stories')} variant="ghost" className="max-w-full whitespace-normal">{cases.length ? '施術実例を見る' : media.length ? '施術ギャラリーを見る' : '施術の考え方を見る'} ↓</Button>}
          </div>
          {social.length > 0 && <div className="mt-4 flex flex-wrap gap-5">{social.map(s => <a key={s.name} href={s.href} target="_blank" rel="noopener noreferrer" className="py-2 text-xs tracking-wider text-stone-500 underline underline-offset-4">{s.name} ↗</a>)}</div>}
        </div>
        {image && <figure className="hidden overflow-hidden rounded-t-[48%] bg-stone-100 sm:block"><div className="relative aspect-[1/1.05]"><Image src={image} alt={member.name} fill sizes="(min-width: 1024px) 350px, 35vw" className="object-cover" priority /></div><figcaption className="flex items-center justify-between gap-3 border-t border-stone-200 bg-stone-100 px-5 py-4"><span className="text-[9px] tracking-[0.14em] text-stone-500">STYLIST PROFILE</span><span className="text-lg font-light tracking-wider text-stone-800">{member.name}</span></figcaption></figure>}
      </div></Container>
    </section>
    {(concerns.length > 0 || hasStories || hasMenu || hasFirstVisit) && <nav aria-label="担当者ページの案内" className="border-y border-stone-200">
      <Container><div className="grid grid-cols-2 sm:flex sm:flex-wrap sm:justify-center">{[
        { id: 'concerns', label: '相談できること', show: concerns.length > 0 },
        { id: 'stories', label: media.length && !cases.length ? '実例・ギャラリー' : '施術実例', show: hasStories },
        { id: 'menu', label: 'メニュー・料金', show: hasMenu },
        { id: 'first-visit', label: '初めての方へ', show: hasFirstVisit },
      ].filter(n => n.show).map(n => <a key={n.id} href={jump(n.id)} className="px-3 py-4 text-center text-xs font-light tracking-wider text-stone-600 hover:text-[#b8964f] sm:px-6">{n.label}</a>)}</div></Container>
    </nav>}
    {(concerns.length > 0 || p?.consultation || p?.serviceScope) && <section id={`${sectionPrefix}concerns`} className={section}><Container>
      <SectionTitle label="Your concerns" title="こんなお悩み、ご相談ください。" />
      {concerns.length > 0 && <ul className="grid gap-7 sm:grid-cols-3">{concerns.map((text,i) => <li key={i} className="border-t border-stone-200 pt-5"><span aria-hidden="true" className="mb-4 block text-xs tracking-widest text-[#b8964f]">{String(i+1).padStart(2,'0')}</span><Text>{text}</Text></li>)}</ul>}
      {p?.serviceScope && <div className="mt-8 border border-stone-200 bg-stone-50/60 p-5"><h3 className="mb-2 text-sm font-medium text-stone-700">対応できる施術について</h3><Text>{p.serviceScope}</Text></div>}
      {(p?.consultation || p?.strengths || member.bio || member.specialties.length > 0) && <details className="mt-6 border-b border-stone-200 pb-5"><summary className="cursor-pointer py-2 text-sm text-stone-700">{member.name}の得意な施術・施術を選ぶときの考え方</summary><div className="mt-4 space-y-5">
        {p?.strengths && <Text>{p.strengths}</Text>}{p?.consultation && <Text>{p.consultation}</Text>}
        {member.bio && <div className="border-t border-stone-200 pt-5"><h3 className="mb-2 text-xs tracking-wider text-stone-500">PROFILE / {member.name}</h3><Text>{member.bio}</Text></div>}
        {member.specialties.length > 0 && <ul className="flex flex-wrap gap-2">{member.specialties.map((s,i) => <li key={i} className="border border-stone-200 px-3 py-1 text-xs text-stone-600">{s}</li>)}</ul>}
      </div></details>}
    </Container></section>}
    {!p && (member.bio || member.specialties.length > 0) && <section className={section}><Container>{member.bio && <Text>{member.bio}</Text>}{member.specialties.length > 0 && <ul className="mt-6 flex flex-wrap gap-2">{member.specialties.map((item,i) => <li key={i} className="border border-stone-200 px-3 py-1 text-xs text-stone-600">{item}</li>)}</ul>}</Container></section>}
    {hasStories && <section id={`${sectionPrefix}stories`} className={section+' bg-stone-50'}><Container>
      <SectionTitle className="mb-8" label="Real stories" title="写真の、その先まで。" description={cases.length ? '自分に近い髪の状態や、施術を選んだ理由からご覧いただけます。' : '髪の状態、施術を選ぶ理由、仕上げの条件。写真とあわせて大切にしたいこと。'} />
      {cases.length > 0 ? <div className="grid gap-6 sm:grid-cols-2">{cases.map(c => {
        const urls = referenceLines(c.mediaUrls);
        const pair = caseImagePair(c, media);
        const asset = media.find(m => urls.includes(m.media_url));
        return <article key={c.id} className="min-w-0 bg-white">
          {pair ? <PhotoPair pair={pair} title={c.title} /> : asset && <StaffMediaView media={asset} description={c.title} landscape />}
          <div className="p-5 sm:p-6"><p className="mb-3 text-xs text-[#b8964f]">{c.menu}</p><h3 className="mb-3 break-words text-lg font-light leading-relaxed text-stone-800">{c.title}</h3>
            <p className="mb-4 line-clamp-3 whitespace-pre-line break-words text-sm font-light leading-7 text-stone-600">{c.concern}</p>
            {onPreviewStory ? <button type="button" className={textLink} onClick={() => onPreviewStory(c)} aria-label={`${c.title}の詳細をプレビュー`}>実例の詳細を見る <span aria-hidden="true">→</span></button>
              : <Link href={storyPath(member.slug,c.id)} className={textLink} aria-label={`${c.title}の詳細を見る`}>実例の詳細を見る <span aria-hidden="true">→</span></Link>}
          </div>
        </article>;
      })}</div> : <>
        <p className="mb-6 border-l-2 border-[#C9A96E] pl-4 text-xs leading-7 text-stone-500">施術条件を添えた実例は、現在準備中です。まずは、施術を選ぶときの考え方をご紹介します。</p>
        <div className="grid gap-5 sm:grid-cols-2">
          <div className="bg-white p-6 sm:p-7"><p className="mb-3 text-[10px] tracking-[0.2em] text-[#b8964f]">BEFORE THE STYLE</p><h3 className="mb-3 text-lg font-light leading-8 text-stone-800">髪の状態と、施術選びを知る。</h3><Text>なりたい仕上がりだけでなく、今の悩みや施術履歴から。何を大切にして施術を選ぶかをご紹介します。</Text>{concerns.length > 0 && <a href={jump('concerns')} className={textLink}>相談できることを見る <span aria-hidden="true">→</span></a>}</div>
          <div className="bg-white p-6 sm:p-7"><p className="mb-3 text-[10px] tracking-[0.2em] text-[#b8964f]">FINISH & CARE</p><h3 className="mb-3 text-lg font-light leading-8 text-stone-800">仕上がりと、仕上げの条件。</h3><Text>ブローやアイロンでも変わる、髪の見え方。仕上がりを見るときは、自宅での手入れや仕上げの条件もあわせてご確認ください。</Text>{hasFirstVisit && <a href={jump('first-visit')} className={textLink}>初めての方への案内を見る <span aria-hidden="true">→</span></a>}</div>
        </div>
      </>}
      {media.length > 0 && <div id={`${sectionPrefix}gallery`} className="scroll-mt-28 pt-12"><p className="mb-3 text-[10px] tracking-[0.25em] text-[#b8964f]">GALLERY</p><h3 className="mb-6 text-xl font-light tracking-wide text-stone-800">施術ギャラリー</h3>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">{media.slice(0,4).map(m => <StaffMediaView key={m.media_url} media={m} description={`${member.name}の施術ギャラリー`} autoPlay />)}</div>
      </div>}
    </Container></section>}
    {hasMenu && <section id={`${sectionPrefix}menu`} className={section}><Container>
      <SectionTitle label="Menu & price" title="内容と条件を確認してから、予約。" />
      {menus.length > 0 && <div className="grid gap-5 sm:grid-cols-2">{menus.map(url => {
        const href = safeHref(url)!; const item = MENUS.find(m => href === `/menu/${m.slug}`);
        return <a key={url} href={href} {...(!href.startsWith('/') ? { target: '_blank', rel: 'noopener noreferrer' } : {})} className="group block min-w-0 border border-stone-200 p-6 transition-colors hover:border-[#C9A96E] sm:p-7"><p className="mb-3 text-[10px] tracking-[0.2em] text-[#b8964f]">MENU GUIDE</p><h3 className="mb-5 break-words text-lg font-light leading-8 text-stone-800">{item?.name ?? 'メニュー・料金の詳細'}</h3><p className="text-xs leading-6 text-stone-500 group-hover:text-[#b8964f]">施術内容・対象条件を確認する →</p></a>;
      })}</div>}
      {member.recommendedMenu && <div className="mt-7"><h3 className="mb-2 text-sm font-medium text-stone-700">おすすめメニュー</h3><Text>{member.recommendedMenu}</Text></div>}
      {p?.priceSource && <div className="mt-7"><Reference href={p.priceSource}>現在の料金・適用条件を確認する ↗</Reference></div>}
      {p?.priceConditions && <div className="mt-6"><Text>{p.priceConditions}</Text></div>}
      {p?.priceCheckedOn && <p className="mt-3 text-xs text-stone-500">料金情報の確認日：{p.priceCheckedOn}</p>}
    </Container></section>}
    {hasFirstVisit && <section id={`${sectionPrefix}first-visit`} className={section+' border-y border-stone-200'}><Container><div className="grid gap-8 sm:grid-cols-[1fr_1.4fr] sm:gap-12">
      <div><SectionTitle label="First visit" title="初めてでも、相談しやすいように。" />{p?.firstVisit && <Text>{p.firstVisit}</Text>}</div>
      <div className="border-t border-stone-200">{p?.faq && <Faq text={p.faq} />}{[
        { title: '事前に相談していただきたいこと', text: p?.limitations }, { title: '自宅でのお手入れ・再現のサポート', text: p?.homeCare },
      ].filter(f => f.text).map(f => <details key={f.title} className="border-b border-stone-200 py-5"><summary className="cursor-pointer text-sm leading-7 text-stone-800">{f.title}</summary><div className="mt-4"><Text>{f.text!}</Text></div></details>)}</div>
    </div></Container></section>}
    <section className={section+' bg-stone-50/60'}><Container><SectionTitle label="Your next style" title="相談したい気持ちを、次の一歩へ。" /><p className="mb-6 text-sm tracking-wider text-stone-600">{member.salonName} / {member.name}</p><StaffBooking member={member} content={content} />
      {alternatives.length > 0 && <div className="mt-10 border-t border-stone-200 pt-7"><h3 className="mb-3 text-base font-light text-stone-800">ほかの担当者も見てみる</h3><p className="mb-4 text-xs leading-6 text-stone-500">相談に対応する担当者の候補です。空き状況は各予約ページでご確認ください。</p><div className="flex flex-wrap gap-3">{alternatives.map(a => <Button key={a.slug} href={`/staff/${encodeURIComponent(a.slug)}`} variant="ghost">{a.name} →</Button>)}</div></div>}
    </Container></section>
  </>;
}

export function StaffStory({ member, content, media, story, onBack }: Pick<Props,'member'|'content'|'media'> & { story: PublicCase; onBack?: () => void }) {
  const assets = referenceLines(story.mediaUrls).flatMap(url => { const m = media.find(m => m.media_url === url); return m ? [m] : []; });
  const pair = caseImagePair(story, media);
  const remaining = pair ? assets.filter(m => !pair.some(p => p.media_url === m.media_url)) : assets;
  const conditions = [['髪質・毛量・長さ',story.hairCondition],['施術履歴',story.history],['来店時の悩み・希望',story.concern]];
  const rows = [['選んだメニュー',story.menu],['仕上がり・変化',story.result],['仕上げの条件',story.finishing],['当時の料金・適用条件',story.historicalPrice],['所要時間',story.duration],['自宅でのお手入れ',story.homeCare]];
  const list = (items: string[][]) => <dl className="divide-y divide-stone-200 border-y border-stone-200">{items.filter(([,value]) => value).map(([label,value]) => <div key={label} className="py-5"><dt className="mb-2 text-xs font-medium text-stone-500">{label}</dt><dd><Text>{value}</Text></dd></div>)}</dl>;
  return <article className="py-10 sm:py-16"><Container>
    <div className="mb-8"><Button href={onBack ? undefined : `/staff/${encodeURIComponent(member.slug)}#stories`} onClick={onBack} variant="ghost">← {member.name}のページへ戻る</Button></div>
    <p className="mb-4 text-xs tracking-[0.25em] text-[#b8964f]">REAL STORY / {member.name}</p><h1 className="mb-5 break-words text-2xl font-light leading-relaxed tracking-wider text-stone-800 sm:text-3xl">{story.title}</h1><p className="mb-8 text-sm leading-8 text-stone-500">仕上がりだけでなく、選んだ理由を。</p>
    {story.performedOn && <p className="mb-5 text-xs text-stone-500">施術日：{story.performedOn}</p>}
    {pair && <div className="mx-auto mb-6 max-w-3xl"><PhotoPair pair={pair} title={story.title} /></div>}
    {remaining.length > 0 && <div className="grid gap-4 sm:grid-cols-2">{remaining.map(m => <StaffMediaView key={m.media_url} media={m} description={story.title} landscape />)}</div>}
    <div className="my-10 grid gap-8 sm:grid-cols-2"><div>{list(conditions)}</div><div className="self-start border-l-2 border-[#C9A96E] bg-stone-50 p-6"><p className="mb-3 text-xs text-[#b8964f]">担当：{member.name}</p><h2 className="mb-4 text-lg font-light text-stone-800">なぜ、この施術を選んだか。</h2><Text>{story.reason}</Text></div></div>
    {list(rows)}<p className="my-6 text-xs leading-7 text-stone-500">髪質・施術履歴・仕上げ方によって結果は異なります。実例の料金は施術当時の記録です。現在の料金・適用条件はメニュー・予約ページでご確認ください。</p>
    {story.blogUrl && <div className="mb-6"><Reference href={story.blogUrl}>関連する記事を読む ↗</Reference></div>}
    <StaffBooking member={member} content={content} />
  </Container></article>;
}
