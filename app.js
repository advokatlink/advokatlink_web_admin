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
  editingWorkspaceId: null,
  addMemberMode: "existing",
};

const ROLE_LABELS = {
  lawyer: "Адвокат",
  client: "Клієнт",
  admin: "Адміністратор",
  unassigned: "Без простору",
};

const ROLE_BADGE_CLASSES = {
  lawyer: "badge-role-lawyer",
  client: "badge-role",
  admin: "badge-role-admin",
  unassigned: "badge-role-unassigned",
};

const DOTS_ICON_SVG = `<svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><circle cx="5" cy="12" r="2"/><circle cx="12" cy="12" r="2"/><circle cx="19" cy="12" r="2"/></svg>`;

const ICONS = {
  workspace: `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect width="20" height="14" x="2" y="7" rx="2"/><path d="M16 21V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16"/></svg>`,
  verified: `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><polyline points="16 11 18 13 22 9"/></svg>`,
  pending: `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>`,
  clients: `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>`,
  edit: `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 20h9"/><path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z"/></svg>`,
};

function getInitials(name, email) {
  const source = (name || email || "?").trim();
  const parts = source.split(/\s+/).filter(Boolean);
  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  }
  return source.slice(0, 2).toUpperCase();
}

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
  if (e.key === "Escape") {
    closeAllDropdowns();
    if (!confirmModal.classList.contains("hidden")) {
      closeConfirmModal();
    } else if (!editWsModal.classList.contains("hidden")) {
      closeEditWorkspaceModal();
    } else if (!createWsModal.classList.contains("hidden")) {
      createWsModal.classList.add("hidden");
    } else if (!createUserModal.classList.contains("hidden")) {
      createUserModal.classList.add("hidden");
    } else if (!addLawyerModal.classList.contains("hidden")) {
      addLawyerModal.classList.add("hidden");
    } else if (!editUserModal.classList.contains("hidden")) {
      editUserModal.classList.add("hidden");
    }
  }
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

const adminRoleBadge = document.getElementById("admin-role-badge");
const adminEmailLabel = document.getElementById("admin-email-label");
const refreshBtn = document.getElementById("refresh-btn");
const logoutBtn = document.getElementById("logout-btn");
const statsGrid = document.getElementById("stats-grid");
const workspacesList = document.getElementById("workspaces-list");
const usersTableBody = document.getElementById("users-table-body");
const tabCountWorkspaces = document.getElementById("tab-count-workspaces");
const tabCountUsers = document.getElementById("tab-count-users");

const userSearch = document.getElementById("user-search");
const userRoleFilter = document.getElementById("user-role-filter");
const userStatusFilter = document.getElementById("user-status-filter");

// Modals — Create Workspace
const createWsModal = document.getElementById("create-ws-modal");
const createWsForm = document.getElementById("create-ws-form");
const createWsError = document.getElementById("create-ws-error");
const lawyersInputs = document.getElementById("lawyers-inputs");
const addLawyerRowBtn = document.getElementById("add-lawyer-row-btn");
const openCreateWsBtn = document.getElementById("open-create-ws-btn");
const cancelCreateWsBtn = document.getElementById("cancel-create-ws");
const submitCreateWsBtn = document.getElementById("submit-create-ws");

// Modals — Edit Workspace
const editWsModal = document.getElementById("edit-ws-modal");
const editWsError = document.getElementById("edit-ws-error");
const editWsId = document.getElementById("edit-ws-id");
const editWsTitle = document.getElementById("edit-ws-title");
const editWsRenameForm = document.getElementById("edit-ws-rename-form");
const submitEditWsRenameBtn = document.getElementById("submit-edit-ws-rename");
const editWsMembersList = document.getElementById("edit-ws-members-list");
const editWsMembersCount = document.getElementById("edit-ws-members-count");
const editWsAddMemberForm = document.getElementById("edit-ws-add-member-form");
const editWsMemberRole = document.getElementById("edit-ws-member-role");
const editWsExistingUser = document.getElementById("edit-ws-existing-user");
const editWsNewEmail = document.getElementById("edit-ws-new-email");
const editWsNewName = document.getElementById("edit-ws-new-name");
const editWsModeExisting = document.getElementById("edit-ws-mode-existing");
const editWsModeNew = document.getElementById("edit-ws-mode-new");
const submitEditWsAddMemberBtn = document.getElementById(
  "submit-edit-ws-add-member"
);
const closeEditWsBtn = document.getElementById("close-edit-ws");
const closeEditWsXBtn = document.getElementById("close-edit-ws-x");

