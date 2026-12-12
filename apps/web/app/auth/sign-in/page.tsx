import { MButton } from "@repo/ui/components/atoms/MButton/MButton";
import { MHeading } from "@repo/ui/components/atoms/MHeading/MHeading";
import { MCard } from "@repo/ui/components/molecules/MCard/MCard";
import { signInAction } from "@/app/actions/authServerActions";
import { Container } from "@/app/components/Container";
import HomeLayoutWrapper from "@/app/components/HomeLayoutWrapper";
import type { SessionError } from "@/lib/rbac/route-access";

export const metadata = { title: "Sign in" };

const ERROR_MESSAGES: Record<SessionError, string> = {
	AccountDeactivated:
		"This account has been deactivated. Contact your organization's admin if you think this is a mistake.",
	SessionExpired: "Your session has expired. Please sign in again.",
	SessionUnavailable:
		"We couldn't finish signing you in. Please try again in a moment.",
};

export default async function SignInPage({
	searchParams,
}: {
	searchParams: Promise<{ error?: string }>;
}) {
	const { error } = await searchParams;
	const message =
		error && error in ERROR_MESSAGES
			? ERROR_MESSAGES[error as SessionError]
			: null;

	return (
		<HomeLayoutWrapper>
			<Container className="flex min-h-svh flex-col items-center justify-center">
				<MCard
					width="sm"
					title={
						<MHeading as="h1" context="card">
							Sign in
						</MHeading>
					}
					description="Sign in to your account"
					size="lg"
				>
					{message && (
						<p role="alert" className="mb-4 text-sm text-destructive">
							{message}
						</p>
					)}
					<form action={signInAction}>
						<MButton type="submit" className="w-full">
							Sign in with Microsoft
						</MButton>
					</form>
				</MCard>
			</Container>
		</HomeLayoutWrapper>
	);
}
