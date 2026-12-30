/* Perfect Mark Technology — site scripts */
(function () {
  "use strict";

  // Sticky header shadow
  var header = document.querySelector(".site-header");
  function onScroll() {
    if (header) header.classList.toggle("scrolled", window.scrollY > 12);
  }
  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();

  // Mobile menu
  var burger = document.querySelector(".burger");
  var navLinks = document.querySelector(".nav-links");
  if (burger && navLinks) {
    burger.addEventListener("click", function () {
      var open = navLinks.classList.toggle("open");
      burger.classList.toggle("open", open);
      burger.setAttribute("aria-expanded", open ? "true" : "false");
    });
    navLinks.addEventListener("click", function (e) {
      if (e.target.tagName === "A") {
        navLinks.classList.remove("open");
        burger.classList.remove("open");
        burger.setAttribute("aria-expanded", "false");
      }
    });
  }

  // Footer year
  document.querySelectorAll("[data-year]").forEach(function (el) {
    el.textContent = new Date().getFullYear();
  });

  // Reveal on scroll
  var revealEls = document.querySelectorAll(".reveal");
  if ("IntersectionObserver" in window && revealEls.length) {
    var io = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            entry.target.classList.add("in");
            io.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.12, rootMargin: "0px 0px -40px 0px" }
    );
    revealEls.forEach(function (el) { io.observe(el); });
  } else {
    revealEls.forEach(function (el) { el.classList.add("in"); });
  }

  // Machine sections by category (Laser Marking, Dot Peen Marking, Wire Processing and more)
  var productGrid = document.querySelector(".product-grid");
  var emptyNote = document.querySelector(".empty-note");
  var sectionsBox = document.createElement("div");
  sectionsBox.className = "machine-sections";
  if (productGrid && productGrid.parentNode) productGrid.parentNode.insertBefore(sectionsBox, productGrid);
  var CATS = [
    { key: "laser", title: "Laser Marking" },
    { key: "dotpeen", title: "Dot Peen Marking" },
    { key: "co2", title: "CO2 & Engraving" },
    { key: "cleaning", title: "Cleaning, Welding & Cutting" },
    { key: "wire", title: "Wire Processing" },
    { key: "other", title: "Other Equipment" }
  ];
  var YT_SVG = '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M23 12s0-3.8-.5-5.6a2.9 2.9 0 0 0-2-2C18.7 4 12 4 12 4s-6.7 0-8.5.4a2.9 2.9 0 0 0-2 2C1 8.2 1 12 1 12s0 3.8.5 5.6a2.9 2.9 0 0 0 2 2C5.3 20 12 20 12 20s6.7 0 8.5-.4a2.9 2.9 0 0 0 2-2C23 15.8 23 12 23 12zM9.75 15.5v-7l6 3.5-6 3.5z"/></svg>';
  var WA_SVG = '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12.04 2a9.9 9.9 0 0 0-8.55 14.9L2 22l5.25-1.44A9.9 9.9 0 1 0 12.04 2zm0 1.8a8.1 8.1 0 1 1-4.13 15.07l-.3-.18-3.12.86.84-3.04-.19-.31A8.1 8.1 0 0 1 12.04 3.8zm-3.5 4.1c-.2 0-.5.07-.76.35-.26.28-1 1-1 2.4s1.03 2.78 1.17 2.97c.14.2 2 3.2 4.94 4.36 2.44.96 2.94.77 3.47.72.53-.05 1.7-.7 1.94-1.37.24-.68.24-1.26.17-1.38-.07-.12-.26-.2-.55-.34-.28-.14-1.7-.84-1.96-.93-.26-.1-.45-.14-.64.14-.19.28-.74.93-.9 1.12-.17.19-.34.21-.62.07-.28-.14-1.2-.44-2.29-1.41-.85-.76-1.42-1.69-1.59-1.98-.16-.28-.02-.43.13-.57.12-.13.28-.34.42-.5.14-.17.19-.29.28-.48.1-.19.05-.36-.02-.5-.07-.14-.62-1.55-.86-2.12-.23-.55-.46-.48-.64-.48h-.55z"/></svg>';
  function escHtml(s) {
    return String(s == null ? "" : s)
      .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;").replace(/'/g, "&#39;");
  }
  function cardHtml(p) {
    var img = p.image ? p.image : "assets/img/logo.png";
    var yt = String(p.video || "").trim();
    var ytId = "";
    var ym = yt.match(/(?:v=|\/embed\/|\/shorts\/|youtu\.be\/)([A-Za-z0-9_-]{11})/);
    if (ym) ytId = ym[1];
    var videoBtn = ytId
      ? '<button type="button" class="yt-btn yt-open" data-yt="' + escHtml(ytId) + '">' + YT_SVG + "YouTube video</button>"
      : '<a class="yt-btn" href="' + escHtml(yt || "https://youtube.com/channel/UC8psp5Tst8Qw0CZtGLx1ivw") + '" target="_blank" rel="noopener">' + YT_SVG + "YouTube video</a>";
    var waText = "Hello, I want to know more about the " + String(p.name || "machine") + ".";
    var waBtn = '<a class="wa-btn" href="https://wa.me/917218448693?text=' + encodeURIComponent(waText) + '" target="_blank" rel="noopener">' + WA_SVG + "WhatsApp</a>";
    return '<article class="product-card reveal in" data-cat="' + escHtml(p.category || "laser") + '">' +
      '<div class="product-media"><img src="' + escHtml(img) + '" alt="' + escHtml(p.name || "") + '" loading="lazy"></div>' +
      '<div class="product-body">' +
        "<h3>" + escHtml(p.name || "") + "</h3>" +
        '<div class="card-btns">' + videoBtn + waBtn + "</div>" +
      "</div>" +
    "</article>";
  }
  function renderSections(list) {
    if (!sectionsBox) return;
    var groups = [];
    var known = CATS.map(function (c) { return c.key; });
    CATS.forEach(function (c) {
      var items = list.filter(function (p) { return (p.category || "other") === c.key; });
      if (items.length) groups.push({ title: c.title, items: items });
    });
    var rest = list.filter(function (p) { return known.indexOf(p.category || "other") === -1; });
    if (rest.length) groups.push({ title: "More Machines", items: rest });
    sectionsBox.innerHTML = groups.map(function (g) {
      return '<section class="machine-sec"><div class="machine-sec-head"><h2>' + escHtml(g.title) + '</h2><span>' + g.items.length + (g.items.length === 1 ? " machine" : " machines") + '</span></div>' +
        '<div class="product-grid">' + g.items.map(cardHtml).join("") + "</div></section>";
    }).join("");
    if (groups.length && productGrid) productGrid.style.display = "none";
    if (emptyNote) emptyNote.style.display = groups.length ? "none" : "block";
  }
  function staticProducts() {
    if (!productGrid) return [];
    return Array.prototype.map.call(productGrid.querySelectorAll(".product-card"), function (card) {
      var img = card.querySelector(".product-media img");
      var pEl = card.querySelector(".product-body > p");
      var specs = [];
      Array.prototype.forEach.call(card.querySelectorAll(".spec-list li"), function (li) { specs.push(li.textContent.trim()); });
      var tag = card.querySelector(".product-tag");
      var h3 = card.querySelector("h3");
      return {
        name: h3 ? h3.textContent.trim() : "",
        category: card.getAttribute("data-cat") || "other",
        tag: tag ? tag.textContent.trim() : "Product",
        description: pEl ? pEl.textContent.trim() : "",
        specs: specs,
        image: img ? img.getAttribute("src") || "" : ""
      };
    }).filter(function (p) { return p.name; });
  }
  if (productGrid) {
    renderSections(staticProducts());

    // Load products. Try the local API first (admin edits), then fall back to
    // the local JSON file so the site works on any static host without a backend.
    function loadProducts() {
      if (!window.fetch) return;
      fetch("/api/products", { cache: "no-store" })
        .then(function (r) { return r.ok ? r.json() : null; })
        .then(function (data) {
          if (data && data.ok && Array.isArray(data.products) && data.products.length) {
            renderSections(data.products);
            return;
          }
          return fetch("data/products.json", { cache: "no-store" })
            .then(function (r) { return r.ok ? r.json() : null; })
            .then(function (jdata) {
              if (Array.isArray(jdata) && jdata.length) renderSections(jdata);
            });
        })
        .catch(function () {
          fetch("data/products.json", { cache: "no-store" })
            .then(function (r) { return r.ok ? r.json() : null; })
            .then(function (jdata) {
              if (Array.isArray(jdata) && jdata.length) renderSections(jdata);
            })
            .catch(function () {});
        });
    }
    loadProducts();
  }

  // Software gallery filter (reads items live so admin-edited screenshots are filtered too)
  var gfBtns = document.querySelectorAll(".gf-btn");
  var gfEmpty = document.querySelector("#screenshots .empty-note");
  var gfActive = "all";
  function applyGalleryFilter(cat) {
    var items = document.querySelectorAll(".gallery-item[data-gcat]");
    var shown = 0;
    items.forEach(function (item) {
      var ok = cat === "all" || item.getAttribute("data-gcat") === cat;
      item.classList.toggle("g-hide", !ok);
      if (ok) shown++;
    });
    if (gfEmpty) gfEmpty.style.display = shown ? "none" : "block";
  }
  if (gfBtns.length) {
    gfBtns.forEach(function (btn) {
      btn.addEventListener("click", function () {
        gfActive = btn.getAttribute("data-gfilter");
        gfBtns.forEach(function (b) { b.classList.toggle("active", b === btn); });
        applyGalleryFilter(gfActive);
      });
    });
    applyGalleryFilter("all");
  }
  document.addEventListener("pmt:content-rendered", function () {
    if (gfBtns.length) applyGalleryFilter(gfActive);
  });

  // Video popup for the YouTube buttons on machine cards
  var vModal = document.getElementById("videoModal");
  var vFrame = document.getElementById("videoFrame");
  var vClose = document.getElementById("videoClose");
  function closeVideo() {
    if (!vModal) return;
    if (vFrame) vFrame.src = "";
    vModal.hidden = true;
    vModal.classList.remove("open");
    document.body.style.overflow = "";
  }
  if (vModal && vFrame) {
    document.addEventListener("click", function (e) {
      var btn = e.target && e.target.closest ? e.target.closest(".yt-open") : null;
      if (!btn) return;
      vFrame.src = "https://www.youtube-nocookie.com/embed/" + encodeURIComponent(btn.getAttribute("data-yt")) + "?autoplay=1&rel=0";
      vModal.hidden = false;
      vModal.classList.add("open");
      document.body.style.overflow = "hidden";
    });
    if (vClose) vClose.addEventListener("click", closeVideo);
    vModal.addEventListener("click", function (e) { if (e.target === vModal) closeVideo(); });
    document.addEventListener("keydown", function (e) { if (e.key === "Escape" && !vModal.hidden) closeVideo(); });
  }

  // Floating quick actions: WhatsApp, Call, Back to top
  var actions = document.createElement("div");
  actions.className = "float-actions";
  actions.innerHTML =
    '<a class="float-btn wa" href="https://wa.me/917218448693?text=" target="_blank" rel="noopener" aria-label="Chat with us on WhatsApp" title="WhatsApp">' +
    '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12.04 2a9.9 9.9 0 0 0-8.55 14.9L2 22l5.25-1.44A9.9 9.9 0 1 0 12.04 2zm0 1.8a8.1 8.1 0 1 1-4.13 15.07l-.3-.18-3.12.86.84-3.04-.19-.31A8.1 8.1 0 0 1 12.04 3.8zm-3.5 4.1c-.2 0-.5.07-.76.35-.26.28-1 1-1 2.4s1.03 2.78 1.17 2.97c.14.2 2 3.2 4.94 4.36 2.44.96 2.94.77 3.47.72.53-.05 1.7-.7 1.94-1.37.24-.68.24-1.26.17-1.38-.07-.12-.26-.2-.55-.34-.28-.14-1.7-.84-1.96-.93-.26-.1-.45-.14-.64.14-.19.28-.74.93-.9 1.12-.17.19-.34.21-.62.07-.28-.14-1.2-.44-2.29-1.41-.85-.76-1.42-1.69-1.59-1.98-.16-.28-.02-.43.13-.57.12-.13.28-.34.42-.5.14-.17.19-.29.28-.48.1-.19.05-.36-.02-.5-.07-.14-.62-1.55-.86-2.12-.23-.55-.46-.48-.64-.48h-.55z"/></svg></a>' +
    '<a class="float-btn call" href="tel:+917218448693" aria-label="Call Perfect Mark Technology" title="Call us">' +
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.13.96.36 1.9.7 2.81a2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.9.34 1.85.57 2.81.7A2 2 0 0 1 22 16.92z"/></svg></a>' +
    '<button class="float-btn top" type="button" aria-label="Back to top" title="Back to top">' +
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 19V5M5 12l7-7 7 7"/></svg></button>';
  document.body.appendChild(actions);
  var topBtn = actions.querySelector(".top");
  topBtn.addEventListener("click", function () {
    window.scrollTo({ top: 0, behavior: "smooth" });
  });
  window.addEventListener("scroll", function () {
    topBtn.classList.toggle("show", window.scrollY > 420);
  }, { passive: true });

  // Lightbox for gallery
  var lightbox = document.querySelector(".lightbox");
  if (lightbox) {
    var lbImg = lightbox.querySelector("img");
    var closeBtn = lightbox.querySelector(".lightbox-close");
    // Delegated so gallery items rendered from admin content also open in the lightbox.
    document.addEventListener("click", function (e) {
      var item = e.target && e.target.closest ? e.target.closest(".gallery-item") : null;
      if (!item) return;
      var img = item.querySelector("img");
      if (!img) return;
      lbImg.src = img.src;
      lbImg.alt = img.alt;
      lightbox.classList.add("open");
    });
    function closeLb() { lightbox.classList.remove("open"); }
    if (closeBtn) closeBtn.addEventListener("click", closeLb);
    lightbox.addEventListener("click", function (e) { if (e.target === lightbox) closeLb(); });
    document.addEventListener("keydown", function (e) { if (e.key === "Escape") closeLb(); });
  }

  // Contact: make the embedded SheetDB form fit its card on small screens
  function fitSheetdb() {
    var host = document.querySelector("sheetdb-form");
    if (host && host.shadowRoot && !host.shadowRoot.getElementById("pmt-fit")) {
      var st = document.createElement("style");
      st.id = "pmt-fit";
      st.textContent = "*{box-sizing:border-box;max-width:100%!important}form,form>div{width:100%!important;min-width:0!important}input,textarea,select,button{width:100%!important;max-width:100%!important}";
      host.shadowRoot.appendChild(st);
      return true;
    }
    return false;
  }
  if (document.querySelector("sheetdb-form")) {
    var fitTries = 0;
    var fitTimer = setInterval(function () {
      if (fitSheetdb() || ++fitTries > 25) clearInterval(fitTimer);
    }, 300);
  }

  // Contact: prefill remark from ?product=
  var params = new URLSearchParams(location.search);
  var product = params.get("product");
  if (product) {
    var fill = function () {
      var host = document.querySelector("sheetdb-form");
      var root = host && host.shadowRoot ? host.shadowRoot : document;
      var ta = root.querySelector('textarea[name="Comments"], input[name="Comments"]');
      if (ta && !ta.value) {
        var setter = Object.getOwnPropertyDescriptor(ta.tagName === "TEXTAREA" ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype, "value").set;
        setter.call(ta, "I want a quote for: " + product);
        ta.dispatchEvent(new Event("input", { bubbles: true, composed: true }));
      }
    };
    var tries = 0;
    var timer = setInterval(function () {
      fill();
      if (++tries > 20) clearInterval(timer);
    }, 400);
  }

  // Hero machine photo slider (all machines move left to right)
  var heroSlider = document.getElementById("heroSlider");
  if (heroSlider) {
    var track = document.getElementById("heroTrack");
    var slides = track ? Array.prototype.slice.call(track.querySelectorAll(".hero-slide")) : [];
    var dotsBox = document.getElementById("heroDots");
    var counter = document.getElementById("heroCount");
    var current = 0;
    var total = slides.length;
    var slideTimer = null;

    function goSlide(i) {
      if (!total || !track) return;
      current = (i + total) % total;
      // right-to-left DOM order is shown starting from the last slide,
      // so each step moves the track to the right (photos glide left to right).
      track.style.transform = "translateX(" + (-(total - 1 - current) * 100) + "%)";
      if (dotsBox) {
        Array.prototype.forEach.call(dotsBox.children, function (d, n) {
          d.classList.toggle("active", n === current);
        });
      }
      if (counter) counter.textContent = (current + 1) + " / " + total;
    }
    function restartSlides() {
      clearInterval(slideTimer);
      if (total > 1) {
        slideTimer = setInterval(function () { goSlide(current + 1); }, 2800);
      }
    }
    if (dotsBox) {
      if (total <= 8) {
        slides.forEach(function (s, i) {
          var b = document.createElement("button");
          b.type = "button";
          b.className = "hero-dot" + (i === 0 ? " active" : "");
          b.setAttribute("aria-label", "Show machine photo " + (i + 1));
          b.addEventListener("click", function () { goSlide(i); restartSlides(); });
          dotsBox.appendChild(b);
        });
      } else {
        dotsBox.hidden = true;
      }
    }
    goSlide(0);
    restartSlides();
  }

  // PMT Solutions slideshow
  var solutionSlider = document.getElementById("solutionSlider");
  if (solutionSlider) {
    var solTrack = document.getElementById("solutionTrack");
    var solSlides = [];
    var solDotsBox = document.getElementById("solutionDots");
    var solCount = document.getElementById("solutionCount");
    var solIndex = 0;
    var solTotal = 0;
    var solTimer = null;

    function solGo(i) {
      if (!solTotal || !solTrack) return;
      solIndex = (i + solTotal) % solTotal;
      solTrack.style.transform = "translateX(" + (-solIndex * 100) + "%)";
      if (solDotsBox) {
        Array.prototype.forEach.call(solDotsBox.children, function (d, n) {
          d.classList.toggle("active", n === solIndex);
        });
      }
      if (solCount) solCount.textContent = (solIndex + 1) + " / " + solTotal;
    }
    function solRestart() {
      clearInterval(solTimer);
      solTimer = null;
      if (solTotal > 1) {
        solTimer = setInterval(function () { solGo(solIndex + 1); }, 5000);
      }
    }
    // Read the current slides from the DOM and rebuild the dots + counter.
    // Runs at start and again whenever admin-saved content is rendered.
    function solSync() {
      solTrack = document.getElementById("solutionTrack");
      solSlides = solTrack ? Array.prototype.slice.call(solTrack.querySelectorAll(".solution-slide")) : [];
      solTotal = solSlides.length;
      solIndex = 0;
      if (solDotsBox) {
        solDotsBox.innerHTML = "";
        solSlides.forEach(function (s, i) {
          var b = document.createElement("button");
          b.type = "button";
          b.className = "solution-dot" + (i === 0 ? " active" : "");
          b.setAttribute("aria-label", "Show solution slide " + (i + 1));
          b.addEventListener("click", function () { solGo(i); solRestart(); });
          solDotsBox.appendChild(b);
        });
        solDotsBox.style.display = solTotal > 1 ? "" : "none";
      }
      solutionSlider.style.display = solTotal ? "" : "none";
      if (solTrack) solTrack.style.transform = "";
      solGo(0);
      solRestart();
    }

    Array.prototype.forEach.call(solutionSlider.querySelectorAll(".solution-nav"), function (btn) {
      btn.addEventListener("click", function () {
        solGo(solIndex + parseInt(btn.getAttribute("data-dir"), 10));
        solRestart();
      });
    });

    solutionSlider.addEventListener("mouseenter", function () { clearInterval(solTimer); });
    solutionSlider.addEventListener("mouseleave", solRestart);
    solutionSlider.addEventListener("focusin", function () { clearInterval(solTimer); });
    solutionSlider.addEventListener("focusout", solRestart);

    var solTouchX = null;
    solutionSlider.addEventListener("touchstart", function (e) {
      solTouchX = e.touches[0].clientX;
    }, { passive: true });
    solutionSlider.addEventListener("touchend", function (e) {
      if (solTouchX === null) return;
      var dx = e.changedTouches[0].clientX - solTouchX;
      if (Math.abs(dx) > 40) {
        solGo(solIndex + (dx < 0 ? 1 : -1));
        solRestart();
      }
      solTouchX = null;
    });

    document.addEventListener("pmt:content-rendered", solSync);
    solSync();
  }

  // Hero stats count-up
  var statNums = document.querySelectorAll(".hero-stats strong[data-count]");
  if (statNums.length && "IntersectionObserver" in window) {
    var countIO = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        var el = entry.target;
        countIO.unobserve(el);
        var end = parseInt(el.getAttribute("data-count"), 10);
        var plus = el.getAttribute("data-plus") === "1" ? "+" : "";
        var t0 = null;
        var dur = 1400;
        function step(ts) {
          if (!t0) t0 = ts;
          var p = Math.min(1, (ts - t0) / dur);
          var val = Math.round(end * (1 - Math.pow(1 - p, 3)));
          el.textContent = val + plus;
          if (p < 1) requestAnimationFrame(step);
        }
        if (window.requestAnimationFrame) requestAnimationFrame(step);
        else el.textContent = end + plus;
      });
    }, { threshold: 0.4 });
    statNums.forEach(function (el) { countIO.observe(el); });
  }

  // Page content saved from the admin dashboard (local server).
  // If the API is not there (local file preview) or nothing is saved, the static HTML stays.
  var contentPage = document.body.getAttribute("data-page");
  if (contentPage && window.PMTContent && window.fetch) {
    fetch("/api/content?page=" + encodeURIComponent(contentPage), { cache: "no-store" })
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (data) {
        if (data && data.ok && data.data && window.PMTContent.render(contentPage, data.data, document)) {
          document.dispatchEvent(new CustomEvent(window.PMTContent.eventName));
        }
      })
      .catch(function () {});
  }
})();
