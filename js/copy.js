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
    aboutTitle: 'OMORO DNA 7とは？',
    aboutBody:
      '49の質問を通して、仕事の中で、今のあなたがどんなことに心を動かされ、ウズウズするのかを勝手にスキャン。\nあなたの中にある傾向を、7つのOMORO DNAから楽しくひもときます。\n\nここでいう「ウズウズ」とは、仕事の中で心が動き、「やってみたい」「もっと関わりたい」と、内側からエネルギーが湧いてくる感覚のことです。',
    disclaimer:
      '本診断は人物を正しく分類するものではありません。自分が何に『おもろい』と感じるかを知り、まわりとの対話につなげるためのものです。',
  },

  quiz: {
    progress: (current, total) => `${current} / ${total}`,
    back: 'もどる',
    backHint: '前の質問へ',
    intro: 'それぞれの場面を読んで、いまの自分にいちばん近いものを選んでください。',

    // Testers did not reliably know what ウズウズする meant, and the whole answer scale
    // is built on it. The one-liner sits above the buttons on every question; the panel
    // behind ウズウズって？ carries the fuller version.
    scaleHint: '「ウズウズする」＝じっとしていられなくて、思わず前のめりになる感じ。',
    helpLabel: 'ウズウズって？',
    helpClose: '閉じる',
    helpTitle: '「ウズウズする」って、どんな感じ？',
    helpLead: 'その場面を思いうかべたときに、じっとしていられなくなる感じのことです。',
    helpExamples: [
      'やってみたくて、手が先に動きそう',
      'つい前のめりになって、話が長くなる',
      '時間を忘れて、のめり込んでしまう',
    ],
    helpFoot: 'あまり心が動かない、自分にはピンとこないと感じるなら、「ウズウズしない」寄りを選んでください。正解はありません。',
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
    hiddenNoteTitle: 'かくれDNAとは',
    hiddenNote:
      'いつも前面に出るわけではないけれど、ふとした瞬間にひょっこり顔を出す、あなたらしいウズ。',
    verdictLead: 'あなたのメインDNAは',
    // Stated because the per-type figures are shares of all seven, so two 29%s next to
    // each other invite the reader to wonder what the pair adds up to.
    verdictCombined: (count, percent) => `${count}つ合わせて${percent}%`,
    // Not "3つの" — co-ranked ties mean the cards below are not always three.
    scrollCue: 'あなたのDNAをくわしく見る',
    tiedBadge: '同率',
    tiedMany: (count, rank) => `${count}タイプが同率${rank}位でした。無理にひとつへ決めず、そのまま並べています。`,
    scanTitle: '勝手にOMORO DNAスキャン！',
    figureHeading: 'このDNAを持っていそうな歴史上の人物',
    jobsHeading: 'このDNAが活きる仕事',
    scanNote: '人物も仕事も、適性や科学的な判定ではありません。OMORO DNAだけの、たのしい見立てです。',
    legendTitle: '7タイプの内訳',
    legendHint: 'タップすると、そのDNAの説明がひらきます',
    share: '結果をシェアする',
    shareText: (name) => `私のメインDNAは「${name}」でした。#OMORODNA`,
    copyLink: 'リンクをコピー',
    copied: 'コピーしました',
    retake: 'もういちど診断する',
    retakeConfirm: '回答をすべて消して、はじめからやり直しますか？',
  },

  share: {
    close: '閉じる',
    snsHeading: 'SNSでシェア',
    saveHeading: '結果を保存する',
    // The card is 縦長 because that is what reads in a feed or a story; the poster is
    // the whole page, which is for keeping rather than posting.
    shareImage: '画像でシェア',
    shareImageHint: 'SNS向けの縦長カードを共有します',
    x: 'X',
    line: 'LINE',
    facebook: 'Facebook',
    savePng: 'フルページ画像（PNG）',
    savePdf: 'フルページPDF',
    saveHint: '結果ページ全体を、1枚に書き出します。',
    preparingImage: '画像を作成中…',
    preparingPdf: 'PDFを作成中…',
    savedImage: '画像を保存しました',
    savedPdf: 'PDFを保存しました',
    failed: '書き出しに失敗しました。もういちどお試しください。',
  },

  errors: {
    badLink: 'この結果リンクは読み取れませんでした。もういちど診断してみてください。',
    toStart: '最初の画面へ',
  },
};
