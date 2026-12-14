import { afterAll, expect, test } from "bun:test";
import { plugin } from "bun";
import { compile } from "svelte/compiler";
import { render } from "svelte/server";

plugin({ name: "application-icon", setup(build) {
  build.onLoad({ filter: /\.svelte$/ }, async ({ path }) => ({ contents: compile(await Bun.file(path).text(), { filename: path, generate: "server" }).js.code, loader: "js" }));
} });
const Fixture = (await import("./icon-fixture.svelte")).default;
afterAll(() => plugin.clearAll());

test("application icons load above a valid extension theme with a retained fallback", () => {
  const { body } = render(Fixture);
  expect(body).toContain("app-icon application-icon");
  expect(body).toContain("application-placeholder");
  expect(body).toContain('/theme-extension.png');
  expect(body).toContain('/application.png');
});

test.each(["lucide:folder", "theme:sample/icons/folder.svg", "/custom.svg"])("explicit icon %s remains authoritative", value => {
  const { body } = render(Fixture, { props: { value } });
  expect(body).not.toContain('/application.png');
});
