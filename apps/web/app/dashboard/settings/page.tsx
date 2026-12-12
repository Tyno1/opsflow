import { PagePlaceholder } from "@/app/components/PagePlaceholder";

export const metadata = { title: "Settings" };

export default function SettingsPage() {
	return (
		<PagePlaceholder
			title="Organization settings"
			description="Your organization's name, handle and contact details."
			planned={[
				"Edit the organization name and support email",
				"Verify your company's email domain",
			]}
		/>
	);
}
