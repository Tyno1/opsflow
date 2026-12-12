import { existsSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { sidebarGroups } from "./sidebar-items";

const appDir = join(import.meta.dirname, "../..");

describe("sidebar items", () => {
	it.each(
		sidebarGroups.flatMap((group) => group.items.map((item) => item.href)),
	)("%s has a page", (href) => {
		expect(existsSync(join(appDir, href, "page.tsx"))).toBe(true);
	});
});
