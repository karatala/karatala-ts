# План: общий код karatala-ts для KoMandir, Rachana и Shravanam

Дата: 2026-12-12. Документ на русском по просьбе пользователя. Он объединяет открытые пункты из `SHARED_REPOSITORY_PLAN.md` (Rachana), `SHARED-REPOSITORY-REVIEW.md` и `SHARED-UI-COMPARISON.md` (KoMandir), `UI_TRANSFER_STATUS.md`, `MODULE_TRANSFER_STATUS.md` и `THEME_STATUS.md` (karatala-ts). Подробности остаются в этих файлах; здесь только порядок работ и решения.

## 0. Что сделано в этой итерации ✅

- ✅ Вся общая логика без UI (date-format, dom-input, browser-files, offline-shell, web-updater) объединена в один пакет `@karatala/karatala-ts` с путями импорта вида `@karatala/karatala-ts/date-format`. Сборщик берёт только импортированный код. Новая логика без UI добавляется туда новым модулем, а не новым пакетом. UI-пакеты остаются отдельными.
- ✅ Новый модуль `@karatala/karatala-ts/date-format`: один формат даты и времени с переменными KoMandir (`YYYY MM MMM DD HH hh ii ss A`, приглушённый текст в скобках). По умолчанию `YYYY MMM DD HH:ii(:ss)` со скрытием текущего года: `Jul 16 11:52:02`, для прошлых лет `2025 Jul 16 11:52:02`.
  - KoMandir использует пакет вместо `src/file-date.ts` (старый файл перенесён в `.deleted/`).
  - Rachana: настройка «Формат даты и времени» в Настройки > Интерфейс, все даты (записи MIDI, голос, дубли, недавние файлы, проблемы проекта) идут через `formatDate`.
  - Shravanam: настройка в общих настройках плеера, все даты (журнал, позиции, резервные копии, заметки, фоновая работа) идут через `formatDateTime`.
- ✅ `@karatala/karatala-ts/dom-input` получил `suppressNativeContextMenu`: браузерное меню WebView (Назад, Обновить, Проверить) больше не открывается вне текстовых полей. Подключено во всех окнах Rachana и в Shravanam; в KoMandir такое правило уже было в `src/web/main.ts`.
- ✅ Окна консоли: добавлен `windowsHide` для Everything `es.exe` (KoMandir) и для MIDI-хоста (Rachana). Остальные запуски уже скрывали консоль. Явный запуск терминала остаётся видимым.
- ✅ Иконка из `Rachana.exe` (135 МБ, больше лимита 128 МБ): KoMandir теперь читает только заголовки PE и секцию ресурсов. Проверено на `Rachana.exe` и `explorer.exe`.
- ✅ Окно «Edit toolbar button / program»: длинные пояснения заменены кнопками справки рядом с полями. Пустая иконка была следствием ошибки чтения `Rachana.exe`.
- ✅ Drag-drop из других приложений в KoMandir: WebView2 перехватывал drop, а окно его не получало. Включён `nativeFileDrop` и событие `drag-drop` (нужен `@webviewjs/webview` 0.6.0, как в Rachana и Shravanam).

## 1. Что нужно от пользователя сейчас

- [ ] Разрешить `bun install` в трёх приложениях: KoMandir (`folder-sync`, обновление `@webviewjs/webview` до 0.6.0 и новый пакет `date-format`), Rachana и Shravanam (новый пакет `date-format`, новые экспорты `dom-input`). Без этого проверки типов и запуск не пройдут.
- [ ] Разрешить push ветки `dev` в `karatala/karatala-ts` (коммиты с пакетом `date-format` и этим планом), затем фиксацию новых указателей `vendor/shared` в трёх приложениях. Сейчас указатели изменены только локально и не закоммичены.
- [ ] Проверить вручную в собранных приложениях: перетаскивание файлов из Проводника в KoMandir, правую кнопку в Rachana/Shravanam, отсутствие окон консоли при поиске Everything и при MIDI, иконку `Rachana.exe` на кнопке панели.
- [ ] Решения по UI из `SHARED-UI-COMPARISON.md` (раздел «Proposals pending user decision» и C03-C07): фокус после указателя, Escape в немодальных окнах, высота коротких форм, ширина меню, навигация по первой букве, нативный или свой выбор цвета.
- [ ] Просмотреть `/themes` в демо karatala-ts (`bun run demo`, порт 3212) и выбрать роли цветов, фокус и скругления для приложений (`THEME_STATUS.md`).

## 2. Повторяющийся код, который нужно вынести

