import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { mcpScopes, mcpScopesForRole } from "@charweave/contracts";
import type {
  McpConnection,
  McpScope,
  Project,
  Session,
} from "@charweave/contracts";
import { api } from "./api";
import { AsyncForm, Dialog, ErrorNote, Field, field } from "./ui";

const path = "/mcp/connections";
const allScopes = Object.keys(mcpScopes) as McpScope[];
type Connections = {
  projects: (Pick<Project, "id" | "name" | "key" | "role"> & {
    workspaceName: string;
  })[];
  connections: McpConnection[];
};

export function McpConnections({
  session,
  initialProject,
  close,
}: {
  session: Session;
  initialProject?: string;
  close: () => void;
}) {
  const [projectId, setProjectId] = useState(initialProject ?? "");
  const [created, setCreated] = useState<{ id: string; token: string }>();
  const queryKey = [path, session.user.id];
  const client = useQueryClient();
  const query = useQuery({
    queryKey,
    queryFn: () => api<Connections>(path),
    refetchInterval: 15000,
  });
  const project = query.data?.projects.find((item) => item.id === projectId);
  const available = project ? mcpScopesForRole(project.role) : [];
  const revoke = useMutation({
    mutationFn: (id: string) =>
      api<null>(`${path}/${id}`, {
        method: "DELETE",
        csrf: session.csrfToken,
      }),
    onSuccess: async (_result, id) => {
      setCreated((current) => (current?.id === id ? undefined : current));
      await client.invalidateQueries({ queryKey });
    },
  });

  return (
    <Dialog title="MCP connections" onClose={close}>
      <p className="dialog-intro">
        Choose a project and the actions your model client may use. You can
        revoke the connection here at any time. Your model client uses the
        connection token to sign in.
      </p>
      <ErrorNote error={query.error ?? revoke.error} />
      {query.isPending && (
        <p role="status">Loading projects and connections…</p>
      )}
      {query.data?.projects.length === 0 && (
        <p>You need project access to create a connection.</p>
      )}
      {Boolean(query.data?.projects.length) && (
        <Field label="Project">
          <select
            value={project?.id ?? ""}
            onChange={(event) => {
              setProjectId(event.target.value);
              setCreated(undefined);
            }}
          >
            <option value="">Choose a project</option>
            {query.data?.projects.map((option) => (
              <option key={option.id} value={option.id}>
                {option.workspaceName} / {option.name} ({option.key})
              </option>
            ))}
          </select>
        </Field>
      )}
      {project && (
        <AsyncForm
          key={`${project.id}:${project.role}`}
          submitLabel="Create connection"
          onSubmit={async (form) => {
            const scopes = form.getAll("scopes");
            if (!scopes.length)
              throw new Error("Choose at least one allowed action.");
            const result = await api<{
              connection: McpConnection;
              token: string;
            }>(path, {
              method: "POST",
              csrf: session.csrfToken,
              body: {
                projectId: project.id,
                label: field(form, "label"),
                days: Number(field(form, "days")),
                scopes,
              },
            });
            setCreated({ id: result.connection.id, token: result.token });
            await client.invalidateQueries({ queryKey });
          }}
        >
          <Field label="Connection name">
            <input
              name="label"
              placeholder="My model client"
              maxLength={64}
              required
            />
          </Field>
          <fieldset className="form-stack mcp-permissions">
            <legend>Allowed actions</legend>
            {allScopes.map((scope) => (
              <label className="account-checkbox" key={scope}>
                <input
                  type="checkbox"
                  name="scopes"
                  value={scope}
                  disabled={!available.includes(scope)}
                />
                <span>
                  {mcpScopes[scope]}
                  {!available.includes(scope) && (
                    <small> · Unavailable for your role</small>
                  )}
                </span>
              </label>
            ))}
          </fieldset>
          <Field label="Expires in">
            <select name="days" defaultValue="7">
              <option value="1">1 day</option>
              <option value="7">7 days</option>
              <option value="30">30 days</option>
            </select>
          </Field>
        </AsyncForm>
      )}
      {created && (
        <div className="members">
          <p role="status">
            Connection created. Save this token in your client’s credential
            settings. It is shown once.
          </p>
          <Field label="Server URL">
            <input readOnly value={`${window.location.origin}/api/v1/mcp`} />
          </Field>
          <Field label="Connection token">
            <input readOnly autoComplete="off" value={created.token} />
          </Field>
        </div>
      )}
      <div className="members">
        <h3>Active connections</h3>
        {query.data?.connections.length === 0 && <p>No active connections.</p>}
        <ul className="member-list">
          {query.data?.connections.map((item) => {
            const target = query.data.projects.find(
              (option) => option.id === item.projectId,
            );
            const eligible = target ? mcpScopesForRole(target.role) : [];
            const effective = item.scopes.filter((scope) =>
              eligible.includes(scope),
            );
            return (
              <li key={item.id}>
                <span>
                  <strong>{item.label}</strong>
                  <small>
                    {target?.name} · Expires{" "}
                    {new Date(item.expiresAt).toLocaleDateString()}
                  </small>
                  <small>
                    {effective.length
                      ? effective.map((scope) => mcpScopes[scope]).join(", ")
                      : "No actions currently available"}
                    {effective.length < item.scopes.length &&
                      " · Limited by your current role"}
                  </small>
                </span>
                <button
                  type="button"
                  className="button secondary"
                  disabled={revoke.isPending}
                  aria-label={`Revoke ${item.label}`}
                  onClick={() => revoke.mutate(item.id)}
                >
                  Revoke
                </button>
              </li>
            );
          })}
        </ul>
      </div>
    </Dialog>
  );
}
