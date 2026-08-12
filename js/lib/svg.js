const NS = 'http://www.w3.org/2000/svg';

export function el(tag, attrs = {}, children = []) {
  const node = document.createElementNS(NS, tag);
  for (const [key, value] of Object.entries(attrs)) {
    if (value === null || value === undefined || value === false) continue;
    node.setAttribute(key, String(value));
  }
  for (const child of [].concat(children)) {
    if (child) node.appendChild(child);
  }
  return node;
}

export const path = (d, attrs = {}) => el('path', { d, ...attrs });

export const group = (attrs, children) => el('g', attrs, children);

export function svgRoot({ viewBox, className, title, ...rest }, children) {
  const node = el('svg', {
    xmlns: NS,
    viewBox,
    class: className,
    role: title ? 'img' : 'presentation',
    'aria-hidden': title ? null : 'true',
    ...rest,
  }, children);
  if (title) node.insertBefore(el('title', {}, [document.createTextNode(title)]), node.firstChild);
  return node;
}

export const strokeAttrs = (color, width) => ({
  fill: 'none',
  stroke: color,
  'stroke-width': width,
  'stroke-linecap': 'round',
  'stroke-linejoin': 'round',
});
