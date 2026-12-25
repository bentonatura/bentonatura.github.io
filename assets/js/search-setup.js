const ninjaKeys = document.querySelector("ninja-keys");

if (typeof determineComputedTheme !== "undefined") {
  let searchTheme = determineComputedTheme();
  if (searchTheme === "dark") {
    ninjaKeys.classList.add("dark");
  } else {
    ninjaKeys.classList.remove("dark");
  }
}

// The search box is some 40 small files. They load once the page is done, so
// they don't hold up the photo and the fonts, or right away if someone opens
// the search before that. (Without data-src, the page loads them itself.)
let searchLoading = null;
const loadSearch = () => {
  if (!searchLoading) {
    const src = ninjaKeys.dataset.src;
    searchLoading = (src ? import(src) : customElements.whenDefined("ninja-keys")).then(() => ninjaKeys.updateComplete);
    searchLoading.catch(() => {
      searchLoading = null; // e.g. offline for a moment: try again next time
    });
  }
  return searchLoading;
};
window.addEventListener("load", () => setTimeout(loadSearch, 200));

// Cmd/Ctrl+K, until the search box is there to listen for it itself
document.addEventListener("keydown", (event) => {
  if (customElements.get("ninja-keys")) return;
  if (!(event.metaKey || event.ctrlKey) || event.key.toLowerCase() !== "k") return;
  event.preventDefault();
  window.openSearchModal();
});

window.openSearchModal = () => {
  // collapse navbarNav if expanded on mobile
  const $navbarNav = $("#navbarNav");
  if ($navbarNav.hasClass("show")) {
    $navbarNav.collapse("hide");
  }
  loadSearch().then(() => ninjaKeys.open());
};
