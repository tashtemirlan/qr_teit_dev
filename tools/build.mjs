// Собирает ru/index.html и en/index.html из tools/template.html и текстов i18n.js.
// Запуск из любой папки: node tools/build.mjs
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import vm from 'node:vm';

const root = new URL('../', import.meta.url);
const read = p => readFileSync(new URL(p, root), 'utf8');

const ctx = { window: {} };
vm.runInNewContext(read('i18n.js'), ctx);
const I18N = ctx.window.I18N;
const template = read('tools/template.html');
const esc = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

for (const lang of ['ru', 'en']) {
  const t = k => {
    const v = I18N[lang][k];
    if (v === undefined) throw new Error(`i18n.js: нет ключа "${k}" для "${lang}"`);
    return esc(v);
  };
  const html = template
    .replace('<!doctype html>', '<!doctype html>\n<!-- Собрано tools/build.mjs из tools/template.html — руками не править -->')
    .replace(/\{\{lang\}\}/g, lang)
    .replace(/\{\{t:([\w.]+)\}\}/g, (_, k) => t(k))
    .replace(/(<[^>]*\sdata-i18n="([^"]+)"[^>]*>)(?=<\/)/g, (_, tag, k) => tag + t(k))
    .replace(/data-i18n-ph="([^"]+)"/g, (m, k) => `${m} placeholder="${t(k)}"`)
    .replace(`data-v="${lang}">`, `data-v="${lang}" class="on">`)
    // начальное состояние как в app.js (тип «ссылка», режим «стиль»), чтобы лишние блоки не мелькали до запуска скрипта
    .replace(/data-type="(?!text")[^"]*"/g, '$& hidden')
    .replace(/data-show="(?![^"]*\bstyle\b)[^"]*"/g, '$& hidden')
    .replace(/data-cond="(?:gradient|eyeCustom|logo|frame)"/g, '$& hidden');
  if (html.includes('{{')) throw new Error('В шаблоне осталась незаполненная метка');
  mkdirSync(new URL(`${lang}/`, root), { recursive: true });
  writeFileSync(new URL(`${lang}/index.html`, root), html);
  console.log(`${lang}/index.html`);
}
