import { afterEach, describe, expect, it } from 'vitest';
import { bookOrder, byTitle, displayTitle } from '../../src/lib/functions/book-title.ts';
import { simplifyBookTitles$ } from '../../src/lib/data/book-title-settings.ts';
import { byNumber, SortDirection } from '../../src/lib/functions/sorting.ts';

afterEach(() => {
  simplifyBookTitles$.set(true);
});

describe('displayTitle', () => {
  const simplifiedTitles = [
    ['新版　思考の整理学 (ちくま文庫)', '思考の整理学'],
    ['新装版 歌舞伎町ダムド　〈ジウ〉サーガ７', '歌舞伎町ダムド　〈ジウ〉サーガ７'],
    ['改訂新版　社会人の教科書　１年生', '社会人の教科書　１年生'],
    ['増補新版　センスは知識からはじまる', 'センスは知識からはじまる'],
    ['増補改訂版　作品名（第1巻）', '作品名（第1巻）'],
    ['コンビニ人間 (文春文庫)', 'コンビニ人間'],
    ['わたし、定時で帰ります。（新潮文庫）', 'わたし、定時で帰ります。'],
    [
      'ソードアート・オンライン2 アインクラッド (電撃文庫)',
      'ソードアート・オンライン2 アインクラッド'
    ],
    ['52ヘルツのクジラたち【特典付き】 (中公文庫)', '52ヘルツのクジラたち'],
    ['作品名【電子限定イラスト付き】', '作品名'],
    ['作品名（新装版）（文春文庫）', '作品名'],
    ['作品名 (MF文庫J)', '作品名'],
    ['作品名（中公新書ラクレ）', '作品名'],
    ['山田くんとLv999の恋をする（１） (MFC)', '山田くんとLv999の恋をする（１）'],
    ['うちの定番食材レシピ（大和出版）', 'うちの定番食材レシピ'],
    ['日本は自らの来歴を語りうるか【増補新版】（新潮選書）', '日本は自らの来歴を語りうるか'],
    ['［改訂版］ドラえもん　ひみつ道具大事典', 'ドラえもん　ひみつ道具大事典'],
    ['【新版】日本の民話 １', '日本の民話 １'],
    ['孟嘗君（５）　〈新装版〉', '孟嘗君（５）'],
    ['女子力高めな獅子原くん: 12〖イラスト特典付〗', '女子力高めな獅子原くん: 12'],
    ['作品名【電子特典つき】', '作品名'],
    ['作品名【電子書籍限定特典ネーム付き】', '作品名'],
    ['作品名【電子限定おまけ《マニアック解説》付き】', '作品名'],
    ['作品名【ＳＳ付き】', '作品名'],
    ['作品名【電子限定書き下ろしSS＆特典イラスト付き】', '作品名'],
    ['【新版】作品名（上）〈新装版〉（電子版限定特典付き）', '作品名（上）'],
    [
      '新装版　デルフィニア戦記（第Ⅰ部 放浪の戦士 合本版）',
      'デルフィニア戦記（第Ⅰ部 放浪の戦士 合本版）'
    ],
    [
      '新装版　デルフィニア戦記（第Ⅱ部　異郷の煌姫 合本版）',
      'デルフィニア戦記（第Ⅱ部　異郷の煌姫 合本版）'
    ],
    ['作品名（完全版）（文春文庫）', '作品名（完全版）']
  ] as const;

  for (const [title, expectedTitle] of simplifiedTitles) {
    it(`simplifies ${title}`, () => {
      expect(displayTitle(title)).toBe(expectedTitle);
    });
  }

  const unchangedTitles = [
    '新版',
    '新版画の世界',
    '新版思考の整理学',
    '完全版 作品名',
    '世界から猫が消えたなら',
    '山田くんとLv999の恋をする（１）',
    '山田くんとLv999の恋をする（第1巻）',
    'ノルウェイの森（上）',
    '【推しの子】',
    '【特典付き】作品名',
    '【新版］作品名',
    '作品名(新版）',
    '作品名【特典】付き】',
    '作品名（カラー版）',
    '作品名（第２版）',
    '作品名（2026年版）',
    '満洲近代簡史通読（繁体中国語版）',
    '「ザ・ゴール」コミック版（無料サンプル版）',
    '漢字検定 準１級 漢字集【意味付き】',
    '作品名【音声DL付き】',
    '作品名【音声DL《解説》付き】',
    '作品名【フルカラー・電子書籍版限定特典付】',
    'Tarzan(ターザン) 2026年4月9日号 No.922 [読売巨人軍の解体新書]',
    '文庫という名前の本（仮）',
    '出版をめぐる物語（文庫について）'
  ];

  for (const title of unchangedTitles) {
    it(`preserves ${title}`, () => {
      expect(displayTitle(title)).toBe(title);
    });
  }

  it('does not simplify a title to an empty string', () => {
    expect(displayTitle('（文庫版）')).toBe('（文庫版）');
    expect(displayTitle('【新版】〖特典付き〗')).toBe('【新版】〖特典付き〗');
  });

  it('returns the stored title when the setting is off', () => {
    simplifyBookTitles$.set(false);

    const title = '新版　思考の整理学 (ちくま文庫)';
    expect(displayTitle(title)).toBe(title);
  });
});

describe('byTitle', () => {
  const book = (title: string) => ({ title });

  it('breaks display-title ties using the stored title', () => {
    expect(byTitle(book('コンビニ人間'), book('コンビニ人間 (文春文庫)'))).toBeLessThan(0);
    expect(byTitle(book('コンビニ人間 (文春文庫)'), book('コンビニ人間'))).toBeGreaterThan(0);
    expect(byTitle(book('コンビニ人間 (文春文庫)'), book('コンビニ人間 (文春文庫)'))).toBe(0);
  });

  it('compares numbered volumes numerically', () => {
    expect(byTitle(book('作品名 2巻 (文春文庫)'), book('作品名 10巻 (文春文庫)'))).toBeLessThan(0);
  });
});

describe('bookOrder', () => {
  interface Row {
    title: string;
    characters: number;
  }

  const rows: Row[] = [
    { title: 'い', characters: 1 },
    { title: 'う', characters: 2 },
    { title: 'あ', characters: 1 }
  ];
  const byCharacters = byNumber((row: Row) => row.characters);

  it('sorts by the primary comparator with a title tiebreak', () => {
    const sorted = [...rows].sort(bookOrder(byCharacters, SortDirection.ASC));

    expect(sorted.map((row) => row.title)).toEqual(['あ', 'い', 'う']);
  });

  it('keeps the title tiebreak ascending under a descending primary', () => {
    const sorted = [...rows].sort(bookOrder(byCharacters, SortDirection.DESC));

    expect(sorted.map((row) => row.title)).toEqual(['う', 'あ', 'い']);
  });
});
