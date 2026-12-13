import { MCard } from "@repo/ui/components/molecules/MCard/MCard";
import {
	DashboardContainer,
	DashboardHeading,
} from "@/components/DashboardPageReusable";

type PagePlaceholderProps = {
	title: string;
	description: string;
	planned: string[];
};

export function PagePlaceholder({
	title,
	description,
	planned,
}: PagePlaceholderProps) {
	return (
		<DashboardContainer>
			<DashboardHeading title={title} description={description} />
			<MCard title="Coming soon" description="This page is not built yet.">
				<ul className="m-0 flex list-disc flex-col gap-1 pl-5 text-sm text-muted-foreground">
					{planned.map((item) => (
						<li key={item}>{item}</li>
					))}
				</ul>
			</MCard>
		</DashboardContainer>
	);
}
