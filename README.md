# Candidate verification form

The page a candidate opens from the invite email to fill in their details for background
verification. Built with Angular 22, Tailwind v4 and the same zard components and theme
as `bgv_frontend`.

```bash
npm install
npm start            # http://localhost:4200
```

## Demo links

The backend has no candidate-facing endpoints yet, so `src/app/core/invite.service.ts`
is a mock with the same shapes. Drafts and submissions are kept in `localStorage`.

| URL | Shows |
| --- | --- |
| `/v/demo` | An open invite: welcome, the steps, review, submit |
| `/v/expired` | Link expired |
| `/v/submitted` | Already submitted |
| `/v/anything-else` | Link not valid |
| `/` | Home: the last link opened on this device, or "link not valid" |
| any other path | Page not found, then home after 2 seconds |

To start the demo again, clear the site's `localStorage`.

## How it fits together

- `core/invite-store.ts`: every step's form, prefill from the invite, draft autosave.
- `core/guards.ts`: loads the token, sends expired, submitted and bad links to their pages,
  and stops a candidate skipping past an unfinished step.
- `core/steps.ts`: the steps; a step shows only when the candidate's lot asked for that check.
- `features/shell`: header, step list, Back / Save and continue, used by every step.
- `features/steps/*`: one component per step, fields only.
