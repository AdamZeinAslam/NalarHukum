/* =========================================================================
   NalarHukum — Login Page Controller
   ========================================================================= */

(function () {
  "use strict";

  var A = window.NalarAuth;
  function $(s) { return document.querySelector(s); }
  function $all(s) { return Array.prototype.slice.call(document.querySelectorAll(s)); }

  /* Sudah login? langsung ke aplikasi */
  if (A.current()) { location.replace("index.html"); return; }

  var errorBox = $("#auth-error");
  var errorText = $("#auth-error-text");
  function showError(msg) {
    errorText.textContent = msg;
    errorBox.classList.add("show");
    errorBox.scrollIntoView({ block: "nearest", behavior: "smooth" });
  }
  function hideError() { errorBox.classList.remove("show"); }

  function initials(name) {
    return String(name || "?").trim().split(/\s+/).slice(0, 2)
      .map(function (w) { return w.charAt(0).toUpperCase(); }).join("");
  }

  /* ---------------------------- Tabs ---------------------------- */
  $all(".auth-tab").forEach(function (tab) {
    tab.addEventListener("click", function () {
      var which = tab.getAttribute("data-tab");
      $all(".auth-tab").forEach(function (t) {
        var on = t === tab;
        t.classList.toggle("active", on);
        t.setAttribute("aria-selected", on ? "true" : "false");
      });
      $("#form-login").style.display = which === "login" ? "" : "none";
      $("#form-register").style.display = which === "register" ? "" : "none";
      $("#demo-block").style.display = which === "login" ? "" : "none";
      $("#auth-title").textContent = which === "login" ? "Selamat datang kembali" : "Buat akun baru";
      $("#auth-sub").textContent = which === "login"
        ? "Masuk untuk melanjutkan penelaahan putusan."
        : "Daftarkan akun untuk mulai menggunakan asisten.";
      hideError();
    });
  });

  /* ----------------------- Password toggle ---------------------- */
  $all(".pass-toggle").forEach(function (btn) {
    btn.addEventListener("click", function () {
      var input = document.getElementById(btn.getAttribute("data-toggle"));
      if (!input) return;
      var show = input.type === "password";
      input.type = show ? "text" : "password";
      btn.setAttribute("aria-label", show ? "Sembunyikan kata sandi" : "Tampilkan kata sandi");
      btn.style.color = show ? "var(--emerald-700)" : "";
    });
  });

  /* ------------------------ Demo accounts ----------------------- */
  var demoWrap = $("#demo-accounts");
  A.DEMO_ACCOUNTS.forEach(function (acc) {
    var b = document.createElement("button");
    b.type = "button";
    b.className = "demo-account";
    b.innerHTML =
      '<span class="avatar" style="width:28px;height:28px;flex:0 0 28px;font-size:11px">' + initials(acc.name) + "</span>" +
      '<span style="display:flex;flex-direction:column;line-height:1.25">' +
        '<span class="da-name">' + acc.name + "</span>" +
        '<span class="da-mail">' + acc.email + "</span></span>" +
      '<span class="da-role">' + acc.role + "</span>";
    b.addEventListener("click", function () {
      $("#login-email").value = acc.email;
      $("#login-password").value = acc.password;
      hideError();
      // Auto-submit singkat agar demo mulus
      setTimeout(submitLogin, 140);
    });
    demoWrap.appendChild(b);
  });

  /* --------------------------- Login ---------------------------- */
  function setLoading(btn, label) {
    btn.disabled = true;
    btn.innerHTML = '<span class="spinner"></span> ' + label;
  }

  function submitLogin() {
    hideError();
    var email = $("#login-email").value;
    var password = $("#login-password").value;
    var remember = $("#remember").checked;

    if (!email || !password) { showError("Email dan kata sandi wajib diisi."); return; }

    var res = A.login(email, password, remember);
    if (!res.ok) { showError(res.error); return; }

    var btn = $("#btn-login");
    setLoading(btn, "Memverifikasi…");
    setTimeout(function () { location.href = "index.html"; }, 450);
  }

  $("#form-login").addEventListener("submit", function (e) {
    e.preventDefault();
    submitLogin();
  });

  /* -------------------------- Register -------------------------- */
  function submitRegister() {
    hideError();
    var name = $("#reg-name").value;
    var email = $("#reg-email").value;
    var role = $("#reg-role").value;
    var password = $("#reg-password").value;
    var confirm = $("#reg-confirm").value;

    if (password !== confirm) { showError("Konfirmasi kata sandi tidak cocok."); return; }

    var res = A.register({ name: name, email: email, role: role, password: password });
    if (!res.ok) { showError(res.error); return; }

    var btn = $("#btn-register");
    setLoading(btn, "Membuat akun…");
    setTimeout(function () { location.href = "index.html"; }, 500);
  }

  $("#form-register").addEventListener("submit", function (e) {
    e.preventDefault();
    submitRegister();
  });

  /* Fokus email saat halaman siap */
  window.addEventListener("load", function () {
    var el = $("#login-email");
    if (el && !el.value) el.focus();
  });
})();
