/* Perfect Mark Technology - Admin dashboard scripts */
(function () {
  "use strict";

  var KEY_NAME = "pmt_admin_key";
  var CAT_LABEL = {
    laser: "Laser Marking",
    dotpeen: "Dot Peen Marking",
    co2: "CO2 & Engraving",
    cleaning: "Cleaning, Welding & Cutting",
    wire: "Wire Processing",
    other: "Other Equipment"
  };

  var state = {
    products: [], key: "", editing: null, file: null, objectUrl: "",
    content: {}, defaults: {}, contentPage: null, cGroup: null, cItem: null,
    cFiles: {}, cUrls: {}
  };

  function $(id) { return document.getElementById(id); }
  function esc(s) {
    return String(s == null ? "" : s)
      .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;").replace(/'/g, "&#39;");
  }

  var toastTimer = null;
  function toast(msg, isError) {
    var t = $("toast");
    t.textContent = msg;
    t.style.background = isError ? "#b42318" : "#101828";
    t.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { t.hidden = true; }, 3200);
  }

  function niceErr(err, fallback) {
    var m = (err && err.message) || "";
    if (/failed to fetch|load failed|networkerror/i.test(m)) {
      return "Could not reach the server. Start the site with 'node server.mjs' and open http://localhost:8888/admin.html.";
    }
    return m || fallback || "Request failed.";
  }

  function api(path, opts) {
    opts = opts || {};
    var headers = Object.assign({}, opts.headers || {});
    if (state.key) headers["x-admin-key"] = state.key;
    return fetch(path, {
      method: opts.method || "GET",
      headers: headers,
      body: opts.body,
      cache: "no-store"
    }).then(function (r) {
      return r.text().then(function (txt) {
        var data = null;
        try { data = JSON.parse(txt); } catch (e) { data = null; }
        if (!r.ok || !data || data.ok === false) {
          var msg = (data && data.error) || ("Request failed (" + r.status + "). Check that the local server is running.");
          if (r.status === 404) msg = "Admin service not found. Start the site with 'node server.mjs' and open http://localhost:8888/admin.html.";
          var err = new Error(msg);
          err.status = r.status;
          throw err;
        }
        return data;
      });
    }).catch(function (err) {
      if (err && err.status) throw err;
      throw new Error(niceErr(err));
    });
  }

  // ---------- Login ----------
  function showLogin() {
    $("loginView").hidden = false;
    $("dashView").hidden = true;
    $("logoutBtn").hidden = true;
    $("changePassBtn").hidden = true;
  }

  function showDash() {
    $("loginView").hidden = true;
    $("dashView").hidden = false;
    $("logoutBtn").hidden = false;
    $("changePassBtn").hidden = false;
  }

  // ---------- Forgot password ----------
  $("forgotBtn").addEventListener("click", function () {
    $("loginForm").hidden = true;
    $("resetForm").hidden = false;
    $("resetMsg").textContent = "";
    $("resetKey").focus();
  });
  $("resetBack").addEventListener("click", function () {
    $("resetForm").hidden = true;
    $("loginForm").hidden = false;
    $("loginMsg").textContent = "";
    $("loginPass").focus();
  });
  $("resetForm").addEventListener("submit", function (e) {
    e.preventDefault();
    var msg = $("resetMsg");
    var key = $("resetKey").value;
    var n1 = $("resetNew").value;
    var n2 = $("resetNew2").value;
    if (!key) { msg.className = "ad-msg err"; msg.textContent = "Enter the recovery key."; return; }
    if (n1.length < 6) { msg.className = "ad-msg err"; msg.textContent = "New password must be at least 6 characters."; return; }
    if (n1 !== n2) { msg.className = "ad-msg err"; msg.textContent = "The two passwords do not match."; return; }
    msg.className = "ad-msg";
    msg.textContent = "Saving new password...";
    $("resetBtn").disabled = true;
    fetch("/api/password", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ action: "reset", recovery: key, next: n1 })
    }).then(function (r) {
      return r.text().then(function (txt) {
        var data = null;
        try { data = JSON.parse(txt); } catch (err) { data = null; }
        if (!r.ok || !data || !data.ok) {
          if (r.status === 404) throw new Error("Admin service not found. Start the site with 'node server.mjs' and open http://localhost:8888/admin.html.");
          throw new Error((data && data.error) || "Could not reset the password.");
        }
        return data;
      });
    }).then(function () {
      $("resetKey").value = "";
      $("resetNew").value = "";
      $("resetNew2").value = "";
      $("resetForm").hidden = true;
      $("loginForm").hidden = false;
      $("loginMsg").className = "ad-msg ok";
      $("loginMsg").textContent = "Password changed. Please login with the new password.";
      $("loginPass").focus();
      toast("Password changed.");
    }).catch(function (err) {
      msg.className = "ad-msg err";
      msg.textContent = niceErr(err, "Could not reset the password.");
    }).finally(function () {
      $("resetBtn").disabled = false;
    });
  });

  // ---------- Change password (logged in) ----------
  function closePassModal() {
    $("pModal").hidden = true;
    document.body.style.overflow = "";
    $("pNew").value = "";
    $("pNew2").value = "";
    $("pMsg").textContent = "";
  }
  $("changePassBtn").addEventListener("click", function () {
    $("pModal").hidden = false;
    document.body.style.overflow = "hidden";
    $("pMsg").className = "ad-msg";
    $("pMsg").textContent = "";
    setTimeout(function () { $("pNew").focus(); }, 30);
  });
  $("pClose").addEventListener("click", closePassModal);
  $("pCancel").addEventListener("click", closePassModal);
  $("pModal").addEventListener("click", function (e) { if (e.target === $("pModal")) closePassModal(); });
  document.addEventListener("keydown", function (e) { if (e.key === "Escape" && !$("pModal").hidden) closePassModal(); });
  $("pForm").addEventListener("submit", function (e) {
    e.preventDefault();
    var msg = $("pMsg");
    var n1 = $("pNew").value;
    var n2 = $("pNew2").value;
    if (n1.length < 6) { msg.className = "ad-msg err"; msg.textContent = "New password must be at least 6 characters."; return; }
    if (n1 !== n2) { msg.className = "ad-msg err"; msg.textContent = "The two passwords do not match."; return; }
    msg.className = "ad-msg";
    msg.textContent = "Saving...";
    $("pSave").disabled = true;
    api("/api/password", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ action: "change", next: n1 })
    }).then(function () {
      state.key = n1;
      try { sessionStorage.setItem(KEY_NAME, n1); } catch (err) { /* ignore */ }
      closePassModal();
      toast("Password changed.");
    }).catch(function (err) {
      if (err.status === 401) { closePassModal(); showLogin(); return; }
      msg.className = "ad-msg err";
      msg.textContent = err.message || "Could not change the password.";
    }).finally(function () {
      $("pSave").disabled = false;
    });
  });

  $("loginForm").addEventListener("submit", function (e) {
    e.preventDefault();
    var pass = $("loginPass").value;
    if (!pass) return;
    var msg = $("loginMsg");
    msg.className = "ad-msg";
    msg.textContent = "Checking...";
    $("loginBtn").disabled = true;
    fetch("/api/login", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ password: pass })
    }).then(function (r) {
      return r.text().then(function (txt) {
        var data = null;
        try { data = JSON.parse(txt); } catch (err) { data = null; }
        if (!r.ok || !data || !data.ok) {
          if (r.status === 404) throw new Error("Admin service not found. Start the site with 'node server.mjs' and open http://localhost:8888/admin.html.");
          throw new Error((data && data.error) || "Login failed.");
        }
        return data;
      });
    }).then(function () {
      state.key = pass;
      try { sessionStorage.setItem(KEY_NAME, pass); } catch (err) { /* ignore */ }
      $("loginPass").value = "";
      msg.textContent = "";
      showDash();
      loadProducts();
    }).catch(function (err) {
      msg.className = "ad-msg err";
      msg.textContent = niceErr(err, "Login failed.");
    }).finally(function () {
      $("loginBtn").disabled = false;
    });
  });

  $("logoutBtn").addEventListener("click", function () {
    state.key = "";
    try { sessionStorage.removeItem(KEY_NAME); } catch (e) { /* ignore */ }
    showLogin();
    toast("Logged out.");
  });

  // ---------- Product list ----------
  function setProducts(list) {
    state.products = Array.isArray(list) ? list : [];
    renderStats();
    renderList();
  }

  function loadProducts() {
    var msg = $("dashMsg");
    msg.className = "ad-msg";
    msg.textContent = "Loading products...";
    api("/api/products").then(function (data) {
      setProducts(data.products);
      msg.textContent = state.products.length ? "" : "The product list is empty. Import the current website products to start.";
    }).catch(function (err) {
      if (err.status === 401) { showLogin(); return; }
      // No backend (static host): fall back to the local JSON database.
      fetch("data/products.json", { cache: "no-store" })
        .then(function (r) { return r.ok ? r.json() : null; })
        .then(function (jdata) {
          if (Array.isArray(jdata) && jdata.length) {
            setProducts(jdata);
            msg.className = "ad-msg";
            msg.textContent = "Read-only: backend not available on this host. Edits cannot be saved here.";
          } else {
            msg.className = "ad-msg err";
            msg.textContent = err.message || "Could not load products.";
          }
        })
        .catch(function () {
          msg.className = "ad-msg err";
          msg.textContent = err.message || "Could not load products.";
        });
    });
  }

  function renderStats() {
    var counts = { all: state.products.length };
    Object.keys(CAT_LABEL).forEach(function (c) { counts[c] = 0; });
    state.products.forEach(function (p) { if (counts[p.category] != null) counts[p.category]++; });
    var html = '<div class="ad-stat"><strong>' + counts.all + '</strong><span>Total products</span></div>';
    Object.keys(CAT_LABEL).forEach(function (c) {
      html += '<div class="ad-stat"><strong>' + counts[c] + '</strong><span>' + esc(CAT_LABEL[c]) + '</span></div>';
    });
    $("adStats").innerHTML = html;
  }

  function filtered() {
    var q = ($("adSearch").value || "").trim().toLowerCase();
    var cat = $("adCat").value;
    return state.products.filter(function (p) {
      var okCat = cat === "all" || p.category === cat;
      var text = String(p.name || "").toLowerCase();
      return okCat && (!q || text.indexOf(q) !== -1);
    });
  }

  function renderList() {
    var list = filtered();
    var box = $("adList");
    var empty = $("adEmpty");
    if (!state.products.length) {
      box.innerHTML = "";
      empty.hidden = false;
      return;
    }
    empty.hidden = list.length > 0;
    if (!list.length) {
      box.innerHTML = "";
      empty.hidden = false;
      empty.textContent = "No products match your search.";
      return;
    }
    box.innerHTML = list.map(function (p) {
      var img = p.image || "assets/img/logo.png";
      return '<article class="ad-item">' +
        '<div class="ad-thumb"><img src="' + esc(img) + '" alt="' + esc(p.name) + '" loading="lazy"></div>' +
        '<div class="ad-info">' +
          '<span class="tag">' + esc(CAT_LABEL[p.category] || p.category || "Machine") + (p.video ? ' &middot; YouTube link' : ' &middot; No YouTube link') + '</span>' +
          '<h3>' + esc(p.name) + '</h3>' +
        '</div>' +
        '<div class="ad-item-actions">' +
          '<button type="button" data-edit="' + esc(p.id) + '">Edit</button>' +
          '<button type="button" class="del" data-del="' + esc(p.id) + '">Delete</button>' +
        '</div>' +
      '</article>';
    }).join("");
  }

  $("adSearch").addEventListener("input", renderList);
  $("adCat").addEventListener("change", renderList);
  $("refreshBtn").addEventListener("click", loadProducts);

  $("adList").addEventListener("click", function (e) {
    var btn = e.target.closest("button");
    if (!btn) return;
    var editId = btn.getAttribute("data-edit");
    var delId = btn.getAttribute("data-del");
    if (editId) {
      var p = state.products.filter(function (x) { return x.id === editId; })[0];
      if (p) openEditor(p);
    } else if (delId) {
      var prod = state.products.filter(function (x) { return x.id === delId; })[0];
      if (prod) deleteProduct(prod);
    }
  });

  function deleteProduct(p) {
    if (!window.confirm('Delete "' + p.name + '"? This removes it from the Products page. This cannot be undone.')) return;
    toast("Deleting...");
    api("/api/products?id=" + encodeURIComponent(p.id), { method: "DELETE" }).then(function (data) {
      setProducts(data.products);
      toast("Product deleted.");
    }).catch(function (err) {
      if (err.status === 401) { showLogin(); return; }
      toast(err.message || "Delete failed.", true);
    });
  }

  // ---------- Add / edit form ----------
  function setPreview(src) {
    var img = $("prevImg");
    var note = $("prevNote");
    if (src) {
      img.src = src;
      img.hidden = false;
      note.textContent = state.file ? "New photo ready to upload" : "Current photo";
    } else {
      img.removeAttribute("src");
      img.hidden = true;
      note.textContent = "No photo selected";
    }
  }

  function openEditor(p) {
    state.editing = p || null;
    state.file = null;
    if (state.objectUrl) { URL.revokeObjectURL(state.objectUrl); state.objectUrl = ""; }
    $("adModalTitle").textContent = p ? "Edit product" : "Add product";
    $("fId").value = p ? p.id : "";
    $("fName").value = p ? p.name || "" : "";
    $("fCat").value = p && CAT_LABEL[p.category] ? p.category : "laser";
    $("fImage").value = p ? p.image || "" : "";
    $("fVideo").value = p ? p.video || "" : "";
    $("fFile").value = "";
    $("adFormMsg").textContent = "";
    $("adFormMsg").className = "ad-msg";
    setPreview(p ? p.image || "" : "");
    $("adModal").hidden = false;
    document.body.style.overflow = "hidden";
    setTimeout(function () { $("fName").focus(); }, 30);
  }

  function closeEditor() {
    $("adModal").hidden = true;
    document.body.style.overflow = "";
    state.editing = null;
    state.file = null;
    if (state.objectUrl) { URL.revokeObjectURL(state.objectUrl); state.objectUrl = ""; }
  }

  $("addBtn").addEventListener("click", function () { openEditor(null); });
  $("adClose").addEventListener("click", closeEditor);
  $("adCancel").addEventListener("click", closeEditor);
  $("adModal").addEventListener("click", function (e) { if (e.target === $("adModal")) closeEditor(); });
  document.addEventListener("keydown", function (e) { if (e.key === "Escape" && !$("adModal").hidden) closeEditor(); });

  $("fFile").addEventListener("change", function () {
    var f = $("fFile").files && $("fFile").files[0];
    if (!f) { state.file = null; setPreview($("fImage").value.trim()); return; }
    if (!/^image\//.test(f.type)) { toast("Please choose an image file.", true); $("fFile").value = ""; return; }
    state.file = f;
    if (state.objectUrl) URL.revokeObjectURL(state.objectUrl);
    state.objectUrl = URL.createObjectURL(f);
    setPreview(state.objectUrl);
  });

  $("fImage").addEventListener("input", function () {
    if (!state.file) setPreview($("fImage").value.trim());
  });

  // Shrink a big photo in the browser before upload (max 1200 px wide, JPEG).
  function compress(file) {
    return new Promise(function (resolve, reject) {
      var url = URL.createObjectURL(file);
      var img = new Image();
      img.onload = function () {
        URL.revokeObjectURL(url);
        try {
          var maxW = 1200;
          var scale = Math.min(1, maxW / img.width);
          var w = Math.round(img.width * scale);
          var h = Math.round(img.height * scale);
          var canvas = document.createElement("canvas");
          canvas.width = w;
          canvas.height = h;
          var ctx = canvas.getContext("2d");
          ctx.fillStyle = "#ffffff";
          ctx.fillRect(0, 0, w, h);
          ctx.drawImage(img, 0, 0, w, h);
          canvas.toBlob(function (blob) {
            if (!blob) { reject(new Error("Could not read the image.")); return; }
            resolve(blob);
          }, "image/jpeg", 0.86);
        } catch (err) { reject(err); }
      };
      img.onerror = function () { URL.revokeObjectURL(url); reject(new Error("Could not read the image file.")); };
      img.src = url;
    });
  }

  function uploadImage(file) {
    return compress(file).then(function (blob) {
      return api("/api/upload", {
        method: "POST",
        headers: { "content-type": "image/jpeg" },
        body: blob
      });
    }).then(function (data) { return data.url; });
  }

  $("adForm").addEventListener("submit", function (e) {
    e.preventDefault();
    var name = $("fName").value.trim();
    var fm = $("adFormMsg");
    if (!name) { fm.className = "ad-msg err"; fm.textContent = "Product name is required."; return; }
    fm.className = "ad-msg";
    fm.textContent = state.file ? "Uploading photo..." : "Saving...";
    $("adSave").disabled = true;

    var imagePromise = state.file ? uploadImage(state.file) : Promise.resolve($("fImage").value.trim());

    imagePromise.then(function (imageUrl) {
      var payload = {
        id: $("fId").value || undefined,
        name: name,
        category: $("fCat").value,
        tag: $("fCat").selectedOptions && $("fCat").selectedOptions[0] ? $("fCat").selectedOptions[0].textContent : "",
        image: imageUrl,
        video: $("fVideo").value.trim()
      };
      var editing = state.editing;
      fm.textContent = "Saving...";
      return api("/api/products", {
        method: editing ? "PUT" : "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(payload)
      }).then(function (data) {
        setProducts(data.products);
        closeEditor();
        toast(editing ? "Product updated." : "Product added.");
      });
    }).catch(function (err) {
      if (err.status === 401) { closeEditor(); showLogin(); return; }
      fm.className = "ad-msg err";
      fm.textContent = err.message || "Could not save the product.";
    }).finally(function () {
      $("adSave").disabled = false;
    });
  });

  // ---------- Import products from the current Products page ----------
  $("importBtn").addEventListener("click", function () {
    var msg = $("dashMsg");
    if (state.products.length && !window.confirm("Replace the " + state.products.length + " products in the dashboard with the products from products.html? Any product you added in the dashboard will be lost.")) return;
    msg.className = "ad-msg";
    msg.textContent = "Reading products.html...";
    fetch("products.html", { cache: "no-store" }).then(function (r) {
      if (r.ok) return r.text();
      return fetch("index.html", { cache: "no-store" }).then(function (r2) {
        if (!r2.ok) throw new Error("Could not open products.html.");
        return r2.text();
      });
    }).then(function (html) {
      var doc = new DOMParser().parseFromString(html, "text/html");
      var cards = doc.querySelectorAll(".product-grid .product-card");
      var seed = [];
      cards.forEach(function (card) {
        var img = card.querySelector(".product-media img");
        var tag = card.querySelector(".product-tag");
        var h3 = card.querySelector("h3");
        var p = card.querySelector(".product-body > p");
        var specs = [];
        card.querySelectorAll(".spec-list li").forEach(function (li) { specs.push(li.textContent.trim()); });
        if (!h3) return;
        seed.push({
          name: h3.textContent.trim(),
          category: card.getAttribute("data-cat") || "laser",
          tag: tag ? tag.textContent.trim() : "Product",
          description: p ? p.textContent.trim() : "",
          specs: specs,
          image: img ? img.getAttribute("src") || "" : ""
        });
      });
      if (!seed.length) throw new Error("No product cards found in products.html.");
      return api("/api/products", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ seed: seed })
      }).then(function (data) {
        setProducts(data.products);
        msg.textContent = "Imported " + data.imported + " products from products.html.";
        toast("Imported " + data.imported + " products.");
      });
    }).catch(function (err) {
      if (err.status === 401) { showLogin(); return; }
      msg.className = "ad-msg err";
      msg.textContent = err.message || "Import failed.";
    });
  });

  // ---------- Page content (Home, Projects, Software, Samples, Clients) ----------
  var PAGE_NOTES = {
    home: "Edit the hero text, stats, cards, photos and other sections shown on the home page.",
    projects: "Add, edit or delete the project cards shown on the Projects page.",
    software: "Edit the page heading, feature cards, screenshots and call-to-action on the Software page.",
    samples: "Add, edit or delete the samples shown in the Samples gallery.",
    clients: "Add, edit or delete the client logos and heading text on the Clients page."
  };

  function clone(obj) { return JSON.parse(JSON.stringify(obj)); }
  function schema() { return window.PMTContent.schema; }
  function findGroup(page, key) {
    var def = schema()[page];
    if (!def) return null;
    for (var i = 0; i < def.groups.length; i++) if (def.groups[i].key === key) return def.groups[i];
    return null;
  }
  function tabButtons() { return Array.prototype.slice.call(document.querySelectorAll(".ad-tab")); }

  function fetchDefaults(page) {
    var def = schema()[page];
    return fetch(def.file, { cache: "no-store" }).then(function (r) {
      if (!r.ok) throw new Error("Could not read " + def.file + ".");
      return r.text();
    }).then(function (html) {
      var doc = new DOMParser().parseFromString(html, "text/html");
      return window.PMTContent.defaultsFromDoc(page, doc);
    });
  }

  function mergeDoc(page, saved, defaults) {
    var def = schema()[page];
    var out = {};
    def.groups.forEach(function (g) {
      var fallback = defaults && defaults[g.key] != null ? defaults[g.key] : (g.type === "list" ? [] : {});
      var val = saved && saved[g.key];
      if (g.type === "list") {
        out[g.key] = Array.isArray(val) ? val : clone(fallback);
      } else {
        out[g.key] = (val && typeof val === "object" && !Array.isArray(val))
          ? Object.assign({}, clone(fallback), val)
          : clone(fallback);
      }
    });
    return out;
  }

  function switchTab(name) {
    tabButtons().forEach(function (b) {
      var on = b.getAttribute("data-tab") === name;
      b.classList.toggle("active", on);
      b.setAttribute("aria-selected", on ? "true" : "false");
    });
    var isProducts = name === "products";
    $("tab-products").hidden = !isProducts;
    $("tab-content").hidden = isProducts;
    if (!isProducts) {
      if (state.content[name]) {
        state.contentPage = name;
        renderContentPage();
      } else {
        loadContent(name);
      }
    }
  }
  tabButtons().forEach(function (b) {
    b.addEventListener("click", function () {
      if (!state.key) return;
      switchTab(b.getAttribute("data-tab"));
    });
  });

  function contentError(err, fallback) {
    if (err && err.status === 401) { showLogin(); return; }
    setContentMsg((err && err.message) || fallback || "Something went wrong.", true);
  }

  function loadContent(page) {
    state.contentPage = page;
    var def = schema()[page];
    contentLoading(def.label);
    var defaultsPromise = state.defaults[page]
      ? Promise.resolve(state.defaults[page])
      : fetchDefaults(page).catch(function () { return null; });
    Promise.all([api("/api/content?page=" + encodeURIComponent(page)), defaultsPromise]).then(function (res) {
      if (state.contentPage !== page) return;
      var data = res[0];
      var defDoc = res[1];
      var saved = data && data.data && typeof data.data === "object" ? data.data : null;
      if (!defDoc && !saved) throw new Error("Could not read the current page content from " + def.file + ".");
      if (defDoc) state.defaults[page] = defDoc;
      state.content[page] = mergeDoc(page, saved, defDoc || {});
      renderContentPage();
    }).catch(function (err) {
      if (state.contentPage !== page) return;
      if (err.status === 401) { showLogin(); return; }
      $("contentBody").innerHTML = '<p class="ad-msg err">' + esc(err.message || "Could not load page content.") + "</p>";
    });
  }

  function contentLoading(label) {
    $("contentHead").innerHTML = "";
    $("contentBody").innerHTML = '<p class="ad-msg">Loading ' + esc(String(label || "page").toLowerCase()) + " content...</p>";
  }

  function setContentMsg(text, isErr) {
    var el = $("contentMsg");
    if (!el) return;
    el.className = "ad-msg" + (isErr ? " err" : "");
    el.textContent = text || "";
  }

  function itemTitle(item) {
    if (!item) return "Item";
    return String(item.title || item.caption || item.name || item.value || item.label || item.alt || "Item");
  }

  function itemSubtitle(group, item) {
    var parts = [];
    group.fields.forEach(function (f) {
      if (f.type === "image" || f.type === "url") return;
      if (/^(title|caption|value|alt)$/.test(f.key)) return;
      if (/Href$|^href$|^image|^photo/i.test(f.key)) return;
      if (/^(ctaText|btnText|linkLabel)$/.test(f.key)) return;
      var v = item[f.key];
      if (Array.isArray(v)) { if (v.length) parts.push(v.length + " lines"); }
      else if (typeof v === "string" && v.trim()) parts.push(v.trim());
    });
    return parts.join(" · ").slice(0, 170);
  }

  function singlePreview(group, item) {
    var parts = [];
    group.fields.forEach(function (f) {
      if ((f.type === "text" || f.type === "textarea") && typeof item[f.key] === "string" && item[f.key].trim()) {
        if (parts.length < 2) parts.push(item[f.key].trim());
      }
    });
    return parts.join(" — ").slice(0, 180);
  }

  function renderGroup(group, doc) {
    var val = doc[group.key];
    var isList = group.type === "list";
    var items = isList ? (Array.isArray(val) ? val : []) : (val ? [val] : []);
    var html = '<section class="ad-group" data-group="' + esc(group.key) + '">' +
      '<div class="ad-group-head"><div><h3>' + esc(group.label) +
      (isList ? ' <span class="ad-count">' + items.length + "</span>" : "") + "</h3>" +
      (group.hint ? "<p>" + esc(group.hint) + "</p>" : "") + "</div>" +
      (isList ? '<button type="button" class="btn btn-primary btn-sm" data-cadd="' + esc(group.key) + '">+ Add ' + esc(group.itemLabel || "item") + "</button>" : "") +
      "</div>";

    if (!isList) {
      html += '<div class="ad-cards">' + items.map(function (item) {
        var prev = singlePreview(group, item);
        return '<article class="ad-citem">' +
          '<div class="ad-info"><span class="tag">' + esc(group.label) + "</span><h3>" + esc(itemTitle(item)) + "</h3>" +
          (prev ? "<p>" + esc(prev) + "</p>" : "") + "</div>" +
          '<div class="ad-item-actions"><button type="button" data-cedit="" data-cgroup="' + esc(group.key) + '">Edit</button></div>' +
          "</article>";
      }).join("") + "</div>";
    } else if (!items.length) {
      html += '<div class="ad-empty ad-empty-sm">Nothing here yet. Click "+ Add ' + esc(group.itemLabel || "item") + '" to add one, or reset the page to defaults.</div>';
    } else {
      html += '<div class="ad-cards">' + items.map(function (item) {
        var imageField = group.fields.filter(function (f) { return f.type === "image"; })[0];
        var src = imageField && item[imageField.key] ? item[imageField.key] : "";
        var sub = itemSubtitle(group, item);
        var id = esc(String(item.id == null ? "" : item.id));
        return '<article class="ad-citem">' +
          (src ? '<div class="ad-thumb"><img src="' + esc(src) + '" alt="" loading="lazy"></div>' : "") +
          '<div class="ad-info"><h3>' + esc(itemTitle(item)) + "</h3>" + (sub ? "<p>" + esc(sub) + "</p>" : "") + "</div>" +
          '<div class="ad-item-actions">' +
            '<button type="button" data-cedit="' + id + '" data-cgroup="' + esc(group.key) + '">Edit</button>' +
            '<button type="button" class="del" data-cdel="' + id + '" data-cgroup="' + esc(group.key) + '">Delete</button>' +
          "</div></article>";
      }).join("") + "</div>";
    }
    return html + "</section>";
  }

  function renderContentPage() {
    var page = state.contentPage;
    var def = schema()[page];
    var doc = state.content[page];
    if (!def || !doc) return;
    $("contentHead").innerHTML = '<div class="ad-page-head">' +
      "<div><h2>" + esc(def.label) + '</h2><p class="ad-page-note">' + esc(PAGE_NOTES[page] || "") + "</p></div>" +
      '<div class="ad-page-actions">' +
        '<a class="btn btn-ghost btn-sm" href="' + esc(def.file) + '" target="_blank" rel="noopener">Open page &nearr;</a>' +
        '<button type="button" class="btn btn-ghost btn-sm ad-danger" id="contentReset" data-reset="' + esc(page) + '">Reset to website defaults</button>' +
      "</div></div>" +
      '<p id="contentMsg" class="ad-msg" role="status"></p>';
    $("contentBody").innerHTML = def.groups.map(function (g) { return renderGroup(g, doc); }).join("");
  }

  function persistContent(page, doc, okMsg) {
    return api("/api/content", {
      method: "PUT",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ page: page, data: doc })
    }).then(function (data) {
      state.content[page] = data && data.data ? data.data : doc;
      if (state.contentPage === page) renderContentPage();
      toast(okMsg || "Saved.");
      return data;
    }).catch(function (err) {
      if (err.status === 401) { closeContentModal(); showLogin(); }
      throw err;
    });
  }

  function deleteContentItem(group, item) {
    var page = state.contentPage;
    var def = schema()[page];
    if (!page || !def) return;
    var title = itemTitle(item);
    if (!window.confirm('Delete "' + title + '" from the ' + def.label + '? This removes it from the website. This cannot be undone.')) return;
    var doc = clone(state.content[page]);
    doc[group.key] = (Array.isArray(doc[group.key]) ? doc[group.key] : []).filter(function (x) {
      return String(x.id) !== String(item.id);
    });
    setContentMsg("Deleting...");
    persistContent(page, doc, "Deleted from " + def.label + ".").catch(function (err) {
      if (err.status === 401) return;
      setContentMsg(err.message || "Delete failed.", true);
      toast(err.message || "Delete failed.", true);
    });
  }

  function resetContent(page) {
    var def = schema()[page];
    if (!def) return;
    if (!window.confirm("Reset the " + def.label + " to the original website content? All your edits on this page will be removed.")) return;
    setContentMsg("Resetting...");
    api("/api/content?page=" + encodeURIComponent(page), { method: "DELETE" }).then(function () {
      return fetchDefaults(page);
    }).then(function (defDoc) {
      state.defaults[page] = defDoc;
      state.content[page] = clone(defDoc);
      if (state.contentPage === page) renderContentPage();
      toast("Restored website defaults.");
    }).catch(function (err) {
      contentError(err, "Could not reset the page.");
    });
  }

  $("tab-content").addEventListener("click", function (e) {
    var btn = e.target.closest ? e.target.closest("button") : null;
    if (!btn || !state.key) return;
    var page = state.contentPage;
    var doc = state.content[page];
    if (!page || !doc) return;
    if (btn.id === "contentReset" || btn.getAttribute("data-reset")) { resetContent(page); return; }
    var addKey = btn.getAttribute("data-cadd");
    if (addKey) {
      var addGroup = findGroup(page, addKey);
      if (addGroup) openContentEditor(addGroup, null);
      return;
    }
    var group = findGroup(page, btn.getAttribute("data-cgroup"));
    if (!group) return;
    var editId = btn.getAttribute("data-cedit");
    var delId = btn.getAttribute("data-cdel");
    if (editId != null) {
      var item = group.type === "list"
        ? (doc[group.key] || []).filter(function (x) { return String(x.id) === editId; })[0]
        : doc[group.key];
      if (item) openContentEditor(group, item);
    } else if (delId != null) {
      var delItem = (doc[group.key] || []).filter(function (x) { return String(x.id) === delId; })[0];
      if (delItem) deleteContentItem(group, delItem);
    }
  });

  // ---------- Content item add / edit modal ----------
  function contentFieldHtml(f, value) {
    var val = Array.isArray(value) ? value.join("\n") : (value == null ? "" : String(value));
    var req = f.required ? " required" : "";
    var star = f.required ? " *" : "";
    if (f.type === "image") {
      return '<div class="ad-imgfield"><span class="ad-imgfield-title">' + esc(f.label) + star + "</span>" +
        '<div class="ad-row">' +
          '<label class="ad-field ad-sub"><span>Upload photo</span><input type="file" data-cfile="' + esc(f.key) + '" accept="image/jpeg,image/png,image/webp,image/gif"></label>' +
          '<label class="ad-field ad-sub"><span>Or image path / link</span><input type="text" data-cinput="' + esc(f.key) + '" value="' + esc(val) + '" placeholder="assets/img/... or https://..."></label>' +
        "</div>" +
        '<div class="ad-imgprev"><img data-cprev="' + esc(f.key) + '" alt="Preview" hidden><span data-cnote="' + esc(f.key) + '">No photo selected</span></div>' +
      "</div>";
    }
    if (f.type === "textarea" || f.type === "lines") {
      return '<label class="ad-field"><span>' + esc(f.label) + star + '</span><textarea data-cinput="' + esc(f.key) + '" rows="' + (f.type === "lines" ? 4 : 3) + '"' + req + ">" + esc(val) + "</textarea></label>";
    }
    if (f.type === "select") {
      return '<label class="ad-field"><span>' + esc(f.label) + star + '</span><select data-cinput="' + esc(f.key) + '">' +
        (f.options || []).map(function (o) {
          return '<option value="' + esc(o.value) + '"' + (o.value === val ? " selected" : "") + ">" + esc(o.label) + "</option>";
        }).join("") + "</select></label>";
    }
    return '<label class="ad-field"><span>' + esc(f.label) + star + '</span><input type="text" data-cinput="' + esc(f.key) + '" value="' + esc(val) + '"' + req + "></label>";
  }

  function setContentPreview(key) {
    var box = $("cFields");
    var img = box.querySelector('[data-cprev="' + key + '"]');
    var note = box.querySelector('[data-cnote="' + key + '"]');
    var pathInput = box.querySelector('[data-cinput="' + key + '"]');
    if (!img || !note) return;
    var file = state.cFiles[key];
    var src = file ? state.cUrls[key] : (pathInput ? pathInput.value.trim() : "");
    if (src) {
      img.src = src;
      img.hidden = false;
      note.textContent = file ? "New photo ready to upload" : "Current photo";
    } else {
      img.removeAttribute("src");
      img.hidden = true;
      note.textContent = "No photo selected";
    }
  }

  function initContentImageField(key) {
    var box = $("cFields");
    var fileInput = box.querySelector('[data-cfile="' + key + '"]');
    var pathInput = box.querySelector('[data-cinput="' + key + '"]');
    if (fileInput) {
      fileInput.addEventListener("change", function () {
        var f = fileInput.files && fileInput.files[0];
        if (!f) {
          if (state.cUrls[key]) { URL.revokeObjectURL(state.cUrls[key]); delete state.cUrls[key]; }
          delete state.cFiles[key];
          setContentPreview(key);
          return;
        }
        if (!/^image\//.test(f.type)) { toast("Please choose an image file.", true); fileInput.value = ""; return; }
        if (state.cUrls[key]) URL.revokeObjectURL(state.cUrls[key]);
        state.cFiles[key] = f;
        state.cUrls[key] = URL.createObjectURL(f);
        setContentPreview(key);
      });
    }
    if (pathInput) {
      pathInput.addEventListener("input", function () {
        if (state.cFiles[key]) {
          if (state.cUrls[key]) { URL.revokeObjectURL(state.cUrls[key]); delete state.cUrls[key]; }
          delete state.cFiles[key];
          if (fileInput) fileInput.value = "";
        }
        setContentPreview(key);
      });
    }
    setContentPreview(key);
  }

  function openContentEditor(group, item) {
    state.cGroup = group;
    state.cItem = item || null;
    Object.keys(state.cUrls).forEach(function (k) { try { URL.revokeObjectURL(state.cUrls[k]); } catch (e) { /* ignore */ } });
    state.cFiles = {};
    state.cUrls = {};
    var label = group.type === "single" ? group.label : (group.itemName || group.itemLabel || "item");
    $("cModalTitle").textContent = (item ? "Edit " : "Add ") + label;
    $("cFormMsg").textContent = "";
    $("cFormMsg").className = "ad-msg";
    $("cFields").innerHTML = group.fields.map(function (f) {
      return contentFieldHtml(f, item ? item[f.key] : "");
    }).join("");
    group.fields.forEach(function (f) { if (f.type === "image") initContentImageField(f.key); });
    $("cModal").hidden = false;
    document.body.style.overflow = "hidden";
    setTimeout(function () {
      var first = $("cFields").querySelector("input:not([type=file]), textarea, select");
      if (first) first.focus();
    }, 30);
  }

  function closeContentModal() {
    $("cModal").hidden = true;
    document.body.style.overflow = "";
    Object.keys(state.cUrls).forEach(function (k) { try { URL.revokeObjectURL(state.cUrls[k]); } catch (e) { /* ignore */ } });
    state.cFiles = {};
    state.cUrls = {};
    state.cGroup = null;
    state.cItem = null;
  }

  $("cClose").addEventListener("click", closeContentModal);
  $("cCancel").addEventListener("click", closeContentModal);
  $("cModal").addEventListener("click", function (e) { if (e.target === $("cModal")) closeContentModal(); });
  document.addEventListener("keydown", function (e) { if (e.key === "Escape" && !$("cModal").hidden) closeContentModal(); });

  $("cForm").addEventListener("submit", function (e) {
    e.preventDefault();
    var group = state.cGroup;
    var page = state.contentPage;
    if (!group || !page || !state.content[page]) return;
    var fm = $("cFormMsg");
    var box = $("cFields");
    var values = {};
    var uploads = [];
    group.fields.forEach(function (f) {
      var el = box.querySelector('[data-cinput="' + f.key + '"]');
      var raw = el ? el.value : "";
      if (f.type === "lines") {
        values[f.key] = raw.split(/\r?\n/).map(function (s) { return s.trim(); }).filter(Boolean);
      } else if (f.type === "image") {
        if (state.cFiles[f.key]) {
          values[f.key] = "";
          uploads.push(uploadImage(state.cFiles[f.key]).then(function (url) { values[f.key] = url; }));
        } else {
          values[f.key] = String(raw).trim();
        }
      } else {
        values[f.key] = String(raw).trim();
      }
    });
    var missing = group.fields.filter(function (f) {
      if (!f.required) return false;
      if (f.type === "image") return !state.cFiles[f.key] && !String(values[f.key] || "").trim();
      var v = values[f.key];
      if (Array.isArray(v)) return v.length === 0;
      return !String(v || "").trim();
    });
    if (missing.length) {
      fm.className = "ad-msg err";
      fm.textContent = missing[0].label + " is required.";
      return;
    }
    fm.className = "ad-msg";
    fm.textContent = uploads.length ? "Uploading photo..." : "Saving...";
    $("cSave").disabled = true;
    Promise.all(uploads).then(function () {
      var doc = clone(state.content[page]);
      var editing = state.cItem;
      if (group.type === "list") {
        var list = Array.isArray(doc[group.key]) ? doc[group.key] : [];
        if (editing) {
          doc[group.key] = list.map(function (x) {
            return String(x.id) === String(editing.id) ? Object.assign({}, x, values, { id: x.id }) : x;
          });
        } else {
          values.id = "c-" + group.key.replace(/[^a-z0-9]+/gi, "-").toLowerCase() + "-" + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
          list.push(values);
          doc[group.key] = list;
        }
      } else {
        doc[group.key] = Object.assign({}, doc[group.key] || {}, values);
      }
      return persistContent(page, doc, editing ? "Saved changes." : "Added to " + schema()[page].label + ".").then(function () {
        closeContentModal();
      });
    }).catch(function (err) {
      if (err.status === 401) return;
      fm.className = "ad-msg err";
      fm.textContent = (err && err.message) || "Could not save.";
    }).finally(function () {
      $("cSave").disabled = false;
    });
  });

  // ---------- Start ----------
  try {
    state.key = sessionStorage.getItem(KEY_NAME) || "";
  } catch (e) { state.key = ""; }

  if (state.key) {
    showDash();
    loadProducts();
  } else {
    showLogin();
  }
})();
