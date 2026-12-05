# Поиск по PDF-книгам

Инструмент для сверки формулировок и номеров страниц: Node.js + `pdfjs-dist`.

## Установка

Зависимости уже установлены; при переустановке:

```
pnpm --dir tools/pdf install
```

## Использование

Поиск фразы (регистр не важен):

```
node tools/pdf/search.mjs "Books/Zorich MatAnaliz 1.pdf" "Архимеда"
```

Для частых слов ограничивай число результатов и диапазон PDF-страниц. По умолчанию показываются первые 20 страниц с совпадениями; `--limit all` отключает ограничение. Диапазон задаётся включительно:

```
node tools/pdf/search.mjs "Books/Shibinskiy_-_Primery_i_kontrprimery_v_kurse_matematicheskogo_analiza.pdf" "последовательность" --pages 4-8 --limit 8
node tools/pdf/search.mjs "Books/Shibinskiy_-_Primery_i_kontrprimery_v_kurse_matematicheskogo_analiza.pdf" --page 544
```

В этой книге PDF-страница 544 содержит указатель избранных примеров и контрпримеров (печатная с. 533). Указатель обычно быстрее, чем поиск по частому общему слову.

Показать текст страницы целиком (нумерация PDF-страниц):

```
node tools/pdf/search.mjs "Books/Zorich MatAnaliz 1.pdf" --page 80
```

Метаданные и оглавление:

```
node tools/pdf/search.mjs "Books/Zorich MatAnaliz 1.pdf" --meta
node tools/pdf/search.mjs "Books/Zorich MatAnaliz 1.pdf" --outline
```

Отрендерить страницу в PNG — для сканов без текстового слоя:

```
node tools/pdf/render.mjs "Books/Курс дифференц. и интегр. исчисления. Т.1._Фихтенгольц_2003, 680с.pdf" 50 page.png 1.0
```

PNG здесь — временный файл для просмотра, а не чертёж проекта.

## Предпросмотр SVG

```
node tools/pdf/svg-preview.mjs "Diagrams/принцип-архимеда-шаги-и-клетка.svg" preview.png 1600
```

PNG — временный, для проверки вёрстки; в `Diagrams/` он не сохраняется.

## DJVU

Книги в DJVU конвертируются через DjVuLibre (`C:\Program Files (x86)\DjVuLibre\ddjvu.exe`):

```
ddjvu -format=pdf -page=50 kudr.djvu out.pdf
```

DjVuLibre не понимает кириллические имена файлов: сначала скопируйте книгу во временный путь с латинским именем, конвертируйте, затем откройте полученный PDF обычными командами.

В книгах Зорича нумерация PDF-страниц совпадает с печатной — проверено на с. 79–81.
Предупреждения pdf.js про шрифты и canvas не мешают извлечению текста.
