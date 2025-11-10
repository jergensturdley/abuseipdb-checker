// Elements
const onboardingView = document.getElementById("onboarding");
const mainView = document.getElementById("main");
const settingsView = document.getElementById("settingsView");
const quotaInfo = document.getElementById("quotaInfo");
const usageDiv = document.getElementById("usage");
const resultDiv = document.getElementById("result");
const ipInput = document.getElementById("ipInput");
const settingsBtn = document.getElementById("settingsBtn");
const historyList = document.getElementById("historyList");

// === Onboarding ===
document.getElementById("saveApiKey").addEventListener("click", async () => {
  const apiKey = document.getElementById("apiKeyInput").value.trim();
  if (!apiKey) return alert("Please enter your API key.");

  const quota = await checkQuota(apiKey);
  if (quota) {
    await chrome.storage.local.set({ apiKey });
    showMainView();
  } else {
    quotaInfo.innerHTML = `<p style="color:red;">Invalid API key or network error.</p>`;
  }
});

// === Initialize popup ===
chrome.storage.local.get(["apiKey", "selectedIP"], async (data) => {
  if (!data.apiKey) {
    showOnboarding();
  } else {
    await showMainView();
    if (data.selectedIP) {
      ipInput.value = data.selectedIP;
      await checkIP(data.selectedIP);
      chrome.storage.local.remove("selectedIP");
    }
  }
});

// === Auto quota refresh on popup open ===
document.addEventListener("DOMContentLoaded", async () => {
  const { apiKey } = await chrome.storage.local.get("apiKey");
  if (apiKey) await checkQuota(apiKey, false);
  renderHistory();
});

// === Quota check ===
async function checkQuota(apiKey, showMessages = true) {
  try {
    const res = await fetch(
      "https://api.abuseipdb.com/api/v2/check?ipAddress=1.1.1.1",
      {
        headers: { Key: apiKey, Accept: "application/json" },
      },
    );
    const remaining = res.headers.get("X-RateLimit-Remaining");
    const limit = res.headers.get("X-RateLimit-Limit");

    if (res.status === 200) {
      if (showMessages) {
        quotaInfo.innerHTML = `<p>✅ API Key valid.<br>Remaining lookups: ${remaining}/${limit}</p>`;
      }
      usageDiv.innerHTML = `Lookups left: ${remaining}/${limit}`;
      return true;
    }
  } catch (err) {
    if (showMessages)
      quotaInfo.innerHTML = `<p style="color:red;">${err.message}</p>`;
  }
  return false;
}

// === Lookup ===
document.getElementById("checkBtn").addEventListener("click", async () => {
  const ip = ipInput.value.trim();
  if (ip) await checkIP(ip);
});

async function checkIP(ip) {
  resultDiv.innerHTML = "Checking...";
  const { apiKey } = await chrome.storage.local.get("apiKey");

  try {
    const response = await fetch(
      `https://api.abuseipdb.com/api/v2/check?ipAddress=${encodeURIComponent(ip)}&maxAgeInDays=90`,
      {
        headers: { Key: apiKey, Accept: "application/json" },
      },
    );

    const data = await response.json();
    const remaining = response.headers.get("X-RateLimit-Remaining");
    const limit = response.headers.get("X-RateLimit-Limit");
    usageDiv.innerHTML = `Lookups left: ${remaining}/${limit}`;

    if (response.ok && data.data) {
      const d = data.data;
      resultDiv.innerHTML = `
        <p><strong>IP:</strong> ${d.ipAddress}</p>
        <p><strong>Abuse Confidence:</strong> ${d.abuseConfidenceScore}%</p>
        <p><strong>Total Reports:</strong> ${d.totalReports}</p>
        <p><strong>ISP:</strong> ${d.isp || "Unknown"}</p>
        <p><strong>Domain:</strong> ${d.domain || "Unknown"}</p>
        <p><strong>Last Reported:</strong> ${d.lastReportedAt || "Never"}</p>
        ${
          d.abuseConfidenceScore >= 50
            ? `<button id="reportBtn">🚨 Report this IP</button>`
            : ""
        }
      `;
      if (d.abuseConfidenceScore >= 50) {
        document
          .getElementById("reportBtn")
          .addEventListener("click", () => reportIP(ip));
      }

      await updateHistory(ip);
    } else {
      resultDiv.innerHTML = `<p>Error: ${data.errors?.[0]?.detail || "Failed to check IP"}</p>`;
    }
  } catch (err) {
    resultDiv.innerHTML = `<p>Request failed: ${err.message}</p>`;
  }
}

// === Report ===
async function reportIP(ip) {
  const { apiKey } = await chrome.storage.local.get("apiKey");
  const comment = prompt("Enter reason for reporting this IP:");
  if (!comment) return;

  resultDiv.innerHTML = "Reporting...";

  try {
    const response = await fetch("https://api.abuseipdb.com/api/v2/report", {
      method: "POST",
      headers: {
        Key: apiKey,
        Accept: "application/json",
        "Content-Type": "application/x-www-form-urlencoded",
      },
      body: new URLSearchParams({ ip, comment }),
    });

    const data = await response.json();
    if (response.ok) {
      resultDiv.innerHTML = `<p>✅ Report submitted for ${ip}</p>`;
    } else {
      resultDiv.innerHTML = `<p>❌ Report failed: ${data.errors?.[0]?.detail}</p>`;
    }
  } catch (err) {
    resultDiv.innerHTML = `<p>Error: ${err.message}</p>`;
  }
}

// === Lookup history ===
async function updateHistory(ip) {
  let { history = [] } = await chrome.storage.local.get("history");

  // avoid duplicates
  history = history.filter((h) => h !== ip);
  history.unshift(ip);
  if (history.length > 5) history = history.slice(0, 5);

  await chrome.storage.local.set({ history });
  renderHistory();
}

async function renderHistory() {
  const { history = [] } = await chrome.storage.local.get("history");
  historyList.innerHTML = history
    .map((ip) => `<li class="history-item" data-ip="${ip}">${ip}</li>`)
    .join("");
  document.querySelectorAll(".history-item").forEach((item) =>
    item.addEventListener("click", () => {
      ipInput.value = item.dataset.ip;
      checkIP(item.dataset.ip);
    }),
  );
}

// === Settings ===
settingsBtn.addEventListener("click", () => {
  onboardingView.classList.add("hidden");
  mainView.classList.add("hidden");
  settingsView.classList.remove("hidden");
});

document.getElementById("resetKeyBtn").addEventListener("click", async () => {
  await chrome.storage.local.remove("apiKey");
  alert("API key cleared. You’ll be prompted to re-enter it next time.");
  showOnboarding();
});

document
  .getElementById("clearHistoryBtn")
  .addEventListener("click", async () => {
    await chrome.storage.local.remove("history");
    renderHistory();
    alert("Lookup history cleared.");
  });

document.getElementById("backBtn").addEventListener("click", () => {
  settingsView.classList.add("hidden");
  mainView.classList.remove("hidden");
});

// === View switching ===
function showOnboarding() {
  onboardingView.classList.remove("hidden");
  mainView.classList.add("hidden");
  settingsView.classList.add("hidden");
}

async function showMainView() {
  onboardingView.classList.add("hidden");
  mainView.classList.remove("hidden");
  settingsView.classList.add("hidden");
  const { apiKey } = await chrome.storage.local.get("apiKey");
  if (apiKey) await checkQuota(apiKey, false);
  renderHistory();
}
