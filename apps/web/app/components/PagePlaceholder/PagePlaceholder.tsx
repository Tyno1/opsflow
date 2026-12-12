import { MHeading } from "@repo/ui/components/atoms/MHeading/MHeading";
import { MCard } from "@repo/ui/components/molecules/MCard/MCard";
import { Container } from "@/app/components/Container";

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
		<Container className="mx-auto flex max-w-6xl flex-col gap-8 py-8 md:py-10">
			<div>
				<MHeading as="h1" size="h3">
					{title}
				</MHeading>
				<p className="mt-1 mb-0 text-sm text-muted-foreground">{description}</p>
			</div>
			<MCard title="Coming soon" description="This page is not built yet.">
				<ul className="m-0 flex list-disc flex-col gap-1 pl-5 text-sm text-muted-foreground">
					{planned.map((item) => (
						<li key={item}>{item}</li>
					))}
				</ul>
			</MCard>
		</Container>
	);
}
