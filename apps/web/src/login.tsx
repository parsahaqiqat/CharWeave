import {
  ArrowRight,
  CheckCircle2,
  LockKeyhole,
  PanelTop,
  Terminal,
} from "lucide-react";
import type { Session } from "@charweave/contracts";
import { useState } from "react";
import { api, RequestError } from "./api";
import { AsyncForm, Brand, Field, field, PasswordField } from "./ui";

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
  const [showCode, setShowCode] = useState(false);
  return (
    <main className="auth-page">
      <section className="auth-form-side">
        <Brand />
        <div className="auth-content">
          <div className="auth-icon">
            {setupRequired ? (
              <Terminal size={23} aria-hidden="true" />
            ) : (
              <LockKeyhole size={23} aria-hidden="true" />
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
                <code>
                  docker compose exec api charweave admin create --username
                  admin --email admin@example.org
                </code>
              </pre>
              <button
                className="button primary"
                disabled={checkingSetup}
                onClick={onCheckSetup}
              >
                {checkingSetup ? "Checking…" : "Check setup"}
              </button>
            </div>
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
                            code: field(form, "code") || undefined,
                          },
                        });
                    onSession(updated);
                  } catch (error) {
                    if (
                      error instanceof RequestError &&
                      error.code === "MFA_REQUIRED"
                    )
                      setShowCode(true);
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
                {showCode && !changing && (
                  <Field label="Authenticator or recovery code">
                    <input
                      name="code"
                      autoComplete="one-time-code"
                      maxLength={24}
                      required
                    />
                  </Field>
                )}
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
        <div className="auth-art" aria-hidden="true">
          <div className="art-board">
            <div className="art-board-bar">
              <PanelTop size={20} />
              <i />
              <i />
              <i />
            </div>
            <div className="art-columns">
              <div>
                <i />
                <div className="art-card">
                  <b />
                  <b />
                </div>
                <div className="art-card">
                  <b />
                  <b />
                </div>
              </div>
              <div>
                <i />
                <div className="art-card active">
                  <b />
                  <b />
                </div>
              </div>
              <div>
                <i />
                <div className="art-card finished">
                  <CheckCircle2 size={21} />
                  <b />
                </div>
              </div>
            </div>
          </div>
        </div>
        <div className="auth-brand-copy">
          <h2>Plan and track your team’s work.</h2>
          <p>A self-hosted workspace for projects and issues.</p>
        </div>
        <ArrowRight className="auth-decoration" aria-hidden="true" />
      </aside>
    </main>
  );
}
