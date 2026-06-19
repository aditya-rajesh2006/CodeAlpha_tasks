const peopleList = document.getElementById("peopleList");

async function loadPeople() {
  await refreshSession();
  const users = await api("/api/users");

  peopleList.innerHTML = users
    .map((user) => {
      const isMine = currentUser && currentUser.id === user.id;
      return `
        <article class="person-card">
          <div class="profile-main">
            <img class="avatar" src="${user.avatar}" alt="${escapeHtml(user.name)}">
            <div class="person-meta">
              <a href="profile.html?id=${user.id}"><strong>${escapeHtml(user.name)}</strong></a>
              <p class="muted">@${escapeHtml(user.username)}</p>
              <p>${escapeHtml(user.bio)}</p>
              <p class="muted">${user.followers} followers</p>
            </div>
          </div>
          ${!isMine && currentUser ? `
            <button data-follow="${user.id}" class="${user.followedByMe ? "" : "secondary"}">
              ${user.followedByMe ? "Following" : "Follow"}
            </button>
          ` : ""}
        </article>
      `;
    })
    .join("");

  peopleList.querySelectorAll("[data-follow]").forEach((button) => {
    button.addEventListener("click", async () => {
      try {
        await api(`/api/users/${button.dataset.follow}/follow`, { method: "POST" });
        await loadPeople();
      } catch (error) {
        window.location.href = "login.html";
      }
    });
  });
}

loadPeople().catch(() => {
  peopleList.innerHTML = '<p class="empty-state">Unable to load people.</p>';
});
