document.addEventListener("DOMContentLoaded", () => {
  const activitiesList = document.getElementById("activities-list");
  const activitySelect = document.getElementById("activity");
  const signupForm = document.getElementById("signup-form");
  const signupContainer = document.getElementById("signup-container");
  const loginToggle = document.getElementById("login-toggle");
  const loginForm = document.getElementById("login-form");
  const logoutButton = document.getElementById("logout-button");
  const authMessage = document.getElementById("auth-message");
  let isTeacher = false;
  let loginOpen = false;

  function showAuthMessage(message, type = "info") {
    authMessage.textContent = message;
    authMessage.className = message ? type : "hidden";
  }

  function updateAuthUI() {
    signupContainer.classList.toggle("hidden", !isTeacher);
    loginToggle.classList.toggle("hidden", isTeacher);
    loginToggle.setAttribute("aria-expanded", String(loginOpen));
    loginForm.classList.toggle("hidden", isTeacher || !loginOpen);
    logoutButton.classList.toggle("hidden", !isTeacher);
    document.querySelectorAll(".delete-btn").forEach((button) => {
      button.classList.toggle("hidden", !isTeacher);
    });
  }

  async function fetchAuthSession() {
    try {
      const response = await fetch("/auth/session");
      const session = await response.json();
      if (!response.ok) {
        throw new Error(session.detail || "Could not check teacher login.");
      }

      isTeacher = session.authenticated;
      loginToggle.disabled = !session.available;
      if (!session.available) {
        showAuthMessage(
          "Teacher login is not configured. Contact a school administrator.",
          "error"
        );
      }
    } catch (error) {
      isTeacher = false;
      loginToggle.disabled = true;
      showAuthMessage("Could not check teacher login. Please refresh the page.", "error");
      console.error("Error checking teacher session:", error);
    }

    updateAuthUI();
  }

  async function fetchActivities() {
    try {
      const response = await fetch("/activities");
      const activities = await response.json();
      if (!response.ok) {
        throw new Error(activities.detail || "Could not load activities.");
      }

      activitiesList.innerHTML = "";
      const placeholder = activitySelect.options[0];
      activitySelect.replaceChildren(placeholder);

      Object.entries(activities).forEach(([name, details]) => {
        const activityCard = document.createElement("div");
        activityCard.className = "activity-card";

        const spotsLeft =
          details.max_participants - details.participants.length;
        const participantsHTML =
          details.participants.length > 0
            ? `<div class="participants-section">
                <h5>Participants:</h5>
                <ul class="participants-list">
                  ${details.participants
                    .map(
                      (email) =>
                        `<li><span class="participant-email">${email}</span>${
                          isTeacher
                            ? `<button class="delete-btn" data-activity="${name}" data-email="${email}" aria-label="Unregister ${email}">Remove</button>`
                            : ""
                        }</li>`
                    )
                    .join("")}
                </ul>
              </div>`
            : "<p><em>No participants yet</em></p>";

        activityCard.innerHTML = `
          <h4>${name}</h4>
          <p>${details.description}</p>
          <p><strong>Schedule:</strong> ${details.schedule}</p>
          <p><strong>Availability:</strong> ${spotsLeft} spots left</p>
          <div class="participants-container">${participantsHTML}</div>
        `;

        activitiesList.appendChild(activityCard);

        const option = document.createElement("option");
        option.value = name;
        option.textContent = name;
        activitySelect.appendChild(option);
      });

      document.querySelectorAll(".delete-btn").forEach((button) => {
        button.addEventListener("click", handleUnregister);
      });
    } catch (error) {
      activitiesList.innerHTML =
        "<p>Failed to load activities. Please try again later.</p>";
      console.error("Error fetching activities:", error);
    }
  }

  async function handleUnregister(event) {
    const button = event.currentTarget;
    const activity = button.getAttribute("data-activity");
    const email = button.getAttribute("data-email");

    try {
      const response = await fetch(
        `/activities/${encodeURIComponent(
          activity
        )}/unregister?email=${encodeURIComponent(email)}`,
        { method: "DELETE" }
      );
      const result = await response.json();
      if (!response.ok) {
        throw new Error(result.detail || "Could not unregister student.");
      }

      showAuthMessage(result.message, "success");
      await fetchActivities();
    } catch (error) {
      showAuthMessage(error.message || "Failed to unregister. Please try again.", "error");
      console.error("Error unregistering:", error);
    }
  }

  loginToggle.addEventListener("click", () => {
    loginOpen = !loginOpen;
    updateAuthUI();
    if (loginOpen) {
      document.getElementById("teacher-username").focus();
    }
  });

  loginForm.addEventListener("submit", async (event) => {
    event.preventDefault();
    const formData = new FormData(loginForm);

    try {
      const response = await fetch("/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          username: formData.get("username"),
          password: formData.get("password"),
        }),
      });
      const result = await response.json();
      if (!response.ok) {
        throw new Error(result.detail || "Could not log in.");
      }

      isTeacher = true;
      loginOpen = false;
      loginForm.reset();
      showAuthMessage("Teacher login successful.", "success");
      updateAuthUI();
      await fetchActivities();
    } catch (error) {
      showAuthMessage(error.message || "Could not log in.", "error");
    }
  });

  logoutButton.addEventListener("click", async () => {
    try {
      const response = await fetch("/auth/logout", { method: "POST" });
      const result = await response.json();
      if (!response.ok) {
        throw new Error(result.detail || "Could not log out.");
      }

      isTeacher = false;
      showAuthMessage("Logged out.", "info");
      updateAuthUI();
      await fetchActivities();
    } catch (error) {
      showAuthMessage(error.message || "Could not log out.", "error");
    }
  });

  signupForm.addEventListener("submit", async (event) => {
    event.preventDefault();

    const email = document.getElementById("email").value;
    const activity = activitySelect.value;

    try {
      const response = await fetch(
        `/activities/${encodeURIComponent(
          activity
        )}/signup?email=${encodeURIComponent(email)}`,
        { method: "POST" }
      );
      const result = await response.json();
      if (!response.ok) {
        throw new Error(result.detail || "Could not sign up student.");
      }

      showAuthMessage(result.message, "success");
      signupForm.reset();
      await fetchActivities();
    } catch (error) {
      showAuthMessage(error.message || "Failed to sign up. Please try again.", "error");
      console.error("Error signing up:", error);
    }
  });

  fetchAuthSession().then(fetchActivities);
});
