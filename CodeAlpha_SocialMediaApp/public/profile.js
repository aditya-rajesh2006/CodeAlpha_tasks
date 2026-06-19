const profileHeader = document.getElementById("profileHeader");
const profilePosts = document.getElementById("profilePosts");
const profileId = new URLSearchParams(window.location.search).get("id");

async function loadProfile() {
  await refreshSession();
  const id = profileId || (currentUser && currentUser.id);
  if (!id) {
    window.location.href = "login.html";
    return;
  }

  const { profile, posts } = await api(`/api/users/${id}`);
  const isMine = currentUser && currentUser.id === profile.id;

  profileHeader.innerHTML = `
    <div class="profile-main">
      <img class="avatar" src="${profile.avatar}" alt="${escapeHtml(profile.name)}">
      <div>
        <h1>${escapeHtml(profile.name)}</h1>
        <p class="muted">@${escapeHtml(profile.username)}</p>
      </div>
    </div>
    <p>${escapeHtml(profile.bio)}</p>
    <div class="stats">
      <span class="stat">${profile.followers} followers</span>
      <span class="stat">${profile.following} following</span>
      <span class="stat">${posts.length} posts</span>
    </div>
    ${!isMine && currentUser ? `
      <button data-follow="${profile.id}">${profile.followedByMe ? "Following" : "Follow"}</button>
    ` : ""}
  `;

  profilePosts.innerHTML = posts.length
    ? posts.map(renderPost).join("")
    : '<p class="empty-state">No posts from this profile yet.</p>';

  wirePostActions(document, loadProfile);
}

loadProfile().catch((error) => {
  profileHeader.innerHTML = `<p class="empty-state">${error.message}</p>`;
});
