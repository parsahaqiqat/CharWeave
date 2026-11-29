---
title: Colour
section: Foundations
---
CharWeave keeps Chartaab's neutrals and status colours, and adds the warp.

| Role | Light | Dark | Used for |
|---|---|---|---|
| `--color-accent` | #2A3A8C indigo | #A3AEF5 | The one primary action on a screen, the selected tab, In progress. White on it; ink on it in dark. |
| `--color-accent-hover` | #1F2B6B | #BEC6F8 | The accent under the pointer. |
| `--color-selected` | #E8EAF5 | #232849 | A selected row, the active project. |
| `--color-link`, `--color-focus` | #2A3A8C | #B6BFF8 | Links and focus rings. |
| `--color-weft` | #FF5B23 | #FF5B23 | The thread that just moved. Never a button. |
| `--color-bg` | #FFFFFF | #121316 | The canvas. The design test expects exactly these two values. |
| `--color-raised` | #F4F4F6 | #24262B | Columns, the sidebar. |
| `--color-text` | #16171B | #F1F1F3 | Text. |
| `--color-muted` | #62646C | #A4A6AD | Secondary text. |

## Threads

Each column's status category has a thread colour. It runs under the column's name and down every card in it.

| Thread | Light | Dark |
|---|---|---|
| `--color-thread-todo` | #B8BAC1 | #6B6E76 |
| `--color-thread-progress` | #2A3A8C | #A3AEF5 |
| `--color-thread-review` | #E3A42B | #E3A42B |
| `--color-thread-done` | #1E9E5A | #3DBE76 |

A thread is a mark, not text. Every status also has a shape and a word: a ring for To do, a half-filled ring for In progress, three quarters for Review, and a filled tick for Done.

## Status

Chartaab's four status colours stay: green for done, amber for waiting and review, red for errors and overdue dates, and indigo for information and In progress. Every pair is measured in `tokens/contrast.txt`, and all of them pass.

{{asset data/contrast}}
