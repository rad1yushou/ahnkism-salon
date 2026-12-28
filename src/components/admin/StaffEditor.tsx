'use client';

import { useEffect, useId, useRef, useState } from 'react';
import StaffPublicationPanel from './StaffPublicationPanel';
import {
  CASE_FIELDS, PROFILE_FIELDS, MAX_CASES, emptyCase, isObject, isSnapshot,
  validReference, validateContent,
  type FieldDefinition, type StaffCaseDraft, type StaffEditorContent,
} from '@/lib/admin/staff-editor';

type StaffOption = { id: string; name: string; is_active?: boolean };
type Media = { media_url: string; media_type: string; alt: string | null };
const navigationChecked = new WeakSet<Event>();
const inputClass = 'block w-full min-w-0 rounded border border-stone-300 bg-white px-3 py-2 text-sm text-stone-800 focus:outline-none focus:ring-2 focus:ring-amber-700/30 disabled:bg-stone-100';
const buttonClass = 'rounded border border-stone-300 px-3 py-2 text-sm text-stone-700 hover:bg-stone-100 disabled:opacity-40';

function Field({ definition: f, value, onChange }: {
  definition: FieldDefinition; value: string; onChange: (value: string) => void;
}) {
  const id = useId();
  const shared = { id, value, onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => onChange(e.target.value),
    className: inputClass, 'aria-describedby': f.help ? id + '-help' : undefined };
  return <div className="min-w-0 space-y-1.5">
    <label htmlFor={id} className="block text-sm font-medium text-stone-700">{f.label}{f.key === 'title' && '（必須）'}</label>
    {f.kind === 'select' ? <select {...shared}>{f.options?.map(([v, label]) => <option key={v} value={v}>{label}</option>)}</select>
      : f.kind === 'short' || f.kind === 'url' || f.kind === 'date' ? <input {...shared} type={f.kind === 'date' ? 'date' : 'text'} />
        : <textarea {...shared} rows={3} className={inputClass + ' resize-y'} />}
    {f.help && <p id={id + '-help'} className="text-xs leading-relaxed text-stone-500">{f.help}</p>}
  </div>;
}

