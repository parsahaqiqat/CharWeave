import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Plus, Shield, UserRoundMinus, Users } from "lucide-react";
import type {
  Account,
  AuditEvent,
  Member,
  Project,
  Session,
  Workspace,
} from "@charweave/contracts";
import { api } from "./api";
import {
  AsyncForm,
  Avatar,
  Dialog,
  ErrorNote,
  Field,
  field,
  PasswordField,
} from "./ui";

export function Members({
  location,
  session,
  close,
}: {
  location: Workspace | Project;
  session: Session;
  close: () => void;
}) {
  const forProject = "workspaceId" in location;
  const path = `/${forProject ? "projects" : "workspaces"}/${location.id}/members`;
  const queryKey = [path, session.user.id];
  const client = useQueryClient();
  const query = useQuery({ queryKey, queryFn: () => api<Member[]>(path) });
  const remove = useMutation({
    mutationFn: (id: string) =>
      api<null>(`${path}/${id}`, { method: "DELETE", csrf: session.csrfToken }),
    onSuccess: () => client.invalidateQueries({ queryKey }),
  });

  return (
    <Dialog
      title={forProject ? "Project access" : "Workspace members"}
      onClose={close}
    >
      <p className="dialog-intro">
        {forProject
          ? "Grant project access to existing workspace members."
          : "Add an existing account to this workspace."}
      </p>
      <AsyncForm
        submitLabel={forProject ? "Save access" : "Add member"}
        onSubmit={async (form) => {
          await api<Member>(path, {
            method: "POST",
            csrf: session.csrfToken,
            body: {
              username: field(form, "username"),
              ...(forProject ? { role: field(form, "role") } : {}),
            },
          });
          await client.invalidateQueries({ queryKey });
        }}
      >
        <Field label="Username">
          <input name="username" required minLength={3} maxLength={32} />
        </Field>
        {forProject && (
          <Field label="Project role">
            <select name="role" defaultValue="contributor">
              <option value="admin">Admin</option>
              <option value="contributor">Contributor</option>
              <option value="viewer">Viewer</option>
            </select>
          </Field>
        )}
      </AsyncForm>
      <div className="members">
        <h3>
          <Users size={17} aria-hidden="true" /> Members
        </h3>
        <ErrorNote error={query.error ?? remove.error} />
        {query.isPending && <p role="status">Loading members…</p>}
        <ul className="member-list">
          {!query.isError &&
            query.data?.map((member) => (
              <li key={member.id}>
                <Avatar name={member.displayName} />
                <span>
                  <strong>{member.displayName}</strong>
                  <small>@{member.username}</small>
                </span>
                <span className="role-label">{member.role}</span>
                {member.id !== session.user.id && (
                  <button
                    className="icon-button"
                    disabled={remove.isPending}
                    aria-label={`Remove ${member.displayName}`}
                    onClick={() => remove.mutate(member.id)}
                  >
                    <UserRoundMinus size={17} />
                  </button>
                )}
              </li>
            ))}
        </ul>
      </div>
    </Dialog>
  );
}

const auditNames: Record<string, string> = {
  "admin.enroll": "Installation administrator enrolled",
  "account.create": "Account created",
  "account.password_change": "Password changed",
  "workspace.create": "Workspace created",
  "workspace.member_add": "Workspace member added",
  "workspace.member_remove": "Workspace member removed",
  "project.create": "Project created",
  "project.member_set": "Project access updated",
  "project.member_remove": "Project access removed",
};

