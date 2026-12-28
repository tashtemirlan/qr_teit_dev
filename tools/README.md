# tools

## Страницы /ru/ и /en/

`ru/index.html` и `en/index.html` собираются из `tools/template.html` и текстов `i18n.js`. Руками их не правьте.
После правки шаблона или текстов запустите из корня проекта и закоммитьте результат:

```sh
node tools/build.mjs
```

## Шрифты

Шрифты в `fonts/` взяты из npm-пакета `@fontsource/inter` (файлы `files/inter-<subset>-<weight>-normal.woff`).
Чтобы обновить:

```sh
npm pack @fontsource/inter && tar xzf fontsource-inter-*.tgz
for s in latin latin-ext cyrillic cyrillic-ext; do for w in 500 800; do
  cp package/files/inter-$s-$w-normal.woff fonts/inter-$s-$w.woff
done; done
```
