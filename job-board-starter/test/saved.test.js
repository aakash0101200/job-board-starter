import { test, describe, beforeEach, afterEach } from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { createApp } from "../server.js";

describe("Saved jobs API", () => {
  let tempDir;
  let savedPath;
  let server;
  let baseUrl;

  beforeEach(async () => {
    tempDir = await mkdtemp(join(tmpdir(), "job-board-test-"));
    savedPath = join(tempDir, "saved-jobs.json");
    server = createApp({ savedPath });

    await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
    const { port } = server.address();
    baseUrl = `http://127.0.0.1:${port}`;
  });

  afterEach(async () => {
    await new Promise((resolve) => server.close(resolve));
    await rm(tempDir, { recursive: true, force: true });
  });

  test("GET /api/saved returns an empty list initially", async () => {
    const res = await fetch(`${baseUrl}/api/saved`);
    assert.equal(res.status, 200);
    assert.deepEqual(await res.json(), []);
  });

  test("POST /api/saved saves a valid job and GET /api/saved lists it", async () => {
    const postRes = await fetch(`${baseUrl}/api/saved`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ jobId: "j1" }),
    });
    assert.equal(postRes.status, 201);
    const created = await postRes.json();
    assert.equal(created.length, 1);
    assert.equal(created[0].id, "j1");

    const getRes = await fetch(`${baseUrl}/api/saved`);
    const list = await getRes.json();
    assert.equal(list.length, 1);
    assert.equal(list[0].id, "j1");
  });

  test("saving the same job twice keeps only one copy", async () => {
    await fetch(`${baseUrl}/api/saved`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ jobId: "j2" }),
    });

    const secondRes = await fetch(`${baseUrl}/api/saved`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ jobId: "j2" }),
    });

    assert.equal(secondRes.status, 200);
    const list = await secondRes.json();
    assert.equal(list.length, 1);
    assert.equal(list[0].id, "j2");
  });

  test("POST /api/saved returns 404 for an unknown job id and 400 for invalid input", async () => {
    const unknownRes = await fetch(`${baseUrl}/api/saved`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ jobId: "does-not-exist" }),
    });
    assert.equal(unknownRes.status, 404);
    const unknownBody = await unknownRes.json();
    assert.match(unknownBody.error, /unknown job id/i);

    const missingRes = await fetch(`${baseUrl}/api/saved`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({}),
    });
    assert.equal(missingRes.status, 400);

    const badJsonRes = await fetch(`${baseUrl}/api/saved`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: "{bad-json",
    });
    assert.equal(badJsonRes.status, 400);
  });

  test("DELETE /api/saved/:jobId removes the job from saved list", async () => {
    await fetch(`${baseUrl}/api/saved`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ jobId: "j1" }),
    });
    await fetch(`${baseUrl}/api/saved`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ jobId: "j3" }),
    });

    const delRes = await fetch(`${baseUrl}/api/saved/j1`, { method: "DELETE" });
    assert.equal(delRes.status, 200);
    const remaining = await delRes.json();
    assert.deepEqual(remaining.map((j) => j.id), ["j3"]);
  });

  test("saved jobs persist across server restarts", async () => {
    await fetch(`${baseUrl}/api/saved`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ jobId: "j4" }),
    });

    // Restart server pointing at the same JSON file
    await new Promise((resolve) => server.close(resolve));
    server = createApp({ savedPath });
    await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
    const { port } = server.address();

    const res = await fetch(`http://127.0.0.1:${port}/api/saved`);
    const list = await res.json();
    assert.deepEqual(list.map((j) => j.id), ["j4"]);
  });
});