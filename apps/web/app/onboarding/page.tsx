import { MHeading } from "@repo/ui/components/atoms";
import { MCard } from "@repo/ui/components/molecules";
import { Container } from "@/app/components/Container";
import { OnboardingForm } from "./OnboardingForm";

export const metadata = { title: "Create your organization" };

export default function OnboardingPage() {
	return (
		<Container className="flex min-h-svh flex-col items-center justify-center">
			<MCard
				width="sm"
				size="lg"
				title={
					<MHeading as="h1" context="card">
						Create your organization
					</MHeading>
				}
				description="Name your company and pick a handle to start using Opsflow."
			>
				<OnboardingForm />
			</MCard>
		</Container>
	);
}
