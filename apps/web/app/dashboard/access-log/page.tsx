import { PagePlaceholder } from "@/app/components/PagePlaceholder";

export const metadata = { title: "Access log" };

export default function AccessLogPage() {
	return (
		<PagePlaceholder
			title="Access log"
			description="When platform support staff accessed your organization."
			planned={[
				"Who accessed your organization, when and why",
				"How long each access session lasted",
			]}
		/>
	);
}
