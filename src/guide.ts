// The strip above every page: starts the mockup and lists its steps. Plain
// DOM before the app, so it covers nothing and no page of the app changes.
import { mockOn, startMockup, stopMockup } from './session.ts';
import { say } from './texts.ts';

const OPEN = 'retina-mockup-guide';
const CSS = `
#mockup-guide { font: 14px/1.45 Inter, system-ui, sans-serif; color: #1f2630; background: #fff4d6; border-bottom: 2px solid #f0a500; padding: 10px 24px; }
#mockup-guide .in { max-width: 1152px; margin: 0 auto; display: flex; flex-wrap: wrap; align-items: center; gap: 8px 16px; }
#mockup-guide .text { flex: 1 1 320px; }
#mockup-guide b { font-weight: 700; margin-right: 6px; }
#mockup-guide ol { list-style: none; counter-reset: s; flex: 1 1 100%; margin: 4px 0; padding: 0; display: grid; grid-template-columns: repeat(auto-fit, minmax(170px, 1fr)); gap: 8px 16px; }
#mockup-guide li { counter-increment: s; }
#mockup-guide li::before { content: counter(s) '. '; font-weight: 700; }
#mockup-guide .row { display: flex; flex-wrap: wrap; gap: 8px; }
#mockup-guide button { font: inherit; font-weight: 600; cursor: pointer; border-radius: 8px; border: 1px solid #1f2630; background: transparent; color: #1f2630; padding: 6px 12px; }
#mockup-guide button.main { background: #1f2630; color: #fff; }
#mockup-guide button:focus-visible { outline: 3px solid #b26a00; outline-offset: 2px; }
@media (max-width: 600px) { #mockup-guide { padding: 10px 16px; } }
@media print { #mockup-guide { display: none; } }
`;

export function mountGuide() {
  const style = document.createElement('style');
  style.textContent = CSS;
  document.head.append(style);
  const box = document.createElement('aside');
  box.id = 'mockup-guide';
  document.body.prepend(box);

  const el = <K extends keyof HTMLElementTagNameMap>(tag: K, text = '', cls = '') => Object.assign(document.createElement(tag), { textContent: text, className: cls });
  const button = (text: string, run: () => void, cls = '') => {
    const b = el('button', text, cls);
    b.type = 'button';
    b.onclick = run;
    return b;
  };
  // The steps, open once the mockup starts; closed on phones, where they are long.
  let open = innerWidth > 900 && sessionStorage.getItem(OPEN) !== '0';
  function draw() {
    box.setAttribute('aria-label', say('title'));
    const on = mockOn();
    const inner = el('div', '', 'in');
    const text = el('div', '', 'text');
    text.append(el('b', say('title')), say(on ? 'note' : 'intro'));
    const row = el('div', '', 'row');
    if (on) {
      const toggle = button(say(open ? 'hide' : 'show'), () => {
        open = !open;
        sessionStorage.setItem(OPEN, open ? '1' : '0');
        draw();
      });
      toggle.setAttribute('aria-expanded', String(open));
      row.append(toggle);
    }
    row.append(button(say('excel'), () => startMockup('excel'), on ? '' : 'main'), button(say('kobo'), () => startMockup('api'), on ? '' : 'main'));
    if (on) row.append(button(say('exit'), stopMockup));
    inner.append(text, row);
    if (on && open) {
      const list = el('ol');
      list.append(...say(sessionStorage.getItem('retina-mockup-source') === 'api' ? 'koboSteps' : 'excelSteps').split('|').map((x) => el('li', x)));
      inner.append(list);
    }
    box.replaceChildren(inner);
  }
  draw();
  // Follows the app's language.
  new MutationObserver(draw).observe(document.documentElement, { attributes: true, attributeFilter: ['lang'] });
}
