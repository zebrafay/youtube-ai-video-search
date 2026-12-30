import { youtubeVideoId } from "./search.js";

const site = document.querySelector("#site");
const status = document.querySelector("#status");
const button = document.querySelector("#open");
const DEFAULT_SITE = "http://localhost:4173/";

try {
  const saved = await chrome.storage.local.get("site");
  site.value = saved.site || DEFAULT_SITE;
} catch {
  site.value = DEFAULT_SITE;
  status.textContent = "Could not load the saved website address.";
}

button.addEventListener("click", async () => {
  status.textContent = "";
  let destination;
  try {
    destination = new URL(site.value);
    const local = ["localhost", "127.0.0.1", "[::1]"].includes(destination.hostname);
    if (destination.protocol !== "https:" && !(destination.protocol === "http:" && local)) throw new Error();
  } catch {
    status.textContent = "Enter an HTTPS website address, or an HTTP localhost address.";
    return;
  }
  try {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    const id = tab?.url && youtubeVideoId(tab.url);
    if (!id) {
      status.textContent = "Open a YouTube video in the current tab first.";
      return;
    }
    await chrome.storage.local.set({ site: destination.href });
    destination.searchParams.set("video", `https://www.youtube.com/watch?v=${id}`);
    await chrome.tabs.create({ url: destination.href });
    window.close();
  } catch {
    status.textContent = "Could not open the search page. Please try again.";
  }
});
