const statusEl = document.getElementById("status");
const resultsEl = document.getElementById("results");
const indexBtn = document.getElementById("indexBtn");
const searchBtn = document.getElementById("searchBtn");
const healthBtn = document.getElementById("healthBtn");
const queryInput = document.getElementById("query");
const memoryForm = document.getElementById("memoryForm");
const memoryTitle = document.getElementById("memoryTitle");
const memoryContent = document.getElementById("memoryContent");

function setStatus(message) {
  statusEl.textContent = message;
}

function renderResults(results) {
  resultsEl.innerHTML = "";
  if (!results || results.length === 0) {
    resultsEl.innerHTML = `
      <div class="empty">
        <h2>No results yet</h2>
        <p>Try a different query or re-index your memory.</p>
      </div>
    `;
    return;
  }

  results.forEach((item) => {
    const card = document.createElement("div");
    card.className = "result-card";
    card.innerHTML = `
      <h4>${item.path.split("/").slice(-1)[0]}</h4>
      <div class="result-meta">
        <span>${item.path}</span>
        <span>Lines ${item.startLine}–${item.endLine}</span>
        <span>Score ${item.score.toFixed(3)}</span>
      </div>
      <div class="result-snippet">${item.text}</div>
    `;
    resultsEl.appendChild(card);
  });
}

indexBtn.addEventListener("click", async () => {
  setStatus("Indexing memory...");
  try {
    const res = await fetch("/api/index", { method: "POST" });
    const data = await res.json();
    if (!data.ok) {
      throw new Error(data.error || "Index failed");
    }
    setStatus("Index complete. Ready to search.");
  } catch (err) {
    setStatus(`Index failed: ${err.message}`);
  }
});

healthBtn.addEventListener("click", async () => {
  setStatus("Checking system...");
  try {
    const res = await fetch("/api/health");
    const data = await res.json();
    setStatus(data.ok ? "System online." : "System not available.");
  } catch (err) {
    setStatus("System not available.");
  }
});

searchBtn.addEventListener("click", async () => {
  const query = queryInput.value.trim();
  if (!query) {
    setStatus("Enter a query first.");
    return;
  }
  setStatus("Searching memory...");
  try {
    const res = await fetch("/api/search", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ query }),
    });
    const data = await res.json();
    if (!data.ok) {
      throw new Error(data.error || "Search failed");
    }
    renderResults(data.results);
    setStatus(`Found ${data.results.length} results.`);
  } catch (err) {
    setStatus(`Search failed: ${err.message}`);
  }
});

queryInput.addEventListener("keydown", (event) => {
  if (event.key === "Enter") {
    searchBtn.click();
  }
});

memoryForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  const content = memoryContent.value.trim();
  const title = memoryTitle.value.trim();
  if (!content) {
    setStatus("Add some memory text first.");
    return;
  }
  setStatus("Saving memory and indexing...");
  try {
    const res = await fetch("/api/memory", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ content, title, index: true }),
    });
    const data = await res.json();
    if (!data.ok) {
      throw new Error(data.error || "Save failed");
    }
    memoryContent.value = "";
    memoryTitle.value = "";
    setStatus("Memory saved and indexed.");
  } catch (err) {
    setStatus(`Save failed: ${err.message}`);
  }
});