export default function StaffEditor({ staffId, staffName, staffOptions }: {
  staffId: string; staffName: string; staffOptions: StaffOption[];
}) {
  const panelId = useId();
  const [open, setOpen] = useState(false);
  const [content, setContent] = useState<StaffEditorContent | null>(null);
  const [saved, setSaved] = useState('');
  const [revision, setRevision] = useState(0);
  const [updatedAt, setUpdatedAt] = useState<string | null>(null);
  const [canEdit, setCanEdit] = useState(false);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [media, setMedia] = useState<Media[]>([]);
  const [mediaWarning, setMediaWarning] = useState(false);
  const [expandedCases, setExpandedCases] = useState<string[]>([]);
  const requestRef = useRef<AbortController | null>(null);
  const busy = useRef(false);
  const dirty = !!content && JSON.stringify(content) !== saved;
  const endpoint = `/api/admin/staff/${staffId}/editor`;

  useEffect(() => () => requestRef.current?.abort(), []);
  useEffect(() => {
    if (!dirty) return;
    const unload = (event: BeforeUnloadEvent) => { event.preventDefault(); event.returnValue = ''; };
    const navigate = (event: MouseEvent) => {
      if (event.defaultPrevented || navigationChecked.has(event) || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      const link = event.target instanceof Element ? event.target.closest('a[href]') : null;
      if (!(link instanceof HTMLAnchorElement) || link.target === '_blank' || link.hasAttribute('download')) return;
      const target = new URL(link.href, window.location.href);
      if (target.origin === location.origin && target.pathname === location.pathname && target.search === location.search) return;
      navigationChecked.add(event);
      if (!window.confirm('未保存の専門ページ・実例があります。保存せずに移動しますか？')) {
        event.preventDefault(); event.stopImmediatePropagation();
      }
    };
    const submit = (event: SubmitEvent) => {
      if (navigationChecked.has(event)) return;
      navigationChecked.add(event);
      if (!window.confirm('未保存の専門ページ・実例があります。保存せずに移動しますか？')) {
        event.preventDefault(); event.stopImmediatePropagation();
      }
    };
    window.addEventListener('beforeunload', unload);
    document.addEventListener('click', navigate, true);
    document.addEventListener('submit', submit, true);
    return () => {
      window.removeEventListener('beforeunload', unload);
      document.removeEventListener('click', navigate, true);
      document.removeEventListener('submit', submit, true);
    };
  }, [dirty]);

  async function load() {
    if (busy.current) return;
    if (dirty && !window.confirm('未保存の入力を破棄し、保存済みの内容を読み込みますか？')) return;
    busy.current = true;
    const controller = new AbortController();
    requestRef.current = controller;
    setLoading(true); setError(''); setNotice('');
    try {
      const response = await fetch(endpoint, { cache: 'no-store', signal: controller.signal });
      const data: unknown = await response.json();
      if (!response.ok) throw new Error(isObject(data) && typeof data.error === 'string' ? data.error : '読み込みに失敗しました。');
      if (!isSnapshot(data, staffId)) throw new Error('保存内容の形式を確認できません。空欄で上書きせず、管理者に確認してください。');
      if (controller.signal.aborted) return;
      setContent(data.content); setSaved(JSON.stringify(data.content));
      setRevision(data.revision); setUpdatedAt(data.updatedAt); setCanEdit(data.canEdit);
      const extra = data as typeof data & { media?: unknown; mediaUnavailable?: unknown };
      setMedia(Array.isArray(extra.media) ? extra.media.filter((m): m is Media => isObject(m) &&
        typeof m.media_url === 'string' && validReference(m.media_url) && typeof m.media_type === 'string' &&
        (m.alt === null || typeof m.alt === 'string')).slice(0, 50) : []);
      setMediaWarning(extra.mediaUnavailable === true);
    } catch (e) {
      if (!controller.signal.aborted) setError(e instanceof Error ? e.message : '読み込みに失敗しました。');
    } finally {
      if (!controller.signal.aborted) { setLoading(false); busy.current = false; }
    }
  }

  async function save() {
    if (!content || !canEdit || busy.current) return;
    const validation = validateContent(content, staffId);
    if (validation) { setError(validation); return; }
    busy.current = true;
    const controller = new AbortController();
    requestRef.current = controller;
    setSaving(true); setError(''); setNotice('');
    try {
      const response = await fetch(endpoint, { method: 'PATCH', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ content, revision }), signal: controller.signal });
      const data: unknown = await response.json();
      if (!response.ok) throw new Error(isObject(data) && typeof data.error === 'string' ? data.error : '保存に失敗しました。入力は保持しています。');
      if (!isSnapshot(data, staffId) || data.revision !== revision + 1) throw new Error('保存結果を確認できません。入力内容を書き出してから再読込してください。');
      if (controller.signal.aborted) return;
      setContent(data.content); setSaved(JSON.stringify(data.content)); setRevision(data.revision);
      setUpdatedAt(data.updatedAt); setCanEdit(data.canEdit); setNotice('下書きを保存しました。公開ページにはまだ反映されません。');
    } catch (e) {
      if (!controller.signal.aborted) setError(e instanceof Error ? e.message : '保存に失敗しました。入力は保持しています。');
    } finally {
      if (!controller.signal.aborted) { setSaving(false); busy.current = false; }
    }
  }

  function changeProfile(key: string, value: string) {
    setContent(previous => previous ? { ...previous, profile: { ...previous.profile, [key]: value } } : previous);
    setNotice('');
  }
  function changeCase(id: string, key: keyof StaffCaseDraft, value: string) {
    setContent(previous => previous ? { ...previous, cases: previous.cases.map(c => c.id === id ? { ...c, [key]: value } : c) } : previous);
    setNotice('');
  }
  function exportInput() {
    if (!content) return;
    const url = URL.createObjectURL(new Blob([JSON.stringify({ staffId, staffName, revision, content }, null, 2)], { type: 'application/json' }));
    const a = document.createElement('a'); a.href = url; a.download = `staff-draft-${staffId}.json`; a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  return <div className="border-t border-stone-200 bg-stone-50/60" data-staff-editor={staffId}>
    <button type="button" aria-expanded={open} aria-controls={panelId}
      className="flex w-full flex-wrap items-center justify-between gap-2 px-5 py-4 text-left text-sm font-medium text-stone-800"
      onClick={() => { setOpen(!open); if (!open && !content && !loading) void load(); }}>
      <span>{open ? '−' : '＋'} 専門ページ・施術実例を編集</span>
      <span className="text-xs text-stone-500">{dirty ? '未保存の入力あり' : '管理画面内の下書き'}</span>
    </button>
    <div id={panelId} hidden={!open} className="space-y-5 px-4 pb-5 sm:px-5">
      <div className="rounded border border-amber-200 bg-amber-50 p-3 text-sm leading-relaxed text-stone-700">
        <p className="font-medium">{staffName}さんの専門ページ・実例の資料</p>
        <p>保存だけでは公開されません。保存後、下の「お客様向けページへ反映」で表示を確認します。上の基本情報・公開ギャラリーの保存とは別です。</p>
        <p className="mt-1 text-xs">お客様の氏名・連絡先は記入しないでください。本人以外の実績を付け替えず、確認できた事実を記録します。</p>
      </div>
      {error && <p role="alert" className="rounded border border-red-200 bg-red-50 p-3 text-sm text-red-800">{error}</p>}
      {notice && <p role="status" className="rounded bg-green-50 p-3 text-sm text-green-800">{notice}</p>}
      {loading && <p role="status" className="text-sm text-stone-500">読み込み中…</p>}
      {!content && !loading && <button type="button" className={buttonClass} onClick={() => void load()}>再読込する</button>}
      {content && <>
        {!canEdit && <p className="text-sm text-stone-600">閲覧のみの権限です。編集が必要な場合は管理者に確認してください。</p>}
        <fieldset disabled={loading || saving || !canEdit} className="min-w-0 space-y-4 disabled:opacity-70">
          <legend className="sr-only">専門情報と施術実例</legend>
          {[...new Set(PROFILE_FIELDS.map(f => f.group))].map((group, index) => <details key={group} open={index === 0}
            className="rounded border border-stone-200 bg-white p-4">
            <summary className="cursor-pointer text-sm font-medium text-stone-800">{group}</summary>
            <div className="mt-4 grid min-w-0 grid-cols-1 gap-4">
              {PROFILE_FIELDS.filter(f => f.group === group).map(f => <Field key={f.key} definition={f}
                value={content.profile[f.key] ?? ''} onChange={v => changeProfile(f.key, v)} />)}
              {group === '料金と予約' && <div>
                <p className="mb-2 text-sm font-medium text-stone-700">紹介先の候補（本人以外・5名まで）</p>
                <p className="mb-2 text-xs text-stone-500">相談に対応できるか確認した担当者を選びます。空席を保証する表示にはしません。</p>
                {content.profile.alternativeStaffIds.some(id => !staffOptions.some(s => s.id === id)) &&
                  <p className="mb-2 text-xs text-amber-800">選択済みの紹介先に、現在の一覧にない担当者がいます。選択を解除して選び直してください。</p>}
                {content.profile.alternativeStaffIds.length > 0 && <button type="button" className={buttonClass + ' mb-2'} onClick={() => {
                  setContent({ ...content, profile: { ...content.profile, alternativeStaffIds: [] } }); setNotice('');
                }}>紹介先の選択を解除</button>}
                <div className="flex flex-wrap gap-x-4 gap-y-2">{staffOptions.filter(s => s.id !== staffId).map(s => <label key={s.id} className="flex items-center gap-2 text-sm">
                  <input type="checkbox" checked={content.profile.alternativeStaffIds.includes(s.id)} onChange={e => {
                    const ids = e.target.checked ? [...content.profile.alternativeStaffIds, s.id] : content.profile.alternativeStaffIds.filter(id => id !== s.id);
                    setContent({ ...content, profile: { ...content.profile, alternativeStaffIds: ids } }); setNotice('');
                  }} />{s.name}{s.is_active === false ? '（非公開）' : ''}
                </label>)}</div>
              </div>}
            </div>
          </details>)}

          <section className="space-y-3" aria-label="施術実例">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-sm font-medium">施術実例（{content.cases.length} / {MAX_CASES}件）</h3>
              <button type="button" className={buttonClass} disabled={content.cases.length >= MAX_CASES} onClick={() => {
                const id = crypto.randomUUID();
                setContent({ ...content, cases: [...content.cases, emptyCase(id)] });
                setExpandedCases(previous => [...previous, id]); setNotice('');
              }}>＋ 実例を追加</button>
            </div>
            <p className="text-xs leading-relaxed text-stone-500">タイトルだけでも下書き保存できます。素材は既存URLや保存場所のメモを記録します。新しいファイルのアップロード・自動投稿はこの欄では行いません。</p>
            {mediaWarning && <p className="text-xs text-amber-800">公開ギャラリーを取得できませんでした。素材のURLやメモは入力できます。</p>}
            {content.cases.map((c, i) => <details key={c.id} open={expandedCases.includes(c.id)}
              onToggle={e => {
                const isOpen = e.currentTarget.open;
                setExpandedCases(previous => previous.includes(c.id) === isOpen ? previous
                  : isOpen ? [...previous, c.id] : previous.filter(id => id !== c.id));
              }} className="rounded border border-stone-200 bg-white p-4" data-case-id={c.id}>
              <summary className="cursor-pointer break-words text-sm font-medium">実例{i + 1}：{c.title || 'タイトル未入力'}</summary>
              <div className="mt-4 space-y-5">
                {CASE_FIELDS.map(f => <Field key={f.key} definition={f} value={c[f.key] ?? ''} onChange={v => changeCase(c.id, f.key, v)} />)}
                {media.some(m => m.media_type === 'image') && <div className="grid gap-4 sm:grid-cols-2">{(['beforeImageUrl', 'afterImageUrl'] as const).map(key => <div key={key}>
                  <label htmlFor={`${key}-${staffId}-${c.id}`} className="mb-2 block text-sm font-medium">{key === 'beforeImageUrl' ? 'BEFOREの写真を選ぶ' : 'AFTERの写真を選ぶ'}</label>
                  <select id={`${key}-${staffId}-${c.id}`} className={inputClass} value={c[key] ?? ''} onChange={e => {
                    const url = e.target.value;
                    const lines = c.mediaUrls.split('\n').map(s => s.trim()).filter(Boolean);
                    setContent(previous => previous ? { ...previous, cases: previous.cases.map(item => item.id === c.id ? {
                      ...item, [key]: url, mediaUrls: url && !lines.includes(url) ? [...lines, url].join('\n') : item.mediaUrls,
                    } : item) } : previous); setNotice('');
                  }}><option value="">前後を指定しない</option>{c[key] && !media.some(m => m.media_type === 'image' && m.media_url === c[key]) && <option value={c[key]}>登録済みURL（素材の状態を確認してください）</option>}{media.filter(m => m.media_type === 'image').map((m,n) => <option key={m.media_url} value={m.media_url}>{n + 1}. {m.alt || '写真（説明なし）'}</option>)}</select>
                </div>)}</div>}
                {media.length > 0 && <div className="space-y-2 text-sm font-medium">
                  <label htmlFor={`gallery-${staffId}-${c.id}`} className="block">既存の公開ギャラリーからURLを追加</label>
                  <select id={`gallery-${staffId}-${c.id}`} className={inputClass} value="" onChange={e => {
                    if (!e.target.value) return;
                    const lines = c.mediaUrls.split('\n').map(s => s.trim()).filter(Boolean);
                    if (!lines.includes(e.target.value)) changeCase(c.id, 'mediaUrls', [...lines, e.target.value].join('\n'));
                  }}><option value="">素材を選ぶ</option>{media.map((m, n) => <option key={n} value={m.media_url}>{n + 1}. {m.media_type === 'video' ? '動画' : '写真'}：{m.alt || '説明なし'}</option>)}</select>
                </div>}
                <button type="button" className={buttonClass + ' text-red-700'} onClick={() => {
                  if (window.confirm(`実例${i + 1}を下書きから取り除きますか？保存するまで確定しません。`)) {
                    setContent({ ...content, cases: content.cases.filter(item => item.id !== c.id) }); setNotice('');
                  }
                }}>この実例を取り除く</button>
              </div>
            </details>)}
          </section>
        </fieldset>
        <div className="space-y-3 border-t border-stone-200 pt-4">
          <p className="text-xs text-stone-500">{dirty ? '未保存の変更があります。' : '未保存の変更はありません。'}{updatedAt && ` 最終保存：${new Date(updatedAt).toLocaleString('ja-JP', { timeZone: 'Asia/Tokyo' })}`}</p>
          <div className="flex flex-wrap gap-2">
            <button type="button" disabled={!canEdit || loading || saving || (!dirty && revision > 0)} onClick={() => void save()}
              className="rounded bg-stone-800 px-4 py-2 text-sm text-white hover:bg-stone-700 disabled:opacity-40">{saving ? '保存中…' : '専門ページ・実例の下書きを保存'}</button>
            <button type="button" className={buttonClass} disabled={loading || saving} onClick={() => void load()}>保存済みを再読込</button>
            <button type="button" className={buttonClass} onClick={exportInput}>入力内容を書き出す</button>
          </div>
        </div>
        {revision > 0 && <StaffPublicationPanel key={revision} staffId={staffId} content={content} revision={revision} disabled={dirty || loading || saving || !canEdit} />}
      </>}
    </div>
  </div>;
}
