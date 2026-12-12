// Tiny DOM helpers: build elements without a framework, and keep the screens
// readable instead of a thicket of createElement calls.

export function el(tag, attrs = {}, ...children) {
  const node = document.createElement(tag);
  for (const [key, value] of Object.entries(attrs ?? {})) {
    if (value === undefined || value === null || value === false) continue;
    if (key === 'class') node.className = value;
    else if (key === 'text') node.textContent = value;
    else if (key === 'html') node.innerHTML = value;
    else if (key === 'style' && typeof value === 'object') Object.assign(node.style, value);
    else if (key === 'dataset') Object.assign(node.dataset, value);
    else if (key.startsWith('on') && typeof value === 'function') node.addEventListener(key.slice(2).toLowerCase(), value);
    else node.setAttribute(key, String(value));
  }
  for (const child of children.flat()) {
    if (child === null || child === undefined || child === false) continue;
    node.append(child instanceof Node ? child : document.createTextNode(String(child)));
  }
  return node;
}

export function clear(node) {
  while (node.firstChild) node.removeChild(node.firstChild);
}

export function mount(root, node) {
  clear(root);
  root.append(node);
  return node;
}

export function qs(selector, root = document) {
  return root.querySelector(selector);
}

export function wait(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export function pct(value, max) {
  if (!max) return 0;
  return Math.max(0, Math.min(1, value / max));
}

/** Wrap rules words in a span so a card reads at a glance. */
export function keywordize(text) {
  const words = ['Resonate', 'Crescendo', 'Exhaust', 'Block', 'Dissonance', 'Resonance', 'Vulnerable', 'Weak', 'Frail', 'Strength', 'Dexterity', 'Thorns', 'Regen', 'Inspiration'];
  let out = String(text);
  for (const word of words) {
    out = out.replace(new RegExp(`\\b${word}\\b`, 'g'), `<span class="kw">${word}</span>`);
  }
  return out;
}
