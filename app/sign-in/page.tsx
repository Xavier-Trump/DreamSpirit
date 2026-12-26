import { AuthShell } from "@/components/auth/auth-shell";
import { SignInForm } from "@/components/auth/sign-in-form";
import { isDemoModeEnabled } from "@/lib/demo";

export default async function SignInPage({ searchParams }: {
  searchParams: Promise<{ callbackUrl?: string }>;
}) {
  const { callbackUrl } = await searchParams;
  return (
    <AuthShell>
      <SignInForm callbackUrl={callbackUrl} demoMode={isDemoModeEnabled()} />
    </AuthShell>
  );
}
