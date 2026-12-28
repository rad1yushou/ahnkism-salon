// Shared by the private staff editor and its authenticated API. No publication occurs here.
export const MAX_CASES = 50;
export const MAX_CONTENT_BYTES = 180_000;
export const MAX_REQUEST_BYTES = 200_000;
export const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export type FieldDefinition = {
  key: string; label: string; group: string;
  kind?: 'short' | 'text' | 'url' | 'urls' | 'date' | 'select';
  help?: string; options?: readonly (readonly [string, string])[];
  optional?: boolean; maxLength?: number;
};

export const PROFILE_FIELDS = [
  { key: 'heroTitle', label: 'ページ冒頭の見出し', group: '冒頭の見出し', optional: true, maxLength: 140, help: '2行程度の短い見出し。改行も表示されます。空欄では公開済みの強みに合わせた初期文を使います。保存後のプレビューで確認できます。' },
  { key: 'heroLead', label: '見出しの下の説明文', group: '冒頭の見出し', optional: true, maxLength: 500, help: '仕上がりだけでなく、施術を選ぶ考え方を2文程度で。未確認の効果・順位・受付状況は書かないでください。' },
  { key: 'concerns', label: '得意な悩み・相談', group: '専門性と初回相談', help: 'どのような悩みの方に相談してほしいか。' },
  { key: 'strengths', label: '特に得意な施術・強み', group: '専門性と初回相談' },
  { key: 'serviceScope', label: '対応できる施術の範囲', group: '専門性と初回相談', help: '得意分野以外で対応できるカット・カラーなども記入。' },
  { key: 'consultation', label: 'カウンセリング・施術選びの考え方', group: '専門性と初回相談' },
  { key: 'limitations', label: '事前相談が必要な条件・勧めない施術', group: '専門性と初回相談' },
  { key: 'homeCare', label: '自宅での手入れ・再現のサポート', group: '専門性と初回相談' },
  { key: 'menuUrls', label: '関連するメニューページ', kind: 'urls', group: '料金と予約', help: '既存ページのURLを1行に1件。現在の料金は参照先で管理します。' },
  { key: 'priceSource', label: '現在の料金を確認するページ', kind: 'url', group: '料金と予約' },
  { key: 'priceCheckedOn', label: '料金の確認日', kind: 'date', group: '料金と予約' },
  { key: 'priceConditions', label: '指名料・初回条件・追加料金の説明', group: '料金と予約', help: '適用条件を記録。実例の「当時の料金」と区別します。' },
  { key: 'availability', label: '新規のお客様の受付方針', kind: 'select', group: '料金と予約', options: [['unconfirmed', '未確認'], ['accepting', '受付中'], ['consult', '要相談'], ['paused', '受付停止']] },
  { key: 'bookingAdvice', label: '予約前の案内・本人が予約できない場合', group: '料金と予約', help: '確認していない空席や、他担当の対応可否は断定しないでください。' },
  { key: 'firstVisit', label: '初めての方へ・店舗や担当者の選び方', group: 'ページづくりの資料' },
  { key: 'faq', label: 'よくある相談と回答', group: 'ページづくりの資料' },
  { key: 'pageIdeas', label: '施術別ページ・既存ブログ活用の案', group: 'ページづくりの資料', help: 'ページを新設する理由、紹介できる実例、関連ブログなど。' },
] as const satisfies readonly FieldDefinition[];

