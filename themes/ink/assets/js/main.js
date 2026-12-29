(function () {
  "use strict";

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

  /* Scroll-spy highlight for the sticky side-rail TOC --------------------- */
  var tocSide = document.querySelector(".post-toc nav");
  if (tocSide) {
    var headings = Array.prototype.slice.call(
      document.querySelectorAll(".prose h2[id], .prose h3[id]")
    );
    var tocLinks = {};
    tocSide.querySelectorAll("a[href^='#']").forEach(function (a) {
      var id = decodeURIComponent(a.getAttribute("href").slice(1));
      tocLinks[id] = a;
    });

    if (headings.length) {
      var activeToc = null;
      var spyTicking = false;

      var rail = document.querySelector(".post-toc");

      var setActive = function (id) {
        var link = tocLinks[id];
        if (!link || link === activeToc) return;
        if (activeToc) {
          activeToc.classList.remove("is-active");
          activeToc.removeAttribute("aria-current");
        }
        link.classList.add("is-active");
        link.setAttribute("aria-current", "true");
        activeToc = link;
        if (rail) {
          var lr = link.getBoundingClientRect();
          var rr = rail.getBoundingClientRect();
          if (lr.top < rr.top + 12 || lr.bottom > rr.bottom - 12) {
            rail.scrollTop += lr.top - rr.top - rr.height / 2 + lr.height / 2;
          }
        }
      };

      var updateSpy = function () {
        spyTicking = false;
        if (!rail || rail.offsetParent === null) return;
        var header = document.querySelector(".site-header");
        var offset = header ? header.getBoundingClientRect().bottom + 16 : 92;
        var currentId = null;
        headings.forEach(function (el) {
          if (el.getBoundingClientRect().top <= offset) {
            currentId = el.id;
          }
        });
        if (currentId) {
          setActive(currentId);
        } else if (activeToc) {
          activeToc.classList.remove("is-active");
          activeToc.removeAttribute("aria-current");
          activeToc = null;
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
