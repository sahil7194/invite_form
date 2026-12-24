# Candidate verification form

The page a candidate opens from the invite email to fill in their details for background
verification. Built with Angular 22, Tailwind v4 and the same zard components and theme
as `bgv_frontend`.

```bash
npm install
npm start            # http://localhost:4200
```

## The API

The form talks to the backend's public candidate API, `/api/public/invites/{token}/…`
(see `docs/candidate-api-contract.md`). The API base URL is in `src/environments/`:
`env.ts` (local, `http://localhost:8080/api`), `env-stg.ts` and `env-prod.ts`.
`npm run build` (what Railpack runs) builds with the staging settings into
`dist/invite_form/browser`; `npm run build:prod` uses `env-prod.ts`, which still has a
placeholder address.

To try it locally, run the backend, then create an invite from the console
(`POST /api/candidate-invites/send`); its `form_url` opens the form. Point the backend's
`FORM_BASE_URL` at this app's address.

| URL | Shows |
| --- | --- |
| `/v/<token>` | The invite: welcome, the steps, review, submit; or "done" once submitted |
| `/link-expired` | The token's invite has expired |
| `/link-invalid` | The server doesn't know the token; with `?reason=error` it offers a retry instead |
| `/` | Home: the last link opened on this device, or "link not valid" |
| any other path | Page not found, then home after 2 seconds |

## How it fits together

- `core/invite.service.ts`: the API calls.
- `core/invite-store.ts`: every step's form, built from the config's counts and options; prefill,
  restore from the server, draft autosave (`complete: false`) and Save and continue (`complete: true`).
- `core/guards.ts`: loads the token, sends expired, submitted and bad links to their pages,
  and stops a candidate skipping past an unfinished step.
- `core/steps.ts`: how each step looks; which steps show, and their min/max and options, come from the config.
- `features/shell`: header, step list, Back / Save and continue, used by every step.
- `features/steps/*`: one component per step, fields only.