export const CASE_FIELDS = [
  { key: 'title', label: '実例のタイトル', kind: 'short', group: '基本情報' },
  { key: 'performedOn', label: '施術日', kind: 'date', group: '基本情報' },
  { key: 'concern', label: '来店時の悩み・希望', group: '施術前の状態' },
  { key: 'hairCondition', label: '髪質・毛量・施術前の長さ', group: '施術前の状態' },
  { key: 'history', label: 'カラー・ブリーチ・矯正などの施術履歴', group: '施術前の状態' },
  { key: 'menu', label: '選んだ施術・メニュー', group: '施術と仕上がり' },
  { key: 'reason', label: '担当者がその施術を選んだ理由', group: '施術と仕上がり' },
  { key: 'result', label: '仕上がり・変化', group: '施術と仕上がり' },
  { key: 'finishing', label: 'アイロン・ブロー等の仕上げ条件', group: '施術と仕上がり' },
  { key: 'homeCare', label: '自宅での手入れ・注意点', group: '施術と仕上がり' },
  { key: 'historicalPrice', label: 'この実例の当時の料金・適用条件', group: '施術と仕上がり', help: '現在の販売価格としては扱いません。未確認なら空欄に。' },
  { key: 'duration', label: '所要時間', kind: 'short', group: '施術と仕上がり' },
  { key: 'mediaUrls', label: '写真・動画のURL', kind: 'urls', group: '素材と掲載許可', help: '1行に1件。既存の公開ギャラリーから選ぶこともできます。ここでは読み込み・公開しません。' },
  { key: 'beforeImageUrl', label: 'BEFORE：施術前の写真', kind: 'url', group: '素材と掲載許可', optional: true, help: '前後比較を載せる場合のみ指定。同じ実例の写真・動画URLにも含め、AFTERとセットで登録します。順番から前後を自動判定しません。' },
  { key: 'afterImageUrl', label: 'AFTER：施術後の写真', kind: 'url', group: '素材と掲載許可', optional: true, help: '本人の公開ギャラリーにある写真を指定。BEFOREとは別の写真を選び、仕上げの条件も記入してください。' },
  { key: 'materialNotes', label: '素材の場所・使いたい写真や動画のメモ', group: '素材と掲載許可', help: 'まだURLがない素材はファイル名や保存場所を記録できます。' },
  { key: 'blogUrl', label: '関連する既存ブログのURL', kind: 'url', group: '素材と掲載許可' },
  { key: 'consent', label: '掲載許可の確認状況', kind: 'select', group: '素材と掲載許可', options: [['unconfirmed', '未確認'], ['confirmed', '確認済み'], ['withdrawn', '撤回・掲載不可']] },
  { key: 'consentDate', label: '掲載許可の確認日', kind: 'date', group: '素材と掲載許可' },
  { key: 'consentBy', label: '許可を確認した担当者', kind: 'short', group: '素材と掲載許可' },
  { key: 'consentScope', label: '掲載を許可された範囲・確認方法', group: '素材と掲載許可', help: '例：公式サイトへの写真掲載。お客様の氏名・連絡先は入力しないでください。' },
] as const satisfies readonly FieldDefinition[];

type HeroKey = 'heroTitle' | 'heroLead';
type PhotoRoleKey = 'beforeImageUrl' | 'afterImageUrl';
export type StaffProfileDraft = Record<Exclude<typeof PROFILE_FIELDS[number]['key'], HeroKey>, string> & Partial<Record<HeroKey, string>> & { alternativeStaffIds: string[] };
export type StaffCaseDraft = Record<Exclude<typeof CASE_FIELDS[number]['key'], PhotoRoleKey>, string> & Partial<Record<PhotoRoleKey, string>> & { id: string };
export type StaffEditorContent = { version: 1; profile: StaffProfileDraft; cases: StaffCaseDraft[] };
export type StaffEditorSnapshot = { content: StaffEditorContent; revision: number; updatedAt: string | null; canEdit: boolean };

