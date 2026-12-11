# tools

Шрифты в `fonts/` взяты из npm-пакета `@fontsource/inter` (файлы `files/inter-<subset>-<weight>-normal.woff`).
Чтобы обновить:

```sh
npm pack @fontsource/inter && tar xzf fontsource-inter-*.tgz
for s in latin latin-ext cyrillic cyrillic-ext; do for w in 500 800; do
  cp package/files/inter-$s-$w-normal.woff fonts/inter-$s-$w.woff
done; done
```
