// Every string the interface shows. Text sourced from the workbook keeps the
// sheet's own wording; the rest is written to match its register.

export const COPY = {
  brand: 'OMORO DNA',
  brandSub: 'あなたのウズウズ脳',

  landing: {
    lede: 'あなたが「おもろい」と感じる瞬間から、\n頭の中で巻いている7つのウズを読み取ります。',
    meta: '全21問・約3分',
    freshDraw: '質問は7つのDNAから3問ずつ、毎回ランダムに選ばれます。',
    start: '診断をはじめる',
    resume: '前回のつづきから',
    restartFresh: 'はじめから',
    aboutTitle: 'OMORO DNAとは？',
    aboutBody:
      '仕事や暮らしのなかで、つい前のめりになる瞬間は人それぞれ。未来の話に熱くなる人、誰かの成長がうれしい人、とにかく手が先に動く人。\n\nOMORO DNAは、その「ウズウズ」の出どころを7つのタイプに分けて眺めてみる診断です。当てにいくのではなく、自分が何に反応して、何には心が動かないのかに気づくためのもの。',
    disclaimer:
      '本診断は人物を正しく分類するものではありません。自分が何に『おもろい』と感じるかを知り、まわりとの対話につなげるためのものです。',
  },

  quiz: {
    progress: (current, total) => `${current} / ${total}`,
    back: 'もどる',
    backHint: '前の質問へ',
    intro: 'それぞれの場面を読んで、いまの自分にいちばん近いものを選んでください。',
  },

  scan: {
    badge: 'ワクワク準備中！',
    title: '勝手にOMORO DNAスキャン中…',
    subtitle: 'あなたのウズウズを読み取っています',
    footer: 'もうすぐ結果が出ます',
    done: 'スキャン完了！',
    skip: 'スキップ',
  },

  result: {
    title: 'あなたの頭の中、\nこんなウズが巻いています。',
    heroCaption: 'あなたのウズウズ脳',
    total: '合計',
    cards: {
      main: 'メインDNA',
      sub: 'サブDNA',
      hidden: 'かくれDNA',
    },
    hiddenNote:
      'いつも前面に出るわけではないけれど、ふとした瞬間にひょっこり顔を出す、あなたらしいウズ。',
    verdictLead: 'あなたのメインDNAは',
    verdictTied: 'と',
    verdictMany: (count) => `${count}タイプが同率トップ`,
    scrollCue: '3つのDNAをくわしく見る',
    tiedBadge: '同率',
    tiedMany: (count, rank) => `${count}タイプが同率${rank}位でした。無理にひとつへ決めず、そのまま並べています。`,
    scanTitle: '勝手にOMORO DNAスキャン！',
    figureHeading: 'このDNAを持っていそうな歴史上の人物',
    jobsHeading: 'このDNAが活きる仕事',
    scanNote: '人物も仕事も、適性や科学的な判定ではありません。OMORO DNAだけの、たのしい見立てです。',
    legendTitle: '7タイプの内訳',
    legendHint: 'タップすると、そのDNAの説明がひらきます',
    share: '結果をシェアする',
    sharePreparing: '画像を作成中…',
    shareSaved: '画像を保存しました',
    shareText: (name) => `私のメインDNAは「${name}」でした。#OMORODNA`,
    copyLink: 'リンクをコピー',
    copied: 'コピーしました',
    retake: 'もういちど診断する',
    retakeConfirm: '回答をすべて消して、はじめからやり直しますか？',
  },

  errors: {
    badLink: 'この結果リンクは読み取れませんでした。もういちど診断してみてください。',
    toStart: '最初の画面へ',
  },
};
