// The 49 questions. Ids 1–35 are the 質問一覧 sheet's 質問No. and stay the stable identity
// everywhere — scoring, URL encoding, QA. Ids 36–49 are the two items the latest workbook
// adds in タイプ定義 K/L (質問⑥ウズウズする瞬間5 and 質問⑦オフの日のOMORO DNA); 質問一覧 was
// not extended to cover them, so they continue the numbering rather than renumbering the
// sheet's own 35.
//
// Listed grouped by DNA in the sheet's column order 質問①②③④⑤⑥⑦, so a question's
// position inside its block is its item slot. A session asks three of the seven —
// see drawSession.

import { TYPE_IDS } from './types.js';

export const QUESTIONS = [
  { id: 1, type: 'visionary', reverse: false, text: '『10年後、どうなっていたい？』という話になると、つい熱くなる。気づけば話が少し長め。' },
  { id: 2, type: 'visionary', reverse: false, text: '目の前の地味な作業も、その先で誰かが喜ぶ未来が見えると、急に意味のある一歩に変わる。' },
  { id: 3, type: 'visionary', reverse: true, text: '壮大な未来より、今日の作業だけ分かれば十分。『そもそも何のため？』は、考えなくてもあまり困らない。' },
  { id: 4, type: 'visionary', reverse: false, text: '『できるかどうか』を考える前に、『実現したら、誰がワクワクするだろう』と想像してしまう。' },
  { id: 5, type: 'visionary', reverse: false, text: 'まだ輪郭のない未来を語り、仲間の目がキラッと変わる瞬間に、心の中で小さくガッツポーズする。' },
  { id: 36, type: 'visionary', reverse: false, text: '壮大な未来について熱く語ったあと、「では、今日誰が何をする？」と聞かれると、ほんの少しだけ遠くを見てしまう。' },
  { id: 43, type: 'visionary', reverse: false, text: '大切な人と未来の話をしていると、次の休日の相談だったはずが、いつの間にか「どんな人生にしたい？」まで話が広がっている。' },

  { id: 6, type: 'supporter', reverse: false, text: '後輩や仲間が一皮むけた瞬間に立ち会うと、自分のことのようにうれしい。むしろ、ちょっと泣きそうになる。' },
  { id: 7, type: 'supporter', reverse: false, text: '『ありがとう』のひとことがあると、疲れていたはずなのに、もうひと仕事できそうな気がする。' },
  { id: 8, type: 'supporter', reverse: true, text: '自分の担当さえ終われば、周りが困っていてもあまり気にならない。助けを求められるまで、そっとしておきたい。' },
  { id: 9, type: 'supporter', reverse: false, text: '困っている人に気づくと、自分の作業中でも『大丈夫？』が先に口から出る。' },
  { id: 10, type: 'supporter', reverse: false, text: '誰かが安心して本音を話し始めた瞬間、『ここまで待ってよかった』と静かにうれしくなる。' },
  { id: 37, type: 'supporter', reverse: false, text: '周りに「大丈夫？」と声をかけて回り、自分があまり大丈夫ではないことには、だいたい最後に気づく。' },
  { id: 44, type: 'supporter', reverse: false, text: '大切な人が元気をなくしていると、そっと寄り添うつもりが、気づけば飲み物、おやつ、励ましの言葉までフルコースで用意している。' },

  { id: 11, type: 'challenger', reverse: false, text: '考えるより先に手が動いている。『まず、やってみよう』が、だいたい口ぐせだ。' },
  { id: 12, type: 'challenger', reverse: false, text: '新しいプロジェクトの立ち上げと聞くと、詳しい説明の前に手を挙げたくなる。' },
  { id: 13, type: 'challenger', reverse: true, text: '前例・正解・許可が全部そろうまで、動かないほうが安心だ。最初の一歩は、できれば誰かにお願いしたい。' },
  { id: 14, type: 'challenger', reverse: false, text: 'ピンチになると、なぜか少し燃える。自分でも『今なの？』と思うけれど、燃える。' },
  { id: 15, type: 'challenger', reverse: false, text: '完成度が6割でも、一度世に出して反応を見たほうが、会議を重ねるより前に進めると思う。' },
  { id: 38, type: 'challenger', reverse: false, text: '会議で「誰がやりますか？」と沈黙が流れると、口より先に手が挙がっている。そしてあとから、予定表を見て少し震える。' },
  { id: 45, type: 'challenger', reverse: false, text: '休日に「何する？」となったら、悩み続けるより、とりあえず外へ出る。行き先は、歩きながら決めればいい。' },

  { id: 16, type: 'connector', reverse: false, text: '『この情報と、あの技術を組み合わせたら面白そう』と、頼まれていないのに考えてしまう。' },
  { id: 17, type: 'connector', reverse: false, text: '人の話を聞きながら、『この人の得意と、あの案件がつながりそう』と頭の中で勝手に線を引いている。' },
  { id: 18, type: 'connector', reverse: true, text: '違う部署や専門の話は、混ぜるほどややこしくなると思う。餅は餅屋、島は島のままが平和だ。' },
  { id: 19, type: 'connector', reverse: false, text: 'バラバラだった人・情報・アイデアが一本につながる瞬間が、パズルの最後の一片くらい気持ちいい。' },
  { id: 20, type: 'connector', reverse: false, text: '意見がかみ合わない場で、『つまり、共通しているのはここですよね』と橋をかけたくなる。' },
  { id: 39, type: 'connector', reverse: false, text: '「この人もつないだら面白そう」が増え続け、気づけば少人数の打ち合わせが、ちょっとした交流会になっている。' },
  { id: 46, type: 'connector', reverse: false, text: '自分が企画した集まりから、いつの間にかカップルが誕生していた。「出会いのきっかけは、あなたです」と言われ、頼まれていないのに仲人の実績が増えていく。' },

  { id: 21, type: 'analyzer', reverse: false, text: '複雑な仕様やコードの全体像が一本につながった瞬間、表情には出なくても、内心かなり盛り上がっている。' },
  { id: 22, type: 'analyzer', reverse: false, text: '曖昧なルールやバラバラの情報を見ると、分類して、順番をつけて、筋道を通したくなる。' },
  { id: 23, type: 'analyzer', reverse: true, text: '情報が多少ごちゃごちゃでも、勢いで進めば何とかなると思う。整理やルールづくりは、正直ちょっと後回しにしたい。' },
  { id: 24, type: 'analyzer', reverse: false, text: 'すぐ答えるより、一度持ち帰って静かに考えたほうが、精度の高い答えを出せる。脳内には『ただいま整理中』が表示される。' },
  { id: 25, type: 'analyzer', reverse: false, text: '不具合の原因が『たぶんこれ』ではなく、筋道立てて説明できた瞬間に、事件を解決した名探偵の気分になる。' },
  { id: 40, type: 'analyzer', reverse: false, text: '突然「どう思いますか？」と聞かれると、頭の中に一瞬、「ただいま読み込み中…」のクルクルが現れる。' },
  { id: 47, type: 'analyzer', reverse: false, text: '旅行に出かけるとき、予定表や持ち物リストが整うほど安心する。同行者からは、ときどき「しおりの人」と呼ばれる。' },

  { id: 26, type: 'explorer', reverse: false, text: '知らない言葉に出会うと、調べずにいられない。ひとつ調べたはずが、気づけば検索の迷宮にいる。' },
  { id: 27, type: 'explorer', reverse: false, text: '行ったことのない店・場所・ジャンルには、『何かあるかも』というだけで足を踏み入れたくなる。' },
  { id: 28, type: 'explorer', reverse: true, text: '今ある知識といつもの方法で十分だと思う。知らないことや『なぜ？』は、必要になるまで開けないでおきたい。' },
  { id: 29, type: 'explorer', reverse: false, text: '『それ、まだ誰もやっていないよ』と言われると、不安より先に、ちょっと目が輝く。' },
  { id: 30, type: 'explorer', reverse: false, text: 'みんなが見過ごす小さな違和感や数字の変化を見つけると、『ここ、何かがある』と、インサイトという名の宝を掘り当てたくなる。' },
  { id: 41, type: 'explorer', reverse: false, text: 'ひとつだけ調べるつもりが、気づけばタブが20個。最初に何を調べていたのかは、少し遠い記憶になっている。' },
  { id: 48, type: 'explorer', reverse: false, text: '旅先では、有名スポットより、路地裏の小さな看板や「この先、何があるんだろう」が気になってしまう。' },

  { id: 31, type: 'creator', reverse: false, text: '資料のフォントや色がバラバラだと、話を聞きながら、こっそり直したくなる。' },
  { id: 32, type: 'creator', reverse: false, text: '相手の『いい感じにしたい』という曖昧な想いから、世界観の輪郭が見えた瞬間にワクワクする。' },
  { id: 33, type: 'creator', reverse: true, text: '要件を満たしていれば、見た目や言葉のニュアンスはそれほど気にならない。『動けばOK』で、気持ちよく完成といえる。' },
  { id: 34, type: 'creator', reverse: false, text: '頭の中のイメージが、文章・デザイン・コードなどのカタチになった瞬間、心の中でガッツポーズする。' },
  { id: 35, type: 'creator', reverse: false, text: 'ほんの少しの余白や言葉の違いで、伝わり方がガラッと変わることに気づくと、最後まで磨きたくなる。' },
  { id: 42, type: 'creator', reverse: false, text: '「あと5分だけ整えたい」を何度か繰り返し、時計を見ると、5分の概念が少し自由になっている。' },
  { id: 49, type: 'creator', reverse: false, text: '部屋の模様替えを始めると、家具を動かすだけでは終わらない。照明、香り、音楽まで整えて、ひとつの世界をつくりたくなる。' },
];

