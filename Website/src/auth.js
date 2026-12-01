/* =========================================================================
   NalarHukum — Authentication & Authorization (Demo)
   -------------------------------------------------------------------------
   PERINGATAN KEAMANAN
   Modul ini adalah autentikasi/otorisasi DEMO yang berjalan sepenuhnya di
   browser (localStorage + hash non-kriptografis). JANGAN dipakai untuk data
   produksi. Untuk produksi: ganti dengan Base44 Auth / OAuth / backend +
   bcrypt/argon2 dan token HttpOnly; validasi izin WAJIB diulang di server.

   Kontrak fungsi:
       NalarAuth.login(email, password, remember) -> { ok, user?, error? }
       NalarAuth.register(data)                   -> { ok, user?, error? }
       NalarAuth.current()                        -> user | null
       NalarAuth.logout()                         -> void
       NalarAuth.can(permission, user?)            -> boolean
       NalarAuth.listUsers()                      -> [user]
       NalarAuth.updateRole(userId, role)          -> { ok, user?, error? }
       NalarAuth.deleteUser(userId)                -> { ok, error? }
       NalarAuth.log(action, detail)               -> void
       NalarAuth.listAudit()                       -> [entry]
   ========================================================================= */

(function () {
  "use strict";

  var USERS_KEY = "nalarhukum.users.v1";
  var SESSION_KEY = "nalarhukum.session.v1";
  var AUDIT_KEY = "nalarhukum.audit.v1";
  var REMEMBER_MS = 7 * 24 * 60 * 60 * 1000;   // 7 hari
  var SESSION_MS = 12 * 60 * 60 * 1000;        // 12 jam
  var MAX_AUDIT = 300;

  /* ---------------------- Role & Permission Matrix --------------------- */
  var ROLES = ["Admin", "Peneliti", "QA", "Viewer"];

  var PERMS = {
    "view.dashboard":          ["Admin", "Peneliti", "QA", "Viewer"],
    "view.predict":            ["Admin", "Peneliti", "QA"],
    "view.explorer":           ["Admin", "Peneliti", "QA", "Viewer"],
    "view.evaluation":         ["Admin", "Peneliti", "QA"],
    "view.docs":               ["Admin", "Peneliti", "QA", "Viewer"],
    "view.audit":              ["Admin"],

    "action.predict":          ["Admin", "Peneliti", "QA"],
    "action.export":           ["Admin", "Peneliti"],
    "action.qa_verify":        ["Admin", "QA"],
    "action.dataset_manage":   ["Admin"],
    "action.users":            ["Admin"],
    "action.audit":            ["Admin"]
  };

  /* Peran yang boleh dipilih saat pendaftaran publik (Admin tidak boleh) */
  var PUBLIC_ROLES = ["Peneliti", "QA", "Viewer"];

  /* ------------------------------ Storage ------------------------------ */
  function safeGet(k) { try { return window.localStorage.getItem(k); } catch (e) { return null; } }
  function safeSet(k, v) { try { window.localStorage.setItem(k, v); return true; } catch (e) { return false; } }
  function safeDel(k) { try { window.localStorage.removeItem(k); } catch (e) {} }

  /* Hash demo (FNV-1a multi-round). BUKAN untuk produksi. */
  function hashPassword(pw) {
    var s = "nalarhukum$" + String(pw) + "$3d09";
    var h = 2166136261 >>> 0;
    for (var r = 0; r < 3; r++) {
      for (var i = 0; i < s.length; i++) {
        h ^= s.charCodeAt(i);
        h = Math.imul(h, 16777619) >>> 0;
      }
      s = h.toString(36) + "|" + s;
    }
    return ("00000000" + h.toString(16)).slice(-8);
  }

  function readUsers() {
    var raw = safeGet(USERS_KEY);
    if (!raw) return [];
    try { var arr = JSON.parse(raw); return Array.isArray(arr) ? arr : []; }
    catch (e) { return []; }
  }
  function writeUsers(arr) { return safeSet(USERS_KEY, JSON.stringify(arr)); }

  var SEED = [
    { name: "Admin NalarHukum", email: "admin@nalarhukum.id", password: "admin123", role: "Admin" },
    { name: "Peneliti Hukum", email: "peneliti@nalarhukum.id", password: "riset123", role: "Peneliti" },
    { name: "QA Reviewer", email: "qa@nalarhukum.id", password: "qa12345", role: "QA" },
    { name: "Viewer Publik", email: "viewer@nalarhukum.id", password: "view123", role: "Viewer" }
  ];

  function seedIfEmpty() {
    var users = readUsers();
    if (users.length) return users;
    users = SEED.map(function (u, i) {
      return {
        id: "usr_" + (1000 + i),
        name: u.name,
        email: u.email,
        role: u.role,
        pass: hashPassword(u.password),
        created: Date.now() - (4 - i) * 86400000
      };
    });
    writeUsers(users);
    return users;
  }

  function sanitize(u) {
    return { id: u.id, name: u.name, email: u.email, role: u.role, created: u.created };
  }

  function normalizeEmail(e) { return String(e || "").trim().toLowerCase(); }
  function validEmail(e) { return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e); }

  function makeSession(user, remember) {
    var now = Date.now();
    return {
      userId: user.id,
      email: user.email,
      name: user.name,
      role: user.role,
      issued: now,
      expires: now + (remember ? REMEMBER_MS : SESSION_MS),
      remember: !!remember
    };
  }
  function saveSession(s) { return safeSet(SESSION_KEY, JSON.stringify(s)); }

  /* ------------------------------ Audit -------------------------------- */
  function readAudit() {
    try { var a = JSON.parse(safeGet(AUDIT_KEY) || "[]"); return Array.isArray(a) ? a : []; }
    catch (e) { return []; }
  }
  function writeAudit(arr) { safeSet(AUDIT_KEY, JSON.stringify(arr.slice(0, MAX_AUDIT))); }

  function log(action, detail, actorOverride) {
    var me = actorOverride || current();
    var entries = readAudit();
    entries.unshift({
      id: "log_" + Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
      at: Date.now(),
      action: action,
      detail: detail || "",
      actor: me ? me.name : "Anonim",
      email: me ? me.email : "-",
      role: me ? me.role : "-"
    });
    writeAudit(entries);
  }

  function listAudit() { return readAudit(); }
  function clearAudit() { safeDel(AUDIT_KEY); }

  /* ----------------------------- Session ------------------------------- */
  function current() {
    var raw = safeGet(SESSION_KEY);
    if (!raw) return null;
    var s;
    try { s = JSON.parse(raw); } catch (e) { safeDel(SESSION_KEY); return null; }
    if (!s || !s.email || !s.expires) { safeDel(SESSION_KEY); return null; }
    if (Date.now() > s.expires) { safeDel(SESSION_KEY); return null; }

    /* Sinkronkan role/nama terbaru dari store agar perubahan role langsung berlaku */
    var users = seedIfEmpty();
    var u = users.filter(function (x) { return x.email === s.email; })[0];
    if (!u) { safeDel(SESSION_KEY); return null; }
    if (u.role !== s.role || u.name !== s.name || u.id !== s.userId) {
      s.role = u.role;
      s.name = u.name;
      s.userId = u.id;
      saveSession(s);
    }
    return s;
  }

  function can(permission, user) {
    var u = user || current();
    if (!u) return false;
    var allowed = PERMS[permission];
    return !!allowed && allowed.indexOf(u.role) >= 0;
  }

  function requireAdmin() {
    var me = current();
    return me && me.role === "Admin";
  }

  /* ------------------------------ Auth API ----------------------------- */
  function login(email, password, remember) {
    var users = seedIfEmpty();
    var e = normalizeEmail(email);
    if (!e || !password) return { ok: false, error: "Email dan kata sandi wajib diisi." };
    var user = users.filter(function (u) { return u.email === e; })[0];
    if (!user) {
      log("LOGIN_FAILED", "Email tidak dikenal: " + e, { name: "Anonim", email: e, role: "-" });
      return { ok: false, error: "Akun dengan email tersebut tidak ditemukan." };
    }
    if (user.pass !== hashPassword(password)) {
      log("LOGIN_FAILED", "Kata sandi salah: " + e, { name: user.name, email: user.email, role: user.role });
      return { ok: false, error: "Kata sandi salah. Silakan coba lagi." };
    }

    var session = makeSession(user, remember);
    if (!saveSession(session)) {
      return { ok: false, error: "Penyimpanan sesi tidak tersedia. Jalankan aplikasi melalui local server (bukan file://)." };
    }
    log("LOGIN", "Masuk sebagai " + user.role, { name: user.name, email: user.email, role: user.role });
    return { ok: true, user: sanitize(user), session: session };
  }

  function register(data) {
    var users = seedIfEmpty();
    var name = String(data.name || "").trim();
    var email = normalizeEmail(data.email);
    var password = String(data.password || "");
    var role = PUBLIC_ROLES.indexOf(data.role) >= 0 ? data.role : "Peneliti";

    if (name.length < 3) return { ok: false, error: "Nama lengkap minimal 3 karakter." };
    if (!validEmail(email)) return { ok: false, error: "Format email tidak valid." };
    if (password.length < 6) return { ok: false, error: "Kata sandi minimal 6 karakter." };
    if (users.some(function (u) { return u.email === email; })) {
      return { ok: false, error: "Email sudah terdaftar. Silakan masuk." };
    }

    var user = {
      id: "usr_" + Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
      name: name,
      email: email,
      role: role,
      pass: hashPassword(password),
      created: Date.now()
    };
    users.push(user);
    if (!writeUsers(users)) return { ok: false, error: "Gagal menyimpan akun (penyimpanan tidak tersedia)." };

    var session = makeSession(user, true);
    if (!saveSession(session)) return { ok: false, error: "Akun dibuat, tetapi sesi gagal disimpan." };
    log("REGISTER", "Akun baru sebagai " + role, { name: user.name, email: user.email, role: user.role });
    return { ok: true, user: sanitize(user), session: session };
  }

  function logout() {
    log("LOGOUT", "Keluar dari aplikasi");
    safeDel(SESSION_KEY);
  }

  function listUsers() {
    return seedIfEmpty().map(sanitize);
  }

  function updateRole(userId, role) {
    if (!requireAdmin()) return { ok: false, error: "Hanya Admin yang dapat mengubah peran." };
    if (ROLES.indexOf(role) < 0) return { ok: false, error: "Peran tidak valid." };

    var users = seedIfEmpty();
    var target = users.filter(function (u) { return u.id === userId; })[0];
    if (!target) return { ok: false, error: "Pengguna tidak ditemukan." };
    if (target.email === "admin@nalarhukum.id") {
      return { ok: false, error: "Peran admin utama tidak dapat diubah." };
    }
    if (target.role === role) return { ok: true, user: sanitize(target) };

    target.role = role;
    writeUsers(users);
    log("UPDATE_ROLE", target.email + " → " + role);
    return { ok: true, user: sanitize(target) };
  }

  function deleteUser(id) {
    if (!requireAdmin()) return { ok: false, error: "Hanya Admin yang dapat menghapus pengguna." };
    var users = seedIfEmpty();
    var me = current();
    var target = users.filter(function (u) { return u.id === id; })[0];
    if (!target) return { ok: false, error: "Pengguna tidak ditemukan." };
    if (target.email === "admin@nalarhukum.id") return { ok: false, error: "Akun admin utama tidak dapat dihapus." };
    if (me && me.userId === id) return { ok: false, error: "Anda tidak dapat menghapus akun sendiri." };

    users = users.filter(function (u) { return u.id !== id; });
    writeUsers(users);
    log("DELETE_USER", target.email + " (" + target.role + ")");
    return { ok: true };
  }

  function resetDemoAccounts() {
    if (!requireAdmin()) return { ok: false, error: "Hanya Admin yang dapat mereset akun demo." };
    safeDel(USERS_KEY);
    return { ok: true, users: seedIfEmpty().map(sanitize) };
  }

  window.NalarAuth = {
    hashPassword: hashPassword,
    login: login,
    register: register,
    current: current,
    logout: logout,
    can: can,
    listUsers: listUsers,
    updateRole: updateRole,
    deleteUser: deleteUser,
    resetDemoAccounts: resetDemoAccounts,
    log: log,
    listAudit: listAudit,
    clearAudit: clearAudit,
    ROLES: ROLES,
    PUBLIC_ROLES: PUBLIC_ROLES,
    PERMS: PERMS,
    DEMO_ACCOUNTS: SEED.map(function (u) {
      return { name: u.name, email: u.email, password: u.password, role: u.role };
    })
  };
})();