Порядок: сначала чистая логика без UI, потом адаптеры ОС, потом UI. Каждый пакет: узкий API, никаких действий при импорте, свои тесты, источник и лицензия в README.

| Приоритет | Что повторяется | Где сейчас | Будущий пакет |
| --- | --- | --- | --- |
| 1 | Запуск дочерних процессов с `windowsHide`, таймаутом, ограничением вывода и завершением дерева процессов | KoMandir `src/windows/*-process.ts`, `src/archive/process.ts`; Rachana `desktop/*.ts`; Shravanam `desktop/downloads.js`, `transcription.js`, `speech.js` | `@karatala/karatala-ts/process` (порт + адаптеры Windows/Unix). Правило: консоль скрыта всегда, кроме явного терминала |
| 1 | Открыть папку, показать файл в Проводнике, открыть ссылку | KoMandir `src/platform/file-shell.ts`, `system-open.ts`; Rachana `desktop/open-folder.ts`; Shravanam `desktop/media-folder.js` | `@karatala/karatala-ts/system-open` |
| 1 | Диалог выбора файла/папки через PowerShell | Rachana `desktop/project-folder-picker.ts`; Shravanam `desktop/system-file-picker.js`; KoMandir `src/windows/file-dialog-process.ts` (без PowerShell) | `@karatala/karatala-ts/file-dialog`, взять вариант KoMandir без PowerShell |
| 2 | Окно WebView: геометрия, сохранение положения, рамка без заголовка, скругление углов Windows 11, drop файлов, закрытие в трей | KoMandir `src/desktop-host.ts`, `src/platform/window-appearance.ts`; Rachana `desktop/main.ts`, `metronome-window.ts`, `sf2-manager-window.ts`; Shravanam `desktop/main.js`, `window-state.js`, `tray.js` | `@karatala/karatala-ts/desktop-window` поверх `@webviewjs/webview` одной версии |
| 2 | Локализация: `translate`, `text(en, ru)`, выбор языка, ru.json | KoMandir `src/web/localization.svelte.ts`; Rachana `src/localization/*`; Shravanam `src/localization.ts` и `text(...)` в каждом компоненте | `@karatala/karatala-ts/localization`: один формат ключей и один загрузчик каталогов. Shravanam перевести с `text(en, ru)` на каталоги |
| 2 | Хранение настроек (localStorage, нативный мост, профиль) | KoMandir `src/profile-storage.ts`; Rachana `src/infrastructure/storage/preference-storage.ts`; Shravanam отдельные `*-preferences.ts` | `@karatala/karatala-ts/preferences`: типизированная настройка с проверкой, значением по умолчанию и подпиской |
| 2 | Формат размеров (КиБ/МиБ), длительностей и чисел | Rachana `VoiceRecorder.svelte`, `SoundfontFolderSettings.svelte`; KoMandir таблицы файлов; Shravanam длительности | модуль `@karatala/karatala-ts/format` рядом с date-format |
| 3 | Контекстные меню: свои меню для элементов и меню редактирования текста | KoMandir `ContextMenu`; Rachana `UiContextMenu`, `CommandPalette` | общий `TextEditMenu` (Вырезать, Копировать, Вставить, Выделить всё) на базе одобренного меню, затем убрать и системное меню текстовых полей |
| 3 | Обновления приложения | `@karatala/karatala-ts/web-updater` уже в Rachana и Shravanam | подключить KoMandir после готовности его сборки и сохранения |
| 3 | Offline shell, выбор файлов в браузере | уже в пакетах | KoMandir не нужен, пока он только desktop |
| 4 | Цвета и темы | `ui-theme` (алиасы), палитры в каждом приложении | общий генератор палитры и схема сохранения после выбора пользователя |
| 4 | UI-компоненты | `ui-rachana` и `ui-komandir` хранят два варианта | объединять по одному компоненту после решений C01-C07; Shravanam уже использует оба пакета |

## 3. Правила UI/UX, стиля и логики (дополнение к `UI_GUIDE.md`)

### Ввод и меню

- Правая кнопка мыши всегда даёт действие приложения или ничего. Браузерное меню WebView недопустимо. Каждое окно вызывает `suppressNativeContextMenu`.
- [ ] У каждого объекта со списком действий (строка таблицы, вкладка, кнопка панели, элемент дерева, дорожка, клип) правая кнопка и долгое нажатие открывают то же меню, что и кнопка «...». Нужна инвентаризация мест без меню в трёх приложениях.
- Клавиша Menu и Shift+F10 открывают то же меню у элемента с фокусом.
- Кнопки и пункты меню не забирают горячие клавиши редактора после нажатия мышью (см. `releasePointerFocus`).

