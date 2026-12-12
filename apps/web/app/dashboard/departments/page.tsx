import { PagePlaceholder } from "@/app/components/PagePlaceholder";

export const metadata = { title: "Departments" };

export default function DepartmentsPage() {
	return (
		<PagePlaceholder
			title="Departments"
			description="The teams that receive tickets, and how requests are categorized."
			planned={[
				"Create, rename and deactivate departments",
				"Categories and subcategories within each department",
				"Routing rules used by AI classification",
			]}
		/>
	);
}
