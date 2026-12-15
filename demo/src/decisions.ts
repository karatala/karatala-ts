import catalog from "./catalog.json";

export type CatalogItem = typeof catalog[number];
export interface DecisionOption { value: string; label: string }
export interface Decision { choice?: string; note?: string; updated?: string }
export type DecisionMap = Record<string, Decision>;
export interface Frame { title: string; src: string; height: number }
export interface Question { id: string; group: string; title: string; detail: string; options: DecisionOption[]; frames: Frame[] }

const familyLabels: Record<string, string> = { buttons: "Кнопки", colors: "Цвет", checks: "Флажки и переключатели", numbers: "Числа и слайдеры", selection: "Выбор и списки", windows: "Окна и всплывающие панели", menus: "Меню", help: "Справка и горячие клавиши", tables: "Таблицы и строки", icons: "Иконки", layout: "Поля и раскладка", startup: "Запуск и восстановление" };
const variantLabels: Record<string, string> = { rachana: "Rachana", komandir: "KoMandir", bootstrap: "DOM без Svelte" };
const aliases: Record<string, string> = { UiCheckboxButton: "CheckButton", UiSelect: "Dropdown", UiModalDialog: "WindowDialog", UiHelp: "HelpButton", UiHotkeyEditor: "ShortcutEditor", UiHotkeyHint: "ShortcutHint" };

const pairOptions: DecisionOption[] = [
  { value: "rachana", label: "Взять Rachana" },
  { value: "komandir", label: "Взять KoMandir" },
  { value: "merge", label: "Объединить (в заметке: что откуда)" },
  { value: "both", label: "Оставить оба как варианты" },
];
const singleOptions: DecisionOption[] = [
  { value: "shared", label: "Общий компонент для всех приложений" },
  { value: "edit", label: "Общий, но доработать (в заметке: что)" },
  { value: "local", label: "Оставить только в своём приложении" },
  { value: "drop", label: "Не нужен" },
];
const styleOptions: DecisionOption[] = [
  { value: "accept", label: "Принять везде" },
  { value: "edit", label: "Доработать (в заметке: что)" },
  { value: "variant", label: "Допустить как вариант темы" },
  { value: "reject", label: "Отклонить" },
];

export const frameHeight = (item: CatalogItem) => item.family === "colors" ? 620 : item.family === "startup" || item.family === "windows" || item.name === "IconPicker" ? 540 : item.family === "selection" || item.family === "menus" || item.family === "help" ? 350 : 220;
const previewUrl = (item: CatalogItem) => item.variant === "bootstrap" ? "/startup-preview.html?state=error" : `/preview/${item.id}`;
const itemFrame = (item: CatalogItem): Frame => ({ title: `${variantLabels[item.variant]} · ${item.name}`, src: previewUrl(item), height: frameHeight(item) });
const themeFrame = (variant: "rachana" | "komandir", palette: string, title: string): Frame => ({ title, src: `/theme-preview/${variant}?palette=${palette}&compact=1`, height: 760 });
const component = (name: string) => {
  const variant = name.startsWith("Ui") ? "rachana" : "komandir";
  const publicName = name.startsWith("Ui") ? name : `Ui${name}`;
  return catalog.find(item => item.name === publicName && item.variant === variant)!;
};

function componentQuestions(): Question[] {
  const groups = new Map<string, CatalogItem[]>();
  for (const item of catalog) {
    const key = `${item.family}/${aliases[item.name] ?? item.name.replace(/^Ui/, "")}`;
    groups.set(key, [...(groups.get(key) ?? []), item]);
  }
  return [...groups.entries()].map(([key, items]) => {
    const paired = items.length > 1;
    const names = items.map(item => `${variantLabels[item.variant]}: ${item.name}`).join(" · ");
    return { id: `component/${key}`, group: `Компоненты · ${familyLabels[items[0].family]}`, title: key.split("/")[1].replace("Shortcut", "Hotkey"), detail: paired ? `Два варианта одного элемента. ${names}. Выберите один, объединение или оба как отдельные варианты.` : `Есть только один вариант. ${names}. Решите, нужен ли он как общий.`, options: paired ? pairOptions : singleOptions, frames: items.map(itemFrame) };
  });
}

