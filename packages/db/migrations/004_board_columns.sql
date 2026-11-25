CREATE TABLE board_columns (
    project_id uuid NOT NULL REFERENCES projects (id) ON DELETE CASCADE,
    id text NOT NULL CHECK (id ~ '^(todo|in_progress|done|[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})$'),
    name text NOT NULL CHECK (char_length(name) BETWEEN 1 AND 48),
    category text NOT NULL CHECK (category IN ('todo', 'in_progress', 'done')),
    position int NOT NULL CHECK (position >= 0),
    PRIMARY KEY (project_id, id),
    UNIQUE (project_id, position)
);
CREATE UNIQUE INDEX board_columns_project_name ON board_columns (project_id, lower(name));

INSERT INTO board_columns (project_id, id, name, category, position)
SELECT id, 'todo', 'To do', 'todo', 0 FROM projects
UNION ALL
SELECT id, 'in_progress', 'In progress', 'in_progress', 1 FROM projects
UNION ALL
SELECT id, 'done', 'Done', 'done', 2 FROM projects;

ALTER TABLE issues DROP CONSTRAINT issues_status_check;
ALTER TABLE issues ADD CONSTRAINT issues_project_status_fk
    FOREIGN KEY (project_id, status) REFERENCES board_columns (project_id, id);

GRANT SELECT, INSERT ON board_columns TO cw_app;
GRANT UPDATE (name) ON board_columns TO cw_app;
