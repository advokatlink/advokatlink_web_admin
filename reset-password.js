import { SUPABASE_PUBLISHABLE_KEY, SUPABASE_URL } from "./config.js";

const FUNCTION_URL = `${SUPABASE_URL}/functions/v1/password-reset`;

const stateLoading = document.getElementById("state-loading");
const stateInvalid = document.getElementById("state-invalid");
const invalidMessage = document.getElementById("invalid-message");
const stateForm = document.getElementById("state-form");
const stateSuccess = document.getElementById("state-success");
const accountInfo = document.getElementById("account-info");
const formError = document.getElementById("form-error");
const resetForm = document.getElementById("reset-form");
const newPasswordInput = document.getElementById("new-password");
const confirmPasswordInput = document.getElementById("confirm-password");
const resetSubmitBtn = document.getElementById("reset-submit");

// Read token from query string and immediately remove it from the URL bar
const params = new URLSearchParams(window.location.search);
let resetToken = (params.get("token") || "").trim();
if (window.location.search) {
  window.history.replaceState({}, document.title, window.location.pathname);
}

function showState(section) {
  stateLoading.classList.add("hidden");
  stateInvalid.classList.add("hidden");
  stateForm.classList.add("hidden");
  stateSuccess.classList.add("hidden");
  section.classList.remove("hidden");
}

function showFormError(msg) {
  formError.textContent = msg;
  formError.classList.remove("hidden");
}

function hideFormError() {
  formError.classList.add("hidden");
}

async function callResetEndpoint(payload) {
  const res = await fetch(FUNCTION_URL, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      apikey: SUPABASE_PUBLISHABLE_KEY,
    },
    body: JSON.stringify(payload),
  });
  const data = await res.json().catch(() => ({}));
  return { ok: res.ok, status: res.status, data };
}

// Toggle password visibility buttons
document.querySelectorAll("[data-toggle-password]").forEach((btn) => {
  btn.addEventListener("click", () => {
    const input = document.getElementById(btn.dataset.togglePassword);
    if (!input) return;
    const isHidden = input.type === "password";
    input.type = isHidden ? "text" : "password";
    btn.textContent = isHidden ? "Сховати" : "Показати";
  });
});

async function verifyToken() {
  if (!resetToken) {
    invalidMessage.textContent =
      "Відсутній ключ відновлення пароля. Перейдіть за повним посиланням із листа.";
    showState(stateInvalid);
    return;
  }

  try {
    const { data } = await callResetEndpoint({
      action: "verify",
      token: resetToken,
    });

    if (!data?.valid) {
      invalidMessage.textContent =
        data?.error || "Посилання недійсне або термін його дії закінчився.";
      resetToken = "";
      showState(stateInvalid);
      return;
    }

    if (data.email_masked) {
      accountInfo.textContent = `Акаунт: ${data.email_masked}`;
      accountInfo.classList.remove("hidden");
    }
    showState(stateForm);
  } catch {
    invalidMessage.textContent =
      "Не вдалося з'єднатися із сервером. Спробуйте оновити сторінку.";
    showState(stateInvalid);
  }
}

resetForm.addEventListener("submit", async (e) => {
  e.preventDefault();
  hideFormError();

  const pw = newPasswordInput.value;
  const confirmPw = confirmPasswordInput.value;

  if (pw.length < 8) {
    showFormError("Пароль має містити щонайменше 8 символів.");
    return;
  }
  if (pw.length > 128) {
    showFormError("Пароль не може перевищувати 128 символів.");
    return;
  }
  if (pw !== confirmPw) {
    showFormError("Паролі не співпадають.");
    return;
  }

  resetSubmitBtn.disabled = true;
  resetSubmitBtn.textContent = "Зберігаємо...";

  try {
    const { ok, data } = await callResetEndpoint({
      action: "confirm",
      token: resetToken,
      new_password: pw,
    });

    if (!ok || !data?.ok) {
      showFormError(
        data?.error || "Не вдалося оновити пароль. Спробуйте запросити нове посилання."
      );
      resetSubmitBtn.disabled = false;
      resetSubmitBtn.textContent = "Зберегти новий пароль";
      return;
    }

    // Wipe token and inputs from memory
    resetToken = "";
    newPasswordInput.value = "";
    confirmPasswordInput.value = "";
    showState(stateSuccess);
  } catch {
    showFormError("Помилка мережі. Перевірте інтернет-з'єднання та спробуйте ще раз.");
    resetSubmitBtn.disabled = false;
    resetSubmitBtn.textContent = "Зберегти новий пароль";
  }
});

verifyToken();