// Modals — Create Unassigned User
const openCreateUserBtn = document.getElementById("open-create-user-btn");
const createUserModal = document.getElementById("create-user-modal");
const createUserForm = document.getElementById("create-user-form");
const createUserError = document.getElementById("create-user-error");
const createUserEmail = document.getElementById("create-user-email");
const createUserName = document.getElementById("create-user-name");
const cancelCreateUserBtn = document.getElementById("cancel-create-user");
const submitCreateUserBtn = document.getElementById("submit-create-user");

// Modals — Add Lawyer
const addLawyerModal = document.getElementById("add-lawyer-modal");
const addLawyerForm = document.getElementById("add-lawyer-form");
const addLawyerError = document.getElementById("add-lawyer-error");
const addLawyerWsId = document.getElementById("add-lawyer-ws-id");
const addLawyerEmail = document.getElementById("add-lawyer-email");
const addLawyerName = document.getElementById("add-lawyer-name");
const addLawyerTitle = document.getElementById("add-lawyer-modal-title");
const cancelAddLawyerBtn = document.getElementById("cancel-add-lawyer");
const submitAddLawyerBtn = document.getElementById("submit-add-lawyer");

// Modals — Edit User
const editUserModal = document.getElementById("edit-user-modal");
const editUserForm = document.getElementById("edit-user-form");
const editUserError = document.getElementById("edit-user-error");
const editUserId = document.getElementById("edit-user-id");
const editUserName = document.getElementById("edit-user-name");
const editUserEmail = document.getElementById("edit-user-email");
const cancelEditUserBtn = document.getElementById("cancel-edit-user");
const submitEditUserBtn = document.getElementById("submit-edit-user");

// Modals — Confirm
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

function showPasswordLinkFallbackModal({ title, emailError, resetUrl }) {
  openConfirmModal({
    title,
    body: `Причина: ${emailError || "перевірте RESEND_API_KEY у Supabase Secrets"}. Ви можете скопіювати одноразове посилання та передати користувачу безпечним каналом:`,
    confirmLabel: "Скопіювати посилання",
    confirmClass: "btn-primary",
    linkValue: resetUrl || "",
    onConfirm: async () => {
      if (resetUrl && navigator.clipboard) {
        await navigator.clipboard.writeText(resetUrl);
        showToast("Посилання скопійовано в буфер обміну.");
      }
      return null;
    },
  });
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
    .select("id, email, full_name, is_super_admin, is_system_admin, is_active")
    .eq("id", session.user.id)
    .maybeSingle();

  const isAllowedAdmin = Boolean(
    profile &&
      profile.is_active &&
      (profile.is_super_admin || profile.is_system_admin)
  );

  if (error || !isAllowedAdmin) {
    await supabase.auth.signOut();
    showAuthError("Доступ дозволено лише активному адміністратору.");
    authView.classList.remove("hidden");
    appView.classList.add("hidden");
    return;
  }

  state.user = profile;
  adminEmailLabel.textContent = profile.email;
  if (profile.is_system_admin) {
    adminRoleBadge.textContent = "Системний адміністратор";
    adminRoleBadge.classList.add("brand-badge-system");
  } else {
    adminRoleBadge.textContent = "Адміністратор";
    adminRoleBadge.classList.remove("brand-badge-system");
  }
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
      supabase.from("workspace_members").select("*").eq("is_active", true),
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
    // Never display system administrators in system lists, stats, or pickers
    state.profiles = (profRes.data ?? []).filter((p) => !p.is_system_admin);
    state.invites = invRes.data ?? [];

    renderStats();
    renderWorkspaces();
    renderUsers();
    if (state.editingWorkspaceId) {
      renderEditWorkspaceModal(state.editingWorkspaceId);
    }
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

  if (tabCountWorkspaces) {
    tabCountWorkspaces.textContent = String(totalWs);
  }
  if (tabCountUsers) {
    tabCountUsers.textContent = String(state.profiles.length);
  }

  statsGrid.innerHTML = `
    <div class="stat-card">
      <div>
        <div class="stat-label">Робочі простори</div>
        <div class="stat-value">${activeWs} / ${totalWs}</div>
      </div>
      <div class="stat-icon stat-icon-primary">${ICONS.workspace}</div>
    </div>
    <div class="stat-card">
      <div>
        <div class="stat-label">Адвокати (Approved)</div>
        <div class="stat-value">${approvedLawyers}</div>
      </div>
      <div class="stat-icon stat-icon-success">${ICONS.verified}</div>
    </div>
    <div class="stat-card">
      <div>
        <div class="stat-label">Очікують входу (Pending)</div>
        <div class="stat-value">${pendingLawyers}</div>
      </div>
      <div class="stat-icon stat-icon-warning">${ICONS.pending}</div>
    </div>
    <div class="stat-card">
      <div>
        <div class="stat-label">Клієнти</div>
        <div class="stat-value">${clientMembers.length}</div>
      </div>
      <div class="stat-icon stat-icon-neutral">${ICONS.clients}</div>
    </div>
  `;
}