function emptyFields<T extends readonly FieldDefinition[]>(fields: T): Record<T[number]['key'], string> {
  return Object.fromEntries(fields.map(f => [f.key, f.kind === 'select' ? f.options![0][0] : ''])) as Record<T[number]['key'], string>;
}
export function emptyContent(): StaffEditorContent {
  return { version: 1, profile: { ...emptyFields(PROFILE_FIELDS), alternativeStaffIds: [] }, cases: [] };
}
export function emptyCase(id: string): StaffCaseDraft {
  return { ...emptyFields(CASE_FIELDS), id };
}
export function isObject(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}
function exactKeys(value: Record<string, unknown>, keys: string[]) {
  return Object.keys(value).length === keys.length && keys.every(k => Object.hasOwn(value, k));
}
function fieldKeys(value: Record<string, unknown>, fields: readonly FieldDefinition[], extra: string[]) {
  const allowed = [...fields.map(f => f.key), ...extra];
  const required = [...fields.filter(f => !f.optional).map(f => f.key), ...extra];
  return Object.keys(value).every(k => allowed.includes(k)) && required.every(k => Object.hasOwn(value, k));
}
export function validReference(value: string) {
  if (!value) return true;
  if (/[\s\\\u0000-\u001f]/.test(value) || value.startsWith('//')) return false;
  try {
    const u = new URL(value, 'https://www.ahnkism.com');
    return u.protocol === 'https:' && !u.username && !u.password &&
      (value.startsWith('https://') || (value.startsWith('/') && u.origin === 'https://www.ahnkism.com'));
  } catch { return false; }
}
function fieldsError(value: Record<string, unknown>, fields: readonly FieldDefinition[]): string | null {
  for (const f of fields) {
    const v = value[f.key];
    if (f.optional && !Object.hasOwn(value, f.key)) continue;
    if (typeof v !== 'string') return `${f.label}の形式が不正です。`;
    const max = f.maxLength ?? (f.kind === 'short' ? 200 : f.kind === 'urls' ? 5000 : 3000);
    if (v.length > max) return `${f.label}は${max}文字以内にしてください。`;
    if (f.kind === 'select' && !f.options?.some(([key]) => key === v)) return `${f.label}を選び直してください。`;
    if (f.kind === 'date' && v && (!/^\d{4}-\d{2}-\d{2}$/.test(v) ||
      !Number.isFinite(Date.parse(v)) || new Date(v).toISOString().slice(0, 10) !== v)) return `${f.label}に実在する日付を入力してください。`;
    if (f.kind === 'url' && !validReference(v.trim())) return `${f.label}はhttpsのURLか、/から始まるサイト内のパスにしてください。`;
    if (f.kind === 'urls') {
      const lines = v.split('\n').map(s => s.trim()).filter(Boolean);
      if (lines.length > 10 || lines.some(s => !validReference(s))) return `${f.label}は有効なURLを1行に1件、10件以内で入力してください。`;
    }
  }
  return null;
}

/** Returns the first actionable error. Never coerces malformed persisted data to empty content. */
export function validateContent(value: unknown, staffId?: string): string | null {
  if (!isObject(value) || !exactKeys(value, ['version', 'profile', 'cases']) || value.version !== 1 ||
    !isObject(value.profile) || !Array.isArray(value.cases)) return '保存内容の形式が不正です。';
  const p = value.profile;
  if (!fieldKeys(p, PROFILE_FIELDS, ['alternativeStaffIds'])) return '専門情報の項目が不正です。';
  const profileError = fieldsError(p, PROFILE_FIELDS);
  if (profileError) return profileError;
  if (!Array.isArray(p.alternativeStaffIds) || p.alternativeStaffIds.length > 5 ||
    p.alternativeStaffIds.some(id => typeof id !== 'string' || !UUID.test(id) || id === staffId) ||
    new Set(p.alternativeStaffIds).size !== p.alternativeStaffIds.length) return '紹介先の担当者を選び直してください（本人以外、5名以内）。';
  if (value.cases.length > MAX_CASES) return `実例はこの入力欄では${MAX_CASES}件まで保存できます。`;
  const ids = new Set<string>();
  for (let i = 0; i < value.cases.length; i++) {
    const c: unknown = value.cases[i];
    if (!isObject(c) || !fieldKeys(c, CASE_FIELDS, ['id']) ||
      typeof c.id !== 'string' || !UUID.test(c.id) || ids.has(c.id)) return `実例${i + 1}の識別情報が不正です。`;
    ids.add(c.id);
    const error = fieldsError(c, CASE_FIELDS);
    if (error) return `実例${i + 1}：${error}`;
    if (!(c.title as string).trim()) return `実例${i + 1}のタイトルを入力してください。`;
    if (c.consent === 'confirmed' && (!c.consentDate || !(c.consentBy as string).trim() || !(c.consentScope as string).trim())) {
      return `実例${i + 1}：掲載許可の確認日・確認した担当者・許可範囲を入力してください。`;
    }
  }
  if (new TextEncoder().encode(JSON.stringify(value)).byteLength > MAX_CONTENT_BYTES) return '保存できる文字量を超えています。長い資料は参照URLや素材メモにまとめてください。';
  return null;
}

export function isSnapshot(value: unknown, staffId: string): value is StaffEditorSnapshot {
  return isObject(value) && Number.isSafeInteger(value.revision) && (value.revision as number) >= 0 &&
    typeof value.canEdit === 'boolean' && (value.updatedAt === null || (typeof value.updatedAt === 'string' && Number.isFinite(Date.parse(value.updatedAt)))) &&
    validateContent(value.content, staffId) === null;
}
