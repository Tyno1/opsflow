import { Container } from "../../Container";

type DashboardContainerProps = {
	children: React.ReactNode;
};

export function DashboardContainer({ children }: DashboardContainerProps) {
	return (
		<Container className="mx-auto flex max-w-6xl flex-col gap-8 py-8 md:py-10">
			{children}
		</Container>
	);
}
