import { cleanup, render, screen } from "@testing-library/react";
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

const linkNames = () =>
	screen.getAllByRole("link").map((link) => link.textContent);

describe("Sidebar", () => {
	it("shows a requester only the workspace pages", () => {
		render(<Sidebar userRole="REQUESTER" />);

		expect(linkNames()).toEqual(["Overview", "Tickets", "Notifications"]);
		expect(screen.queryByText("Organization")).not.toBeInTheDocument();
	});

	it("shows an admin the organization pages but not the access log", () => {
		render(<Sidebar userRole="ADMIN" />);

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
		render(<Sidebar userRole="OWNER" />);

		expect(linkNames()).toContain("Access log");
	});

	it("marks the section containing the current page", () => {
		pathname.current = "/dashboard/tickets/123";
		render(<Sidebar userRole="REQUESTER" />);

		expect(screen.getByRole("link", { name: "Tickets" })).toHaveAttribute(
			"aria-current",
			"page",
		);
		expect(screen.getByRole("link", { name: "Overview" })).not.toHaveAttribute(
			"aria-current",
		);
	});
});
