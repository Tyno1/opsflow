import { MButton } from "@repo/ui/components/atoms/MButton/MButton";
import { MHeading } from "@repo/ui/components/atoms/MHeading/MHeading";
import { MCard } from "@repo/ui/components/molecules/MCard/MCard";
import { signInAction } from "@/app/actions/authServerActions";
import { Container } from "@/app/components/Container";

export const metadata = { title: "Sign in" };

export default function SignInPage() {
  return (
    <Container>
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
        <form action={signInAction}>
          <MButton type="submit" className="w-full">
            Sign in with Microsoft
          </MButton>
        </form>
      </MCard>
    </Container>
  );
}
