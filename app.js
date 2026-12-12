import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { SUPABASE_PUBLISHABLE_KEY, SUPABASE_URL } from "./config.js";

const supabase = createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY);

// State
let state = {
  user: null,
  workspaces: [],
  members: [],
  profiles: [],
  invites: [],
  activeTab: "workspaces",
};

const ROLE_LABELS = {
  lawyer: "Адвокат",
  client: "Клієнт",
  super_admin: "Super Admin",
  unassigned: "Без простору",
};

const DOTS_ICON_SVG = `<svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><circle cx="5" cy="12" r="2"/><circle cx="12" cy="12" r="2"/><circle cx="19" cy="12" r="2"/></svg>`;

function closeAllDropdowns() {
  document.querySelectorAll(".dropdown-menu:not(.hidden)").forEach((menu) => {
    menu.classList.add("hidden");
  });
  document
    .querySelectorAll('.icon-dots-btn[aria-expanded="true"]')
    .forEach((btn) => btn.setAttribute("aria-expanded", "false"));
}

function toggleDropdownMenu(triggerBtn) {
  const menu = triggerBtn.nextElementSibling;
  if (!menu || !menu.classList.contains("dropdown-menu")) return;
  const isOpen = !menu.classList.contains("hidden");
  closeAllDropdowns();
  if (isOpen) return;

  menu.classList.remove("hidden");
  triggerBtn.setAttribute("aria-expanded", "true");

  // Position menu using viewport coordinates so table overflow never clips it
  const rect = triggerBtn.getBoundingClientRect();
  const menuRect = menu.getBoundingClientRect();
  let left = rect.right - menuRect.width;
  if (left < 8) left = 8;
  let top = rect.bottom + 6;
  if (top + menuRect.height > window.innerHeight - 8) {
    top = Math.max(8, rect.top - menuRect.height - 6);
  }
  menu.style.left = `${left}px`;
  menu.style.top = `${top}px`;
}

document.addEventListener("click", (e) => {
  const trigger = e.target.closest(".icon-dots-btn");
  if (trigger) {
    e.stopPropagation();
    toggleDropdownMenu(trigger);
    return;
  }
  if (!e.target.closest(".dropdown-menu")) {
    closeAllDropdowns();
  }
});

document.addEventListener("keydown", (e) => {
  if (e.key === "Escape") closeAllDropdowns();
});
window.addEventListener("scroll", closeAllDropdowns, true);
window.addEventListener("resize", closeAllDropdowns);

// DOM refs
const authView = document.getElementById("auth-view");
const appView = document.getElementById("app-view");
const authError = document.getElementById("auth-error");
const loginForm = document.getElementById("login-form");
const loginEmail = document.getElementById("login-email");
const loginPassword = document.getElementById("login-password");
const loginSubmit = document.getElementById("login-submit");

const adminEmailLabel = document.getElementById("admin-email-label");
const refreshBtn = document.getElementById("refresh-btn");
const logoutBtn = document.getElementById("logout-btn");
const statsGrid = document.getElementById("stats-grid");
const workspacesList = document.getElementById("workspaces-list");
const usersTableBody = document.getElementById("users-table-body");

const userSearch = document.getElementById("user-search");
const userRoleFilter = document.getElementById("user-role-filter");
const userStatusFilter = document.getElementById("user-status-filter");

// Modals
const createWsModal = document.getElementById("create-ws-modal");
const createWsForm = document.getElementById("create-ws-form");
const createWsError = document.getElementById("create-ws-error");
const lawyersInputs = document.getElementById("lawyers-inputs");
const addLawyerRowBtn = document.getElementById("add-lawyer-row-btn");
const openCreateWsBtn = document.getElementById("open-create-ws-btn");
const cancelCreateWsBtn = document.getElementById("cancel-create-ws");
const submitCreateWsBtn = document.getElementById("submit-create-ws");

