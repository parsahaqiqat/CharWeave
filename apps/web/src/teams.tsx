import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Plus, TeamIcon, UserRoundMinus } from "./icons";
import type {
  Member,
  Session,
  Team,
  TeamDetails,
  Workspace,
} from "@charweave/contracts";
import { api } from "./api";
import { AsyncForm, Avatar, Dialog, ErrorNote, Field, field } from "./ui";

export function Teams({
  workspace,
  session,
  close,
}: {
  workspace: Workspace;
  session: Session;
  close: () => void;
}) {
  const [selected, setSelected] = useState("");
  const client = useQueryClient();
  const path = `/workspaces/${workspace.id}/teams`;
  const listKey = [path, session.user.id];
  const detailKey = [...listKey, selected];
  const list = useQuery({
    queryKey: listKey,
    queryFn: () => api<Team[]>(path),
  });
  const detail = useQuery({
    queryKey: detailKey,
    queryFn: () => api<TeamDetails>(`${path}/${selected}`),
    enabled: Boolean(selected),
  });
  const remove = useMutation({
    mutationFn: ({ teamId, memberId }: { teamId: string; memberId: string }) =>
      api<null>(`${path}/${teamId}/members/${memberId}`, {
        method: "DELETE",
        csrf: session.csrfToken,
      }),
    onSuccess: (_data, { teamId }) =>
      client.invalidateQueries({ queryKey: [...listKey, teamId] }),
  });

  return (
    <Dialog title="Workspace teams" onClose={close}>
      <ErrorNote error={list.error ?? detail.error ?? remove.error} />
      <div className="section-heading">
        <h3>Teams</h3>
        <button
          type="button"
          className="button secondary"
          onClick={() => {
            remove.reset();
            setSelected("");
          }}
        >
          <Plus aria-hidden="true" /> New team
        </button>
      </div>
      {list.isPending && <p role="status">Loading teams…</p>}
      {list.data?.length === 0 && (
        <p className="dialog-intro">
          Create a team to organize workspace members.
        </p>
      )}
      <ul className="team-list" aria-label="Teams">
        {list.data?.map((team) => (
          <li key={team.id}>
            <button
              type="button"
              aria-pressed={selected === team.id}
              onClick={() => {
                remove.reset();
                setSelected(team.id);
              }}
            >
              <TeamIcon aria-hidden="true" /> {team.name}
            </button>
          </li>
        ))}
      </ul>
      {selected && detail.isPending && <p role="status">Loading team…</p>}
      {(!selected || detail.data) && (
        <AsyncForm
          key={`name-${selected}`}
          submitLabel={selected ? "Save name" : "Create team"}
          onSubmit={async (form) => {
            const saved = await api<Team>(
              selected ? `${path}/${selected}` : path,
              {
                method: selected ? "PATCH" : "POST",
                csrf: session.csrfToken,
                body: { name: field(form, "name") },
              },
            );
            await client.invalidateQueries({ queryKey: listKey });
            setSelected(saved.id);
          }}
        >
          <Field label="Team name">
            <input
              name="name"
              required
              maxLength={80}
              defaultValue={detail.data?.name}
            />
          </Field>
        </AsyncForm>
      )}
      {detail.data && (
        <div className="members" key={`members-${selected}`}>
          <h3>Team members</h3>
          <p className="dialog-intro">
            Add an existing workspace member by username. Choose Lead to
            transfer the lead role to that person.
          </p>
          <AsyncForm
            submitLabel="Save member"
            onSubmit={async (form) => {
              await api<Member>(`${path}/${selected}/members`, {
                method: "POST",
                csrf: session.csrfToken,
                body: {
                  username: field(form, "username"),
                  role: field(form, "role"),
                },
              });
              await client.invalidateQueries({ queryKey: detailKey });
            }}
          >
            <Field label="Username">
              <input name="username" required minLength={3} maxLength={32} />
            </Field>
            <Field label="Team role">
              <select name="role">
                <option value="member">Member</option>
                <option value="lead">Lead</option>
              </select>
            </Field>
          </AsyncForm>
          {detail.data.members.length === 0 && (
            <p className="dialog-intro">This team has no members yet.</p>
          )}
          <ul className="member-list">
            {detail.data.members.map((member) => (
              <li key={member.id}>
                <Avatar name={member.displayName} />
                <span>
                  <strong>{member.displayName}</strong>
                  <small>@{member.username}</small>
                </span>
                <span className="role-label">{member.role}</span>
                <button
                  className="icon-button"
                  type="button"
                  disabled={remove.isPending}
                  aria-label={`Remove ${member.displayName} from team`}
                  onClick={() => {
                    if (
                      window.confirm(
                        `Remove ${member.displayName} from ${detail.data.name}?`,
                      )
                    )
                      remove.mutate({ teamId: selected, memberId: member.id });
                  }}
                >
                  <UserRoundMinus size={17} aria-hidden="true" />
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}
    </Dialog>
  );
}
