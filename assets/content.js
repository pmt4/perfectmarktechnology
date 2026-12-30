/* Perfect Mark Technology — editable page content (shared by the public pages and the admin dashboard) */
(function () {
  "use strict";

  var ARROW = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M5 12h14M13 6l6 6-6 6"/></svg>';
  var CHECK_SVG = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><path d="M8 12l3 3 5-6"/></svg>';
  var GENERIC_ICON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 2L2 7l10 5 10-5-10-5zM2 17l10 5 10-5M2 12l10 5 10-5"/></svg>';

  var GALLERY_CATS = [
    { value: "marking", label: "Marking Software" },
    { value: "plc", label: "PLC & Scanner" },
    { value: "dashboards", label: "Live Dashboards" },
    { value: "traceability", label: "Traceability & Reports" }
  ];

  // ---------------------------------------------------------------- schema
  var SCHEMA = {
    home: {
      label: "Home page",
      file: "index.html",
      groups: [
        {
          key: "hero", label: "Hero section", type: "single",
          hint: "Top banner text and buttons.",
          fields: [
            { key: "badge", label: "Small badge text", type: "text" },
            { key: "title", label: "Headline (*word* = yellow highlight)", type: "textarea" },
            { key: "text", label: "Intro paragraph", type: "textarea" },
            { key: "btn1Text", label: "Primary button text", type: "text" },
            { key: "btn1Href", label: "Primary button link", type: "text" },
            { key: "btn2Text", label: "Secondary button text", type: "text" },
            { key: "btn2Href", label: "Secondary button link", type: "text" }
          ]
        },
        {
          key: "solutionsHead", label: "PMT Solutions heading", type: "single",
          hint: "Heading above the PMT Solutions slideshow.",
          fields: [
            { key: "eyebrow", label: "Small label", type: "text" },
            { key: "title", label: "Heading", type: "text" },
            { key: "lead", label: "Intro text", type: "textarea" }
          ]
        },
        {
          key: "solutionSlides", label: "PMT Solutions slides", type: "list", itemLabel: "slide", itemName: "slide",
          hint: "Slideshow images shown in the PMT Solutions section. Use wide images (about 1800 x 1000 px).",
          fields: [
            { key: "image", label: "Slide image", type: "image", required: true },
            { key: "imageAlt", label: "Image alt text / description", type: "text" }
          ]
        },
        {
          key: "i40Head", label: "Industry 4.0 heading", type: "single",
          hint: "Heading above the Industry 4.0 capability cards.",
          fields: [
            { key: "eyebrow", label: "Small label", type: "text" },
            { key: "title", label: "Heading", type: "text" },
            { key: "lead", label: "Intro text", type: "textarea" }
          ]
        },
        {
          key: "i40Cards", label: "Industry 4.0 cards", type: "list", itemLabel: "card", itemName: "Industry 4.0 card",
          hint: "Capability cards in the Industry 4.0 section. Icons stay fixed in order (new cards reuse the icon style).",
          fields: [
            { key: "num", label: "Number", type: "text" },
            { key: "title", label: "Title", type: "text", required: true },
            { key: "text", label: "Description", type: "textarea" }
          ]
        },
        {
          key: "i40Impact", label: "Industry 4.0 impact stats", type: "list", itemLabel: "stat", itemName: "impact stat",
          hint: "The highlighted numbers strip at the bottom of the Industry 4.0 section.",
          fields: [
            { key: "value", label: "Value", type: "text", required: true },
            { key: "label", label: "Label", type: "text", required: true }
          ]
        },
        {
          key: "stats", label: "Hero stats", type: "list", itemLabel: "stat", itemName: "stat",
          hint: "The number strip below the hero slider.",
          fields: [
            { key: "value", label: "Value", type: "text", required: true },
            { key: "label", label: "Label", type: "text", required: true }
          ]
        },
        {
          key: "categories", label: "Product range cards", type: "list", itemLabel: "card", itemName: "product card",
          hint: "Cards in the Product range section.",
          fields: [
            { key: "image", label: "Image", type: "image", required: true },
            { key: "imageAlt", label: "Image alt text", type: "text" },
            { key: "title", label: "Title", type: "text", required: true },
            { key: "text", label: "Description", type: "textarea" },
            { key: "href", label: "Card link", type: "text" },
            { key: "linkLabel", label: "Link label", type: "text" }
          ]
        },
        {
          key: "about", label: "About preview", type: "single",
          hint: "About Us split section.",
          fields: [
            { key: "eyebrow", label: "Small label", type: "text" },
            { key: "title", label: "Heading", type: "text" },
            { key: "p1", label: "Paragraph 1", type: "textarea" },
            { key: "p2", label: "Paragraph 2", type: "textarea" },
            { key: "checks", label: "Tick list (one per line)", type: "lines" },
            { key: "image", label: "Image", type: "image" },
            { key: "imageAlt", label: "Image alt text", type: "text" },
            { key: "tagTitle", label: "Image tag title", type: "text" },
            { key: "tagText", label: "Image tag text", type: "text" },
            { key: "btnText", label: "Button text", type: "text" },
            { key: "btnHref", label: "Button link", type: "text" }
          ]
        },
        {
          key: "features", label: "Why choose us cards", type: "list", itemLabel: "card", itemName: "feature card",
          hint: "Cards in the Engineering you can rely on section.",
          fields: [
            { key: "title", label: "Title", type: "text", required: true },
            { key: "text", label: "Description", type: "textarea" }
          ]
        },
        {
          key: "projects", label: "Project highlights", type: "list", itemLabel: "item", itemName: "highlight",
          hint: "Numbered highlights in the dark Projects section. The red enquiry card stays fixed.",
          fields: [
            { key: "num", label: "Number", type: "text" },
            { key: "title", label: "Title", type: "text", required: true },
            { key: "text", label: "Description", type: "textarea" }
          ]
        },
        {
          key: "director", label: "Director / promise", type: "single",
          hint: "From the Desk of the Director section.",
          fields: [
            { key: "eyebrow", label: "Small label", type: "text" },
            { key: "title", label: "Heading", type: "text" },
            { key: "photo", label: "Director photo", type: "image" },
            { key: "photoAlt", label: "Photo alt text", type: "text" },
            { key: "visionTitle", label: "Vision heading", type: "text" },
            { key: "visionQuote", label: "Vision quote", type: "textarea" },
            { key: "promiseTitle", label: "Promise heading", type: "text" },
            { key: "promiseQuote", label: "Promise quote", type: "textarea" },
            { key: "name", label: "Name", type: "text" },
            { key: "role", label: "Role / qualification", type: "text" }
          ]
        },
        {
          key: "clients", label: "Client logos strip", type: "list", itemLabel: "logo", itemName: "client logo",
          hint: "Logos shown in the Our Clients strip on the home page.",
          fields: [
            { key: "image", label: "Logo image", type: "image", required: true },
            { key: "alt", label: "Client name / alt text", type: "text" }
          ]
        },
        {
          key: "cta", label: "Bottom call-to-action", type: "single",
          hint: "Band just above the footer.",
          fields: [
            { key: "title", label: "Heading", type: "text" },
            { key: "text", label: "Text", type: "textarea" },
            { key: "btnText", label: "Button text", type: "text" },
            { key: "btnHref", label: "Button link", type: "text" }
          ]
        }
      ]
    },

    projects: {
      label: "Projects page",
      file: "projects.html",
      groups: [
        {
          key: "intro", label: "Page heading", type: "single",
          hint: "Banner heading at the top of the page.",
          fields: [
            { key: "title", label: "Heading", type: "text" },
            { key: "text", label: "Intro text", type: "textarea" }
          ]
        },
        {
          key: "items", label: "Project cards", type: "list", itemLabel: "project", itemName: "project",
          hint: "All projects shown on the Projects page.",
          fields: [
            { key: "image", label: "Image", type: "image" },
            { key: "imageAlt", label: "Image alt text", type: "text" },
            { key: "tag", label: "Tag label", type: "text" },
            { key: "title", label: "Title", type: "text", required: true },
            { key: "text", label: "Short description", type: "textarea" },
            { key: "specs", label: "Points (one per line)", type: "lines" },
            { key: "ctaText", label: "Link text", type: "text" },
            { key: "ctaHref", label: "Link URL", type: "text" }
          ]
        }
      ]
    },

    software: {
      label: "Software page",
      file: "software.html",
      groups: [
        {
          key: "intro", label: "Page heading", type: "single",
          hint: "Banner heading at the top of the page.",
          fields: [
            { key: "title", label: "Heading", type: "text" },
            { key: "text", label: "Intro text", type: "textarea" }
          ]
        },
        {
          key: "features", label: "Software features", type: "list", itemLabel: "card", itemName: "feature",
          hint: "Cards in the What We Build section.",
          fields: [
            { key: "title", label: "Title", type: "text", required: true },
            { key: "text", label: "Description", type: "textarea" }
          ]
        },
        {
          key: "gallery", label: "Software screenshots", type: "list", itemLabel: "screenshot", itemName: "screenshot",
          hint: "Screenshots in the Inside the software gallery.",
          fields: [
            { key: "image", label: "Screenshot image", type: "image", required: true },
            { key: "imageAlt", label: "Image alt text", type: "text" },
            { key: "caption", label: "Caption", type: "text", required: true },
            { key: "cat", label: "Module filter", type: "select", options: GALLERY_CATS }
          ]
        },
        {
          key: "cta", label: "Bottom call-to-action", type: "single",
          hint: "Band just above the footer.",
          fields: [
            { key: "title", label: "Heading", type: "text" },
            { key: "text", label: "Text", type: "textarea" },
            { key: "btnText", label: "Button text", type: "text" },
            { key: "btnHref", label: "Button link", type: "text" }
          ]
        }
      ]
    },

    samples: {
      label: "Samples page",
      file: "samples.html",
      groups: [
        {
          key: "intro", label: "Page heading", type: "single",
          hint: "Banner heading at the top of the page.",
          fields: [
            { key: "title", label: "Heading", type: "text" },
            { key: "text", label: "Intro text", type: "textarea" }
          ]
        },
        {
          key: "items", label: "Sample gallery", type: "list", itemLabel: "sample", itemName: "sample",
          hint: "All samples shown on the Samples page.",
          fields: [
            { key: "image", label: "Sample image", type: "image", required: true },
            { key: "imageAlt", label: "Image alt text", type: "text" },
            { key: "caption", label: "Caption", type: "text", required: true }
          ]
        },
        {
          key: "cta", label: "Bottom call-to-action", type: "single",
          hint: "Band just above the footer.",
          fields: [
            { key: "title", label: "Heading", type: "text" },
            { key: "text", label: "Text", type: "textarea" },
            { key: "btnText", label: "Button text", type: "text" },
            { key: "btnHref", label: "Button link", type: "text" }
          ]
        }
      ]
    },

    clients: {
      label: "Clients page",
      file: "clients.html",
      groups: [
        {
          key: "intro", label: "Page heading", type: "single",
          hint: "Banner heading at the top of the page.",
          fields: [
            { key: "title", label: "Heading", type: "text" },
            { key: "text", label: "Intro text", type: "textarea" }
          ]
        },
        {
          key: "heading", label: "Section heading", type: "single",
          hint: "Heading above the client logo grid.",
          fields: [
            { key: "eyebrow", label: "Small label", type: "text" },
            { key: "title", label: "Heading", type: "text" },
            { key: "lead", label: "Lead text", type: "textarea" }
          ]
        },
        {
          key: "logos", label: "Client logos", type: "list", itemLabel: "logo", itemName: "client logo",
          hint: "Logos shown in the Trusted by industry grid.",
          fields: [
            { key: "image", label: "Logo image", type: "image", required: true },
            { key: "alt", label: "Client name / alt text", type: "text" }
          ]
        },
        {
          key: "cta", label: "Bottom call-to-action", type: "single",
          hint: "Band just above the footer.",
          fields: [
            { key: "title", label: "Heading", type: "text" },
            { key: "text", label: "Text", type: "textarea" },
            { key: "btnText", label: "Button text", type: "text" },
            { key: "btnHref", label: "Button link", type: "text" }
          ]
        }
      ]
    }
  };

  // ---------------------------------------------------------------- helpers
  // Accept both $(root, selector) and $(selector, root) so both reading styles stay readable.
  function pick(args) {
    if (typeof args[0] === "string") return { sel: args[0], root: args[1] };
    return { sel: args[1], root: args[0] };
  }
  function $(a, b) {
    var p = pick([a, b]);
    return p.root && p.sel ? p.root.querySelector(p.sel) : null;
  }
  function $$(a, b) {
    var p = pick([a, b]);
    return p.root && p.sel ? Array.prototype.slice.call(p.root.querySelectorAll(p.sel)) : [];
  }
  function clean(s) { return String(s == null ? "" : s).replace(/\s+/g, " ").trim(); }
  function txt(el) { return el ? clean(el.textContent) : ""; }
  function attr(el, name) { return el ? el.getAttribute(name) || "" : ""; }
  function noSvgText(el) {
    if (!el) return "";
    var c = el.cloneNode(true);
    Array.prototype.forEach.call(c.querySelectorAll("svg"), function (s) { s.parentNode.removeChild(s); });
    return clean(c.textContent);
  }
  function esc(s) {
    return String(s == null ? "" : s)
      .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;").replace(/'/g, "&#39;");
  }
  function formatHeadline(s) {
    return esc(s || "").replace(/\*([^*]+)\*/g, "<span>$1</span>");
  }
  function setText(root, sel, value) {
    var el = $(root, sel);
    if (el && value != null) el.textContent = value;
  }
  function setImg(img, src, alt) {
    if (!img) return;
    if (src != null) img.setAttribute("src", src);
    if (alt != null) img.setAttribute("alt", alt);
  }

  // ---------------------------------------------------------------- defaults from the static HTML
  function ctaDefaults(root, sel) {
    var box = $(root, sel + " .cta-band");
    var a = box ? $("a.btn", box) : null;
    return {
      title: txt(box && $("h2", box)),
      text: txt(box && $("p", box)),
      btnText: noSvgText(a),
      btnHref: attr(a, "href")
    };
  }

  function defaultsHome(doc) {
    var hero = $(doc, ".hero");
    var copy = hero ? $(".hero-copy", hero) : null;
    var h1 = copy ? $("h1", copy) : null;
    var title = "";
    if (h1) {
      var hc = h1.cloneNode(true);
      $$(hc, "span").forEach(function (s) {
        var marker = doc.createTextNode("*" + clean(s.textContent) + "*");
        s.parentNode.replaceChild(marker, s);
      });
      title = clean(hc.textContent);
    }
    var badge = copy ? $(".hero-badge", copy) : null;
    var badgeText = "";
    if (badge) {
      var bc = badge.cloneNode(true);
      $$(bc, "i").forEach(function (x) { x.parentNode.removeChild(x); });
      badgeText = clean(bc.textContent);
    }
    var heroBtns = copy ? $$(copy, ".hero-cta a") : [];

    var aboutSec = $(doc, "#homeAbout");
    var ac = aboutSec ? $(".split-copy", aboutSec) : null;
    var aps = ac ? Array.prototype.filter.call(ac.children, function (el) { return el.tagName === "P"; }) : [];

    var dsec = $(doc, "#homeDirector");
    var h3s = dsec ? $$(dsec, ".director-body h3") : [];
    var bqs = dsec ? $$(dsec, "blockquote") : [];

    var solHead = $(doc, "#homeSolutions .section-head");
    var i40Sec = $(doc, "#homeIndustry40");
    var i40Head = i40Sec ? $(".section-head", i40Sec) : null;

    return {
      solutionsHead: {
        eyebrow: txt(solHead && $(".eyebrow", solHead)),
        title: txt(solHead && $("h2", solHead)),
        lead: txt(solHead && $(".lead", solHead))
      },
      solutionSlides: $$(doc, "#solutionTrack .solution-slide img").map(function (img, i) {
        return { id: "solution-" + (i + 1), image: attr(img, "src"), imageAlt: attr(img, "alt") };
      }),
      i40Head: {
        eyebrow: txt(i40Head && $(".eyebrow", i40Head)),
        title: txt(i40Head && $("h2", i40Head)),
        lead: txt(i40Head && $(".lead", i40Head))
      },
      i40Cards: $$(doc, "#homeIndustry40 .i40-card").map(function (el, i) {
        return { id: "i40-" + (i + 1), num: txt($(el, ".i40-num")), title: txt($(el, "h3")), text: txt($(el, "p")) };
      }),
      i40Impact: $$(doc, "#homeIndustry40 .i40-impact > div").map(function (el, i) {
        return { id: "impact-" + (i + 1), value: txt($(el, "strong")), label: txt($(el, "span")) };
      }),
      hero: {
        badge: badgeText,
        title: title,
        text: txt(copy && $("p", copy)),
        btn1Text: noSvgText(heroBtns[0]),
        btn1Href: attr(heroBtns[0], "href"),
        btn2Text: noSvgText(heroBtns[1]),
        btn2Href: attr(heroBtns[1], "href")
      },
      stats: $$(hero, ".hero-stats .stat").map(function (el, i) {
        return { id: "stat-" + (i + 1), value: txt($(el, "strong")), label: txt($(el, "span")) };
      }),
      categories: $$(doc, "#homeCategories .cat-card").map(function (el, i) {
        var img = $(el, ".cat-media img");
        return {
          id: "cat-" + (i + 1),
          image: attr(img, "src"),
          imageAlt: attr(img, "alt"),
          title: txt($(el, "h3")),
          text: txt($(el, "p")),
          href: attr(el, "href"),
          linkLabel: noSvgText($(el, ".link-arrow"))
        };
      }),
      about: {
        eyebrow: txt(ac && $(".eyebrow", ac)),
        title: txt(ac && $("h2", ac)),
        p1: txt(aps[0]),
        p2: txt(aps[1]),
        checks: $$(ac, ".check-list li").map(txt),
        image: attr($(aboutSec, ".frame-main img"), "src"),
        imageAlt: attr($(aboutSec, ".frame-main img"), "alt"),
        tagTitle: txt($(aboutSec, ".frame-tag strong")),
        tagText: txt($(aboutSec, ".frame-tag span")),
        btnText: noSvgText($(aboutSec, ".split-copy .btn")),
        btnHref: attr($(aboutSec, ".split-copy .btn"), "href")
      },
      features: $$(doc, "#homeFeatures .feature").map(function (el, i) {
        return { id: "feature-" + (i + 1), title: txt($(el, "h3")), text: txt($(el, "p")) };
      }),
      projects: $$(doc, "#homeProjects .projects-grid > .project-card").filter(function (el) {
        return !el.getAttribute("style");
      }).map(function (el, i) {
        return { id: "highlight-" + (i + 1), num: txt($(el, ".project-num")), title: txt($(el, "h3")), text: txt($(el, "p")) };
      }),
      director: {
        eyebrow: txt(dsec && $(".section-head .eyebrow", dsec)),
        title: txt(dsec && $(".section-head h2", dsec)),
        photo: attr($(dsec, ".director-photo img"), "src"),
        photoAlt: attr($(dsec, ".director-photo img"), "alt"),
        visionTitle: txt(h3s[0]),
        visionQuote: txt(bqs[0]),
        promiseTitle: txt(h3s[1]),
        promiseQuote: txt(bqs[1]),
        name: txt($(dsec, ".director-name strong")),
        role: txt($(dsec, ".director-name span"))
      },
      clients: $$(doc, "#homeClients .logo-item img").map(function (img, i) {
        return { id: "home-logo-" + (i + 1), image: attr(img, "src"), alt: attr(img, "alt") };
      }),
      cta: ctaDefaults(doc, "#homeCta")
    };
  }

  function defaultsProjects(doc) {
    return {
      intro: {
        title: txt($(doc, ".page-hero h1")),
        text: txt($(doc, ".page-hero > .container > p"))
      },
      items: $$(doc, ".product-grid .product-card").map(function (card, i) {
        var img = $(card, ".product-media img");
        var link = $(card, ".link-arrow");
        return {
          id: "project-" + (i + 1),
          image: attr(img, "src"),
          imageAlt: attr(img, "alt"),
          tag: txt($(card, ".product-tag")),
          title: txt($(card, "h3")),
          text: txt($(card, ".product-body > p")),
          specs: $$(card, ".spec-list li").map(txt),
          ctaText: noSvgText(link),
          ctaHref: attr(link, "href")
        };
      })
    };
  }

  function defaultsSoftware(doc) {
    return {
      intro: {
        title: txt($(doc, ".page-hero h1")),
        text: txt($(doc, ".page-hero > .container > p"))
      },
      features: $$(doc, "#softwareFeatures .feature").map(function (el, i) {
        return { id: "software-feature-" + (i + 1), title: txt($(el, "h3")), text: txt($(el, "p")) };
      }),
      gallery: $$(doc, "#screenshots .gallery-item").map(function (el, i) {
        var img = $(el, "img");
        return {
          id: "screenshot-" + (i + 1),
          image: attr(img, "src"),
          imageAlt: attr(img, "alt"),
          caption: txt($(el, "span")),
          cat: attr(el, "data-gcat") || "marking"
        };
      }),
      cta: ctaDefaults(doc, "#softwareCta")
    };
  }

  function defaultsSamples(doc) {
    return {
      intro: {
        title: txt($(doc, ".page-hero h1")),
        text: txt($(doc, ".page-hero > .container > p"))
      },
      items: $$(doc, ".gallery .gallery-item").map(function (el, i) {
        var img = $(el, "img");
        return {
          id: "sample-" + (i + 1),
          image: attr(img, "src"),
          imageAlt: attr(img, "alt"),
          caption: txt($(el, "span"))
        };
      }),
      cta: ctaDefaults(doc, "#samplesCta")
    };
  }

  function defaultsClients(doc) {
    var head = $(doc, ".section-head");
    return {
      intro: {
        title: txt($(doc, ".page-hero h1")),
        text: txt($(doc, ".page-hero > .container > p"))
      },
      heading: {
        eyebrow: txt(head && $(".eyebrow", head)),
        title: txt(head && $("h2", head)),
        lead: txt(head && $(".lead", head))
      },
      logos: $$(doc, ".logo-grid .logo-item img").map(function (img, i) {
        return { id: "client-" + (i + 1), image: attr(img, "src"), alt: attr(img, "alt") };
      }),
      cta: ctaDefaults(doc, "#clientsCta")
    };
  }

  function defaultsFromDoc(page, doc) {
    if (page === "home") return defaultsHome(doc);
    if (page === "projects") return defaultsProjects(doc);
    if (page === "software") return defaultsSoftware(doc);
    if (page === "samples") return defaultsSamples(doc);
    if (page === "clients") return defaultsClients(doc);
    return {};
  }

  // ---------------------------------------------------------------- rendering saved content onto the public pages
  function renderFeatureGrid(grid, features) {
    if (!grid || !Array.isArray(features)) return;
    var icons = $$(grid, ".feature-icon").map(function (el) { return el.innerHTML; });
    grid.innerHTML = features.map(function (f, i) {
      var icon = icons[i] || icons[0] || GENERIC_ICON;
      return '<div class="feature reveal in"><div class="feature-icon">' + icon + "</div>" +
        "<h3>" + esc(f.title || "") + "</h3><p>" + esc(f.text || "") + "</p></div>";
    }).join("");
  }

  function renderCta(root, sel, d) {
    if (!d) return;
    var box = $(root, sel + " .cta-band");
    if (!box) return;
    setText(box, "h2", d.title);
    setText(box, "p", d.text);
    var a = $("a.btn", box);
    if (a) {
      if (d.btnText != null) a.innerHTML = esc(d.btnText) + ARROW;
      if (d.btnHref != null) a.setAttribute("href", d.btnHref);
    }
  }

  function renderIntro(root, d) {
    if (!d) return;
    setText(root, ".page-hero h1", d.title);
    setText(root, ".page-hero > .container > p", d.text);
  }

  function renderHome(root, d) {
    if (d.solutionsHead) {
      var solSec = $("#homeSolutions", root);
      var solHead = solSec ? $(".section-head", solSec) : null;
      if (solHead) {
        setText(solHead, ".eyebrow", d.solutionsHead.eyebrow);
        setText(solHead, "h2", d.solutionsHead.title);
        setText(solHead, ".lead", d.solutionsHead.lead);
      }
    }
    if (Array.isArray(d.solutionSlides)) {
      var solTrack = $("#solutionTrack", root);
      if (solTrack) {
        solTrack.innerHTML = d.solutionSlides.map(function (s) {
          if (!s || (!s.image && !s.imageAlt)) return "";
          return '<div class="solution-slide"><img src="' + esc(s.image || "") + '" width="1800" height="1013" alt="' + esc(s.imageAlt || "") + '" decoding="async"></div>';
        }).join("");
      }
    }
    if (d.i40Head) {
      var i40Sec = $("#homeIndustry40", root);
      var i40SectionHead = i40Sec ? $(".section-head", i40Sec) : null;
      if (i40SectionHead) {
        setText(i40SectionHead, ".eyebrow", d.i40Head.eyebrow);
        setText(i40SectionHead, "h2", d.i40Head.title);
        setText(i40SectionHead, ".lead", d.i40Head.lead);
      }
    }
    if (Array.isArray(d.i40Cards)) {
      var i40Grid = $("#homeIndustry40 .i40-grid", root);
      if (i40Grid) {
        var i40Icons = $$(i40Grid, ".i40-card .i40-icon").map(function (el) { return el.innerHTML; });
        i40Grid.innerHTML = d.i40Cards.map(function (c, i) {
          var icon = i40Icons[i] || i40Icons[i40Icons.length - 1] || GENERIC_ICON;
          return '<div class="i40-card reveal in"><span class="i40-num">' + esc(c.num || "") + "</span>" +
            '<div class="i40-icon">' + icon + "</div>" +
            "<h3>" + esc(c.title || "") + "</h3><p>" + esc(c.text || "") + "</p></div>";
        }).join("");
      }
    }
    if (Array.isArray(d.i40Impact)) {
      var i40ImpactBox = $("#homeIndustry40 .i40-impact", root);
      if (i40ImpactBox) {
        i40ImpactBox.innerHTML = d.i40Impact.map(function (s) {
          return "<div><strong>" + esc(s.value || "") + "</strong><span>" + esc(s.label || "") + "</span></div>";
        }).join("");
      }
    }
    var hero = $(".hero", root);
    if (hero && d.hero) {
      var copy = $(".hero-copy", hero);
      if (copy) {
        var badge = $(".hero-badge", copy);
        if (badge) badge.innerHTML = "<i></i>" + esc(d.hero.badge || "");
        var h1 = $("h1", copy);
        if (h1) h1.innerHTML = formatHeadline(d.hero.title || "");
        setText(copy, "p", d.hero.text || "");
        var btns = $$(".hero-cta a", copy);
        if (btns[0]) {
          btns[0].innerHTML = esc(d.hero.btn1Text || "") + ARROW;
          btns[0].setAttribute("href", d.hero.btn1Href || "#");
        }
        if (btns[1]) {
          btns[1].innerHTML = esc(d.hero.btn2Text || "");
          btns[1].setAttribute("href", d.hero.btn2Href || "#");
        }
      }
    }
    if (Array.isArray(d.stats)) {
      var statsBox = $(".hero-stats .container", hero);
      if (statsBox) {
        statsBox.innerHTML = d.stats.map(function (s) {
          return '<div class="stat"><strong>' + esc(s.value || "") + "</strong><span>" + esc(s.label || "") + "</span></div>";
        }).join("");
      }
    }
    if (Array.isArray(d.categories)) {
      var cgrid = $("#homeCategories .grid", root);
      if (cgrid) {
        cgrid.innerHTML = d.categories.map(function (c) {
          return '<a class="cat-card reveal in" href="' + esc(c.href || "#") + '">' +
            '<div class="cat-media"><img src="' + esc(c.image || "assets/img/logo.png") + '" alt="' + esc(c.imageAlt || c.title || "") + '" loading="lazy"></div>' +
            '<div class="cat-body"><h3>' + esc(c.title || "") + "</h3><p>" + esc(c.text || "") + "</p>" +
            '<span class="link-arrow">' + esc(c.linkLabel || "View products") + " " + ARROW + "</span></div></a>";
        }).join("");
      }
    }
    if (d.about) {
      var about = $("#homeAbout", root);
      if (about) {
        setText(about, ".split-copy .eyebrow", d.about.eyebrow);
        setText(about, ".split-copy h2", d.about.title);
        var aps = Array.prototype.filter.call($(".split-copy", about).children, function (el) { return el.tagName === "P"; });
        if (aps[0] && d.about.p1 != null) aps[0].textContent = d.about.p1;
        if (aps[1] && d.about.p2 != null) aps[1].textContent = d.about.p2;
        var list = $(".check-list", about);
        if (list && Array.isArray(d.about.checks)) {
          list.innerHTML = d.about.checks.map(function (c) { return "<li>" + CHECK_SVG + esc(c) + "</li>"; }).join("");
        }
        setImg($(".frame-main img", about), d.about.image, d.about.imageAlt);
        setText(about, ".frame-tag strong", d.about.tagTitle);
        setText(about, ".frame-tag span", d.about.tagText);
        var abtn = $(".split-copy .btn", about);
        if (abtn) {
          if (d.about.btnText != null) abtn.textContent = d.about.btnText;
          if (d.about.btnHref != null) abtn.setAttribute("href", d.about.btnHref);
        }
      }
    }
    if (Array.isArray(d.features)) {
      renderFeatureGrid($("#homeFeatures .grid", root), d.features);
    }
    if (Array.isArray(d.projects)) {
      var pgrid = $("#homeProjects .projects-grid", root);
      if (pgrid) {
        var promos = Array.prototype.filter.call(pgrid.children, function (el) {
          return el.classList && el.classList.contains("project-card") && el.getAttribute("style");
        }).map(function (el) { return el.outerHTML; });
        pgrid.innerHTML = d.projects.map(function (p) {
          return '<div class="project-card reveal in"><span class="project-num">' + esc(p.num || "") + "</span>" +
            "<h3>" + esc(p.title || "") + "</h3><p>" + esc(p.text || "") + "</p></div>";
        }).join("") + promos.join("");
      }
    }
    if (d.director) {
      var dsec = $("#homeDirector", root);
      if (dsec) {
        var dd = d.director;
        setText(dsec, ".section-head .eyebrow", dd.eyebrow);
        setText(dsec, ".section-head h2", dd.title);
        setImg($(".director-photo img", dsec), dd.photo, dd.photoAlt);
        var h3s = $$(".director-body h3", dsec);
        if (h3s[0] && dd.visionTitle != null) h3s[0].textContent = dd.visionTitle;
        if (h3s[1] && dd.promiseTitle != null) h3s[1].textContent = dd.promiseTitle;
        var bqs = $$("blockquote", dsec);
        if (bqs[0] && dd.visionQuote != null) bqs[0].textContent = dd.visionQuote;
        if (bqs[1] && dd.promiseQuote != null) bqs[1].textContent = dd.promiseQuote;
        setText(dsec, ".director-name strong", dd.name);
        setText(dsec, ".director-name span", dd.role);
      }
    }
    if (Array.isArray(d.clients)) {
      var lgrid = $("#homeClients .logo-grid", root);
      if (lgrid) {
        lgrid.innerHTML = d.clients.map(function (c) {
          return '<div class="logo-item"><img src="' + esc(c.image || "assets/img/logo.png") + '" alt="' + esc(c.alt || "Client logo") + '" loading="lazy"></div>';
        }).join("");
      }
    }
    renderCta(root, "#homeCta", d.cta);
  }

  function renderProjects(root, d) {
    renderIntro(root, d.intro);
    if (!Array.isArray(d.items)) return;
    var grid = $(".product-grid", root);
    if (!grid) return;
    grid.innerHTML = d.items.map(function (p) {
      var img = p.image ? '<img src="' + esc(p.image) + '" alt="' + esc(p.imageAlt || p.title || "") + '" loading="lazy">' : "";
      var specs = Array.isArray(p.specs) && p.specs.length
        ? '<ul class="spec-list">' + p.specs.map(function (s) { return "<li>" + esc(s) + "</li>"; }).join("") + "</ul>"
        : "";
      return '<article class="product-card reveal in">' +
        '<div class="product-media">' + img + "</div>" +
        '<div class="product-body">' +
          '<span class="product-tag">' + esc(p.tag || "Project") + "</span>" +
          "<h3>" + esc(p.title || "") + "</h3>" +
          (p.text ? "<p>" + esc(p.text) + "</p>" : "") + specs +
          '<a class="link-arrow" href="' + esc(p.ctaHref || "contact.html") + '">' + esc(p.ctaText || "Discuss a similar project") + " " + ARROW + "</a>" +
        "</div></article>";
    }).join("");
  }

  function renderSoftware(root, d) {
    renderIntro(root, d.intro);
    renderFeatureGrid($("#softwareFeatures", root), d.features);
    if (Array.isArray(d.gallery)) {
      var gal = $("#screenshots .gallery", root);
      if (gal) {
        gal.innerHTML = d.gallery.map(function (g) {
          return '<figure class="gallery-item reveal in" data-gcat="' + esc(g.cat || "marking") + '">' +
            '<img src="' + esc(g.image || "") + '" alt="' + esc(g.imageAlt || g.caption || "") + '" loading="lazy">' +
            "<span>" + esc(g.caption || "") + "</span></figure>";
        }).join("");
      }
    }
    renderCta(root, "#softwareCta", d.cta);
  }

  function renderSamples(root, d) {
    renderIntro(root, d.intro);
    if (Array.isArray(d.items)) {
      var gal = $(".gallery", root);
      if (gal) {
        gal.innerHTML = d.items.map(function (s) {
          return '<div class="gallery-item reveal in"><img src="' + esc(s.image || "") + '" alt="' + esc(s.imageAlt || s.caption || "") + '" loading="lazy">' +
            "<span>" + esc(s.caption || "") + "</span></div>";
        }).join("");
      }
    }
    renderCta(root, "#samplesCta", d.cta);
  }

  function renderClients(root, d) {
    renderIntro(root, d.intro);
    if (d.heading) {
      var head = $(".section-head", root);
      if (head) {
        setText(head, ".eyebrow", d.heading.eyebrow);
        setText(head, "h2", d.heading.title);
        setText(head, ".lead", d.heading.lead);
      }
    }
    if (Array.isArray(d.logos)) {
      var grid = $(".logo-grid", root);
      if (grid) {
        grid.innerHTML = d.logos.map(function (l) {
          return '<div class="logo-item reveal in"><img src="' + esc(l.image || "") + '" alt="' + esc(l.alt || "Client logo") + '" loading="lazy"></div>';
        }).join("");
      }
    }
    renderCta(root, "#clientsCta", d.cta);
  }

  function render(page, data, root) {
    root = root || document;
    if (!data || typeof data !== "object") return false;
    if (page === "home") renderHome(root, data);
    else if (page === "projects") renderProjects(root, data);
    else if (page === "software") renderSoftware(root, data);
    else if (page === "samples") renderSamples(root, data);
    else if (page === "clients") renderClients(root, data);
    else return false;
    return true;
  }

  window.PMTContent = {
    schema: SCHEMA,
    galleryCats: GALLERY_CATS,
    defaultsFromDoc: defaultsFromDoc,
    render: render,
    eventName: "pmt:content-rendered"
  };
})();
