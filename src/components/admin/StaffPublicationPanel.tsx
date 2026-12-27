'use client';

import { useEffect, useRef, useState } from 'react';
import type { StaffMember } from '@/constants/staff';
import { isObject, type StaffEditorContent } from '@/lib/admin/staff-editor';
import { caseReadiness, projectPublication, type StaffMedia, type PublicCase } from '@/lib/staff-publication';
import StaffPresentation, { StaffStory } from '@/components/staff/StaffPresentation';

type Status = { member:StaffMember; media:StaffMedia[]; alternatives:StaffMember[]; canEdit:boolean; active:boolean; revision:number; publishedRevision:number|null; updatedAt:string|null; selectedIds:string[] };
const buttonClass='rounded border border-stone-300 bg-white px-3 py-2 text-sm text-stone-700 hover:bg-stone-100 disabled:opacity-40';
export default function StaffPublicationPanel({ staffId, content, revision, disabled }: { staffId:string; content:StaffEditorContent; revision:number; disabled:boolean }) {
  const [status,setStatus]=useState<Status|null>(null);
  const [selected,setSelected]=useState<string[]>([]);
  const [reviewed,setReviewed]=useState(false);
  const [previewed,setPreviewed]=useState(false);
  const [previewStory,setPreviewStory]=useState<PublicCase|null>(null);
  const [busy,setBusy]=useState(false);
  const [error,setError]=useState('');
  const [message,setMessage]=useState('');
  const [reload,setReload]=useState(0);
  const dialog=useRef<HTMLDialogElement>(null);
  const confirmation=useRef<HTMLDialogElement>(null);
  const [pendingAction,setPendingAction]=useState<'publish'|'unpublish'|null>(null);
  const inFlight=useRef(false);
  const endpoint=`/api/admin/staff/${staffId}/publication`;
  useEffect(()=>{
    const controller=new AbortController();
    async function load() {
      try {
        const response=await fetch(endpoint,{cache:'no-store',signal:controller.signal});
        const data=await response.json();
        if(!response.ok) throw new Error(data.error||'公開状態を確認できません。');
        if(!isObject(data)||data.revision!==revision||!isObject(data.member)||!Array.isArray(data.media)||!Array.isArray(data.alternatives)||!Array.isArray(data.selectedIds)) throw new Error('下書きが更新されています。保存済みを再読込してください。');
        if(controller.signal.aborted)return;
        setStatus(data as unknown as Status);setSelected(data.selectedIds as string[]);setError('');setReviewed(false);setPreviewed(false);
      } catch(e) {if(!controller.signal.aborted){setStatus(null);setError(e instanceof Error?e.message:'公開状態を確認できません。');}}
    }
    void load();return()=>controller.abort();
  },[endpoint,revision,reload]);
  const eligible=content.cases.filter(c=>status && caseReadiness(c,status.media).length===0);
  const selectedIds=selected.filter(id=>eligible.some(c=>c.id===id));
  const profileReady=!!content.profile.concerns.trim() && !!content.profile.strengths.trim();
  const blocked=disabled||busy||!status||!status.canEdit;

  function requestChange(action:'publish'|'unpublish') {
    if(blocked||!status||inFlight.current)return;
    if(action==='publish'&&(!profileReady||!reviewed||!previewed||!status.active))return;
    setPendingAction(action);
    confirmation.current?.showModal();
  }

  async function change(action:'publish'|'unpublish') {
    if(blocked||!status||inFlight.current)return;
    if(action==='publish'&&(!profileReady||!reviewed||!previewed||!status.active))return;
    confirmation.current?.close();setPendingAction(null);
    inFlight.current=true;setBusy(true);setError('');setMessage('');
    try {
      const response=await fetch(endpoint,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({action,revision,caseIds:selectedIds,expectedUpdatedAt:status.updatedAt,confirmed:true})});
      const data=await response.json();
      if(!response.ok)throw new Error(data.error||'反映結果を確認できません。');
      if(!isObject(data)||typeof data.published!=='boolean'||(data.published&&typeof data.updatedAt!=='string'))throw new Error('反映結果を確認できません。公開状態を再確認してください。');
      setMessage(data.published?'お客様向けページへ反映しました。':'専門情報・実例の公開を停止しました。下書きは残っています。');
      setStatus(null);setReload(v=>v+1);
    } catch(e) {setError(e instanceof Error?e.message:'反映に失敗しました。');setReviewed(false);setStatus(null);}
    finally {setBusy(false);inFlight.current=false;}
  }
  return <section className="space-y-4 rounded border border-stone-200 bg-white p-4" aria-label="専門ページの公開">
    <h3 className="text-sm font-medium text-stone-800">お客様向けページへ反映</h3>
    <p className="text-xs leading-6 text-stone-600">保存した専門情報と、ここで選んだ実例だけを反映します。「ページ活用の案」「素材メモ」「掲載許可の確認記録」は公開しません。</p>
    {disabled && <p className="text-sm text-amber-800">先に下書きを保存してください。未保存の内容は反映できません。</p>}
    {status && <p className="text-xs text-stone-500">{status.updatedAt?`公開中の内容：下書き 第${status.publishedRevision}版から反映（${new Date(status.updatedAt).toLocaleString('ja-JP',{timeZone:'Asia/Tokyo'})}）`:'専門情報・実例は未公開です。'}</p>}
    {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
    {message && <p role="status" className="text-sm text-green-800">{message}</p>}
    {!status && <button type="button" className={buttonClass} disabled={busy} onClick={()=>setReload(v=>v+1)}>公開状態を再確認</button>}
    {status && <>
      {!status.active && <p className="text-sm text-amber-800">このスタッフは非公開です。公開停止は操作できます。</p>}
      {!profileReady && <p className="text-sm text-amber-800">反映には「得意な悩み・相談」と「特に得意な施術・強み」の入力が必要です。</p>}
      <fieldset disabled={blocked} className="space-y-3"><legend className="mb-2 text-sm text-stone-700">掲載する実例を選ぶ（{selectedIds.length}件）</legend>
        {content.cases.length===0 && <p className="text-xs text-stone-500">実例がなくても、専門情報だけで反映できます。</p>}
        {content.cases.map(c=>{const reasons=caseReadiness(c,status.media);return <div key={c.id}><label className="flex items-start gap-2 text-sm leading-6 text-stone-700"><input type="checkbox" className="mt-1.5" checked={selectedIds.includes(c.id)} disabled={reasons.length>0} onChange={e=>{setSelected(e.target.checked?[...selectedIds,c.id]:selectedIds.filter(id=>id!==c.id));setReviewed(false);setPreviewed(false);}} />{c.title}</label>{reasons.length>0&&<p className="ml-6 text-xs leading-6 text-stone-500">{reasons.join('／')}</p>}</div>;})}
      </fieldset>
      <p className="text-xs leading-6 text-stone-500">実例を削除したり、掲載許可・素材URLを変更して保存すると、その実例の公開は停止します。既存ギャラリーの素材も取り下げたい場合は、上のギャラリー管理でも非公開にしてください。</p>
      <button type="button" className={buttonClass} disabled={blocked} onClick={()=>{setPreviewed(true);setPreviewStory(null);dialog.current?.showModal();}}>お客様向けの表示をプレビュー</button>
      <label className="flex items-start gap-2 text-sm leading-6 text-stone-700"><input type="checkbox" className="mt-1.5" checked={reviewed} disabled={blocked||!previewed} onChange={e=>setReviewed(e.target.checked)} />表示内容・料金条件・紹介先・選択した実例の掲載許可を確認しました</label>
      <div className="flex flex-wrap gap-2"><button type="button" className="rounded bg-stone-800 px-4 py-2 text-sm text-white disabled:opacity-40" disabled={blocked||!status.active||!profileReady||!reviewed||!previewed} onClick={()=>requestChange('publish')}>{busy?'処理中…':'確認した内容を反映する'}</button>
        {status.updatedAt&&<button type="button" className={buttonClass} disabled={blocked} onClick={()=>requestChange('unpublish')}>専門情報・実例を公開停止</button>}
      </div>
      <dialog ref={dialog} className="fixed inset-0 m-auto max-h-[95dvh] w-[min(1100px,96vw)] max-w-none overflow-auto border border-stone-200 bg-white p-0 text-stone-800 backdrop:bg-black/40" aria-label="お客様向けページのプレビュー">
        <div className="sticky top-0 z-10 flex items-center justify-between gap-3 border-b border-stone-200 bg-white px-5 py-3"><p className="text-xs">公開前のプレビュー・予約リンクは実際の予約先へ進みます</p><button type="button" onClick={()=>dialog.current?.close()} className={buttonClass}>閉じる</button></div>
        {previewStory ? <StaffStory member={status.member} content={projectPublication(content,selectedIds)} media={status.media} story={previewStory} onBack={()=>{setPreviewStory(null);dialog.current?.scrollTo({top:0});}} />
          : <StaffPresentation member={status.member} content={projectPublication(content,selectedIds)} media={status.media} alternatives={status.alternatives} sectionPrefix={`preview-${staffId}-`} onPreviewStory={story=>{setPreviewStory(story);dialog.current?.scrollTo({top:0});}} />}
      </dialog>
    </>}
    <dialog ref={confirmation} onClose={()=>setPendingAction(null)} className="fixed inset-0 m-auto w-[min(480px,92vw)] max-w-none space-y-4 rounded border border-stone-200 bg-white p-6 text-stone-800 backdrop:bg-black/40" aria-label="公開操作の最終確認">
      <h4 className="font-medium">{pendingAction==='unpublish'?'専門情報・実例の公開を停止しますか？':'お客様向けページへ反映しますか？'}</h4>
      <p className="text-sm leading-7">{status?.member.name}{pendingAction==='unpublish'?'さんの追加した専門情報・実例を公開停止します。基本プロフィールと既存ギャラリーはそのまま残ります。':`さんの確認した専門情報と、選択した実例${selectedIds.length}件を反映します。`}</p>
      <div className="flex flex-wrap justify-end gap-2">
        <button type="button" className={buttonClass} onClick={()=>confirmation.current?.close()}>キャンセル</button>
        <button type="button" className="rounded bg-stone-800 px-4 py-2 text-sm text-white disabled:opacity-40" disabled={blocked||!pendingAction||(pendingAction==='publish'&&(!profileReady||!reviewed||!previewed||!status?.active))} onClick={()=>{if(pendingAction)void change(pendingAction);}}>{pendingAction==='unpublish'?'公開を停止する':'この内容で反映する'}</button>
      </div>
    </dialog>
  </section>;
}
