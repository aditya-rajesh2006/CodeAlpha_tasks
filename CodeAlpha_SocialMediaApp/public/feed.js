const feed = document.getElementById("feed");
const postForm = document.getElementById("postForm");
const postMessage = document.getElementById("postMessage");
const peoplePreview = document.getElementById("peoplePreview");

async function loadFeed() {
  await refreshSession();
  postForm.style.display = currentUser ? "grid" : "none";

  const posts = await api("/api/posts");
  feed.innerHTML = posts.length
    ? posts.map(renderPost).join("")
    : '<p class="empty-state">No posts yet.</p>';
  wirePostActions(feed, loadFeed);
}

async function loadPeoplePreview() {
  const users = await api("/api/users");
  peoplePreview.innerHTML = users
    .slice(0, 4)
    .map(
      (user) => `
        <article class="person-card">
          <img class="avatar" src="${user.avatar}" alt="${escapeHtml(user.name)}">
          <div class="person-meta">
            <a href="profile.html?id=${user.id}"><strong>${escapeHtml(user.name)}</strong></a>
            <p class="muted">@${escapeHtml(user.username)} · ${user.followers} followers</p>
          </div>
        </article>
      `
    )
    .join("");
}

postForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  postMessage.textContent = "";

  const formData = new FormData(postForm);
  try {
    await api("/api/posts", {
      method: "POST",
      body: JSON.stringify({
        body: formData.get("body"),
        image: formData.get("image")
      })
    });
    postForm.reset();
    postMessage.classList.add("success");
    postMessage.textContent = "Posted successfully.";
    await loadFeed();
  } catch (error) {
    postMessage.classList.remove("success");
    postMessage.textContent = error.message;
  }
});

loadFeed().catch(() => {
  feed.innerHTML = '<p class="empty-state">Unable to load the feed.</p>';
});
loadPeoplePreview();
