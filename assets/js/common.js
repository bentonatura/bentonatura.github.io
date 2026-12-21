$(document).ready(function () {
  // add toggle functionality to abstract, award and bibtex buttons
  $("a.abstract").click(function () {
    $(this).parent().parent().find(".abstract.hidden").toggleClass("open");
    $(this).parent().parent().find(".award.hidden.open").toggleClass("open");
    $(this).parent().parent().find(".bibtex.hidden.open").toggleClass("open");
  });
  // the arrow after a paper's title
  $(".abstract-toggle").click(function () {
    var paper = $(this).closest("li");
    var open = paper.find(".abstract.hidden").toggleClass("open").hasClass("open");
    paper.find(".award.hidden, .bibtex.hidden").removeClass("open");
    paper.find("button.bibtex").attr("aria-expanded", false);
    $(this).attr("aria-expanded", open).find(".abstract-chevron").toggleClass("open", open);
  });
  // clicking anywhere on a paper (not only its title) toggles its abstract,
  // except on links, inside the opened abstract/bibtex, or while selecting text
  $(".publications ol.bibliography li").click(function (e) {
    if ($(e.target).closest("a, button, .hidden").length) return;
    if (window.getSelection().toString()) return;
    $(this).find(".abstract-toggle").first().trigger("click");
  });
  $(".publications ol.bibliography li").has(".abstract-toggle").addClass("has-abstract");

  // arriving via a link or the search (#id) opens the paper's abstract, or the
  // archive the event is in
  function openFromHash() {
    if (!window.location.hash) return;
    var entry = document.getElementById(decodeURIComponent(window.location.hash.slice(1)));
    if (!entry) return;
    var archive = entry.closest("details:not([open])");
    if (archive) {
      archive.open = true;
      entry.scrollIntoView();
    }
    var toggle = $(entry).find(".abstract-toggle").first();
    if (toggle.length && !$(entry).find(".abstract.hidden").hasClass("open")) toggle.trigger("click");
  }
  openFromHash();
  $(window).on("hashchange", openFromHash);
  // "Copy" in an opened BibTeX block: copy the entry, confirm briefly
  $(".copy-bibtex").click(function (e) {
    e.stopPropagation();
    var button = $(this);
    var text = button.closest(".bibtex").find("pre code").first().text().trim();
    var done = function () {
      button.text("Copied ✓").addClass("copied");
      setTimeout(function () {
        button.text("Copy").removeClass("copied");
      }, 2000);
    };
    var fallback = function () {
      var area = $("<textarea>").val(text).css({ position: "fixed", opacity: 0 }).appendTo("body");
      area[0].select();
      document.execCommand("copy");
      area.remove();
      done();
    };
    if (navigator.clipboard && window.isSecureContext) {
      navigator.clipboard.writeText(text).then(done, fallback);
    } else {
      fallback();
    }
  });
  $("a.award").click(function () {
    $(this).parent().parent().find(".abstract.hidden.open").toggleClass("open");
    $(this).parent().parent().find(".award.hidden").toggleClass("open");
    $(this).parent().parent().find(".bibtex.hidden.open").toggleClass("open");
  });
  // "Cite", in the opened panel
  $("button.bibtex").click(function () {
    var open = $(this).closest(".abstract.hidden").find(".bibtex.hidden").toggleClass("open").hasClass("open");
    $(this).attr("aria-expanded", open);
  });
  $("a").removeClass("waves-effect waves-light");

  // open profile social/contact links in new tabs
  $(".contact-icons a").attr("target", "_blank").attr("rel", "noopener noreferrer");

  // bootstrap-toc
  if ($("#toc-sidebar").length) {
    // remove related publications years from the TOC
    $(".publications h2").each(function () {
      $(this).attr("data-toc-skip", "");
    });
    var navSelector = "#toc-sidebar";
    var $myNav = $(navSelector);
    Toc.init($myNav);
    $("body").scrollspy({
      target: navSelector,
      offset: 100,
    });
  }

  // add css to jupyter notebooks
  const cssLink = document.createElement("link");
  cssLink.href = "../css/jupyter.css";
  cssLink.rel = "stylesheet";
  cssLink.type = "text/css";

  let jupyterTheme = typeof determineComputedTheme !== "undefined" ? determineComputedTheme() : "light";

  $(".jupyter-notebook-iframe-container iframe").each(function () {
    $(this).contents().find("head").append(cssLink);

    if (jupyterTheme == "dark") {
      $(this).bind("load", function () {
        $(this).contents().find("body").attr({
          "data-jp-theme-light": "false",
          "data-jp-theme-name": "JupyterLab Dark",
        });
      });
    }
  });

  // trigger popovers
  $('[data-toggle="popover"]').popover({
    trigger: "hover",
  });
});
