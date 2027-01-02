// SRYC Topluluk Mod Platformu — topluluk.html, yukle.html & admin.html
(() => {
  function showGlobalMsg(text, type = "err") {
    const el =
      document.getElementById("cm-auth-msg") ||
      document.getElementById("cm-status-msg") ||
      document.getElementById("admin-login-msg");
    if (el) {
      el.textContent = text;
      el.className = `cm-msg cm-msg-${type}`;
      el.hidden = !text;
    } else if (text) {
      console.error("[SRYC]", text);
    }
  }

  function createSafeStorage() {
    try {
      const k = "__sryc_test__";
      window.localStorage.setItem(k, "1");
      window.localStorage.removeItem(k);
      return window.localStorage;
    } catch {
      const mem = new Map();
      return {
        getItem: (k) => (mem.has(k) ? mem.get(k) : null),
        setItem: (k, v) => { mem.set(k, String(v)); },
        removeItem: (k) => { mem.delete(k); }
      };
    }
  }

  function formatErr(err) {
    const msg = err?.message || String(err || "Bilinmeyen hata");
    if (/failed to fetch|networkerror|load failed/i.test(msg)) {
      const fileHint = location.protocol === "file:"
        ? " Sayfayı doğrudan dosyadan (file://) açtığın için tarayıcı engelliyor olabilir; localhost veya GitHub Pages üzerinden dene."
        : " Tarayıcı eklentisi (ör. Brave Kalkanları / reklam engelleyici) veya internet bağlantısı engelliyor olabilir.";
      return `Supabase sunucusuna ulaşılamadı.${fileHint}`;
    }
    return msg;
  }

  function boot(fn) {
    if (document.readyState === "loading") {
      document.addEventListener("DOMContentLoaded", fn);
    } else {
      fn();
    }
  }

  const CFG = window.SRYC_SUPABASE_CONFIG;
  if (!CFG) {
    boot(() => showGlobalMsg("Yapılandırma dosyası (supabase-config.js) yüklenemedi."));
    return;
  }
  if (!window.supabase || typeof window.supabase.createClient !== "function") {
    boot(() => showGlobalMsg("Supabase kütüphanesi (CDN) yüklenemedi. İnternet bağlantını kontrol et veya Brave Kalkanları / reklam engelleyiciyi bu sayfa için kapatıp yenile."));
    return;
  }

  let sb;
  try {
    const authOpts = {
      storage: createSafeStorage(),
      persistSession: true,
      autoRefreshToken: true,
      detectSessionInUrl: location.protocol !== "file:"
    };
    if ((location.protocol === "file:" || !navigator.locks) && typeof window.supabase.processLock === "function") {
      authOpts.lock = window.supabase.processLock;
    }
    sb = window.supabase.createClient(CFG.url, CFG.publishableKey, { auth: authOpts });
  } catch (err) {
    console.error("[SRYC createClient]", err);
    boot(() => showGlobalMsg(`Supabase başlatılamadı: ${formatErr(err)}`));
    return;
  }

  const CAT_LABELS = {
    eklenti: "Eklenti",
    texture: "Texture",
    harita: "Harita"
  };

  const STATUS_LABELS = {
    pending: { text: "Onay Bekliyor", cls: "status-pending" },
    approved: { text: "Yayında", cls: "status-approved" },
    rejected: { text: "Reddedildi", cls: "status-rejected" }
  };

  const REASON_LABELS = {
    virus: "Zararlı / Virüs şüphesi",
    calinti: "Çalıntı / İzinsiz içerik",
    bozuk: "Bozuk / Çalışmıyor",
    uygunsuz: "Uygunsuz içerik",
    diger: "Diğer"
  };

  function esc(str) {
    return String(str ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function formatBytes(bytes) {
    const b = Number(bytes) || 0;
    if (b < 1024) return `${b} B`;
    if (b < 1024 * 1024) return `${(b / 1024).toFixed(1)} KB`;
    return `${(b / (1024 * 1024)).toFixed(2)} MB`;
  }

  function formatDate(iso) {
    if (!iso) return "";
    try {
      return new Date(iso).toLocaleDateString("tr-TR", {
        day: "2-digit", month: "2-digit", year: "numeric"
      });
    } catch { return ""; }
  }

  function getExt(name) {
    const idx = String(name ?? "").lastIndexOf(".");
    return idx >= 0 ? name.slice(idx).toLowerCase() : "";
  }

  function sanitizeFileName(name) {
    const ext = getExt(name);
    const base = String(name ?? "mod")
      .slice(0, name.length - ext.length)
      .toLowerCase()
      .replace(/[^a-z0-9_-]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 40) || "bedrock-mod";
    return `${base}${ext}`;
  }

  function publicUrl(bucket, path) {
    if (!path) return "";
    return sb.storage.from(bucket).getPublicUrl(path).data.publicUrl;
  }

  function setMsg(el, text, type = "info") {
    if (!el) return;
    el.textContent = text;
    el.className = `cm-msg cm-msg-${type}`;
    el.hidden = !text;
  }

  async function isCurrentUserAdmin(user) {
    if (!user) return false;
    try {
      const { data, error } = await sb
        .from("admins")
        .select("user_id")
        .eq("user_id", user.id)
        .maybeSingle();
      if (error) {
        console.error("[SRYC is_admin]", error);
        return false;
      }
      return Boolean(data);
    } catch (err) {
      console.error("[SRYC is_admin]", err);
      return false;
    }
  }

  // ========================================================================
  // 1) TOPLULUK.HTML — Onaylanmış Bedrock Modları Vitrini + Modu Bildir
  // ========================================================================
  function initTopluluk() {
    const grid = document.getElementById("cm-mods-grid");
    const emptyEl = document.getElementById("cm-mods-empty");
    const countEl = document.getElementById("cm-count-badge");
    const searchEl = document.getElementById("cm-search");
    const sortEl = document.getElementById("cm-sort");
    const filterWrap = document.getElementById("cm-category-filters");
    const statusBar = document.getElementById("cm-status-msg");

    // Report Modal
    const modal = document.getElementById("report-modal");
    const modalTitle = document.getElementById("report-mod-title");
    const reportForm = document.getElementById("report-form");
    const reportReason = document.getElementById("report-reason");
    const reportDetails = document.getElementById("report-details");
    const reportMsg = document.getElementById("report-msg");
    const reportClose = document.getElementById("report-close");
    let reportingModId = null;

    let allMods = [];
    let activeCat = "Tümü";

    function openReportModal(mod) {
      reportingModId = mod.id;
      if (modalTitle) modalTitle.textContent = mod.title;
      if (reportDetails) reportDetails.value = "";
      if (reportReason) reportReason.value = "virus";
      setMsg(reportMsg, "");
      if (modal) modal.hidden = false;
    }

    function closeReportModal() {
      reportingModId = null;
      if (modal) modal.hidden = true;
    }

    reportClose?.addEventListener("click", closeReportModal);
    modal?.addEventListener("click", (e) => { if (e.target === modal) closeReportModal(); });

    reportForm?.addEventListener("submit", async (e) => {
      e.preventDefault();
      if (!reportingModId) return;
      const submitBtn = reportForm.querySelector("button[type=submit]");
      if (submitBtn) submitBtn.disabled = true;
      setMsg(reportMsg, "Bildirim gönderiliyor...", "info");

      const { data: { user } } = await sb.auth.getUser();
      const { error } = await sb.from("mod_reports").insert({
        mod_id: reportingModId,
        reporter_id: user?.id ?? null,
        reason: reportReason.value,
        details: reportDetails.value.trim().slice(0, 600)
      });

      if (submitBtn) submitBtn.disabled = false;
      if (error) {
        setMsg(reportMsg, `Gönderilemedi: ${error.message}`, "err");
        return;
      }
      setMsg(reportMsg, "Bildirimin iletildi. Teşekkürler, yönetici en kısa sürede inceleyecek.", "ok");
      setTimeout(closeReportModal, 1400);
    });

    function renderMods() {
      const q = (searchEl?.value || "").trim().toLocaleLowerCase("tr-TR");
      const sortMode = sortEl?.value || "new";

      let list = allMods.filter((m) => {
        if (activeCat !== "Tümü" && m.category !== activeCat) return false;
        if (!q) return true;
        return `${m.title} ${m.description} ${m.author_name} ${m.file_name}`
          .toLocaleLowerCase("tr-TR")
          .includes(q);
      });

      if (sortMode === "downloads") {
        list = [...list].sort((a, b) => (b.download_count || 0) - (a.download_count || 0));
      } else {
        list = [...list].sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
      }

      if (countEl) countEl.textContent = `${list.length} Mod`;
      if (!list.length) {
        grid.innerHTML = "";
        if (emptyEl) emptyEl.hidden = false;
        return;
      }
      if (emptyEl) emptyEl.hidden = true;

      grid.innerHTML = list.map((m) => {
        const cover = m.cover_path ? publicUrl(CFG.coverBucket, m.cover_path) : "";
        const ext = getExt(m.file_name).toUpperCase().replace(".", "");
        return `
          <article class="addon-card cm-mod-card">
            <div class="addon-media${cover ? "" : " addon-media-placeholder"}">
              ${cover
                ? `<img src="${esc(cover)}" alt="${esc(m.title)}" loading="lazy" />`
                : `<div class="addon-placeholder-label"><span>${esc(ext)}</span></div>`
              }
              <span class="addon-status status-yayinda">${esc(ext)}</span>
            </div>
            <div class="addon-body">
              <div class="addon-meta-row">
                <span class="meta-pill">${esc(CAT_LABELS[m.category] ?? m.category)}</span>
                <span class="meta-pill">v${esc(m.mod_version)}</span>
                <span class="meta-pill">${esc(m.mc_version)}</span>
              </div>
              <h3>${esc(m.title)}</h3>
              <p class="cm-author">Geliştirici: <strong>${esc(m.author_name)}</strong> • ${formatDate(m.created_at)}</p>
              <p class="addon-desc">${esc(m.description)}</p>
              <div class="cm-stats-row">
                <span>⬇ <strong data-dl-count="${esc(m.id)}">${Number(m.download_count || 0)}</strong> indirme</span>
                <span>${formatBytes(m.file_size)}</span>
              </div>
              <div class="cm-card-actions">
                <button type="button" class="btn-download cm-btn-sm" data-download-id="${esc(m.id)}">⬇ İndir (.${esc(ext.toLowerCase())})</button>
                <button type="button" class="cm-btn-report" data-report-id="${esc(m.id)}" title="Bu modu bildir">⚑ Modu Bildir</button>
              </div>
            </div>
          </article>
        `;
      }).join("");

      grid.querySelectorAll("[data-download-id]").forEach((btn) => {
        btn.addEventListener("click", async () => {
          const mod = allMods.find((x) => x.id === btn.dataset.downloadId);
          if (!mod) return;
          const url = publicUrl(CFG.modBucket, mod.file_path);
          try {
            await sb.rpc("increment_download", { target_mod_id: mod.id });
            mod.download_count = Number(mod.download_count || 0) + 1;
            const span = grid.querySelector(`[data-dl-count="${mod.id}"]`);
            if (span) span.textContent = String(mod.download_count);
          } catch {}
          const a = document.createElement("a");
          a.href = url;
          a.download = mod.file_name;
          a.target = "_blank";
          a.rel = "noopener noreferrer";
          document.body.appendChild(a);
          a.click();
          a.remove();
        });
      });

      grid.querySelectorAll("[data-report-id]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const mod = allMods.find((x) => x.id === btn.dataset.reportId);
          if (mod) openReportModal(mod);
        });
      });
    }

    if (filterWrap) {
      filterWrap.querySelectorAll(".filter-btn").forEach((b) => {
        b.addEventListener("click", () => {
          activeCat = b.dataset.cat;
          filterWrap.querySelectorAll(".filter-btn").forEach((x) => {
            x.classList.toggle("active", x === b);
            x.setAttribute("aria-selected", String(x === b));
          });
          renderMods();
        });
      });
    }
    searchEl?.addEventListener("input", renderMods);
    sortEl?.addEventListener("change", renderMods);

    async function load() {
      setMsg(statusBar, "Topluluk modları yükleniyor...", "info");
      try {
        const { data, error } = await sb
          .from("mods")
          .select("*")
          .eq("status", "approved")
          .order("created_at", { ascending: false });

        if (error) {
          setMsg(statusBar, `Bağlantı hatası: ${error.message} (Supabase'de supabase_setup.sql ve GRANT izinleri çalıştırıldı mı?)`, "err");
          return;
        }
        setMsg(statusBar, "");
        allMods = data || [];
        renderMods();
      } catch (err) {
        console.error("[SRYC load]", err);
        setMsg(statusBar, `Hata: ${formatErr(err)}`, "err");
      }
    }

    load();
  }

  // ========================================================================
  // 2) YUKLE.HTML — Giriş / Kayıt + Sadece .mcaddon/.mcpack Yükleme + Modlarım
  // ========================================================================
  function initYukle() {
    const authBox = document.getElementById("cm-auth-box");
    const uploadSection = document.getElementById("cm-upload-section");
    const userEmailEl = document.getElementById("cm-user-email");
    const adminLink = document.getElementById("cm-admin-link");
    const authForm = document.getElementById("cm-auth-form");
    const authMsg = document.getElementById("cm-auth-msg");
    const signupBtn = document.getElementById("cm-signup-btn");
    const logoutBtn = document.getElementById("cm-logout-btn");

    const uploadForm = document.getElementById("cm-upload-form");
    const uploadMsg = document.getElementById("cm-upload-msg");
    const fileInput = document.getElementById("mod-file");
    const fileInfo = document.getElementById("mod-file-info");
    const coverInput = document.getElementById("mod-cover");
    const coverPreview = document.getElementById("mod-cover-preview");
    const myModsList = document.getElementById("cm-my-mods");

    fileInput?.addEventListener("change", () => {
      const f = fileInput.files?.[0];
      if (!f) { fileInfo.textContent = ""; return; }
      const ext = getExt(f.name);
      if (!CFG.allowedModExts.includes(ext)) {
        fileInfo.textContent = "✖ Sadece .mcaddon veya .mcpack yükleyebilirsin!";
        fileInfo.className = "cm-field-hint cm-err-text";
        fileInput.value = "";
        return;
      }
      if (f.size > CFG.maxModBytes) {
        fileInfo.textContent = `✖ Dosya çok büyük (${formatBytes(f.size)}). Maksimum 25 MB.`;
        fileInfo.className = "cm-field-hint cm-err-text";
        fileInput.value = "";
        return;
      }
      fileInfo.textContent = `✔ Seçildi: ${f.name} (${formatBytes(f.size)})`;
      fileInfo.className = "cm-field-hint cm-ok-text";
    });

    coverInput?.addEventListener("change", () => {
      const f = coverInput.files?.[0];
      if (!f) { coverPreview.hidden = true; return; }
      const ext = getExt(f.name);
      if (!CFG.allowedCoverExts.includes(ext) || f.size > CFG.maxCoverBytes) {
        setMsg(uploadMsg, "Kapak görseli JPG/PNG/WEBP olmalı ve en fazla 5 MB olmalı.", "err");
        coverInput.value = "";
        coverPreview.hidden = true;
        return;
      }
      coverPreview.src = URL.createObjectURL(f);
      coverPreview.hidden = false;
    });

    async function loadMyMods(user) {
      if (!myModsList || !user) return;
      const { data, error } = await sb
        .from("mods")
        .select("*")
        .eq("user_id", user.id)
        .order("created_at", { ascending: false });

      if (error) {
        myModsList.innerHTML = `<p class="cm-muted">${esc(error.message)}</p>`;
        return;
      }
      if (!data || !data.length) {
        myModsList.innerHTML = `<p class="cm-muted">Henüz yüklediğin bir mod yok.</p>`;
        return;
      }
      myModsList.innerHTML = data.map((m) => {
        const st = STATUS_LABELS[m.status] || { text: m.status, cls: "" };
        return `
          <div class="cm-row-card">
            <div>
              <div class="cm-row-head">
                <strong>${esc(m.title)}</strong>
                <span class="cm-status-pill ${st.cls}">${st.text}</span>
              </div>
              <p class="cm-muted">${esc(m.file_name)} • ${formatBytes(m.file_size)} • ${formatDate(m.created_at)}</p>
              ${m.admin_note ? `<p class="cm-note">Yönetici notu: ${esc(m.admin_note)}</p>` : ""}
            </div>
            <button type="button" class="cm-btn-danger" data-delete-mod="${esc(m.id)}" data-file-path="${esc(m.file_path)}" data-cover-path="${esc(m.cover_path || "")}">Sil</button>
          </div>
        `;
      }).join("");

      myModsList.querySelectorAll("[data-delete-mod]").forEach((btn) => {
        btn.addEventListener("click", async () => {
          if (!confirm("Bu modu ve dosyasını kalıcı olarak silmek istediğine emin misin?")) return;
          btn.disabled = true;
          const { filePath, coverPath, deleteMod } = btn.dataset;
          if (filePath) await sb.storage.from(CFG.modBucket).remove([filePath]);
          if (coverPath) await sb.storage.from(CFG.coverBucket).remove([coverPath]);
          await sb.from("mods").delete().eq("id", deleteMod);
          loadMyMods(user);
        });
      });
    }

    async function syncSession() {
      try {
        const { data, error } = await sb.auth.getUser();
        const user = error ? null : data?.user;
        if (user) {
          authBox.hidden = true;
          uploadSection.hidden = false;
          userEmailEl.textContent = user.email || "";
          const isAdmin = await isCurrentUserAdmin(user);
          if (adminLink) adminLink.hidden = !isAdmin;
          loadMyMods(user);
        } else {
          authBox.hidden = false;
          uploadSection.hidden = true;
          if (adminLink) adminLink.hidden = true;
        }
      } catch (err) {
        console.error("[SRYC syncSession]", err);
        authBox.hidden = false;
        uploadSection.hidden = true;
        setMsg(authMsg, formatErr(err), "err");
      }
    }

    authForm?.addEventListener("submit", async (e) => {
      e.preventDefault();
      const email = document.getElementById("auth-email")?.value.trim() || "";
      const password = document.getElementById("auth-password")?.value || "";
      const submitBtn = authForm.querySelector("button[type=submit]");
      if (submitBtn) submitBtn.disabled = true;
      setMsg(authMsg, "Giriş yapılıyor...", "info");
      try {
        const { error } = await sb.auth.signInWithPassword({ email, password });
        if (error) { setMsg(authMsg, `Giriş başarısız: ${error.message}`, "err"); return; }
        setMsg(authMsg, "");
        syncSession();
      } catch (err) {
        console.error("[SRYC login]", err);
        setMsg(authMsg, `Giriş başarısız: ${formatErr(err)}`, "err");
      } finally {
        if (submitBtn) submitBtn.disabled = false;
      }
    });

    signupBtn?.addEventListener("click", async () => {
      const email = document.getElementById("auth-email")?.value.trim() || "";
      const password = document.getElementById("auth-password")?.value || "";
      if (!email || !email.includes("@") || password.length < 6) {
        setMsg(authMsg, "Geçerli bir e-posta ve en az 6 karakterli şifre gir.", "err");
        return;
      }
      signupBtn.disabled = true;
      setMsg(authMsg, "Hesap oluşturuluyor...", "info");
      try {
        const { data, error } = await sb.auth.signUp({ email, password });
        if (error) { setMsg(authMsg, `Kayıt başarısız: ${error.message}`, "err"); return; }
        if (data?.session) {
          setMsg(authMsg, "Hesap oluşturuldu, giriş yapıldı!", "ok");
          syncSession();
        } else {
          setMsg(authMsg, "Hesap oluşturuldu! E-postana gelen doğrulama bağlantısına tıklayıp giriş yap.", "ok");
        }
      } catch (err) {
        console.error("[SRYC signup]", err);
        setMsg(authMsg, `Kayıt başarısız: ${formatErr(err)}`, "err");
      } finally {
        signupBtn.disabled = false;
      }
    });

    logoutBtn?.addEventListener("click", async () => {
      try {
        await sb.auth.signOut();
      } catch (err) {
        console.error("[SRYC logout]", err);
      }
      syncSession();
    });

    uploadForm?.addEventListener("submit", async (e) => {
      e.preventDefault();
      const { data: { user } } = await sb.auth.getUser();
      if (!user) { syncSession(); return; }

      const file = fileInput.files?.[0];
      const cover = coverInput.files?.[0];
      const title = document.getElementById("mod-title").value.trim();
      const authorName = document.getElementById("mod-author").value.trim();
      const description = document.getElementById("mod-desc").value.trim();
      const category = document.getElementById("mod-category").value;
      const mcVersion = document.getElementById("mod-mc-version").value.trim() || "1.21+";
      const modVersion = document.getElementById("mod-version").value.trim() || "1.0.0";

      if (!file) { setMsg(uploadMsg, "Lütfen bir .mcaddon veya .mcpack dosyası seç.", "err"); return; }
      const ext = getExt(file.name);
      if (!CFG.allowedModExts.includes(ext)) {
        setMsg(uploadMsg, "Güvenlik kuralı: Sadece .mcaddon ve .mcpack dosyaları yüklenebilir!", "err");
        return;
      }
      if (file.size > CFG.maxModBytes) {
        setMsg(uploadMsg, "Mod dosyası maksimum 25 MB olabilir.", "err");
        return;
      }

      const submitBtn = uploadForm.querySelector("button[type=submit]");
      if (submitBtn) submitBtn.disabled = true;

      const uid = `${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
      const cleanName = sanitizeFileName(file.name);
      const filePath = `${user.id}/${uid}_${cleanName}`;
      let coverPath = null;

      try {
        if (cover) {
          setMsg(uploadMsg, "Kapak görseli yükleniyor...", "info");
          const cExt = getExt(cover.name);
          coverPath = `${user.id}/${uid}_cover${cExt}`;
          const { error: cErr } = await sb.storage.from(CFG.coverBucket).upload(coverPath, cover, {
            contentType: cover.type || "image/jpeg",
            upsert: false
          });
          if (cErr) throw new Error(`Kapak yüklenemedi: ${cErr.message}`);
        }

        setMsg(uploadMsg, "Bedrock paketi yükleniyor...", "info");
        const { error: fErr } = await sb.storage.from(CFG.modBucket).upload(filePath, file, {
          contentType: "application/octet-stream",
          upsert: false
        });
        if (fErr) throw new Error(`Mod dosyası yüklenemedi: ${fErr.message}`);

        setMsg(uploadMsg, "Kayıt oluşturuluyor...", "info");
        const { error: dErr } = await sb.from("mods").insert({
          user_id: user.id,
          author_name: authorName,
          title,
          description,
          category,
          mc_version: mcVersion,
          mod_version: modVersion,
          file_name: cleanName,
          file_path: filePath,
          file_size: file.size,
          cover_path: coverPath
        });
        if (dErr) {
          await sb.storage.from(CFG.modBucket).remove([filePath]);
          if (coverPath) await sb.storage.from(CFG.coverBucket).remove([coverPath]);
          throw new Error(`Veritabanı hatası: ${dErr.message}`);
        }

        uploadForm.reset();
        fileInfo.textContent = "";
        coverPreview.hidden = true;
        setMsg(uploadMsg, "✔ Modun gönderildi! Yönetici onayladıktan sonra Topluluk sayfasında yayınlanacak.", "ok");
        loadMyMods(user);
      } catch (err) {
        setMsg(uploadMsg, err.message, "err");
      } finally {
        if (submitBtn) submitBtn.disabled = false;
      }
    });

    syncSession();
  }

  // ========================================================================
  // 3) ADMIN.HTML — Onay Kuyruğu + Bildirilen Modlar + Yayındaki Modlar
  // ========================================================================
  function initAdmin() {
    const authBox = document.getElementById("admin-auth-box");
    const deniedBox = document.getElementById("admin-denied-box");
    const panel = document.getElementById("admin-panel");
    const loginForm = document.getElementById("admin-login-form");
    const loginMsg = document.getElementById("admin-login-msg");
    const logoutBtn = document.getElementById("admin-logout-btn");
    const listWrap = document.getElementById("admin-list");
    const tabsWrap = document.getElementById("admin-tabs");
    const countPending = document.getElementById("cnt-pending");
    const countReports = document.getElementById("cnt-reports");
    const countApproved = document.getElementById("cnt-approved");

    let activeTab = "pending";
    let modsCache = [];
    let reportsCache = [];

    async function deleteModFully(mod) {
      if (!mod) return;
      if (mod.file_path) await sb.storage.from(CFG.modBucket).remove([mod.file_path]);
      if (mod.cover_path) await sb.storage.from(CFG.coverBucket).remove([mod.cover_path]);
      await sb.from("mods").delete().eq("id", mod.id);
    }

    function renderTab() {
      const pending = modsCache.filter((m) => m.status === "pending");
      const approved = modsCache.filter((m) => m.status === "approved");
      const openReports = reportsCache.filter((r) => !r.resolved);

      if (countPending) countPending.textContent = String(pending.length);
      if (countReports) countReports.textContent = String(openReports.length);
      if (countApproved) countApproved.textContent = String(approved.length);

      if (activeTab === "pending") {
        if (!pending.length) {
          listWrap.innerHTML = `<p class="cm-muted">Onay bekleyen mod yok.</p>`;
          return;
        }
        listWrap.innerHTML = pending.map((m) => {
          const url = publicUrl(CFG.modBucket, m.file_path);
          const cover = m.cover_path ? publicUrl(CFG.coverBucket, m.cover_path) : "";
          return `
            <div class="cm-row-card cm-admin-card">
              ${cover ? `<img class="cm-thumb" src="${esc(cover)}" alt="" />` : ""}
              <div class="cm-admin-info">
                <div class="cm-row-head">
                  <strong>${esc(m.title)}</strong>
                  <span class="meta-pill">${esc(CAT_LABELS[m.category] ?? m.category)}</span>
                  <span class="meta-pill">${esc(m.mc_version)}</span>
                  <span class="meta-pill">${formatBytes(m.file_size)}</span>
                </div>
                <p class="cm-muted">Geliştirici: ${esc(m.author_name)} • ${esc(m.file_name)} • ${formatDate(m.created_at)}</p>
                <p class="cm-desc-sm">${esc(m.description)}</p>
                <div class="cm-card-actions">
                  <a class="btn-secondary cm-btn-sm" href="${esc(url)}" download="${esc(m.file_name)}" target="_blank" rel="noopener">⬇ İncele</a>
                  <button type="button" class="btn-download cm-btn-sm" data-approve="${esc(m.id)}">✔ Onayla &amp; Yayınla</button>
                  <button type="button" class="cm-btn-warn" data-reject="${esc(m.id)}">Reddet</button>
                  <button type="button" class="cm-btn-danger" data-del="${esc(m.id)}">Sil</button>
                </div>
              </div>
            </div>
          `;
        }).join("");
      } else if (activeTab === "reports") {
        if (!openReports.length) {
          listWrap.innerHTML = `<p class="cm-muted">Açık şikâyet / bildirim yok.</p>`;
          return;
        }
        listWrap.innerHTML = openReports.map((r) => {
          const mod = modsCache.find((m) => m.id === r.mod_id);
          return `
            <div class="cm-row-card cm-admin-card">
              <div class="cm-admin-info">
                <div class="cm-row-head">
                  <strong>⚑ ${esc(mod?.title ?? "Silinmiş Mod")}</strong>
                  <span class="cm-status-pill status-rejected">${esc(REASON_LABELS[r.reason] ?? r.reason)}</span>
                </div>
                <p class="cm-muted">${formatDate(r.created_at)} • ${esc(mod?.file_name ?? "")}</p>
                ${r.details ? `<p class="cm-desc-sm">${esc(r.details)}</p>` : ""}
                <div class="cm-card-actions">
                  ${mod ? `<button type="button" class="cm-btn-warn" data-unpublish="${esc(mod.id)}">Yayından Kaldır</button>` : ""}
                  ${mod ? `<button type="button" class="cm-btn-danger" data-del="${esc(mod.id)}">Modu Kalıcı Sil</button>` : ""}
                  <button type="button" class="btn-secondary cm-btn-sm" data-resolve="${esc(r.id)}">Şikâyeti Kapat</button>
                </div>
              </div>
            </div>
          `;
        }).join("");
      } else {
        if (!approved.length) {
          listWrap.innerHTML = `<p class="cm-muted">Henüz yayında mod yok.</p>`;
          return;
        }
        listWrap.innerHTML = approved.map((m) => `
          <div class="cm-row-card">
            <div>
              <div class="cm-row-head">
                <strong>${esc(m.title)}</strong>
                <span class="meta-pill">⬇ ${Number(m.download_count || 0)}</span>
              </div>
              <p class="cm-muted">${esc(m.author_name)} • ${esc(m.file_name)} • ${formatBytes(m.file_size)}</p>
            </div>
            <div class="cm-card-actions">
              <button type="button" class="cm-btn-warn" data-unpublish="${esc(m.id)}">Kaldır</button>
              <button type="button" class="cm-btn-danger" data-del="${esc(m.id)}">Sil</button>
            </div>
          </div>
        `).join("");
      }

      listWrap.querySelectorAll("[data-approve]").forEach((b) => b.addEventListener("click", async () => {
        b.disabled = true;
        await sb.from("mods").update({ status: "approved", admin_note: "" }).eq("id", b.dataset.approve);
        loadData();
      }));
      listWrap.querySelectorAll("[data-reject]").forEach((b) => b.addEventListener("click", async () => {
        const note = prompt("Reddetme nedeni (isteğe bağlı):") ?? "";
        b.disabled = true;
        await sb.from("mods").update({ status: "rejected", admin_note: note.slice(0, 250) }).eq("id", b.dataset.reject);
        loadData();
      }));
      listWrap.querySelectorAll("[data-unpublish]").forEach((b) => b.addEventListener("click", async () => {
        b.disabled = true;
        await sb.from("mods").update({ status: "rejected", admin_note: "Yönetici tarafından yayından kaldırıldı." }).eq("id", b.dataset.unpublish);
        loadData();
      }));
      listWrap.querySelectorAll("[data-resolve]").forEach((b) => b.addEventListener("click", async () => {
        b.disabled = true;
        await sb.from("mod_reports").update({ resolved: true }).eq("id", b.dataset.resolve);
        loadData();
      }));
      listWrap.querySelectorAll("[data-del]").forEach((b) => b.addEventListener("click", async () => {
        if (!confirm("Bu mod ve dosyaları kalıcı olarak silinecek. Emin misin?")) return;
        const mod = modsCache.find((m) => m.id === b.dataset.del);
        b.disabled = true;
        await deleteModFully(mod);
        loadData();
      }));
    }

    async function loadData() {
      try {
        const [{ data: mods, error: mErr }, { data: reps, error: rErr }] = await Promise.all([
          sb.from("mods").select("*").order("created_at", { ascending: false }),
          sb.from("mod_reports").select("*").order("created_at", { ascending: false })
        ]);
        if (mErr || rErr) {
          listWrap.innerHTML = `<p class="cm-msg cm-msg-err">Veri okunamadı: ${esc((mErr || rErr).message)}</p>`;
          return;
        }
        modsCache = mods || [];
        reportsCache = reps || [];
        renderTab();
      } catch (err) {
        console.error("[SRYC admin loadData]", err);
        listWrap.innerHTML = `<p class="cm-msg cm-msg-err">${esc(formatErr(err))}</p>`;
      }
    }

    async function syncAdmin() {
      try {
        const { data, error } = await sb.auth.getUser();
        const user = error ? null : data?.user;
        if (!user) {
          authBox.hidden = false;
          deniedBox.hidden = true;
          panel.hidden = true;
          return;
        }
        const ok = await isCurrentUserAdmin(user);
        authBox.hidden = true;
        deniedBox.hidden = ok;
        panel.hidden = !ok;
        if (ok) loadData();
      } catch (err) {
        console.error("[SRYC syncAdmin]", err);
        authBox.hidden = false;
        deniedBox.hidden = true;
        panel.hidden = true;
        setMsg(loginMsg, formatErr(err), "err");
      }
    }

    tabsWrap?.querySelectorAll(".filter-btn").forEach((b) => {
      b.addEventListener("click", () => {
        activeTab = b.dataset.tab;
        tabsWrap.querySelectorAll(".filter-btn").forEach((x) => x.classList.toggle("active", x === b));
        renderTab();
      });
    });

    loginForm?.addEventListener("submit", async (e) => {
      e.preventDefault();
      const email = document.getElementById("admin-email")?.value.trim() || "";
      const password = document.getElementById("admin-password")?.value || "";
      const submitBtn = loginForm.querySelector("button[type=submit]");
      if (submitBtn) submitBtn.disabled = true;
      setMsg(loginMsg, "Kontrol ediliyor...", "info");
      try {
        const { error } = await sb.auth.signInWithPassword({ email, password });
        if (error) { setMsg(loginMsg, `Giriş başarısız: ${error.message}`, "err"); return; }
        setMsg(loginMsg, "");
        syncAdmin();
      } catch (err) {
        console.error("[SRYC admin login]", err);
        setMsg(loginMsg, `Giriş başarısız: ${formatErr(err)}`, "err");
      } finally {
        if (submitBtn) submitBtn.disabled = false;
      }
    });

    logoutBtn?.addEventListener("click", async () => {
      try { await sb.auth.signOut(); } catch {}
      syncAdmin();
    });

    syncAdmin();
  }

  // Boot by data-page attribute
  boot(() => {
    const page = document.body?.dataset?.page;
    if (page === "topluluk") initTopluluk();
    else if (page === "yukle") initYukle();
    else if (page === "admin") initAdmin();
  });
})();
