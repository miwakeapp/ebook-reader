import { fromStore } from 'svelte/store';
import { simplifyBookTitles$ } from '$lib/data/book-title-settings';
import { SortDirection, type Comparator } from '$lib/functions/sorting';

const editionLabels = new Set([
  '新版',
  '新装版',
  '改訂版',
  '改訂新版',
  '増補版',
  '増補新版',
  '増補改訂版'
]);
const publisherAndImprintLabels = new Set([
  'MFC',
  'CS出版',
  'TAC出版',
  'freee出版',
  'きずな出版',
  'ハーパーコリンズ・ジャパン×アルト出版',
  '大和出版',
  '早稲田経営出版',
  '東京堂出版',
  '毎日新聞出版',
  'アリアンローズ',
  '新潮選書',
  '文春e-Books',
  '文庫版',
  '角川文庫版',
  '集英社文庫版'
]);
const bareEditionPrefixPattern = /^\s*(\S+)\s+(?=\S)/u;
const parentheticalImprintPattern =
  /(?:文庫|新書|単行本|コミックス?)[\p{Script=Katakana}ーA-Z0-9]*$/iu;

const annotationBrackets = [
  ['(', ')'],
  ['（', '）'],
  ['[', ']'],
  ['［', '］'],
  ['【', '】'],
  ['〖', '〗'],
  ['〈', '〉'],
  ['＜', '＞'],
  ['《', '》'],
  ['〔', '〕']
] as const;

function readBracketedAnnotation(title: string, edge: 'leading' | 'trailing') {
  const leading = edge === 'leading';
  const pair = annotationBrackets.find(([opening, closing]) =>
    leading ? title.startsWith(opening) : title.endsWith(closing)
  );
  if (!pair) return undefined;

  const [opening, closing] = pair;
  const start = leading ? 0 : title.lastIndexOf(opening);
  const end = leading ? title.indexOf(closing) : title.length - 1;
  if (start === -1 || end === -1) return undefined;

  const contents = title.slice(start + 1, end);
  if (contents.includes(opening) || contents.includes(closing)) return undefined;

  return {
    label: contents.normalize('NFKC').trim(),
    parenthetical: opening === '(' || opening === '（',
    remainingTitle: leading ? title.slice(end + 1).trimStart() : title.slice(0, start).trimEnd()
  };
}

const bonusAttachmentPattern = /(?:付き?|つき)$/u;
const bonusSourcePattern =
  /^(?:巻末)?(?:電子(?:書籍版?|コミック|単行本|書店|版)?(?:限定|共通)?|デジタル版限定|BOOK[☆★]?WALKER限定|書店(?:限定|共通)|限定)/iu;
const bonusWordPattern = /特典|おまけ|(?:描き|書き)[下お]ろし/gu;
const bonusContentPattern =
  /^(?:オリジナル)?(?:SS|ショートストーリー|(?:カラー|美麗)?イラスト(?:集|カード|ペーパー)?|(?:カラー)?(?:マンガ|漫画|ペーパー)|短編(?:小説)?|番外編|小冊子|ネーム|あとがき)$/iu;
const namedBonusPattern = /^(?:特典|おまけ)(?:《[^《》]+》|『[^『』]+』|「[^「」]+」)$/u;

function isBonusLabel(label: string) {
  if (!bonusAttachmentPattern.test(label)) return false;

  // Every part must describe a bonus. A label can also identify a format or an edition.
  return label.split(/[&+・、/]/u).every((part) => {
    const description = part.trim().replace(bonusAttachmentPattern, '').trimEnd();
    const source = description.match(bonusSourcePattern)?.[0] ?? '';
    const item = description.slice(source.length).trimStart();
    const content = item.replace(bonusWordPattern, '').trim();
    const hasBonusWord = content !== item;

    if ((hasBonusWord && !content) || namedBonusPattern.test(item)) return true;

    return (
      bonusContentPattern.test(content) &&
      (hasBonusWord || /(?:限定|共通)$/u.test(source) || /^SS$/iu.test(content))
    );
  });
}

function isRemovableSuffix(label: string, parenthetical: boolean) {
  return (
    editionLabels.has(label) ||
    publisherAndImprintLabels.has(label) ||
    // The generic imprint pattern applies to the conventional parenthetical form.
    (parenthetical && parentheticalImprintPattern.test(label)) ||
    isBonusLabel(label)
  );
}

function simplifyBookTitle(title: string) {
  let simplifiedTitle = title.trimEnd();

  while (simplifiedTitle) {
    const suffix = readBracketedAnnotation(simplifiedTitle, 'trailing');
    if (suffix && isRemovableSuffix(suffix.label, suffix.parenthetical)) {
      simplifiedTitle = suffix.remainingTitle;
      continue;
    }

    const prefix = readBracketedAnnotation(simplifiedTitle.trimStart(), 'leading');
    if (prefix && editionLabels.has(prefix.label)) {
      simplifiedTitle = prefix.remainingTitle;
      continue;
    }

    const barePrefix = simplifiedTitle.match(bareEditionPrefixPattern);
    if (!barePrefix || !editionLabels.has(barePrefix[1])) break;
    simplifiedTitle = simplifiedTitle.slice(barePrefix[0].length);
  }

  return simplifiedTitle || title;
}

const simplifyTitles = fromStore(simplifyBookTitles$);

/**
 * The title to render for a stored book title, honoring the
 * simplify-titles setting. Reactive when read in a reactive context;
 * stored titles (database keys, URLs, sync data) are never changed.
 */
export function displayTitle(title: string) {
  return simplifyTitles.current ? simplifyBookTitle(title) : title;
}

/**
 * Order rows by their displayed title, falling back to the stored
 * title so books whose display titles collide sort stably.
 */
export const byTitle: Comparator<{ title: string }> = (first, second) =>
  displayTitle(first.title).localeCompare(displayTitle(second.title), 'ja-JP', {
    numeric: true
  }) || first.title.localeCompare(second.title, 'ja-JP', { numeric: true });

/**
 * The ordering every sorted book list uses: the chosen column in the
 * chosen direction, then an always-ascending title tiebreak so ties
 * order deterministically regardless of direction.
 */
export function bookOrder<T extends { title: string }>(
  primary: Comparator<T>,
  direction: SortDirection
): Comparator<T> {
  const directed: Comparator<T> =
    direction === SortDirection.DESC ? (first, second) => primary(second, first) : primary;

  return (first, second) => directed(first, second) || byTitle(first, second);
}
