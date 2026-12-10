/* =========================================================================
   NalarHukum — Login Page Controller
   ========================================================================= */

(function () {
  "use strict";

  var A = window.NalarAuth;
  function $(s) { return document.querySelector(s); }
  function $all(s) { return Array.prototype.slice.call(document.querySelectorAll(s)); }

  var errorBox = $("#auth-error");
  var errorText = $("#auth-error-text");

  function showError(msg) {
    if (!errorBox || !errorText) return;
    errorText.textContent = msg;
    errorBox.classList.add("show");
    try { errorBox.scrollIntoView({ block: "nearest", behavior: "smooth" }); } catch (e) {}
  }
  function hideError() {
    if (errorBox) errorBox.classList.remove("show");
  }
  function authReady() {
    if (A && typeof A.login === "function") return true;
    showError("Modul autentikasi tidak termuat. Muat ulang halaman dengan Ctrl+F5, atau jalankan lewat local server (bukan file://).");
    return false;
  }

  function initials(name) {
    return String(name || "?").trim().split(/\s+/).slice(0, 2)
      .map(function (w) { return w.charAt(0).toUpperCase(); }).join("");
  }

  /* Sudah login? langsung ke aplikasi.
     Jika storage bermasalah, form tetap diinisialisasi agar tombol tidak mati. */
  try {
    if (A && typeof A.current === "function" && A.current()) {
      location.replace("index.html");
      return;
    }
  } catch (err) {
    /* lanjutkan inisialisasi form */
  }

  function setLoading(btn, label) {
    if (!btn) return;
    btn.disabled = true;
    btn.innerHTML = '<span class="spinner"></span> ' + label;
  }

  /* --------------------------- Login ---------------------------- */
  var submittingLogin = false;

  function submitLogin() {
    if (submittingLogin) return;
    hideError();
    if (!authReady()) return;

    var emailEl = $("#login-email");
    var passEl = $("#login-password");
    var rememberEl = $("#remember");
    var email = emailEl ? emailEl.value : "";
    var password = passEl ? passEl.value : "";
    var remember = rememberEl ? rememberEl.checked : false;

    if (!email || !password) {
      showError("Email dan kata sandi wajib diisi.");
      return;
    }

    var res;
    try {
      res = A.login(email, password, remember);
    } catch (err) {
      showError("Login gagal diproses: " + (err && err.message ? err.message : "kesalahan tidak diketahui"));
      return;
    }

    if (!res || !res.ok) {
      showError((res && res.error) ? res.error : "Login gagal. Silakan coba lagi.");
      return;
    }

    submittingLogin = true;
    setLoading($("#btn-login"), "Memverifikasi…");
    setTimeout(function () { location.href = "index.html"; }, 450);
  }

  /* -------------------------- Register -------------------------- */
  var submittingRegister = false;

  function submitRegister() {
    if (submittingRegister) return;
    hideError();

    if (!A || typeof A.register !== "function") {
      showError("Modul autentikasi tidak termuat. Muat ulang halaman dengan Ctrl+F5.");
      return;
    }

    var nameEl = $("#reg-name");
    var emailEl = $("#reg-email");
    var roleEl = $("#reg-role");
    var passEl = $("#reg-password");
    var confirmEl = $("#reg-confirm");

    var name = nameEl ? nameEl.value : "";
    var email = emailEl ? emailEl.value : "";
    var role = roleEl ? roleEl.value : "Peneliti";
    var password = passEl ? passEl.value : "";
    var confirm = confirmEl ? confirmEl.value : "";

    if (password !== confirm) {
      showError("Konfirmasi kata sandi tidak cocok.");
      return;
    }

    var res;
    try {
      res = A.register({ name: name, email: email, role: role, password: password });
    } catch (err) {
      showError("Pendaftaran gagal diproses: " + (err && err.message ? err.message : "kesalahan tidak diketahui"));
      return;
    }

    if (!res || !res.ok) {
      showError((res && res.error) ? res.error : "Pendaftaran gagal. Silakan coba lagi.");
      return;
    }

    submittingRegister = true;
    setLoading($("#btn-register"), "Membuat akun…");
    setTimeout(function () { location.href = "index.html"; }, 500);
  }

  /* Pasang handler inti lebih dahulu. Dengan begitu tombol login tetap
     berfungsi walau inisialisasi tab / akun demo mengalami kendala. */
  function bindSubmit(formId, btnId, handler) {
    var form = document.getElementById(formId);
    var btn = document.getElementById(btnId);
    if (!form) return;

    var lastRun = 0;
    function run(e) {
      if (e && typeof e.preventDefault === "function") e.preventDefault();
      var now = Date.now();
      if (now - lastRun < 250) return;
      lastRun = now;
      handler();
    }

    form.addEventListener("submit", run);
    if (btn) btn.addEventListener("click", run);
  }

  bindSubmit("form-login", "btn-login", submitLogin);
  bindSubmit("form-register", "btn-register", submitRegister);

  /* Penanda untuk fallback di login.html */
  window.__nalarLoginReady = true;

  /* ---------------------------- Tabs ---------------------------- */
  try {
    $all(".auth-tab").forEach(function (tab) {
      tab.addEventListener("click", function () {
        var which = tab.getAttribute("data-tab");
        $all(".auth-tab").forEach(function (t) {
          var on = t === tab;
          t.classList.toggle("active", on);
          t.setAttribute("aria-selected", on ? "true" : "false");
        });

        var formLogin = $("#form-login");
        var formRegister = $("#form-register");
        var demoBlock = $("#demo-block");
        var title = $("#auth-title");
        var sub = $("#auth-sub");

        if (formLogin) formLogin.style.display = which === "login" ? "" : "none";
        if (formRegister) formRegister.style.display = which === "register" ? "" : "none";
        if (demoBlock) demoBlock.style.display = which === "login" ? "" : "none";
        if (title) title.textContent = which === "login" ? "Selamat datang kembali" : "Buat akun baru";
        if (sub) {
          sub.textContent = which === "login"
            ? "Masuk untuk melanjutkan penelaahan putusan."
            : "Daftarkan akun untuk mulai menggunakan asisten.";
        }
        hideError();
      });
    });
  } catch (err) {
    /* tab bersifat opsional; form tetap berfungsi */
  }

  /* ----------------------- Password toggle ---------------------- */
  try {
    $all(".pass-toggle").forEach(function (btn) {
      btn.addEventListener("click", function () {
        var input = document.getElementById(btn.getAttribute("data-toggle"));
        if (!input) return;
        var show = input.type === "password";
        input.type = show ? "text" : "password";
        btn.setAttribute("aria-label", show ? "Sembunyikan kata sandi" : "Tampilkan kata sandi");
        btn.style.color = show ? "var(--gold-700)" : "";
      });
    });
  } catch (err) {
    /* toggle password opsional */
  }

  /* ------------------------ Demo accounts ----------------------- */
  try {
    var demoWrap = $("#demo-accounts");
    if (demoWrap && A && Array.isArray(A.DEMO_ACCOUNTS)) {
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
          var emailEl = $("#login-email");
          var passEl = $("#login-password");
          if (emailEl) emailEl.value = acc.email;
          if (passEl) passEl.value = acc.password;
          hideError();
          setTimeout(submitLogin, 140);
        });
        demoWrap.appendChild(b);
      });
    }
  } catch (err) {
    /* akun demo opsional; login manual tetap bisa dipakai */
  }

  /* Fokus email saat halaman siap */
  window.addEventListener("load", function () {
    try {
      var el = $("#login-email");
      if (el && !el.value) el.focus();
    } catch (err) {}
  });
})();
