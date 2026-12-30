(function () {
  "use strict";

  var overlay = null;
  var overlayImg = null;
  var overlayCaption = null;
  var closeBtn = null;
  var opener = null;

  function buildOverlay() {
    if (overlay) return;

    overlay = document.createElement("div");
    overlay.className = "ink-zoom";
    overlay.setAttribute("role", "dialog");
    overlay.setAttribute("aria-modal", "true");
    overlay.setAttribute("aria-label", "图片预览");
    overlay.tabIndex = -1;
    overlay.hidden = true;

    var stage = document.createElement("figure");
    stage.className = "ink-zoom-stage";

    overlayImg = document.createElement("img");
    overlayImg.className = "ink-zoom-img";
    overlayImg.alt = "";

    overlayCaption = document.createElement("figcaption");
    overlayCaption.className = "ink-zoom-caption";

    closeBtn = document.createElement("button");
    closeBtn.className = "ink-zoom-close";
    closeBtn.type = "button";
    closeBtn.setAttribute("aria-label", "关闭图片预览");
    closeBtn.textContent = "\u00d7";

    stage.appendChild(overlayImg);
    stage.appendChild(overlayCaption);
    overlay.appendChild(closeBtn);
    overlay.appendChild(stage);
    document.body.appendChild(overlay);

    // Clicking anywhere in the overlay (backdrop, image, caption) closes it.
    overlay.addEventListener("click", function () {
      close();
    });

    document.addEventListener("keydown", function (e) {
      if (overlay.hidden) return;
      if (e.key === "Escape") {
        e.preventDefault();
        close();
      } else if (e.key === "Tab") {
        // The close button is the only tabbable element inside the dialog.
        e.preventDefault();
        closeBtn.focus();
      }
    });
  }

  function eligibleImage(target) {
    if (!target || target.nodeType !== 1 || !target.closest) return null;
    var img = target.closest("img");
    if (!img) return null;
    if (!img.closest(".prose, .post-content")) return null;
    if (img.closest("a[href]")) return null; // leave linked images to their link
    return img;
  }

  function open(img) {
    buildOverlay();
    opener = img;
    if (!img.hasAttribute("tabindex")) {
      img.setAttribute("tabindex", "0");
      img.dataset.inkZoomFocus = "1";
    }

    overlayImg.src = img.currentSrc || img.src;
    overlayImg.alt = img.alt || "";

    var caption = "";
    var figure = img.closest("figure");
    var figcaption = figure && figure.querySelector("figcaption");
    if (figcaption) {
      caption = figcaption.textContent.trim();
    }
    if (!caption) caption = (img.getAttribute("title") || "").trim();
    overlayCaption.textContent = caption;
    overlayCaption.hidden = !caption;

    overlay.hidden = false;
    try {
      closeBtn.focus({ preventScroll: true });
    } catch (e) {
      closeBtn.focus();
    }
  }

  function close() {
    if (!overlay || overlay.hidden) return;
    overlay.hidden = true;
    overlayImg.removeAttribute("src");
    var target = opener;
    opener = null;
    if (target && document.contains(target)) {
      try {
        target.focus({ preventScroll: true });
      } catch (e) {
        target.focus();
      }
      if (target.dataset.inkZoomFocus === "1") {
        target.removeAttribute("tabindex");
        delete target.dataset.inkZoomFocus;
      }
    }
  }

  function onClick(e) {
    if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    var img = eligibleImage(e.target);
    if (!img) return;
    e.preventDefault();
    open(img);
  }

  function onKeyDown(e) {
    if (e.key !== "Enter" && e.key !== " ") return;
    var img = eligibleImage(e.target);
    if (!img || !img.hasAttribute("tabindex")) return;
    e.preventDefault();
    open(img);
  }

  function init() {
    // Delegated on document so dynamically inserted article images work too.
    if (!document.querySelector(".prose, .post-content")) return;
    document.addEventListener("click", onClick);
    document.addEventListener("keydown", onKeyDown);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
