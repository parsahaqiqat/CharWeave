import { AuthenticatorIcon, SignIn, Terminal } from "./icons";
import type { Session } from "@charweave/contracts";
import { useState } from "react";
import { api, RequestError } from "./api";
import {
  AsyncForm,
  Brand,
  CopyButton,
  Field,
  field,
  PasswordField,
} from "./ui";

const setupCommand =
  "docker compose exec api charweave admin create --username admin --email admin@example.org";

export function Login({
  session,
  onSession,
  onLogout,
  setupRequired,
  checkingSetup,
  onCheckSetup,
  mcpAccess,
}: {
  session?: Session;
  onSession: (value: Session) => void;
  onLogout: () => void;
  setupRequired?: boolean;
  checkingSetup: boolean;
  mcpAccess?: boolean;
  onCheckSetup: () => void;
}) {
  const changing = Boolean(session?.user.mustChangePassword);
  const [challenge, setChallenge] = useState<{
    username: string;
    password: string;
  }>();
  return (
    <main className="auth-page">
      <section className="auth-form-side">
        <Brand />
        <div className="auth-content">
          <div className="auth-icon">
            {setupRequired ? (
              <Terminal size={23} aria-hidden="true" />
            ) : challenge ? (
              <AuthenticatorIcon size={23} aria-hidden="true" />
            ) : (
              <SignIn size={23} aria-hidden="true" />
            )}
          </div>
          {setupRequired ? (
            <div className="auth-setup">
              <h1>Create the first administrator</h1>
              <p>
                Run this command from the CharWeave checkout and choose a
                password at the hidden prompt.
              </p>
              <pre>
                <code>{setupCommand}</code>
              </pre>
              <CopyButton value={setupCommand} label="Copy command" />
              <button
                className="button primary"
                disabled={checkingSetup}
                onClick={onCheckSetup}
              >
                {checkingSetup ? "Checking…" : "Check setup"}
              </button>
            </div>
          ) : challenge ? (
            <>
              <h1>Two-factor sign-in</h1>
              <p>
                Enter the code from your authenticator app or a recovery code.
              </p>
              <AsyncForm
                key="two-factor"
                submitLabel="Continue"
                cancel={() => setChallenge(undefined)}
                onSubmit={async (form) => {
                  const updated = await api<Session>("/auth/login", {
                    method: "POST",
                    body: { ...challenge, code: field(form, "code") },
                  });
                  setChallenge(undefined);
                  onSession(updated);
                }}
              >
                <Field label="Authenticator or recovery code">
                  <input
                    name="code"
                    autoComplete="one-time-code"
                    autoFocus
                    maxLength={24}
                    required
                  />
                </Field>
              </AsyncForm>
            </>
          ) : (
            <>
              <h1>
                {changing ? "Change your password" : "Sign in to CharWeave"}
              </h1>
              <p>
                {changing
                  ? "Choose a new password to activate your account."
                  : mcpAccess
                    ? "Sign in to choose what your model client can access."
                    : "Use the account provided by your administrator."}
              </p>
              <AsyncForm
                key="credentials"
                submitLabel={changing ? "Change password" : "Sign in"}
                onSubmit={async (form) => {
                  const currentPassword = field(form, "current-password");
                  try {
                    const updated = changing
                      ? await api<Session>("/auth/password/change", {
                          method: "POST",
                          csrf: session?.csrfToken,
                          body: {
                            currentPassword,
                            newPassword: field(form, "new-password"),
                          },
                        })
                      : await api<Session>("/auth/login", {
                          method: "POST",
                          body: {
                            username: field(form, "username"),
                            password: currentPassword,
                          },
                        });
                    onSession(updated);
                  } catch (error) {
                    if (
                      error instanceof RequestError &&
                      error.code === "MFA_REQUIRED"
                    ) {
                      setChallenge({
                        username: field(form, "username"),
                        password: currentPassword,
                      });
                      return;
                    }
                    throw error;
                  }
                }}
              >
                {!changing && (
                  <Field label="Username">
                    <input
                      name="username"
                      placeholder="e.g. alex"
                      autoComplete="username"
                      minLength={3}
                      maxLength={32}
                      required
                    />
                  </Field>
                )}
                <PasswordField
                  label={changing ? "Temporary password" : "Password"}
                  autoComplete="current-password"
                />
                {changing && (
                  <PasswordField
                    label="New password"
                    autoComplete="new-password"
                    isNew
                  />
                )}
              </AsyncForm>
              {changing && (
                <button
                  type="button"
                  className="button text-button signout-link"
                  onClick={onLogout}
                >
                  Sign out
                </button>
              )}
            </>
          )}
        </div>
        <footer>CharWeave by Chartaab</footer>
      </section>
      <aside className="auth-brand-side">
        <div className="auth-brand-copy">
          <h2>
            Every issue,
            <br />
            from To do to Done.
          </h2>
          <p>A workspace for your team’s projects, on a server you run.</p>
        </div>
      </aside>
    </main>
  );
}
