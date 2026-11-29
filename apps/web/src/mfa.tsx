import { useState } from "react";
import type {
  MfaConfirmation,
  MfaEnrollment,
  Session,
} from "@charweave/contracts";
import { api } from "./api";
import { DownloadIcon } from "./icons";
import {
  AsyncForm,
  CopyButton,
  Dialog,
  Field,
  field,
  PasswordField,
} from "./ui";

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
      <CopyButton value={enrollment.secret} label="Copy setup key" />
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

export function RecoveryCodes({
  codes,
  onClose,
}: {
  codes: string[];
  onClose: () => void;
}) {
  const [saved, setSaved] = useState(false);
  const text = codes.join("\n");
  function download() {
    const url = URL.createObjectURL(
      new Blob([text + "\n"], { type: "text/plain" }),
    );
    const link = document.createElement("a");
    link.href = url;
    link.download = "charweave-recovery-codes.txt";
    link.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
  return (
    <Dialog title="Save your recovery codes" onClose={onClose} lockClose>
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
      <div className="inline-actions">
        <CopyButton value={text} label="Copy codes" />
        <button type="button" className="button secondary" onClick={download}>
          <DownloadIcon aria-hidden="true" /> Download as text
        </button>
      </div>
      <footer className="design-dialog-footer">
        <label className="account-checkbox">
          <input
            type="checkbox"
            checked={saved}
            onChange={(event) => setSaved(event.target.checked)}
          />
          I saved my recovery codes
        </label>
        <button className="button primary" disabled={!saved} onClick={onClose}>
          Continue
        </button>
      </footer>
    </Dialog>
  );
}
