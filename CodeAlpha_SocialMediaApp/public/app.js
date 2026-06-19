let currentUser = null;

async function api(path, options = {}) {
  const response = await fetch(path, {
    headers: { "Content-Type": "application/json", ...(options.headers || {}) },
    ...options
  });
  const data = await response.json();
  if (!response.ok) throw new Error(data.error || "Something went wrong.");
  return data;
}

function escapeHtml(value) {
  return String(value || "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

function formatDate(value) {
  return new Date(value).toLocaleString();
}

async function refreshSession() {
  const { user } = await api("/api/me");
  currentUser = user;

  const authLink = document.getElementById("authLink");
  const profileLink = document.getElementById("profileLink");

  if (profileLink) {
    profileLink.href = user ? `profile.html?id=${user.id}` : "login.html";
  }

  if (!authLink) return user;

  if (!user) {
    authLink.textContent = "Login";
    authLink.href = "login.html";
    return user;
  }

  authLink.textContent = `Logout (${user.username})`;
  authLink.href = "#";
  authLink.addEventListener("click", async (event) => {
    event.preventDefault();
    await api("/api/logout", { method: "POST" });
    window.location.href = "index.html";
  });

  return user;
}

function renderPost(post) {
  const isMine = currentUser && currentUser.id === post.authorId;
  return `
    <article class="post-card" data-post="${post.id}">
      <div class="post-top">
        <img class="avatar" src="${post.authorAvatar}" alt="${escapeHtml(post.authorName)}">
        <div>
          <a href="profile.html?id=${post.authorId}"><strong>${escapeHtml(post.authorName)}</strong></a>
          <p class="muted">@${escapeHtml(post.authorUsername)} · ${formatDate(post.createdAt)}</p>
        </div>
      </div>
      <p>${escapeHtml(post.body)}</p>
      ${post.image ? `<img class="post-image" src="${escapeHtml(post.image)}" alt="Post image">` : ""}
      <div class="post-actions">
        <button data-like="${post.id}" class="${post.likedByMe ? "" : "secondary"}">
          ${post.likedByMe ? "Liked" : "Like"} · <span>${post.likeCount}</span>
        </button>
        ${!isMine && currentUser ? `
          <button class="secondary" data-follow="${post.authorId}">
            ${post.followingAuthor ? "Following" : "Follow"}
          </button>
        ` : ""}
      </div>
      <div class="comments">
        ${post.comments.map(renderComment).join("")}
        <form class="comment-form" data-comment-form="${post.id}">
          <input name="body" placeholder="Write a comment" required>
          <button type="submit">Comment</button>
        </form>
      </div>
    </article>
  `;
}

function renderComment(comment) {
  return `
    <div class="comment">
      <img class="avatar" src="${comment.authorAvatar}" alt="${escapeHtml(comment.authorName)}">
      <p><strong>${escapeHtml(comment.authorName)}</strong> ${escapeHtml(comment.body)}</p>
    </div>
  `;
}

function wirePostActions(container, reload) {
  container.querySelectorAll("[data-like]").forEach((button) => {
    button.addEventListener("click", async () => {
      try {
        await api(`/api/posts/${button.dataset.like}/like`, { method: "POST" });
        await reload();
      } catch (error) {
        window.location.href = "login.html";
      }
    });
  });

  container.querySelectorAll("[data-follow]").forEach((button) => {
    button.addEventListener("click", async () => {
      try {
        await api(`/api/users/${button.dataset.follow}/follow`, { method: "POST" });
        await reload();
      } catch (error) {
        window.location.href = "login.html";
      }
    });
  });

  container.querySelectorAll("[data-comment-form]").forEach((form) => {
    form.addEventListener("submit", async (event) => {
      event.preventDefault();
      const formData = new FormData(form);
      try {
        await api(`/api/posts/${form.dataset.commentForm}/comments`, {
          method: "POST",
          body: JSON.stringify({ body: formData.get("body") })
        });
        await reload();
      } catch (error) {
        window.location.href = "login.html";
      }
    });
  });
}