const BY_ID = Object.fromEntries(QUESTIONS.map((q) => [q.id, q]));
const BY_TYPE = Object.fromEntries(TYPE_IDS.map((id) => [id, QUESTIONS.filter((q) => q.type === id)]));
const SLOT = Object.fromEntries(QUESTIONS.map((q) => [q.id, BY_TYPE[q.type].indexOf(q)]));

export const questionById = (id) => BY_ID[id];
export const questionsByIds = (ids) => ids.map((id) => BY_ID[id]);

// Item slots, 0–6, in the sheet's column order. Slot 2 is the DNA's single ウズウズしない
// question and slot 6 its オフの日 question; the other five are its ウズウズする questions.
export const REVERSE_ITEM = 2;
export const OFFDAY_ITEM = 6;
export const WORK_ITEMS = [0, 1, 3, 4, 5];

// Position of a question inside its own DNA's block, and the lookup back.
export const itemIndex = (id) => SLOT[id];
export const questionFor = (type, item) => BY_TYPE[type][item];

// Every session asks each DNA one ウズウズする question drawn from its five, plus that
// DNA's オフの日 and ウズウズしない questions, which are fixed. Two positives per type
// rather than one is what keeps the result off a flat ~20%: a single positive gives a
// type only 25 possible scores, so anyone who rates several types alike lands them on an
// identical score and the display splits evenly between them. Averaging two gives 45.
//
// Making the second positive the オフの日 question rather than a second drawn ウズウズする
// one keeps that resolution and asks all seven オフの日 questions every session, instead
// of surfacing a type's one in a third of runs. It also measures each DNA on and off
// duty, which is the point of the pair.
export const WORK_PER_TYPE = 1;
export const POSITIVES_PER_TYPE = WORK_PER_TYPE + 1;
export const ITEMS_PER_TYPE = POSITIVES_PER_TYPE + 1;
export const TOTAL_QUESTIONS = TYPE_IDS.length * ITEMS_PER_TYPE;

