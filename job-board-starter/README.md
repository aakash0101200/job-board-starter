# Job board starter

A small job board for an insiderOne work sample. It is made up: the jobs and
companies are not real.

## Run it

You need Node 20 or newer. There are no packages to install.

```
npm start      # then open http://localhost:3000
npm test       # runs the tests in test/
```

## What is here

- `server.js`: the web server. `GET /api/jobs?q=` lists jobs, `GET /` serves the page.
- `lib/jobs.js`: reading and searching the jobs. Pure functions.
- `jobs.json`: the jobs.
- `public/`: the page and its script.
- `test/`: tests, using Node's built-in test runner.

## Your task

See the work sample brief on insiderOne: add saved jobs (save, list, remove),
with tests, and add a short section to this README about what you built.

## Saved jobs implementation

### What was built

- **JSON Storage (`lib/saved.js`)**: File-backed persistence (`saved-jobs.json`) storing deduplicated job IDs and hydrating full job details from `jobs.json`.
- **REST API (`server.js`)**:
  - `GET /api/saved` — returns the list of saved job objects.
  - `POST /api/saved` — validates `{ "jobId": "..." }`, rejects missing/unknown IDs (`400`/`404`) or invalid JSON (`400`), deduplicates repeat saves, and persists to disk.
  - `DELETE /api/saved/:jobId` — removes a job from the saved list and returns the updated list.
- **UI (`public/index.html`, `public/app.js`)**: Added a **Saved jobs** section with **Remove** buttons, **Save** / **Saved** buttons on every job item, and persistence across page reloads.
- **Automated Tests (`test/saved.test.js`)**: Integration tests using `node:test` against temporary JSON files covering initial empty state, saving, deduplication, unknown/malformed payloads, deletion, and persistence across server restarts.

### Key technical decision & why

- **Storing only job IDs in `saved-jobs.json` rather than full job objects**: `jobs.json` stays the single source of truth for titles, companies, and stipends so saved records never drift out of sync, while keeping the persistence layer minimal. `createApp({ savedPath })` accepts a custom file path so tests run in isolation without mutating dev data.

### What I would do next

- **Atomic / serialized file writes**: Queue concurrent writes (or write to a temp file and rename) so simultaneous `POST`/`DELETE` requests cannot race on `saved-jobs.json`.
- **Per-user scoping**: Tie saved jobs to authenticated user sessions or accounts rather than a single global file.

### Tool disclosure

- An AI coding assistant was used to help scaffold HTTP test cases, and the README documentation;

## all code was reviewed, adapted to the starter app's conventions, and verified locally with `npm test` and manual browser checks.