const behaviorQuestions: Question[] = [
  { id: "behavior/C03-focus", group: "Поведение", title: "C03 · Фокус после выбора мышью в выпадающем списке", detail: "KoMandir возвращает фокус на кнопку списка. Rachana снимает фокус, чтобы снова работали клавиши редактора (пробел, стрелки).", options: [{ value: "komandir", label: "Возвращать на кнопку (KoMandir)" }, { value: "rachana", label: "Снимать фокус (Rachana)" }, { value: "caller", label: "Решает приложение, по умолчанию снимать фокус" }], frames: [itemFrame(component("Dropdown")), itemFrame(component("UiSelect"))] },
  { id: "behavior/C03-typeahead", group: "Поведение", title: "C03 · Переход по первой букве в списке", detail: "В KoMandir набор букв в открытом списке переходит к пункту (700 мс). В Rachana этого нет.", options: [{ value: "yes", label: "Да, во всех списках" }, { value: "no", label: "Нет" }], frames: [] },
  { id: "behavior/C03-repeat", group: "Поведение", title: "C03 · Повторный выбор того же значения", detail: "Если выбрать уже выбранный пункт, вызывать ли обработчик изменения.", options: [{ value: "no", label: "Не вызывать" }, { value: "yes", label: "Вызывать" }], frames: [] },
  { id: "behavior/menu-width", group: "Поведение", title: "Ширина выпадающего меню", detail: "Меню у узкой кнопки: колонка 140 px (Rachana) или по ширине текста без ограничения (KoMandir). Предложение: читаемая ограниченная ширина, длинный текст переносится, меню не выходит за экран.", options: [{ value: "bounded", label: "Ограниченная ширина с переносом" }, { value: "trigger", label: "По ширине кнопки" }, { value: "content", label: "По содержимому без ограничения" }], frames: [] },
  { id: "behavior/C04-escape", group: "Поведение", title: "C04 · Escape в немодальном окне", detail: "Rachana закрывает окно по Escape из любого места. Предложение: Escape закрывает только то окно или список, в котором сейчас фокус. Escape в поле другого окна его не закрывает.", options: [{ value: "focused", label: "Только окно в фокусе" }, { value: "global", label: "Всегда закрывать (как в Rachana)" }], frames: [itemFrame(component("WindowDialog")), itemFrame(component("UiModalDialog"))] },
  { id: "behavior/C04-height", group: "Поведение", title: "C04 · Высота коротких окон-форм", detail: "Предложение: окно по высоте содержимого, кнопки внизу вне прокрутки. Редакторы и списки растягиваются явно.", options: [{ value: "content", label: "По содержимому, кнопки внизу" }, { value: "fixed", label: "Фиксированная высота" }], frames: [] },
  { id: "behavior/C05-table", group: "Поведение", title: "C05 · Общая таблица", detail: "KoMandir: компоненты DataTable, TableRow, ColumnHeader (курсор отдельно от выделения, ширина колонок). Rachana: только CSS data-table.", options: [{ value: "komandir", label: "Компоненты KoMandir для всех" }, { value: "rachana", label: "CSS Rachana" }, { value: "both", label: "Компоненты KoMandir, CSS Rachana для простых списков" }], frames: [itemFrame(component("DataTable"))] },
  { id: "behavior/C06-shortcut", group: "Поведение", title: "C06 · Запись горячей клавиши", detail: "KoMandir: в подсказке нажать сочетание, назначается сразу при отпускании. Rachana (R47): сочетание попадает в черновик, назначается после подтверждения.", options: [{ value: "komandir", label: "Сразу при отпускании (KoMandir)" }, { value: "rachana", label: "Черновик и подтверждение (Rachana)" }, { value: "both", label: "Подсказка сразу, окно настроек с подтверждением" }], frames: [itemFrame(component("Tooltip")), itemFrame(component("UiTooltip"))] },
  { id: "behavior/C07-color", group: "Поведение", title: "C07 · Выбор цвета", detail: "KoMandir: свой пикер (RGB, HEX, OKLCH, Применить и Отмена). Rachana: системный пикер браузера.", options: [{ value: "komandir", label: "Свой пикер KoMandir везде" }, { value: "native", label: "Системный пикер" }, { value: "both", label: "Свой по умолчанию, системный как вариант" }], frames: [itemFrame(component("ColorPicker")), itemFrame(component("UiColorPicker"))] },
];

const styleQuestions: Question[] = [
  ...[["rachana", "original", "Rachana"], ["rachana", "light", "Rachana Light"], ["rachana", "shravanam", "Shravanam"], ["komandir", "komandir", "KoMandir"], ["komandir", "dark", "KoMandir Dark"], ["komandir", "light", "KoMandir Light"]].map(([variant, palette, label]): Question => ({ id: `style/palette-${variant}-${palette}`, group: "Стили · палитры", title: `Палитра ${label}`, detail: "Цвета и скругления из пробной темы. Можно править прямо на странице /themes, затем вернуться сюда.", options: styleOptions, frames: [themeFrame(variant as "rachana" | "komandir", palette, label)] })),
  { id: "style/focus-line", group: "Стили · правила", title: "Фокус клавиатуры: одна линия снизу", detail: "Кнопки и поля при фокусе с клавиатуры показывают одну линию снизу вместо рамки. Для кнопок с заливкой линия цвета текста на акценте.", options: styleOptions, frames: [themeFrame("komandir", "dark", "KoMandir Dark"), themeFrame("rachana", "original", "Rachana dark")] },
  { id: "style/komandir-dark", group: "Стили · правила", title: "KoMandir тёмная: белый основной текст и залитые активные сегменты", detail: "Пробное правило темы KoMandir Dark.", options: styleOptions, frames: [themeFrame("komandir", "dark", "KoMandir Dark")] },
  { id: "style/hover-glow", group: "Стили · правила", title: "Свечение текста и иконок при наведении мышью", detail: "Только для мыши, в тёмной теме KoMandir. Наведите курсор на кнопки в примере.", options: styleOptions, frames: [themeFrame("komandir", "dark", "KoMandir Dark")] },
  { id: "style/rachana-disabled", group: "Стили · правила", title: "Rachana: тёмные недоступные кнопки и инвертированная галочка", detail: "Недоступная кнопка с заливкой темнее, без дополнительной прозрачности. Цвет галочки в флажке инвертирован.", options: styleOptions, frames: [themeFrame("rachana", "original", "Rachana dark")] },
  { id: "style/radius", group: "Стили · правила", title: "Скругление углов", detail: "Сейчас у каждой палитры свои шесть значений скругления.", options: [{ value: "one", label: "Одни значения для всех приложений" }, { value: "per-app", label: "Свои у каждого приложения" }, { value: "user", label: "Настройка пользователя" }], frames: [] },
];

export const questions: Question[] = [...behaviorQuestions, ...componentQuestions(), ...styleQuestions];
