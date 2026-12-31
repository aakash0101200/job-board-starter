const list = document.getElementById("jobs");
const savedList = document.getElementById("saved-jobs");
const search = document.getElementById("search");
const errorBox = document.getElementById("error");

let savedJobs = [];

function formatJob(job) {
  return `${job.title} at ${job.company}, ${job.location}. Rs ${job.stipend.toLocaleString("en-IN")} a month.`;
}

function showError(message) {
  if (!message) {
    errorBox.hidden = true;
    errorBox.textContent = "";
    return;
  }
  errorBox.hidden = false;
  errorBox.textContent = message;
}

function renderSaved() {
  savedList.innerHTML = "";

  if (savedJobs.length === 0) {
    const empty = document.createElement("li");
    empty.className = "muted";
    empty.textContent = "No saved jobs yet.";
    savedList.append(empty);
    return;
  }

  for (const job of savedJobs) {
    const li = document.createElement("li");

    const text = document.createElement("span");
    text.textContent = formatJob(job);

    const removeBtn = document.createElement("button");
    removeBtn.type = "button";
    removeBtn.textContent = "Remove";
    removeBtn.addEventListener("click", () => removeJob(job.id));

    li.append(text, removeBtn);
    savedList.append(li);
  }
}

async function show(query = "") {
  const res = await fetch(`/api/jobs?q=${encodeURIComponent(query)}`);
  const jobs = await res.json();
  const savedIds = new Set(savedJobs.map((j) => j.id));

  list.innerHTML = "";
  for (const job of jobs) {
    const li = document.createElement("li");

    const text = document.createElement("span");
    text.textContent = formatJob(job);

    const saveBtn = document.createElement("button");
    saveBtn.type = "button";
    const isSaved = savedIds.has(job.id);
    saveBtn.textContent = isSaved ? "Saved" : "Save";
    saveBtn.disabled = isSaved;
    saveBtn.addEventListener("click", () => saveJob(job.id));

    li.append(text, saveBtn);
    list.append(li);
  }
}

async function loadSaved() {
  const res = await fetch("/api/saved");
  savedJobs = await res.json();
  renderSaved();
}

async function saveJob(jobId) {
  showError("");
  const res = await fetch("/api/saved", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ jobId }),
  });

  const data = await res.json();
  if (!res.ok) {
    showError(data.error || "Could not save job.");
    return;
  }

  savedJobs = data;
  renderSaved();
  await show(search.value);
}

async function removeJob(jobId) {
  showError("");
  const res = await fetch(`/api/saved/${encodeURIComponent(jobId)}`, {
    method: "DELETE",
  });

  const data = await res.json();
  if (!res.ok) {
    showError(data.error || "Could not remove job.");
    return;
  }

  savedJobs = data;
  renderSaved();
  await show(search.value);
}

search.addEventListener("input", () => show(search.value));

await loadSaved();
await show();