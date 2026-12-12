"use client";

import { MButton } from "@repo/ui/components/atoms/MButton/MButton";
import { MHeading } from "@repo/ui/components/atoms/MHeading/MHeading";
import { MCard } from "@repo/ui/components/molecules/MCard/MCard";
import { Container } from "@/app/components/Container";

export default function DashboardError({ reset }: { reset: () => void }) {
	return (
		<Container className="flex min-h-[60svh] flex-col items-center justify-center">
			<MCard
				width="sm"
				title={
					<MHeading as="h1" context="card">
						Something went wrong
					</MHeading>
				}
				description="We couldn't load this page. Please try again."
			>
				<MButton onClick={reset}>Try again</MButton>
			</MCard>
		</Container>
	);
}