const addLawyerModal = document.getElementById("add-lawyer-modal");
const addLawyerForm = document.getElementById("add-lawyer-form");
const addLawyerError = document.getElementById("add-lawyer-error");
const addLawyerWsId = document.getElementById("add-lawyer-ws-id");
const addLawyerEmail = document.getElementById("add-lawyer-email");
const addLawyerName = document.getElementById("add-lawyer-name");
const addLawyerTitle = document.getElementById("add-lawyer-modal-title");
const cancelAddLawyerBtn = document.getElementById("cancel-add-lawyer");
const submitAddLawyerBtn = document.getElementById("submit-add-lawyer");

const editUserModal = document.getElementById("edit-user-modal");
const editUserForm = document.getElementById("edit-user-form");
const editUserError = document.getElementById("edit-user-error");
const editUserId = document.getElementById("edit-user-id");
const editUserName = document.getElementById("edit-user-name");
const editUserEmail = document.getElementById("edit-user-email");
const cancelEditUserBtn = document.getElementById("cancel-edit-user");
const submitEditUserBtn = document.getElementById("submit-edit-user");

const confirmModal = document.getElementById("confirm-modal");
const confirmModalTitle = document.getElementById("confirm-modal-title");
const confirmModalBody = document.getElementById("confirm-modal-body");
const confirmModalLinkBox = document.getElementById("confirm-modal-link-box");
const confirmModalLinkInput = document.getElementById("confirm-modal-link-input");
const confirmModalError = document.getElementById("confirm-modal-error");
const confirmModalCancel = document.getElementById("confirm-modal-cancel");
const confirmModalOk = document.getElementById("confirm-modal-ok");

let confirmActionHandler = null;

function openConfirmModal({
  title,
  body,
  confirmLabel = "Підтвердити",
  confirmClass = "btn-danger",
  linkValue = null,
  onConfirm,
}) {
  confirmModalTitle.textContent = title;
  confirmModalBody.textContent = body;
  confirmModalError.classList.add("hidden");
  confirmModalOk.textContent = confirmLabel;
  confirmModalOk.className = `btn ${confirmClass}`;
  confirmModalOk.disabled = false;

  if (linkValue) {
    confirmModalLinkInput.value = linkValue;
    confirmModalLinkBox.classList.remove("hidden");
  } else {
    confirmModalLinkInput.value = "";
    confirmModalLinkBox.classList.add("hidden");
  }

  confirmActionHandler = onConfirm;
  confirmModal.classList.remove("hidden");
}

function closeConfirmModal() {
  confirmModal.classList.add("hidden");
  confirmActionHandler = null;
}

confirmModalCancel.addEventListener("click", closeConfirmModal);
confirmModalOk.addEventListener("click", async () => {
  if (!confirmActionHandler) {
    closeConfirmModal();
    return;
  }
  confirmModalError.classList.add("hidden");
  confirmModalOk.disabled = true;
  try {
    const errMsg = await confirmActionHandler();
    if (errMsg) {
      confirmModalError.textContent = errMsg;
      confirmModalError.classList.remove("hidden");
      confirmModalOk.disabled = false;
      return;
    }
    closeConfirmModal();
  } catch (err) {
    confirmModalError.textContent = err?.message || "Невідома помилка";
    confirmModalError.classList.remove("hidden");
    confirmModalOk.disabled = false;
  }
});

const toastEl = document.getElementById("toast");

let toastTimer = null;
function showToast(message) {
  toastEl.textContent = message;
  toastEl.classList.remove("hidden");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toastEl.classList.add("hidden"), 4000);
}

