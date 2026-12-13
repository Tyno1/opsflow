import type { Role } from "@repo/dtos";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { Sidebar } from "./Sidebar";

const pathname = vi.hoisted(() => ({ current: "/dashboard" }));

vi.mock("next/navigation", () => ({
	usePathname: () => pathname.current,
}));

afterEach(() => {
	cleanup();
	pathname.current = "/dashboard";
});

const renderSidebar = (
	userRole: Role,
	{ expanded = true, setExpanded = vi.fn() } = {},
) =>
	render(
		<Sidebar
			userRole={userRole}
			expanded={expanded}
			setExpanded={setExpanded}
		/>,
	);

const linkNames = () =>
	screen.getAllByRole("link").map((link) => link.textContent);

describe("Sidebar", () => {
	it("shows a requester only the workspace pages", () => {
		renderSidebar("REQUESTER");

		expect(linkNames()).toEqual(["Overview", "Tickets", "Notifications"]);
		expect(screen.queryByText("Organization")).not.toBeInTheDocument();
	});

	it("shows an admin the organization pages but not the access log", () => {
		renderSidebar("ADMIN");

		expect(linkNames()).toEqual([
			"Overview",
			"Tickets",
			"Notifications",
			"Analytics",
			"Team",
			"Departments",
			"Settings",
		]);
	});

	it("shows an owner every page", () => {
		renderSidebar("OWNER");

		expect(linkNames()).toContain("Access log");
	});

	it("marks the section containing the current page", () => {
		pathname.current = "/dashboard/tickets/123";
		renderSidebar("REQUESTER");

		expect(screen.getByRole("link", { name: "Tickets" })).toHaveAttribute(
			"aria-current",
			"page",
		);
		expect(screen.getByRole("link", { name: "Overview" })).not.toHaveAttribute(
			"aria-current",
		);
	});

	it("keeps link names for screen readers when collapsed", () => {
		renderSidebar("REQUESTER", { expanded: false });

		const tickets = screen.getByRole("link", { name: "Tickets" });
		expect(tickets).toHaveAttribute("title", "Tickets");
	});

	it("toggles from the collapse button", () => {
		const setExpanded = vi.fn();
		renderSidebar("REQUESTER", { setExpanded });

		const toggle = screen.getByRole("button", { name: "Collapse sidebar" });
		expect(toggle).toHaveAttribute("aria-expanded", "true");
		fireEvent.click(toggle);

		const update = setExpanded.mock.calls[0]?.[0];
		expect(update(true)).toBe(false);
	});
});
