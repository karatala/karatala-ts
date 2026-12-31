import { afterAll, expect, test } from "bun:test";
import { plugin } from "bun";
import { compile } from "svelte/compiler";
import { Window } from "happy-dom";

const window = new Window();
const names = ["window", "document", "navigator", "HTMLElement", "HTMLInputElement", "Element", "Node", "Text", "Comment", "Event", "PointerEvent", "MouseEvent", "KeyboardEvent", "FocusEvent", "ResizeObserver", "requestAnimationFrame", "cancelAnimationFrame", "getComputedStyle"] as const;
const previous = new Map(names.map(name => [name, Object.getOwnPropertyDescriptor(globalThis, name)]));
for (const name of names) Object.defineProperty(globalThis, name, { configurable: true, writable: true, value: Reflect.get(window, name) });
plugin({ name: "number-stepper", setup(build) {
  build.onLoad({ filter: /\.svelte$/ }, async ({ path }) => ({ contents: compile(await Bun.file(path).text(), { filename: path, generate: "client" }).js.code, loader: "js" }));
  build.onLoad({ filter: /\.css$/ }, () => ({ contents: "export default {};", loader: "js" }));
} });
const { mount, unmount, flushSync } = await import("svelte");
const Fixture = (await import("./number-stepper-fixture.svelte")).default;
afterAll(async () => {
  plugin.clearAll(); await window.happyDOM.abort();
  for (const [name, descriptor] of previous) { if (descriptor) Object.defineProperty(globalThis, name, descriptor); else Reflect.deleteProperty(globalThis, name); }
});

function controls(reported: number[]) {
  const input = window.document.querySelector("input")!;
  const send = (event: InstanceType<typeof window.Event>) => { input.dispatchEvent(event); flushSync(); };
  return {
    input, reported,
    type(text: string) { input.value = text; send(new window.Event("input", { bubbles: true })); },
    // The browser sends change when the pointer or Tab leaves an edited field, before the click of the next button.
    leave() { send(new window.Event("change", { bubbles: true })); },
    key(key: string) { send(new window.KeyboardEvent("keydown", { key, bubbles: true, cancelable: true })); },
    press(name: string) { [...window.document.querySelectorAll("button")].find(button => button.getAttribute("aria-label")!.startsWith(name))!.click(); flushSync(); },
    // Longer than the delay that joins repeated steps.
    settle: async () => { await Bun.sleep(200); flushSync(); },
  };
}

async function withField(props: Record<string, unknown>, run: (field: ReturnType<typeof controls>) => Promise<void>) {
  window.document.body.innerHTML = "";
  const reported: number[] = [];
  const component = mount(Fixture, { target: window.document.body as never, props: { ...props, report: (value: number) => { reported.push(value); } } });
  flushSync();
  try { await run(controls(reported)); }
  finally { await unmount(component); }
}

test("a typed number is ready at once when the field is left, and is reported once", () => withField({}, async field => {
  field.type("8"); field.leave();
  expect(field.reported).toEqual([8]);
  expect(window.document.querySelector("output")!.textContent).toBe("8");
  await field.settle();
  expect(field.reported).toEqual([8]);
  expect(field.input.value).toBe("8");
}));

test("Enter accepts the number once, also when the application keeps its value or shows a placeholder", async () => {
  for (const { props, shown } of [{ props: {}, shown: "8" }, { props: { accept: false }, shown: "8" }, { props: { placeholder: "Mixed", accept: false }, shown: "" }]) await withField(props, async field => {
    field.type("8"); field.key("Enter"); field.leave();
    expect(field.reported).toEqual([8]);
    await field.settle();
    expect(field.reported).toEqual([8]);
    expect(field.input.value).toBe(shown);
  });
});

test("a number that the application normalizes back shows the kept value", () => withField({ normalize: (_value: number, previous: number) => previous }, async field => {
  field.type("8"); field.leave(); await field.settle();
  expect(field.reported).toEqual([]);
  expect(field.input.value).toBe("4");
}));

test("Escape returns the previous number and reports nothing", () => withField({}, async field => {
  field.type("8"); field.key("Escape");
  expect(field.input.value).toBe("4");
  field.leave(); await field.settle();
  expect(field.reported).toEqual([]);
}));

test("an empty field keeps the value and a number outside the limits takes the nearest limit", () => withField({}, async field => {
  field.type(""); field.leave(); await field.settle();
  expect(field.reported).toEqual([]);
  expect(field.input.value).toBe("4");
  field.type("99"); field.leave();
  expect(field.reported).toEqual([20]);
  field.type("50"); field.leave(); await field.settle();
  expect(field.reported).toEqual([20]);
  expect(field.input.value).toBe("20");
}));

test("fast arrow keys and step buttons still join into one change and stop at the limits", () => withField({}, async field => {
  field.key("ArrowRight"); field.key("ArrowRight"); field.press("Increase");
  expect(field.reported).toEqual([]);
  await field.settle();
  expect(field.reported).toEqual([7]);
  field.key("ArrowUp"); field.key("ArrowUp"); field.key("Enter");
  expect(field.reported).toEqual([7, 20]);
  await field.settle();
  expect(field.reported).toEqual([7, 20]);
}));

test("a form field with its own input handler works as before", async () => {
  const typed: number[] = [];
  await withField({ oninput: (value: number) => { typed.push(value); } }, async field => {
    field.type("8"); field.leave(); await field.settle();
    expect(typed).toEqual([8]);
    expect(field.reported).toEqual([]);
  });
});
