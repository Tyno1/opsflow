import { MHeading, type MHeadingProps } from "@repo/ui/components/atoms";

type DashboardHeadingProps = {
	title: React.ReactNode;
	description: React.ReactNode;
	actions?: React.ReactNode;
	headingProps?: Omit<MHeadingProps, "children">;
};

export function DashboardHeading({
	title,
	description,
	actions,
	headingProps,
}: DashboardHeadingProps) {
	return (
		<div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
			<div>
				<MHeading as="h1" size="h3" {...headingProps}>
					{title}
				</MHeading>
				<p className="mt-1 mb-0 text-sm text-muted-foreground">{description}</p>
			</div>
			{actions}
		</div>
	);
}