function escapeHtml(str) {
  return String(str ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

async function extractFunctionError(data, error) {
  if (data?.error) return data.error;
  if (!error) return null;

  const ctx = error.context;
  if (ctx && typeof ctx.clone === "function") {
    try {
      const json = await ctx.clone().json();
      if (json?.error) return json.error;
      if (json?.message) return json.message;
    } catch {
      try {
        const text = await ctx.clone().text();
        if (text) return text;
      } catch {
        // ignore body read errors
      }
    }
  }

  return error.message || "Невідома помилка";
}

function showAuthError(msg) {
  authError.textContent = msg;
  authError.classList.remove("hidden");
}

function hideAuthError() {
  authError.classList.add("hidden");
}

async function checkSession() {
  const {
    data: { session },
  } = await supabase.auth.getSession();

  if (!session) {
    authView.classList.remove("hidden");
    appView.classList.add("hidden");
    return;
  }

  const { data: profile, error } = await supabase
    .from("profiles")
    .select("id, email, full_name, is_super_admin, is_active")
    .eq("id", session.user.id)
    .maybeSingle();

  if (error || !profile || !profile.is_super_admin || !profile.is_active) {
    await supabase.auth.signOut();
    showAuthError("Доступ дозволено лише активному Super Admin.");
    authView.classList.remove("hidden");
    appView.classList.add("hidden");
    return;
  }

  state.user = profile;
  adminEmailLabel.textContent = profile.email;
  authView.classList.add("hidden");
  appView.classList.remove("hidden");
  await loadData();
}

async function loadData() {
  refreshBtn.disabled = true;
  try {
    const [wsRes, memRes, profRes, invRes] = await Promise.all([
      supabase
        .from("workspaces")
        .select("*")
        .order("created_at", { ascending: false }),
      supabase.from("workspace_members").select("*"),
      supabase
        .from("profiles")
        .select("*")
        .order("created_at", { ascending: false }),
      supabase
        .from("workspace_invites")
        .select("*")
        .order("created_at", { ascending: false }),
    ]);

    state.workspaces = wsRes.data ?? [];
    state.members = memRes.data ?? [];
    state.profiles = profRes.data ?? [];
    state.invites = invRes.data ?? [];

    renderStats();
    renderWorkspaces();
    renderUsers();
  } catch (err) {
    showToast(`Помилка завантаження: ${err.message}`);
  } finally {
    refreshBtn.disabled = false;
  }
}

function renderStats() {
  const totalWs = state.workspaces.length;
  const activeWs = state.workspaces.filter((w) => w.is_active).length;
  const lawyerMembers = state.members.filter((m) => m.role === "lawyer");
  const pendingLawyers = lawyerMembers.filter(
    (m) => m.onboarding_status === "pending"
  ).length;
  const approvedLawyers = lawyerMembers.filter(
    (m) => m.onboarding_status !== "pending"
  ).length;
  const clientMembers = state.members.filter((m) => m.role === "client");

  statsGrid.innerHTML = `
    <div class="stat-card">
      <div class="stat-label">Воркспейси</div>
      <div class="stat-value">${activeWs} / ${totalWs}</div>
    </div>
    <div class="stat-card">
      <div class="stat-label">Адвокати (Approved)</div>
      <div class="stat-value">${approvedLawyers}</div>
    </div>
    <div class="stat-card">
      <div class="stat-label">Очікують входу (Pending)</div>
      <div class="stat-value">${pendingLawyers}</div>
    </div>
    <div class="stat-card">
      <div class="stat-label">Клієнти</div>
      <div class="stat-value">${clientMembers.length}</div>
    </div>
  `;
}

function renderWorkspaces() {
  if (state.workspaces.length === 0) {
    workspacesList.innerHTML = `
      <div class="workspace-card muted-text" style="text-align:center">
        Воркспейсів поки немає. Натисніть «+ Створити воркспейс», щоб додати перший кабінет адвоката.
      </div>
    `;
    return;
  }

  const profileById = new Map(state.profiles.map((p) => [p.id, p]));

  workspacesList.innerHTML = state.workspaces
    .map((ws) => {
      const wsMembers = state.members.filter((m) => m.workspace_id === ws.id);
      const lawyers = wsMembers.filter((m) => m.role === "lawyer");
      const clientsCount = wsMembers.filter((m) => m.role === "client").length;

      const lawyersHtml =
        lawyers.length === 0
          ? `<div class="member-row muted-text">Немає прив'язаних адвокатів</div>`
          : lawyers
              .map((m) => {
                const p = profileById.get(m.user_id);
                const status = m.onboarding_status ?? "approved";
                const statusBadge =
                  status === "pending"
                    ? `<span class="badge badge-pending">Pending</span>`
                    : `<span class="badge badge-approved">Approved</span>`;

                return `
                  <div class="member-row">
                    <div>
                      <strong>${escapeHtml(p?.full_name ?? "Адвокат")}</strong>
                      <span class="muted-text" style="margin-left:8px">${escapeHtml(p?.email ?? "")}</span>
                    </div>
                    <div style="display:flex;align-items:center;gap:8px">
                      ${statusBadge}
                      ${
                        status === "pending" && p?.email
                          ? `<button class="btn btn-secondary btn-sm" data-resend-ws="${ws.id}" data-resend-email="${escapeHtml(p.email)}">Надіслати OTP</button>`
                          : ""
                      }
                    </div>
                  </div>
                `;
              })
              .join("");

      return `
        <div class="workspace-card">
          <div class="workspace-header">
            <div>
              <div class="workspace-title">
                <span>${escapeHtml(ws.title)}</span>
                <span class="badge ${ws.is_active ? "badge-active" : "badge-suspended"}">
                  ${ws.is_active ? "Активний" : "Призупинено"}
                </span>
              </div>
              <div class="workspace-meta">
                ID: ${ws.id} · Адвокатів: ${lawyers.length} · Клієнтів: ${clientsCount}
              </div>
            </div>
            <div class="action-menu-wrap">
              <button
                type="button"
                class="icon-dots-btn"
                aria-label="Дії з воркспейсом"
                aria-haspopup="menu"
                aria-expanded="false"
                title="Дії"
              >
                ${DOTS_ICON_SVG}
              </button>
              <div class="dropdown-menu hidden" role="menu">
                <button
                  type="button"
                  class="dropdown-item"
                  role="menuitem"
                  data-add-lawyer-ws="${ws.id}"
                  data-add-lawyer-title="${escapeHtml(ws.title)}"
                >
                  + Додати адвоката
                </button>
                <button
                  type="button"
                  class="dropdown-item"
                  role="menuitem"
                  data-toggle-ws="${ws.id}"
                  data-toggle-action="${ws.is_active ? "suspend" : "restore"}"
                >
                  ${ws.is_active ? "Призупинити воркспейс" : "Відновити воркспейс"}
                </button>
                <div class="dropdown-divider"></div>
                <button
                  type="button"
                  class="dropdown-item dropdown-item-danger"
                  role="menuitem"
                  data-delete-ws="${ws.id}"
                  data-delete-ws-title="${escapeHtml(ws.title)}"
                >
                  Видалити воркспейс
                </button>
              </div>
            </div>
          </div>
          <div class="member-chips">${lawyersHtml}</div>
        </div>
      `;
    })
    .join("");
}

function renderUsers() {
  const query = userSearch.value.trim().toLowerCase();
  const roleVal = userRoleFilter.value;
  const statusVal = userStatusFilter.value;

  const wsById = new Map(state.workspaces.map((w) => [w.id, w]));
  const rows = [];

  for (const p of state.profiles) {
    const memberships = state.members.filter((m) => m.user_id === p.id);
    if (memberships.length === 0) {
      rows.push({
        profile: p,
        role: p.is_super_admin ? "super_admin" : "unassigned",
        workspaceTitle: "—",
        onboardingStatus: p.needs_password_setup ? "pending" : "approved",
      });
    } else {
      for (const m of memberships) {
        rows.push({
          profile: p,
          role: m.role,
          workspaceTitle: wsById.get(m.workspace_id)?.title ?? m.workspace_id,
          onboardingStatus: m.onboarding_status ?? "approved",
        });
      }
    }
  }

  const filtered = rows.filter((r) => {
    if (
      query &&
      !r.profile.email.toLowerCase().includes(query) &&
      !r.profile.full_name.toLowerCase().includes(query)
    ) {
      return false;
    }
    if (roleVal !== "all" && r.role !== roleVal) return false;
    if (statusVal !== "all" && r.onboardingStatus !== statusVal) return false;
    return true;
  });

  if (filtered.length === 0) {
    usersTableBody.innerHTML = `
      <tr><td colspan="6" class="muted-text" style="text-align:center">Нічого не знайдено</td></tr>
    `;
    return;
  }

  usersTableBody.innerHTML = filtered
    .map((r) => {
      const isSelf = state.user?.id === r.profile.id;
      const safeName = escapeHtml(r.profile.full_name);
      const safeEmail = escapeHtml(r.profile.email);
      return `
    <tr>
      <td>
        <strong>${safeName}</strong><br/>
        <span class="muted-text">${safeEmail}</span>
      </td>
      <td><span class="badge badge-role">${escapeHtml(ROLE_LABELS[r.role] ?? r.role)}</span></td>
      <td>${escapeHtml(r.workspaceTitle)}</td>
      <td>
        <span class="badge ${r.onboardingStatus === "pending" ? "badge-pending" : "badge-approved"}">
          ${r.onboardingStatus === "pending" ? "Pending" : "Approved"}
        </span>
      </td>
      <td>
        <span class="badge ${r.profile.is_active ? "badge-active" : "badge-inactive"}">
          ${r.profile.is_active ? "Активний" : "Призупинено"}
        </span>
      </td>
      <td style="text-align: right">
        <div class="action-menu-wrap">
          <button
            type="button"
            class="icon-dots-btn"
            aria-label="Дії з користувачем"
            aria-haspopup="menu"
            aria-expanded="false"
            title="Дії"
          >
            ${DOTS_ICON_SVG}
          </button>
          <div class="dropdown-menu hidden" role="menu">
            <button
              type="button"
              class="dropdown-item"
              role="menuitem"
              data-user-action="edit_user"
              data-user-id="${r.profile.id}"
              data-user-email="${safeEmail}"
              data-user-name="${safeName}"
            >
              Редагувати
            </button>
            <button
              type="button"
              class="dropdown-item"
              role="menuitem"
              data-user-action="reset_password"
              data-user-id="${r.profile.id}"
              data-user-email="${safeEmail}"
              data-user-name="${safeName}"
              ${!r.profile.is_active ? "disabled" : ""}
            >
              Скинути пароль
            </button>
            ${
              !isSelf
                ? `
            <div class="dropdown-divider"></div>
            <button
              type="button"
              class="dropdown-item"
              role="menuitem"
              data-user-action="${r.profile.is_active ? "suspend" : "restore"}"
              data-user-id="${r.profile.id}"
              data-user-email="${safeEmail}"
              data-user-name="${safeName}"
            >
              ${r.profile.is_active ? "Призупинити доступ" : "Відновити доступ"}
            </button>
            <button
              type="button"
              class="dropdown-item dropdown-item-danger"
              role="menuitem"
              data-user-action="delete"
              data-user-id="${r.profile.id}"
              data-user-email="${safeEmail}"
              data-user-name="${safeName}"
            >
              Видалити користувача
            </button>`
                : ""
            }
          </div>
        </div>
      </td>
    </tr>
  `;
    })
    .join("");
}

// --- Dynamic Lawyer Rows in Create Workspace Modal ---
function addLawyerInputRow(email = "", name = "") {
  const row = document.createElement("div");
  row.className = "lawyer-row-input";
  row.innerHTML = `
    <input class="input lawyer-email-field" type="email" required placeholder="lawyer@example.com" value="${escapeHtml(email)}" />
    <input class="input lawyer-name-field" type="text" placeholder="ПІБ (необов'язково)" value="${escapeHtml(name)}" />
    <button type="button" class="btn btn-danger btn-sm remove-row-btn">✕</button>
  `;
  row.querySelector(".remove-row-btn").addEventListener("click", () => {
    if (lawyersInputs.children.length > 1) {
      row.remove();
    }
  });
  lawyersInputs.appendChild(row);
}

// --- Event Listeners ---
loginForm.addEventListener("submit", async (e) => {
  e.preventDefault();
  hideAuthError();
  loginSubmit.disabled = true;

  const { error } = await supabase.auth.signInWithPassword({
    email: loginEmail.value.trim().toLowerCase(),
    password: loginPassword.value,
  });

  loginSubmit.disabled = false;
  if (error) {
    showAuthError(error.message);
    return;
  }
  await checkSession();
});

logoutBtn.addEventListener("click", async () => {
  await supabase.auth.signOut();
  await checkSession();
});

refreshBtn.addEventListener("click", () => loadData());

document.querySelectorAll(".tab-btn").forEach((btn) => {
  btn.addEventListener("click", () => {
    document
      .querySelectorAll(".tab-btn")
      .forEach((b) => b.classList.remove("active"));
    btn.classList.add("active");
    state.activeTab = btn.dataset.tab;
    document
      .getElementById("tab-workspaces")
      .classList.toggle("hidden", state.activeTab !== "workspaces");
    document
      .getElementById("tab-users")
      .classList.toggle("hidden", state.activeTab !== "users");
  });
});

userSearch.addEventListener("input", renderUsers);
userRoleFilter.addEventListener("change", renderUsers);
userStatusFilter.addEventListener("change", renderUsers);

// Open Create Workspace Modal
openCreateWsBtn.addEventListener("click", () => {
  createWsForm.reset();
  createWsError.classList.add("hidden");
  lawyersInputs.innerHTML = "";
  addLawyerInputRow();
  createWsModal.classList.remove("hidden");
});

cancelCreateWsBtn.addEventListener("click", () => {
  createWsModal.classList.add("hidden");
});

addLawyerRowBtn.addEventListener("click", () => addLawyerInputRow());

createWsForm.addEventListener("submit", async (e) => {
  e.preventDefault();
  createWsError.classList.add("hidden");

  const title = document.getElementById("ws-title").value.trim();
  const lawyers = Array.from(lawyersInputs.children)
    .map((row) => ({
      email: row.querySelector(".lawyer-email-field").value.trim(),
      full_name:
        row.querySelector(".lawyer-name-field").value.trim() || undefined,
    }))
    .filter((l) => l.email);

  if (!title || lawyers.length === 0) {
    createWsError.textContent =
      "Вкажіть назву та щонайменше один email адвоката.";
    createWsError.classList.remove("hidden");
    return;
  }

  submitCreateWsBtn.disabled = true;
  const { data, error } = await supabase.functions.invoke(
    "admin-create-workspace",
    {
      body: {
        workspace_title: title,
        lawyers,
      },
    }
  );
  submitCreateWsBtn.disabled = false;

  const fnError = await extractFunctionError(data, error);
  if (fnError) {
    createWsError.textContent = fnError;
    createWsError.classList.remove("hidden");
    return;
  }

  createWsModal.classList.add("hidden");
  const sentCount = (data?.lawyers ?? []).filter((l) => l.otp_sent).length;
  showToast(
    `Воркспейс «${title}» створено! OTP надіслано: ${sentCount}/${lawyers.length}.`
  );
  await loadData();
});

// Workspace card actions (delegated)
workspacesList.addEventListener("click", async (e) => {
  const toggleBtn = e.target.closest("[data-toggle-ws]");
  if (toggleBtn) {
    closeAllDropdowns();
    toggleBtn.disabled = true;
    const { data, error } = await supabase.functions.invoke(
      "admin-manage-workspace",
      {
        body: {
          workspace_id: toggleBtn.dataset.toggleWs,
          action: toggleBtn.dataset.toggleAction,
        },
      }
    );
    toggleBtn.disabled = false;
    const fnError = await extractFunctionError(data, error);
    if (fnError) {
      showToast(`Помилка: ${fnError}`);
    } else {
      showToast("Статус воркспейсу оновлено.");
      await loadData();
    }
    return;
  }

  const addBtn = e.target.closest("[data-add-lawyer-ws]");
  if (addBtn) {
    closeAllDropdowns();
    addLawyerForm.reset();
    addLawyerError.classList.add("hidden");
    addLawyerWsId.value = addBtn.dataset.addLawyerWs;
    addLawyerTitle.textContent = `Додати адвоката до «${addBtn.dataset.addLawyerTitle}»`;
    addLawyerModal.classList.remove("hidden");
    return;
  }

  const deleteWsBtn = e.target.closest("[data-delete-ws]");
  if (deleteWsBtn) {
    closeAllDropdowns();
    const wsId = deleteWsBtn.dataset.deleteWs;
    const wsTitle = deleteWsBtn.dataset.deleteWsTitle;
    openConfirmModal({
      title: `Видалити воркспейс «${wsTitle}»?`,
      body: "Усі справи, документи, засідання, завдання, рахунки, повідомлення, інвайти та членства цього воркспейсу будуть видалені назавжди. Цю дію неможливо скасувати.",
      confirmLabel: "Видалити назавжди",
      confirmClass: "btn-danger",
      onConfirm: async () => {
        const { data, error } = await supabase.functions.invoke(
          "admin-manage-workspace",
          {
            body: {
              workspace_id: wsId,
              action: "delete",
            },
          }
        );
        const fnError = await extractFunctionError(data, error);
        if (fnError) {
          return fnError;
        }
        showToast(`Воркспейс «${wsTitle}» видалено.`);
        await loadData();
        return null;
      },
    });
    return;
  }

  const resendBtn = e.target.closest("[data-resend-ws]");
  if (resendBtn) {
    resendBtn.disabled = true;
    const { data, error } = await supabase.functions.invoke("admin-add-lawyer", {
      body: {
        workspace_id: resendBtn.dataset.resendWs,
        email: resendBtn.dataset.resendEmail,
        resend_only: true,
      },
    });
    resendBtn.disabled = false;
    const fnError = await extractFunctionError(data, error);
    if (fnError || !data?.otp_sent) {
      showToast(
        `Не вдалося надіслати OTP: ${data?.otp_error || fnError || "невідома помилка"}`
      );
    } else {
      showToast(`OTP повторно надіслано на ${resendBtn.dataset.resendEmail}`);
    }
  }
});

cancelAddLawyerBtn.addEventListener("click", () => {
  addLawyerModal.classList.add("hidden");
});

addLawyerForm.addEventListener("submit", async (e) => {
  e.preventDefault();
  addLawyerError.classList.add("hidden");
  submitAddLawyerBtn.disabled = true;

  const { data, error } = await supabase.functions.invoke("admin-add-lawyer", {
    body: {
      workspace_id: addLawyerWsId.value,
      email: addLawyerEmail.value.trim(),
      full_name: addLawyerName.value.trim() || undefined,
    },
  });

  submitAddLawyerBtn.disabled = false;
  const fnError = await extractFunctionError(data, error);
  if (fnError) {
    addLawyerError.textContent = fnError;
    addLawyerError.classList.remove("hidden");
    return;
  }

  addLawyerModal.classList.add("hidden");
  showToast(
    data?.otp_sent
      ? `Адвоката додано, OTP надіслано на ${addLawyerEmail.value.trim()}`
      : `Адвоката додано, але OTP не надіслано: ${data?.otp_error ?? "перевірте SMTP"}`
  );
  await loadData();
});

// --- Users Table Actions (delegated) ---
usersTableBody.addEventListener("click", async (e) => {
  const btn = e.target.closest("[data-user-action]");
  if (!btn) return;
  closeAllDropdowns();

  const action = btn.dataset.userAction;
  const userId = btn.dataset.userId;
  const userEmail = btn.dataset.userEmail;
  const userName = btn.dataset.userName;

  if (action === "edit_user") {
    editUserForm.reset();
    editUserError.classList.add("hidden");
    editUserId.value = userId;
    editUserName.value = userName;
    editUserEmail.value = userEmail;
    editUserModal.classList.remove("hidden");
    return;
  }

  if (action === "suspend" || action === "restore") {
    btn.disabled = true;
    const { data, error } = await supabase.functions.invoke("admin-manage-user", {
      body: { user_id: userId, action },
    });
    btn.disabled = false;
    const fnError = await extractFunctionError(data, error);
    if (fnError) {
      showToast(`Помилка: ${fnError}`);
      return;
    }
    showToast(
      action === "suspend"
        ? `Доступ для ${userEmail} призупинено.`
        : `Доступ для ${userEmail} відновлено.`
    );
    await loadData();
    return;
  }

  if (action === "delete") {
    openConfirmModal({
      title: `Видалити користувача ${userName}?`,
      body: `Акаунт ${userEmail}, його профіль, членства та пов'язані дані клієнта будуть остаточно видалені з бази даних і системи авторизації. Якщо користувач є єдиним власником воркспейсу, цей воркспейс і всі його дані також будуть видалені. Цю дію неможливо скасувати.`,
      confirmLabel: "Видалити користувача",
      confirmClass: "btn-danger",
      onConfirm: async () => {
        const { data, error } = await supabase.functions.invoke(
          "admin-manage-user",
          {
            body: { user_id: userId, action: "delete" },
          }
        );
        const fnError = await extractFunctionError(data, error);
        if (fnError) {
          return fnError;
        }
        showToast(`Користувача ${userEmail} видалено.`);
        await loadData();
        return null;
      },
    });
    return;
  }

  if (action === "reset_password") {
    openConfirmModal({
      title: "Запустити скидання пароля?",
      body: `На адресу ${userEmail} буде згенеровано одноразовий ключ і надіслано посилання на сторінку встановлення нового пароля (діє 60 хв). Попередні невикористані ключі будуть анульовані.`,
      confirmLabel: "Надіслати посилання",
      confirmClass: "btn-primary",
      onConfirm: async () => {
        const resetBaseUrl = new URL("./reset-password.html", window.location.href)
          .href;
        const { data, error } = await supabase.functions.invoke(
          "admin-manage-user",
          {
            body: {
              user_id: userId,
              action: "reset_password",
              reset_base_url: resetBaseUrl,
            },
          }
        );
        const fnError = await extractFunctionError(data, error);
        if (fnError) {
          return fnError;
        }
        if (data?.email_sent) {
          showToast(`Посилання для скидання пароля надіслано на ${userEmail}`);
          return null;
        }
        // Email failed (e.g. Resend sandbox or missing RESEND_API_KEY) — show fallback copyable link
        const fallbackUrl = data?.reset_url;
        setTimeout(() => {
          openConfirmModal({
            title: "Ключ створено, але лист не надіслано",
            body: `Причина: ${data?.email_error || "перевірте RESEND_API_KEY у Supabase Secrets"}. Ви можете скопіювати одноразове посилання та передати користувачу безпечним каналом:`,
            confirmLabel: "Скопіювати посилання",
            confirmClass: "btn-primary",
            linkValue: fallbackUrl || "",
            onConfirm: async () => {
              if (fallbackUrl && navigator.clipboard) {
                await navigator.clipboard.writeText(fallbackUrl);
                showToast("Посилання скопійовано в буфер обміну.");
              }
              return null;
            },
          });
        }, 0);
        return null;
      },
    });
  }
});

cancelEditUserBtn.addEventListener("click", () => {
  editUserModal.classList.add("hidden");
});

editUserForm.addEventListener("submit", async (e) => {
  e.preventDefault();
  editUserError.classList.add("hidden");

  const fullName = editUserName.value.trim();
  const newEmail = editUserEmail.value.trim().toLowerCase();

  if (!fullName) {
    editUserError.textContent = "Вкажіть ім'я користувача.";
    editUserError.classList.remove("hidden");
    return;
  }
  if (!newEmail || !newEmail.includes("@")) {
    editUserError.textContent = "Введіть коректну адресу email.";
    editUserError.classList.remove("hidden");
    return;
  }

  submitEditUserBtn.disabled = true;
  const { data, error } = await supabase.functions.invoke("admin-manage-user", {
    body: {
      user_id: editUserId.value,
      action: "edit_user",
      full_name: fullName,
      new_email: newEmail,
    },
  });
  submitEditUserBtn.disabled = false;

  const fnError = await extractFunctionError(data, error);
  if (fnError) {
    editUserError.textContent = fnError;
    editUserError.classList.remove("hidden");
    return;
  }

  editUserModal.classList.add("hidden");
  showToast("Дані користувача оновлено.");
  await loadData();
});

// Boot
checkSession();