export function Administration({ session }: { session: Session }) {
  const [creating, setCreating] = useState(false);
  const [tab, setTab] = useState<"accounts" | "audit">("accounts");
  const client = useQueryClient();
  const accountsKey = ["accounts", session.user.id];
  const auditKey = ["audit", session.user.id];
  const users = useQuery({
    queryKey: accountsKey,
    queryFn: () => api<Account[]>("/admin/users"),
    enabled: tab === "accounts",
  });
  const audit = useQuery({
    queryKey: auditKey,
    queryFn: () => api<AuditEvent[]>("/admin/audit"),
    enabled: tab === "audit",
  });

  return (
    <>
      <header className="project-header">
        <div className="project-mark">
          <Shield size={23} aria-hidden="true" />
        </div>
        <div>
          <h1>Administration</h1>
          <p>Manage local accounts and review installation activity.</p>
        </div>
        {tab === "accounts" && (
          <button
            className="button primary header-action"
            onClick={() => setCreating(true)}
          >
            <Plus size={17} />
            New account
          </button>
        )}
      </header>
      <nav className="view-tabs" aria-label="Administration views">
        <button
          className={tab === "accounts" ? "selected" : ""}
          aria-pressed={tab === "accounts"}
          onClick={() => setTab("accounts")}
        >
          Accounts
        </button>
        <button
          className={tab === "audit" ? "selected" : ""}
          aria-pressed={tab === "audit"}
          onClick={() => setTab("audit")}
        >
          Audit log
        </button>
      </nav>
      <div className="content-area">
        {tab === "accounts" ? (
          <>
            <ErrorNote error={users.error} />
            {users.isPending && <p role="status">Loading accounts…</p>}
            {!users.isError && users.data && (
              <div className="table-wrap">
                <table className="issue-table">
                  <thead>
                    <tr>
                      <th scope="col">Name</th>
                      <th scope="col">Username</th>
                      <th scope="col">Role</th>
                      <th scope="col">Password</th>
                    </tr>
                  </thead>
                  <tbody>
                    {users.data.map((user) => (
                      <tr key={user.id}>
                        <td>
                          <span className="account-name">
                            <Avatar name={user.displayName} />
                            {user.displayName}
                          </span>
                        </td>
                        <td>{user.username}</td>
                        <td>
                          {user.isAdmin ? "Installation admin" : "Member"}
                        </td>
                        <td>{user.mustChangePassword ? "Temporary" : "Set"}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </>
        ) : (
          <>
            <ErrorNote error={audit.error} />
            {audit.isPending && <p role="status">Loading audit log…</p>}
            {!audit.isError && audit.data && (
              <div className="table-wrap">
                <table className="issue-table">
                  <thead>
                    <tr>
                      <th scope="col">Event</th>
                      <th scope="col">Actor</th>
                      <th scope="col">Source</th>
                      <th scope="col">Time</th>
                    </tr>
                  </thead>
                  <tbody>
                    {audit.data.map((event) => (
                      <tr key={event.id}>
                        <td>{auditNames[event.action] ?? event.action}</td>
                        <td>{event.actor ?? "Host operator"}</td>
                        <td>{event.source.toUpperCase()}</td>
                        <td>
                          {new Intl.DateTimeFormat(undefined, {
                            dateStyle: "medium",
                            timeStyle: "short",
                          }).format(new Date(event.createdAt))}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </>
        )}
      </div>
      {creating && (
        <Dialog title="New account" onClose={() => setCreating(false)}>
          <p className="dialog-intro">
            Temporary passwords expire after 24 hours and must be changed at the
            first sign-in.
          </p>
          <AsyncForm
            submitLabel="Create account"
            cancel={() => setCreating(false)}
            onSubmit={async (form) => {
              await api<Account>("/admin/users", {
                method: "POST",
                csrf: session.csrfToken,
                body: {
                  username: field(form, "username"),
                  displayName: field(form, "displayName"),
                  email: field(form, "email"),
                  password: field(form, "new-password"),
                },
              });
              await Promise.all([
                client.invalidateQueries({ queryKey: accountsKey }),
                client.invalidateQueries({ queryKey: auditKey }),
              ]);
              setCreating(false);
            }}
          >
            <Field label="Display name">
              <input name="displayName" required maxLength={80} />
            </Field>
            <Field label="Username">
              <input name="username" required minLength={3} maxLength={32} />
            </Field>
            <Field label="Email">
              <input type="email" name="email" required maxLength={254} />
            </Field>
            <PasswordField
              label="Temporary password"
              autoComplete="new-password"
              isNew
            />
          </AsyncForm>
        </Dialog>
      )}
    </>
  );
}
