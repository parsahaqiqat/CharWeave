import { useState } from "react";
import { ShieldCheck } from "lucide-react";
import type {
  MfaConfirmation,
  MfaEnrollment,
  Session,
} from "@charweave/contracts";
import { api } from "./api";
import { AsyncForm, Brand, Dialog, Field, field, PasswordField } from "./ui";

export function MfaEnrollmentForm({
  session,
  onComplete,
  cancel,
}: {
  session: Session;
  onComplete: (result: MfaConfirmation) => void;
  cancel?: () => void;
}) {
  const [enrollment, setEnrollment] = useState<MfaEnrollment>();
  if (!enrollment)
    return (
      <AsyncForm
        submitLabel="Get setup key"
        cancel={cancel}
        onSubmit={async (form) => {
          setEnrollment(
            await api<MfaEnrollment>("/auth/mfa/enroll", {
              method: "POST",
              csrf: session.csrfToken,
              body: { password: field(form, "current-password") },
            }),
          );
        }}
      >
        <p>Confirm your password to set up an authenticator app.</p>
        <PasswordField
          label="Current password"
          autoComplete="current-password"
        />
      </AsyncForm>
    );

  return (
    <AsyncForm
      submitLabel="Verify and enable"
      cancel={cancel}
      onSubmit={async (form) => {
        onComplete(
          await api<MfaConfirmation>("/auth/mfa/verify", {
            method: "POST",
            csrf: session.csrfToken,
            body: { code: field(form, "code") },
          }),
        );
      }}
    >
      <p>
        Add a time-based account in your authenticator app using this key. Then
        enter the six-digit code.
      </p>
      <code className="setup-key">{enrollment.secret}</code>
      <Field label="Authenticator code">
        <input
          name="code"
          inputMode="numeric"
          autoComplete="one-time-code"
          pattern="[0-9]{6}"
          maxLength={6}
          required
        />
      </Field>
      <button
        type="button"
        className="button text-button"
        onClick={() => setEnrollment(undefined)}
      >
        Get a new setup key
      </button>
    </AsyncForm>
  );
}

export function RequiredMfa({
  session,
  onComplete,
  onLogout,
}: {
  session: Session;
  onComplete: (result: MfaConfirmation) => void;
  onLogout: () => void;
}) {
  return (
    <main className="bootstrap-screen mfa-page">
      <Brand />
      <div className="mfa-panel">
        <ShieldCheck className="auth-icon" size={24} aria-hidden="true" />
        <h1>Set up two-factor authentication</h1>
        <p>Server administrators need an authenticator app to continue.</p>
        <MfaEnrollmentForm session={session} onComplete={onComplete} />
        <button className="button text-button" onClick={onLogout}>
          Sign out
        </button>
      </div>
    </main>
  );
}

export function RecoveryCodes({
  codes,
  onClose,
}: {
  codes: string[];
  onClose: () => void;
}) {
  return (
    <Dialog title="Save your recovery codes" onClose={onClose}>
      <p>
        Store these codes somewhere safe. Each code works once and this is the
        only time they’re displayed.
      </p>
      <ul className="recovery-codes">
        {codes.map((code) => (
          <li key={code}>
            <code>{code}</code>
          </li>
        ))}
      </ul>
      <button className="button primary" onClick={onClose}>
        Continue
      </button>
    </Dialog>
  );
}