function renderWorkspaces() {
  if (state.workspaces.length === 0) {
    workspacesList.innerHTML = `
      <div class="workspace-card muted-text" style="text-align:center">
        Робочих просторів поки немає. Натисніть «+ Створити робочий простір», щоб додати перший кабінет адвоката.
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
                    <div class="member-identity">
                      <span class="avatar-circle avatar-circle-sm">${escapeHtml(getInitials(p?.full_name, p?.email))}</span>
                      <div>
                        <strong>${escapeHtml(p?.full_name ?? "Адвокат")}</strong>
                        <span class="muted-text" style="margin-left:8px;font-size:12.5px">${escapeHtml(p?.email ?? "")}</span>
                      </div>
                    </div>
                    <div style="display:flex;align-items:center;gap:8px">
                      ${statusBadge}
                      ${
                        status === "pending" && p?.email
                          ? `<button class="btn btn-tonal btn-sm" data-resend-ws="${ws.id}" data-resend-email="${escapeHtml(p.email)}">Надіслати OTP</button>`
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
            <div class="workspace-title-group">
              <div class="workspace-icon">${ICONS.workspace}</div>
              <div>
                <div class="workspace-title">
                  <span>${escapeHtml(ws.title)}</span>
                  <span class="badge ${ws.is_active ? "badge-active" : "badge-suspended"}">
                    ${ws.is_active ? "Активний" : "Призупинено"}
                  </span>
                </div>
                <div class="workspace-meta">
                  <span>Адвокатів: <strong>${lawyers.length}</strong></span>
                  <span class="workspace-meta-dot">•</span>
                  <span>Клієнтів: <strong>${clientsCount}</strong></span>
                  <span class="workspace-meta-dot">•</span>
                  <span title="${escapeHtml(ws.id)}">ID: ${escapeHtml(ws.id.slice(0, 8))}…</span>
                </div>
              </div>
            </div>
            <div class="workspace-actions">
              <button
                type="button"
                class="btn btn-tonal btn-sm"
                data-edit-ws="${ws.id}"
              >
                ${ICONS.edit}
                Редагувати
              </button>
              <div class="action-menu-wrap">
                <button
                  type="button"
                  class="icon-dots-btn"
                  aria-label="Дії з робочим простором"
                  aria-haspopup="menu"
                  aria-expanded="false"
                  title="Інші дії"
                >
                  ${DOTS_ICON_SVG}
                </button>
                <div class="dropdown-menu hidden" role="menu">
                  <button
                    type="button"
                    class="dropdown-item"
                    role="menuitem"
                    data-edit-ws="${ws.id}"
                  >
                    Редагувати простір
                  </button>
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
                    ${ws.is_active ? "Призупинити простір" : "Відновити простір"}
                  </button>
                  <div class="dropdown-divider"></div>
                  <button
                    type="button"
                    class="dropdown-item dropdown-item-danger"
                    role="menuitem"
                    data-delete-ws="${ws.id}"
                    data-delete-ws-title="${escapeHtml(ws.title)}"
                  >
                    Видалити простір
                  </button>
                </div>
              </div>
            </div>
          </div>
          <div class="member-chips">${lawyersHtml}</div>
        </div>
      `;
    })
    .join("");
}

