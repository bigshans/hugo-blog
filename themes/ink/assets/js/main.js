(function () {
  "use strict";

  /* Mobile dropdown navigation -------------------------------------------- */
  var navToggle = document.querySelector(".nav-toggle");
  var nav = document.querySelector(".site-nav");
  var header = document.querySelector(".site-header");

  function closeNav() {
    if (!navToggle || !nav || !header) return;
    navToggle.setAttribute("aria-expanded", "false");
    navToggle.setAttribute("aria-label", "展开导航菜单");
    header.classList.remove("nav-open");
  }

  if (navToggle && nav && header) {
    navToggle.addEventListener("click", function () {
      var open = navToggle.getAttribute("aria-expanded") === "true";
      if (open) {
        closeNav();
      } else {
        navToggle.setAttribute("aria-expanded", "true");
        navToggle.setAttribute("aria-label", "收起导航菜单");
        header.classList.add("nav-open");
      }
    });

    nav.addEventListener("click", function (e) {
      if (e.target.closest("a")) closeNav();
    });

    document.addEventListener("click", function (e) {
      if (!header.contains(e.target)) closeNav();
    });

    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape") closeNav();
    });

    window.matchMedia("(min-width: 641px)").addEventListener("change", function (e) {
      if (e.matches) closeNav();
    });
  }

  /* Theme toggle ---------------------------------------------------------- */
  var root = document.documentElement;
  var toggle = document.querySelector(".theme-toggle");

  function currentTheme() {
    var attr = root.dataset.theme;
    if (attr === "dark" || attr === "light") return attr;
    return window.matchMedia("(prefers-color-scheme: dark)").matches
      ? "dark"
      : "light";
  }

  if (toggle) {
    toggle.hidden = false;
    toggle.addEventListener("click", function () {
      var next = currentTheme() === "dark" ? "light" : "dark";
      root.dataset.theme = next;
      toggle.classList.remove("is-switching");
      void toggle.offsetWidth;
      toggle.classList.add("is-switching");
      try {
        localStorage.setItem("theme", next);
      } catch (e) {}
    });
  }

  /* Reading progress bar -------------------------------------------------- */
  var progressBar = document.querySelector(".reading-progress span");
  if (progressBar) {
    var progressTicking = false;
    var updateProgress = function () {
      var doc = document.documentElement;
      var max = doc.scrollHeight - window.innerHeight;
      var ratio = max > 0 ? window.scrollY / max : 0;
      ratio = Math.min(1, Math.max(0, ratio));
      progressBar.style.transform = "scaleX(" + ratio.toFixed(4) + ")";
      progressTicking = false;
    };
    var onScroll = function () {
      if (!progressTicking) {
        progressTicking = true;
        window.requestAnimationFrame(updateProgress);
      }
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", updateProgress);
    updateProgress();
  }

  /* Reveal post rows as they enter the viewport ---------------------------- */
  var revealItems = document.querySelectorAll("[data-reveal]");
  if (revealItems.length) {
    var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduceMotion || !("IntersectionObserver" in window)) {
      revealItems.forEach(function (el) {
        el.classList.add("is-visible");
      });
    } else {
      var revealObserver = new IntersectionObserver(
        function (entries) {
          entries.forEach(function (entry) {
            if (entry.isIntersecting) {
              entry.target.classList.add("is-visible");
              revealObserver.unobserve(entry.target);
            }
          });
        },
        { rootMargin: "0px 0px -4% 0px", threshold: 0.05 }
      );
      revealItems.forEach(function (el) {
        revealObserver.observe(el);
      });
    }
  }
  window.__inkRevealReady = true;

  /* Copy buttons + language badges for code blocks ----------------------- */
  document.querySelectorAll(".highlight").forEach(function (block) {
    var code = block.querySelector("pre code");
    if (!code) return;

    var lang = code.getAttribute("data-lang") || "";
    if (lang && lang !== "fallback" && !/^\d+$/.test(lang)) {
      var badge = document.createElement("span");
      badge.className = "code-lang";
      badge.textContent = lang;
      block.appendChild(badge);
    }

    var btn = document.createElement("button");
    btn.className = "copy-btn";
    btn.type = "button";
    btn.textContent = "复制";
    btn.setAttribute("aria-label", "复制代码");

    var timer;
    btn.addEventListener("click", function () {
      var text = code.innerText;
      var done = function () {
        btn.textContent = "已复制";
        btn.classList.add("copied");
        clearTimeout(timer);
        timer = setTimeout(function () {
          btn.textContent = "复制";
          btn.classList.remove("copied");
        }, 1500);
      };
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text).then(done, function () {});
      } else {
        var ta = document.createElement("textarea");
        ta.value = text;
        ta.style.position = "fixed";
        ta.style.opacity = "0";
        document.body.appendChild(ta);
        ta.select();
        try {
          document.execCommand("copy");
          done();
        } catch (e) {}
        document.body.removeChild(ta);
      }
    });

    block.appendChild(btn);
  });

  /* § permalink anchors on h2 headings ------------------------------------ */
  document.querySelectorAll(".prose h2[id]").forEach(function (h) {
    var anchor = document.createElement("a");
    anchor.className = "heading-anchor";
    anchor.href = "#" + h.id;
    anchor.setAttribute("aria-label", "链接到本节");
    anchor.textContent = "§";
    h.insertBefore(anchor, h.firstChild);
  });

  /* Mobile TOC dock open/close -------------------------------------------- */
  var dockEl = document.querySelector(".toc-dock");
  var dockToggle = document.querySelector(".toc-dock-toggle");

  function closeDock() {
    if (!dockEl || !dockToggle) return;
    dockEl.classList.remove("is-open");
    dockToggle.setAttribute("aria-expanded", "false");
  }

  if (dockEl && dockToggle) {
    dockToggle.addEventListener("click", function () {
      var open = dockEl.classList.toggle("is-open");
      dockToggle.setAttribute("aria-expanded", open ? "true" : "false");
    });

    dockEl.addEventListener("click", function (e) {
      if (e.target.closest("a")) closeDock();
    });

    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape") closeDock();
    });
  }

  /* Scroll-spy highlight for the desktop side-rail and mobile TOC dock ---- */
  var tocContainers = Array.prototype.slice.call(
    document.querySelectorAll(".post-toc nav, .toc-dock nav")
  ).filter(function (nav) { return !!nav; });

  if (tocContainers.length) {
    var headings = Array.prototype.slice.call(
      document.querySelectorAll(".prose h2[id], .prose h3[id]")
    );
    var tocLinkSets = tocContainers.map(function (container) {
      var links = {};
      container.querySelectorAll("a[href^='#']").forEach(function (a) {
        var id = decodeURIComponent(a.getAttribute("href").slice(1));
        links[id] = a;
      });
      return { container: container, links: links };
    });
    var dockCurrent = document.querySelector(".toc-dock-current");

    if (headings.length) {
      var activeToc = null;
      var spyTicking = false;

      var rail = document.querySelector(".post-toc");

      var setActive = function (id) {
        if (id === activeToc) return;
        activeToc = id;
        tocLinkSets.forEach(function (set) {
          var link = set.links[id];
          if (link && set.container === (rail ? rail.querySelector("nav") : null)) {
            var lr = link.getBoundingClientRect();
            var rr = rail.getBoundingClientRect();
            if (lr.top < rr.top + 12 || lr.bottom > rr.bottom - 12) {
              rail.scrollTop += lr.top - rr.top - rr.height / 2 + lr.height / 2;
            }
          }
          Object.keys(set.links).forEach(function (key) {
            var l = set.links[key];
            l.classList.toggle("is-active", key === id);
            if (key === id) l.setAttribute("aria-current", "true");
            else l.removeAttribute("aria-current");
          });
        });
        if (dockCurrent) {
          var activeLink = tocLinkSets.reduce(function (found, set) {
            return found || set.links[id];
          }, null);
          dockCurrent.textContent = activeLink ? activeLink.textContent : "";
        }
      };

      var updateSpy = function () {
        spyTicking = false;
        var siteHeader = document.querySelector(".site-header");
        var offset = siteHeader ? siteHeader.getBoundingClientRect().bottom + 16 : 92;
        var currentId = null;
        headings.forEach(function (el) {
          if (el.getBoundingClientRect().top <= offset) {
            currentId = el.id;
          }
        });
        if (currentId) {
          setActive(currentId);
        } else if (activeToc) {
          activeToc = null;
          tocLinkSets.forEach(function (set) {
            Object.keys(set.links).forEach(function (key) {
              set.links[key].classList.remove("is-active");
              set.links[key].removeAttribute("aria-current");
            });
          });
          if (dockCurrent) dockCurrent.textContent = "";
        }
      };

      var onSpyScroll = function () {
        if (!spyTicking) {
          spyTicking = true;
          window.requestAnimationFrame(updateSpy);
        }
      };

      window.addEventListener("scroll", onSpyScroll, { passive: true });
      window.addEventListener("resize", onSpyScroll);
      updateSpy();
    }
  }
})();
