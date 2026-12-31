// Reading and updating saved jobs in a JSON file.
import { readFile, writeFile } from "node:fs/promises";
import { findJob } from "./jobs.js";

const DEFAULT_SAVED_PATH = new URL("../saved-jobs.json", import.meta.url);

export async function loadSavedIds(path = DEFAULT_SAVED_PATH) {
  try {
    const raw = await readFile(path, "utf8");
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch (err) {
    if (err.code === "ENOENT") return [];
    throw err;
  }
}

async function writeSavedIds(ids, path = DEFAULT_SAVED_PATH) {
  await writeFile(path, `${JSON.stringify(ids, null, 2)}\n`, "utf8");
}

export async function getSavedJobs(jobs, path = DEFAULT_SAVED_PATH) {
  const ids = await loadSavedIds(path);
  return ids.map((id) => findJob(jobs, id)).filter(Boolean);
}

export async function saveJobId(jobs, jobId, path = DEFAULT_SAVED_PATH) {
  const id = typeof jobId === "string" ? jobId.trim() : "";
  if (!id) {
    return { error: "jobId is required", status: 400 };
  }

  const job = findJob(jobs, id);
  if (!job) {
    return { error: `Unknown job id: ${id}`, status: 404 };
  }

  const ids = await loadSavedIds(path);
  const alreadySaved = ids.includes(id);

  if (!alreadySaved) {
    ids.push(id);
    await writeSavedIds(ids, path);
  }

  return { job, saved: await getSavedJobs(jobs, path), created: !alreadySaved };
}

export async function removeSavedJobId(jobs, jobId, path = DEFAULT_SAVED_PATH) {
  const id = typeof jobId === "string" ? jobId.trim() : "";
  if (!id) {
    return { error: "jobId is required", status: 400 };
  }

  const ids = await loadSavedIds(path);
  const nextIds = ids.filter((savedId) => savedId !== id);

  if (nextIds.length !== ids.length) {
    await writeSavedIds(nextIds, path);
  }

  return { saved: await getSavedJobs(jobs, path) };
}