function renderEditWorkspaceModal(wsId) {
  const ws = state.workspaces.find((w) => w.id === wsId);
  if (!ws) {
    closeEditWorkspaceModal();
    return;
  }

  editWsId.value = ws.id;
  editWsTitle.value = ws.title;

  const profileById = new Map(state.profiles.map((p) => [p.id, p]));
  const wsMembers = state.members
    .filter((m) => m.workspace_id === ws.id)
    .sort((a, b) => {
      if (a.role !== b.role) return a.role === "lawyer" ? -1 : 1;
      const nameA = profileById.get(a.user_id)?.full_name ?? "";
      const nameB = profileById.get(b.user_id)?.full_name ?? "";
      return nameA.localeCompare(nameB, "uk");
    });

  editWsMembersCount.textContent = `Усього: ${wsMembers.length}`;

  if (wsMembers.length === 0) {
    editWsMembersList.innerHTML = `<div class="member-row muted-text">У цьому робочому просторі поки немає учасників.</div>`;
  } else {
    editWsMembersList.innerHTML = wsMembers
      .map((m) => {
        const p = profileById.get(m.user_id);
        const displayName = escapeHtml(p?.full_name ?? "Користувач");
        const displayEmail = escapeHtml(p?.email ?? "");
        const roleLabel = escapeHtml(ROLE_LABELS[m.role] ?? m.role);
        const status = m.onboarding_status ?? "approved";
        const isOwner = ws.owner_id === m.user_id;

        return `
          <div class="member-row">
            <div class="member-identity">
              <span class="avatar-circle avatar-circle-sm ${m.role === "lawyer" ? "" : "avatar-circle-neutral"}">${escapeHtml(getInitials(p?.full_name, p?.email))}</span>
              <div>
                <strong>${displayName}</strong>
                ${isOwner ? `<span class="badge" style="margin-left:6px">Власник</span>` : ""}
                <div class="muted-text" style="font-size:12px">${displayEmail}</div>
              </div>
            </div>
            <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap">
              <span class="badge ${ROLE_BADGE_CLASSES[m.role] ?? "badge-role"}">${roleLabel}</span>
              <span class="badge ${status === "pending" ? "badge-pending" : "badge-approved"}">
                ${status === "pending" ? "Pending" : "Approved"}
              </span>
              <button
                type="button"
                class="btn btn-danger btn-sm"
                data-remove-member-user="${m.user_id}"
                data-remove-member-name="${displayName}"
                data-remove-member-email="${displayEmail}"
              >
                Вилучити
              </button>
            </div>
          </div>
        `;
      })
      .join("");
  }

  // Populate existing users picker (active, non-admin, not already in this workspace)
  const memberUserIds = new Set(wsMembers.map((m) => m.user_id));
  const memberCountByUser = new Map();
  for (const m of state.members) {
    memberCountByUser.set(m.user_id, (memberCountByUser.get(m.user_id) ?? 0) + 1);
  }

  const availableUsers = state.profiles.filter(
    (p) =>
      p.is_active &&
      !p.is_super_admin &&
      !p.is_system_admin &&
      !memberUserIds.has(p.id)
  );

  if (availableUsers.length === 0) {
    editWsExistingUser.innerHTML = `<option value="">Немає доступних користувачів — створіть нового за email</option>`;
  } else {
    editWsExistingUser.innerHTML = [
      `<option value="">— Оберіть користувача —</option>`,
      ...availableUsers.map((p) => {
        const count = memberCountByUser.get(p.id) ?? 0;
        const suffix = count === 0 ? "Без простору" : `Прост.: ${count}`;
        return `<option value="${p.id}">${escapeHtml(p.full_name)} (${escapeHtml(p.email)}) · ${suffix}</option>`;
      }),
    ].join("");
  }
}

function openEditWorkspaceModal(wsId) {
  state.editingWorkspaceId = wsId;
  editWsError.classList.add("hidden");
  editWsAddMemberForm.reset();
  setAddMemberMode("existing");
  renderEditWorkspaceModal(wsId);
  editWsModal.classList.remove("hidden");
}

function closeEditWorkspaceModal() {
  state.editingWorkspaceId = null;
  editWsModal.classList.add("hidden");
}

