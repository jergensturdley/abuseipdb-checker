chrome.runtime.onInstalled.addListener(() => {
  chrome.contextMenus.create({
    id: "checkAbuseIPDB",
    title: "Check IP on AbuseIPDB",
    contexts: ["selection"],
  });
});

chrome.contextMenus.onClicked.addListener((info) => {
  if (info.menuItemId === "checkAbuseIPDB" && info.selectionText) {
    chrome.storage.local.set({ selectedIP: info.selectionText.trim() });
    chrome.action.openPopup(); // popup only
  }
});