### Процессы и окна

- Никаких окон консоли, PowerShell или cmd, кроме явной команды «Открыть терминал». Любой запуск вспомогательной программы использует `windowsHide: true`.
- Файлы и папки открываются через системную ассоциацию (Проводник, `rundll32 url.dll,FileProtocolHandler`, `open`, `xdg-open`), не через `cmd /c start`.
- Drop файлов из других приложений работает в каждом окне, где есть смысл принимать файлы. Для WebView включать `nativeFileDrop` и обрабатывать пути на стороне хоста.

### Тексты и подсказки

- Длинные пояснения не показываются постоянным текстом в форме. Подпись поля короткая, пояснение в кнопке справки рядом с подписью.
- Временные сообщения не сдвигают интерфейс (общее всплывающее уведомление или зарезервированное место).
- Сообщения об ошибках говорят, что не так, показывают неверное значение, правильный пример и как исправить.

### Даты, числа, язык

- Все даты и время форматируются только через `@karatala/karatala-ts/date-format` с глобальной настройкой приложения. `toLocaleString` для дат запрещён.
- [ ] Размеры и длительности форматируются одной общей функцией (см. раздел 2).
- Каждая строка интерфейса есть в каталоге перевода.

### Стиль

- Плоские карточки без декоративных рамок и теней; разделение отступами и цветом фона.
- Одобренные компоненты переиспользуются; новая функция расширяет компонент маленьким отдельным контролом, а не флагами.

## 4. Порядок работ

1. [ ] Пользователь выполняет раздел 1 (установка, push, ручная проверка).
2. [ ] Инвентаризация правой кнопки: список мест без меню в KoMandir, Rachana, Shravanam, затем добавление меню.
3. [ ] `@karatala/karatala-ts/process` и `@karatala/karatala-ts/system-open`: перенести реализацию KoMandir, подключить Rachana и Shravanam, удалить их копии.
4. [ ] `@karatala/karatala-ts/file-dialog` без PowerShell, заменить диалоги Rachana и Shravanam.
5. [ ] `@karatala/karatala-ts/preferences` и `@karatala/karatala-ts/localization`; перевести Shravanam на каталоги.
6. [ ] `@karatala/karatala-ts/desktop-window`; одна версия `@webviewjs/webview` во всех приложениях.
7. [ ] `TextEditMenu` и полный запрет системного меню.
8. [ ] UI-компоненты и темы по решениям пользователя (C01-C07, `/themes`).
9. [ ] Очистка репозиториев (раздел 5) после подтверждения пользователя.

## 5. Мусор и бинарные файлы (кандидаты, ничего не удалено)

Отслеживаемые Git файлы (нужно решение пользователя):

- [ ] `folder-sync/libraries/win32-x64/komandir-ntfs-reader.exe` (0,5 МБ) собирается командой `bun run build:ntfs-reader`. Решить: хранить готовый файл или собирать.
- [ ] `folder-sync/assets/komandir.svg` (6,4 МБ): исходник иконки слишком большой; проверить, нужен ли он в репозитории или достаточно уменьшенной версии.
- [ ] `native/android/player/src/main/res/raw/shravanam_ytdlp.zip` (2,9 МБ) в Shravanam: проверить, нельзя ли скачивать при сборке.
- Остальные DLL в `folder-sync/libraries` и `sonivox.sf2`, `Bravura.svg` в Rachana нужны во время работы, их оставить.

Неотслеживаемые локальные папки (не в Git, занимают место):

- [ ] KoMandir: `folder-sync/analysis*.sqlite*` в корне приложения (около 5 МБ, старые файлы сентября), `folder-sync/dist` (298 МБ), `folder-sync/data` (289 МБ, проверить, это профиль разработки или нет), `.deleted/*` (около 320 МБ), `folder-sync/vendor/.deleted` (пустая папка, создана по ошибке в этой итерации).
- [ ] Rachana: `tmp/` (около 900 МБ: sound-engines, профили диагностики, smoke-тесты), `release/desktop-win32-x64` (715 МБ, в том числе старый `Rachana-startup-fix.exe`), `.deleted/build-metadata-replacement` (264 МБ).
- [ ] Shravanam: `tmp/` (около 850 МБ: web, android-prepare-*, тесты уведомлений), `android/app` (808 МБ, результат сборки Android).

После подтверждения: отслеживаемые файлы убрать из Git отдельным коммитом, локальные временные папки удалить (по правилам репозиториев сначала перенос в `.deleted/`, затем очистка `.deleted/` с разрешения пользователя).