function setAddMemberMode(mode) {
  state.addMemberMode = mode;
  document.querySelectorAll("[data-add-member-mode]").forEach((btn) => {
    btn.classList.toggle("active", btn.dataset.addMemberMode === mode);
  });
  editWsModeExisting.classList.toggle("hidden", mode !== "existing");
  editWsModeNew.classList.toggle("hidden", mode !== "new");
}

function renderUsers() {
  const query = userSearch.value.trim().toLowerCase();
  const roleVal = userRoleFilter.value;
  const statusVal = userStatusFilter.value;

  const wsById = new Map(state.workspaces.map((w) => [w.id, w]));
  const rows = [];

  for (const p of state.profiles) {
    if (p.is_system_admin) continue;
    const memberships = state.members.filter((m) => m.user_id === p.id);
    if (memberships.length === 0) {
      rows.push({
        profile: p,
        role: p.is_super_admin ? "admin" : "unassigned",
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

  const actorIsSystemAdmin = Boolean(state.user?.is_system_admin);

  usersTableBody.innerHTML = filtered
    .map((r) => {
      const isSelf = state.user?.id === r.profile.id;
      const safeName = escapeHtml(r.profile.full_name);
      const safeEmail = escapeHtml(r.profile.email);
      const canGrantAdmin =
        r.role === "unassigned" &&
        r.profile.is_active &&
        !r.profile.is_super_admin;
      const canRevokeAdmin =
        actorIsSystemAdmin && r.profile.is_super_admin && !isSelf;

      return `
    <tr>
      <td>
        <div class="user-cell">
          <span class="avatar-circle ${r.role === "admin" ? "avatar-circle-admin" : r.role === "lawyer" ? "" : "avatar-circle-neutral"}">${escapeHtml(getInitials(r.profile.full_name, r.profile.email))}</span>
          <div>
            <strong>${safeName}</strong><br/>
            <span class="muted-text" style="font-size:12.5px">${safeEmail}</span>
          </div>
        </div>
      </td>
      <td><span class="badge ${ROLE_BADGE_CLASSES[r.role] ?? "badge-role"}">${escapeHtml(ROLE_LABELS[r.role] ?? r.role)}</span></td>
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
              canGrantAdmin
                ? `
            <button
              type="button"
              class="dropdown-item"
              role="menuitem"
              data-user-action="grant_admin"
              data-user-id="${r.profile.id}"
              data-user-email="${safeEmail}"
              data-user-name="${safeName}"
            >
              Надати права адміністратора
            </button>`
                : ""
            }
            ${
              canRevokeAdmin
                ? `
            <button
              type="button"
              class="dropdown-item dropdown-item-danger"
              role="menuitem"
              data-user-action="revoke_admin"
              data-user-id="${r.profile.id}"
              data-user-email="${safeEmail}"
              data-user-name="${safeName}"
            >
              Зняти права адміністратора
            </button>`
                : ""
            }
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

document.querySelectorAll(".tabs .tab-btn").forEach((btn) => {
  btn.addEventListener("click", () => {
    document
      .querySelectorAll(".tabs .tab-btn")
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

// --- Create Unassigned User Modal ---
openCreateUserBtn.addEventListener("click", () => {
  createUserForm.reset();
  createUserError.classList.add("hidden");
  createUserModal.classList.remove("hidden");
});

cancelCreateUserBtn.addEventListener("click", () => {
  createUserModal.classList.add("hidden");
});

createUserForm.addEventListener("submit", async (e) => {
  e.preventDefault();
  createUserError.classList.add("hidden");

  const email = createUserEmail.value.trim().toLowerCase();
  const fullName = createUserName.value.trim() || undefined;

  if (!email || !email.includes("@")) {
    createUserError.textContent = "Введіть коректну адресу email.";
    createUserError.classList.remove("hidden");
    return;
  }

  submitCreateUserBtn.disabled = true;
  const resetBaseUrl = new URL("./reset-password.html", window.location.href)
    .href;
  const { data, error } = await supabase.functions.invoke("admin-manage-user", {
    body: {
      action: "create_user",
      email,
      full_name: fullName,
      reset_base_url: resetBaseUrl,
    },
  });
  submitCreateUserBtn.disabled = false;

  const fnError = await extractFunctionError(data, error);
  if (fnError) {
    createUserError.textContent = fnError;
    createUserError.classList.remove("hidden");
    return;
  }

  createUserModal.classList.add("hidden");
  await loadData();

  if (data?.email_sent) {
    showToast(
      `Користувача ${email} створено! Посилання для встановлення пароля надіслано.`
    );
  } else if (data?.reset_url) {
    showPasswordLinkFallbackModal({
      title: "Користувача створено, але лист не надіслано",
      emailError: data?.email_error,
      resetUrl: data.reset_url,
    });
  } else {
    showToast(`Користувача ${email} створено.`);
  }
});

// --- Open Create Workspace Modal ---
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
    `Робочий простір «${title}» створено! OTP надіслано: ${sentCount}/${lawyers.length}.`
  );
  await loadData();
});

// --- Edit Workspace Modal Events ---
closeEditWsBtn.addEventListener("click", closeEditWorkspaceModal);
closeEditWsXBtn.addEventListener("click", closeEditWorkspaceModal);

document.querySelectorAll("[data-add-member-mode]").forEach((btn) => {
  btn.addEventListener("click", () => {
    setAddMemberMode(btn.dataset.addMemberMode);
    editWsError.classList.add("hidden");
  });
});

editWsRenameForm.addEventListener("submit", async (e) => {
  e.preventDefault();
  editWsError.classList.add("hidden");

  const wsId = editWsId.value;
  const nextTitle = editWsTitle.value.trim();
  if (!nextTitle) {
    editWsError.textContent = "Вкажіть назву робочого простору.";
    editWsError.classList.remove("hidden");
    return;
  }

  submitEditWsRenameBtn.disabled = true;
  const { data, error } = await supabase.functions.invoke(
    "admin-manage-workspace",
    {
      body: {
        workspace_id: wsId,
        action: "update",
        title: nextTitle,
      },
    }
  );
  submitEditWsRenameBtn.disabled = false;

  const fnError = await extractFunctionError(data, error);
  if (fnError) {
    editWsError.textContent = fnError;
    editWsError.classList.remove("hidden");
    return;
  }

  showToast("Назву робочого простору оновлено.");
  await loadData();
});

editWsMembersList.addEventListener("click", (e) => {
  const removeBtn = e.target.closest("[data-remove-member-user]");
  if (!removeBtn) return;

  const wsId = editWsId.value;
  const userId = removeBtn.dataset.removeMemberUser;
  const userName = removeBtn.dataset.removeMemberName;
  const userEmail = removeBtn.dataset.removeMemberEmail;

  openConfirmModal({
    title: `Вилучити ${userName} з простору?`,
    body: `Користувач ${userEmail} втратить доступ до цього робочого простору. Історія справ та документів буде збережена.`,
    confirmLabel: "Вилучити з простору",
    confirmClass: "btn-danger",
    onConfirm: async () => {
      const { data, error } = await supabase.functions.invoke(
        "admin-manage-workspace",
        {
          body: {
            workspace_id: wsId,
            action: "remove_member",
            user_id: userId,
          },
        }
      );
      const fnError = await extractFunctionError(data, error);
      if (fnError) {
        return fnError;
      }
      showToast(`Користувача ${userEmail} вилучено з робочого простору.`);
      await loadData();
      return null;
    },
  });
});

editWsAddMemberForm.addEventListener("submit", async (e) => {
  e.preventDefault();
  editWsError.classList.add("hidden");

  const wsId = editWsId.value;
  const role = editWsMemberRole.value;
  const payload = {
    workspace_id: wsId,
    action: "add_member",
    role,
  };

  if (state.addMemberMode === "existing") {
    const selectedUserId = editWsExistingUser.value;
    if (!selectedUserId) {
      editWsError.textContent = "Оберіть користувача зі списку.";
      editWsError.classList.remove("hidden");
      return;
    }
    payload.user_id = selectedUserId;
  } else {
    const email = editWsNewEmail.value.trim().toLowerCase();
    if (!email || !email.includes("@")) {
      editWsError.textContent = "Введіть коректну адресу email.";
      editWsError.classList.remove("hidden");
      return;
    }
    payload.email = email;
    const name = editWsNewName.value.trim();
    if (name) payload.full_name = name;
  }

  submitEditWsAddMemberBtn.disabled = true;
  const { data, error } = await supabase.functions.invoke(
    "admin-manage-workspace",
    { body: payload }
  );
  submitEditWsAddMemberBtn.disabled = false;

  const fnError = await extractFunctionError(data, error);
  if (fnError) {
    editWsError.textContent = fnError;
    editWsError.classList.remove("hidden");
    return;
  }

  editWsNewEmail.value = "";
  editWsNewName.value = "";
  const addedEmail = data?.member?.email ?? "";
  if (data?.otp_sent) {
    showToast(`Учасника ${addedEmail} додано, OTP надіслано.`);
  } else if (data?.otp_error) {
    showToast(
      `Учасника ${addedEmail} додано, але OTP не надіслано: ${data.otp_error}`
    );
  } else {
    showToast(`Учасника ${addedEmail} додано до робочого простору.`);
  }
  await loadData();
});

// Workspace card actions (delegated)
workspacesList.addEventListener("click", async (e) => {
  const editWsBtn = e.target.closest("[data-edit-ws]");
  if (editWsBtn) {
    closeAllDropdowns();
    openEditWorkspaceModal(editWsBtn.dataset.editWs);
    return;
  }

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
      showToast("Статус робочого простору оновлено.");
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
      title: `Видалити робочий простір «${wsTitle}»?`,
      body: "Усі справи, документи, засідання, завдання, рахунки, повідомлення, інвайти та членства цього робочого простору будуть видалені назавжди. Цю дію неможливо скасувати.",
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
        showToast(`Робочий простір «${wsTitle}» видалено.`);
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

  if (action === "grant_admin") {
    openConfirmModal({
      title: `Надати права адміністратора для ${userName}?`,
      body: `Користувач ${userEmail} отримає доступ до панелі адміністратора (керування робочими просторами та користувачами). Зняти ці права зможе лише системний адміністратор.`,
      confirmLabel: "Надати права",
      confirmClass: "btn-primary",
      onConfirm: async () => {
        const { data, error } = await supabase.functions.invoke(
          "admin-manage-user",
          {
            body: { user_id: userId, action: "grant_admin" },
          }
        );
        const fnError = await extractFunctionError(data, error);
        if (fnError) return fnError;
        showToast(`Користувачу ${userEmail} надано права адміністратора.`);
        await loadData();
        return null;
      },
    });
    return;
  }

  if (action === "revoke_admin") {
    openConfirmModal({
      title: `Зняти права адміністратора з ${userName}?`,
      body: `Користувач ${userEmail} втратить доступ до панелі адміністратора та перейде у статус «Без простору».`,
      confirmLabel: "Зняти права",
      confirmClass: "btn-danger",
      onConfirm: async () => {
        const { data, error } = await supabase.functions.invoke(
          "admin-manage-user",
          {
            body: { user_id: userId, action: "revoke_admin" },
          }
        );
        const fnError = await extractFunctionError(data, error);
        if (fnError) return fnError;
        showToast(`З користувача ${userEmail} знято права адміністратора.`);
        await loadData();
        return null;
      },
    });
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
      body: `Акаунт ${userEmail}, його профіль, членства та пов'язані дані клієнта будуть остаточно видалені з бази даних і системи авторизації. Якщо користувач є єдиним власником робочого простору, цей робочий простір і всі його дані також будуть видалені. Цю дію неможливо скасувати.`,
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
        const fallbackUrl = data?.reset_url;
        setTimeout(() => {
          showPasswordLinkFallbackModal({
            title: "Ключ створено, але лист не надіслано",
            emailError: data?.email_error,
            resetUrl: fallbackUrl,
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

// Close modals when clicking on the backdrop
[
  { el: createWsModal, close: () => createWsModal.classList.add("hidden") },
  { el: editWsModal, close: closeEditWorkspaceModal },
  { el: createUserModal, close: () => createUserModal.classList.add("hidden") },
  { el: addLawyerModal, close: () => addLawyerModal.classList.add("hidden") },
  { el: editUserModal, close: () => editUserModal.classList.add("hidden") },
  { el: confirmModal, close: closeConfirmModal },
].forEach(({ el, close }) => {
  el.addEventListener("click", (e) => {
    if (e.target === el) close();
  });
});

// Boot
checkSession();
