import { AuthShell } from "@/components/auth/auth-shell";
import { SignUpForm } from "@/components/auth/sign-up-form";
import { isDemoModeEnabled } from "@/lib/demo";

export default function SignUpPage() {
  return (
    <AuthShell>
      <SignUpForm demoMode={isDemoModeEnabled()} />
    </AuthShell>
  );
}
