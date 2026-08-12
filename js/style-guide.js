import { TYPES, TYPE_BY_ID } from './data/types.js';
import { spiralMark, brainHero, scanScene, waveDivider } from './illo/scenes.js';
import { EMBLEMS, RANK_BADGES, scatter } from './illo/marks.js';
import { SLOTS, HEAD_IMAGE, blushPath } from './illo/head.js';
import { el, path, group, svgRoot, strokeAttrs } from './lib/svg.js';
import { theme } from './lib/theme.js';
import { circlePath } from './lib/geom.js';

const root = document.getElementById('sg');

const h = (tag, attrs = {}, children = []) => {
  const node = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (v === null || v === undefined) continue;
    if (k === 'class') node.className = v;
    else if (k === 'html') node.innerHTML = v;
    else node.setAttribute(k, v);
  }
  for (const c of [].concat(children)) {
    if (c) node.appendChild(typeof c === 'string' ? document.createTextNode(c) : c);
  }
  return node;
};

function section(title, note, body) {
  return h('section', { class: 'sg-section' }, [
    h('h2', {}, title),
    note ? h('p', { class: 'sg-note', html: note }) : null,
    ...[].concat(body),
  ]);
}

const srgb = (c) => (c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4));

function luminance(hex) {
  const n = parseInt(hex.slice(1), 16);
  const [r, g, b] = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((v) => srgb(v / 255));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contrast(a, b) {
  const [l1, l2] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (l1 + 0.05) / (l2 + 0.05);
}

/* 1 — palette */
root.appendChild(
  section(
    '1. 7色ルール とコントラスト',
    '仕様の7色のうち6色は Okabe–Ito のカラーユニバーサル配色そのものです（グレーのみ独自）。' +
      'ただしクリーム地の上では、そのままの色で本文コントラスト4.5:1を満たすのは Visionary だけ。' +
      '文字・細線用に <code>ink</code> を別途定義しています。',
    h('div', { class: 'sg-grid' },
      TYPES.flatMap((t) => {
        const rawRatio = contrast(t.color, theme.paper);
        const inkRatio = contrast(t.ink, theme.paper);
        return [
          h('div', { class: 'sg-swatch' }, [
            h('span', { class: 'sg-chip', style: `background:${t.color}` }),
            h('div', {}, [
              h('strong', {}, `${t.nameJa}`),
              h('code', {}, t.color.toUpperCase()),
            ]),
            h('span', { class: `sg-ratio ${rawRatio >= 4.5 ? 'pass' : 'fail'}` }, `${rawRatio.toFixed(1)}:1`),
          ]),
          h('div', { class: 'sg-swatch' }, [
            h('span', { class: 'sg-chip', style: `background:${t.ink}` }),
            h('div', {}, [
              h('strong', {}, `${t.nameJa} ink`),
              h('code', {}, t.ink.toUpperCase()),
            ]),
            h('span', { class: `sg-ratio ${inkRatio >= 4.5 ? 'pass' : 'fail'}` }, `${inkRatio.toFixed(1)}:1`),
          ]),
        ];
      })
    )
  )
);

/* 2 — the seven spirals */
const spiralCards = (grey) =>
  h('div', { class: `sg-grid ${grey ? 'sg-grey' : ''}` },
    TYPES.map((t) =>
      h('figure', { class: 'sg-card' }, [
        spiralMark(t.id, { size: 150, title: `${t.nameJa}のウズ` }),
        h('figcaption', {}, [
          h('span', { class: 'sg-name' }, t.nameJa),
          h('span', { class: 'sg-en' }, t.nameEn),
        ]),
      ])
    )
  );

root.appendChild(
  section(
    '2. 七つのウズ',
    '色だけでなく「描かれ方」でも区別できるように、7タイプそれぞれに性格を持たせています。' +
      'かなえる＝外へ大きく開く／そだてる＝太く均一でやわらかい／うごかす＝彗星のように尾を引く／' +
      'つなぐ＝二本の腕が絡む／整理する＝細く等間隔で几帳面／みつける＝点の軌跡になって散る／えがく＝筆圧が呼吸する。',
    spiralCards(false)
  )
);

root.appendChild(
  section(
    '3. グレースケール確認',
    '同じ7つを彩度ゼロで。色を失っても形で判別できることが、A35「色だけで識別させない」の担保です。',
    spiralCards(true)
  )
);

/* 4 — the yellow problem */
function yellowSample(mode) {
  const t = TYPE_BY_ID.connector;
  const wrap = h('figure', { class: 'sg-card' });
  const mark = spiralMark('connector', { size: 150 });
  if (mode === 'raw') {
    mark.querySelectorAll('path').forEach((p) => {
      p.setAttribute('fill', t.color);
      p.setAttribute('stroke', 'none');
    });
  } else if (mode === 'darkened') {
    mark.querySelectorAll('path').forEach((p) => {
      p.setAttribute('fill', t.edge);
      p.setAttribute('stroke', 'none');
    });
  }
  wrap.appendChild(mark);
  wrap.appendChild(h('figcaption', {}, [
    h('span', { class: 'sg-name' }, mode === 'raw' ? '素の #F0E442' : mode === 'darkened' ? '暗く塗る' : '縁取り（採用）'),
    document.createTextNode(
      mode === 'raw' ? 'クリーム地に対して1.2:1。形が消える。'
        : mode === 'darkened' ? 'コントラストは出るが、もう黄色に見えない。'
        : 'ブランドの黄色を保ったまま輪郭が立つ。'),
  ]));
  return wrap;
}

root.appendChild(
  section(
    '4. イエロー問題',
    'つなぐ人の <code>#F0E442</code> はクリーム地とのコントラストが 1.2:1 しかなく、そのままではウズの形が消えます。' +
      '仕様A40は文字色にしか触れていませんが、図形にも同じ問題が出ます。3案を比較し、' +
      '<strong>ブランド色のまま <code>#9C8700</code> で縁取る</strong>案を採用しました。',
    h('div', { class: 'sg-grid' }, [yellowSample('raw'), yellowSample('darkened'), yellowSample('edge')])
  )
);

/* 5 — head construction */
function headConstruction() {
  return svgRoot({ viewBox: `0 0 ${HEAD_IMAGE.width} ${HEAD_IMAGE.height}`, className: 'sg-construction' }, [
    path(blushPath(), { fill: theme.blush, opacity: 0.6 }),
    el('image', { href: HEAD_IMAGE.src, x: 0, y: 0, width: HEAD_IMAGE.width, height: HEAD_IMAGE.height }),
    group({}, SLOTS.flatMap((slot, i) => [
      path(circlePath(slot.x, slot.y, slot.cap), {
        fill: 'none',
        stroke: TYPE_BY_ID.creator.ink,
        'stroke-width': 1.4,
        'stroke-dasharray': '4 5',
        opacity: 0.85,
      }),
      el('text', {
        x: slot.x, y: slot.y + 10, 'text-anchor': 'middle',
        'font-size': 30, 'font-weight': 800, fill: TYPE_BY_ID.creator.ink,
      }, [document.createTextNode(String(i + 1))]),
    ])),
  ]);
}

root.appendChild(
  section(
    '5. 頭部の構造',
    '頭部はラフのPNGからウズだけを取り除いた原画そのもの。番号付きの円が7つのウズのスロットです。' +
      'A34「上位DNAほど大きく、中心寄りに配置」に従い、1位が最も大きく中心寄りになるよう手で位置を決めています。',
    h('div', { class: 'sg-stage' }, [
      headConstruction(),
      h('div', { class: 'sg-legend' }, [
        h('span', {}, [h('i', { style: `background:${TYPE_BY_ID.creator.ink}` }), 'スロット上限半径']),
      ]),
    ])
  )
);

/* 6 — hero at several distributions */
const DISTRIBUTIONS = [
  { label: 'はっきり出た回答', note: '24/19/19/14/10/9/5 — 素点10/8/8/6/4/4/2', values: [24, 19, 19, 14, 10, 9, 5],
    order: ['visionary', 'supporter', 'challenger', 'connector', 'analyzer', 'explorer', 'creator'] },
  { label: '上位が競った回答', note: '21/21/17/13/13/10/5 — 素点10/10/8/6/6/5/2', values: [21, 21, 17, 13, 13, 10, 5],
    order: ['creator', 'explorer', 'analyzer', 'connector', 'challenger', 'supporter', 'visionary'] },
  { label: 'ほぼ横並び', note: '15/15/14/14/14/14/14 — すべて「どちらともいえない」', values: [15, 15, 14, 14, 14, 14, 14],
    order: ['supporter', 'analyzer', 'visionary', 'creator', 'challenger', 'explorer', 'connector'] },
];

root.appendChild(
  section(
    '6. あなたのウズウズ脳',
    '同じ配置ロジックを3つの回答傾向で。頭部はラフの原画、ウズだけが結果に応じて差し替わります。' +
      '割合は仕様どおり（得点÷総得点）。1セッションは各DNA2問ずつなのでタイプ別得点は2〜10点になり、' +
      '35問版にあった「下駄」が14点まで下がって割合が散りやすくなります。' +
      'それでも3枚目のように全員が「どちらともいえない」だと横並びになるため、' +
      'ウズの大きさはA19「ウズの面積は厳密な比率表示を必須としない」を根拠に伸張スケールで描いています。',
    h('div', { class: 'sg-grid wide' },
      DISTRIBUTIONS.map((dist) =>
        h('figure', { class: 'sg-stage' }, [
          brainHero(dist.order.map((typeId, i) => ({ typeId, percent: dist.values[i] }))),
          h('figcaption', {}, [
            h('span', { class: 'sg-name' }, dist.label),
            h('span', { class: 'sg-en' }, dist.note),
          ]),
        ])
      )
    )
  )
);

/* 7 — scan scene */
root.appendChild(
  section(
    '7. スキャン演出',
    '結果表示前の約2.5秒。走査線が上下し、7色のウズが順に灯ります。' +
      '<code>prefers-reduced-motion</code> では走査線を中央に固定し、すべてのウズを点灯させた静止画になります（B61）。',
    h('div', { style: 'max-width:420px' }, [h('div', { class: 'sg-stage' }, scanScene({}))])
  )
);

/* 8 — emblems and badges */
function emblemSvg(shapes, color, size = 44) {
  return svgRoot({ viewBox: '0 0 24 24', width: size, height: size }, shapes.map((s) =>
    path(s.d, s.stroke
      ? { fill: 'none', stroke: color, 'stroke-width': 1.7, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }
      : { fill: color })
  ));
}

root.appendChild(
  section(
    '8. エンブレムとランクバッジ',
    'タイプ定義シートの絵文字（🌏❤️🚀🤝🧩🔍🎨）を、同じ線の太さ・同じ丸みで引き直したもの。' +
      '右の3つは結果カードの区分バッジ（メイン＝王冠、サブ＝双葉、かくれ＝きらめき）です。',
    [
      h('div', { class: 'sg-grid' },
        TYPES.map((t) =>
          h('div', { class: 'emblem-tile' }, [emblemSvg(EMBLEMS[t.id], t.ink), t.nameJa])
        )
      ),
      h('div', { class: 'sg-grid', style: 'margin-top:18px' },
        [['main', 'メインDNA', 'visionary'], ['sub', 'サブDNA', 'supporter'], ['hidden', 'かくれDNA', 'creator']]
          .map(([key, label, tone]) =>
            h('div', { class: 'emblem-tile' }, [emblemSvg(RANK_BADGES[key], TYPE_BY_ID[tone].ink), label])
          )
      ),
    ]
  )
);

/* 9 — decor */
function decorSheet() {
  const marks = scatter({ width: 760, height: 190, count: 54, seed: 42, minSize: 4, maxSize: 13 });
  return svgRoot({ viewBox: '0 0 760 190' }, marks.map((m) => {
    const t = TYPE_BY_ID[m.color];
    const color = m.color === 'connector' ? t.edge : t.color;
    return path(m.d, m.stroke
      ? { ...strokeAttrs(color, m.weight), opacity: 0.8 }
      : { fill: color, opacity: 0.85 });
  }));
}

root.appendChild(
  section(
    '9. 紙面の余白を埋めるもの',
    'きらめき・点・弧・線・三角の5種を、決定論的な乱数で散らします。' +
      '同じシード値なら常に同じ配置になるので、画面と共有画像がずれません。',
    [
      h('div', { class: 'sg-stage' }, decorSheet()),
      h('div', { class: 'sg-stage', style: 'margin-top:18px' }, waveDivider(760)),
    ]
  )
);