// The ウズウズしない question is fixed rather than drawn because drawing it would give
// some types a reverse item and others none, so a type's score would swing on the
// shuffle rather than on the person. Pairing them also makes it earn its keep: agreeing
// with both halves cancels out, which is what acquiescence looks like.
export function drawSession(random = Math.random) {
  const shuffle = (list) => {
    const copy = [...list];
    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(random() * (i + 1));
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
  };

  // Each type's three questions in random internal order, so its ウズウズしない question is
  // equally likely to land in any pass — all seven arriving together is a rhythm people notice.
  const items = Object.fromEntries(TYPE_IDS.map((typeId) => {
    const pool = BY_TYPE[typeId];
    const work = shuffle(WORK_ITEMS).slice(0, WORK_PER_TYPE);
    const slots = shuffle([...work, OFFDAY_ITEM, REVERSE_ITEM]);
    return [typeId, slots.map((slot) => pool[slot].id)];
  }));

  // One pass per item slot, each over its own shuffled type order, so no two adjacent
  // questions share a DNA — including across the seam between passes.
  const order = [];
  for (let pass = 0; pass < ITEMS_PER_TYPE; pass++) {
    const types = shuffle(TYPE_IDS);
    if (types[0] === order[order.length - 1]) [types[0], types[1]] = [types[1], types[0]];
    order.push(...types);
  }
  return order.map((type, i) => items[type][Math.floor(i / TYPE_IDS.length)]);
}
