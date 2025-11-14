// Elements
const onboardingView = document.getElementById("onboarding");
const mainView = document.getElementById("main");
const settingsView = document.getElementById("settingsView");
const quotaInfo = document.getElementById("quotaInfo");
const usageDiv = document.getElementById("usage");
const resultDiv = document.getElementById("result");
const ipInput = document.getElementById("ipInput");
const blockInput = document.getElementById("blockInput");
const settingsBtn = document.getElementById("settingsBtn");
const historyList = document.getElementById("historyList");
const ipCheckView = document.getElementById("ipCheckView");
const blockCheckView = document.getElementById("blockCheckView");
const ipTab = document.getElementById("ipTab");
const blockTab = document.getElementById("blockTab");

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

// === Tab Switching ===
ipTab.addEventListener("click", () => {
  ipTab.classList.add("active");
  blockTab.classList.remove("active");
  ipCheckView.classList.remove("hidden");
  blockCheckView.classList.add("hidden");
  resultDiv.innerHTML = "";
});

blockTab.addEventListener("click", () => {
  blockTab.classList.add("active");
  ipTab.classList.remove("active");
  blockCheckView.classList.remove("hidden");
  ipCheckView.classList.add("hidden");
  resultDiv.innerHTML = "";
});

// === Lookup ===
document.getElementById("checkBtn").addEventListener("click", async () => {
  const ip = ipInput.value.trim();
  if (ip) await checkIP(ip);
});

document
  .getElementById("checkBlockBtn")
  .addEventListener("click", async () => {
    const block = blockInput.value.trim();
    if (block) await checkBlock(block);
  });

async function checkIP(ip) {
  resultDiv.innerHTML = "Checking...";
  const { apiKey, outputFormat = "text" } = await chrome.storage.local.get([
    "apiKey",
    "outputFormat",
  ]);

  try {
    const response = await fetch(
      `https://api.abuseipdb.com/api/v2/check?ipAddress=${encodeURIComponent(ip)}&maxAgeInDays=90&verbose`,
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

      if (outputFormat === "json") {
        resultDiv.innerHTML = `<pre style="text-align: left; font-size: 11px; max-height: 400px; overflow-y: auto;">${JSON.stringify(d, null, 2)}</pre>`;
      } else {
        resultDiv.innerHTML = `
          <p><strong>IP:</strong> ${d.ipAddress}</p>
          <p><strong>Abuse Confidence:</strong> ${d.abuseConfidenceScore}%</p>
          <p><strong>Country:</strong> ${d.countryCode || "Unknown"}</p>
          <p><strong>Usage Type:</strong> ${d.usageType || "Unknown"}</p>
          <p><strong>ISP:</strong> ${d.isp || "Unknown"}</p>
          <p><strong>Domain:</strong> ${d.domain || "Unknown"}</p>
          <p><strong>Total Reports:</strong> ${d.totalReports}</p>
          <p><strong>Distinct Users:</strong> ${d.numDistinctUsers || 0}</p>
          <p><strong>Last Reported:</strong> ${d.lastReportedAt || "Never"}</p>
          ${d.isWhitelisted ? `<p><strong>⚪ Whitelisted</strong></p>` : ""}
          ${
            d.abuseConfidenceScore >= 50
              ? `<button id="reportBtn">🚨 Report this IP</button>`
              : ""
          }
        `;
      }

      if (d.abuseConfidenceScore >= 50) {
        const reportBtn = document.getElementById("reportBtn");
        if (reportBtn) {
          reportBtn.addEventListener("click", () => reportIP(ip));
        }
      }

      await updateHistory(ip);
    } else {
      resultDiv.innerHTML = `<p>Error: ${data.errors?.[0]?.detail || "Failed to check IP"}</p>`;
    }
  } catch (err) {
    resultDiv.innerHTML = `<p>Request failed: ${err.message}</p>`;
  }
}

// === Block Check ===
async function checkBlock(network) {
  resultDiv.innerHTML = "Checking block...";
  const { apiKey, outputFormat = "text" } = await chrome.storage.local.get([
    "apiKey",
    "outputFormat",
  ]);

  // Basic CIDR validation
  const cidrRegex = /^(\d{1,3}\.){3}\d{1,3}\/\d{1,2}$/;
  if (!cidrRegex.test(network)) {
    resultDiv.innerHTML = `<p style="color:red;">Invalid CIDR format. Use format like: 192.168.0.0/24</p>`;
    return;
  }

  try {
    const response = await fetch(
      `https://api.abuseipdb.com/api/v2/check-block?network=${encodeURIComponent(network)}&maxAgeInDays=90`,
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

      if (outputFormat === "json") {
        resultDiv.innerHTML = `<pre style="text-align: left; font-size: 11px; max-height: 400px; overflow-y: auto;">${JSON.stringify(d, null, 2)}</pre>`;
      } else {
        resultDiv.innerHTML = `
          <p><strong>Network:</strong> ${d.networkAddress}</p>
          <p><strong>Netmask:</strong> ${d.netmask}</p>
          <p><strong>Min Address:</strong> ${d.minAddress || "N/A"}</p>
          <p><strong>Max Address:</strong> ${d.maxAddress || "N/A"}</p>
          <p><strong>Addresses:</strong> ${d.numPossibleHosts || "N/A"}</p>
          <p><strong>Reported IPs:</strong> ${d.numReportedAddresses || 0}</p>
          <p><strong>Country:</strong> ${d.countryCode || "Unknown"}</p>
          <p><strong>Usage Type:</strong> ${d.usageType || "Unknown"}</p>
          <p><strong>ISP:</strong> ${d.isp || "Unknown"}</p>
          <p><strong>Domain:</strong> ${d.domain || "Unknown"}</p>
        `;

        // Show reported addresses if any
        if (d.reportedAddress && d.reportedAddress.length > 0) {
          let reportedHtml = `<h4>Reported Addresses:</h4><ul style="text-align: left; max-height: 200px; overflow-y: auto;">`;
          d.reportedAddress.forEach((addr) => {
            reportedHtml += `<li>${addr.ipAddress} - Score: ${addr.abuseConfidenceScore}% (${addr.numReports} reports)</li>`;
          });
          reportedHtml += `</ul>`;
          resultDiv.innerHTML += reportedHtml;
        }
      }
    } else {
      resultDiv.innerHTML = `<p>Error: ${data.errors?.[0]?.detail || "Failed to check block"}</p>`;
    }
  } catch (err) {
    resultDiv.innerHTML = `<p>Request failed: ${err.message}</p>`;
  }
}

// === Report ===
async function reportIP(ip) {
  const { apiKey } = await chrome.storage.local.get("apiKey");

  // Common AbuseIPDB categories
  const categoryInfo = `
Common categories (comma-separated IDs):
3: Fraud Orders
4: DDoS Attack
5: FTP Brute-Force
6: Ping of Death
7: Phishing
8: Fraud VoIP
9: Open Proxy
10: Web Spam
11: Email Spam
14: Port Scan
15: Hacking
16: SQL Injection
18: Brute-Force
19: Bad Web Bot
20: Exploited Host
21: Web App Attack
22: SSH
23: IoT Targeted

Enter category IDs (e.g., "14,15" for Port Scan and Hacking):`;

  const categories = prompt(categoryInfo);
  if (!categories) return;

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
      body: new URLSearchParams({ ip, categories, comment }),
    });

    const data = await response.json();
    if (response.ok) {
      resultDiv.innerHTML = `<p>✅ Report submitted for ${ip}</p>`;
    } else {
      const errorMsg = data.errors?.[0]?.detail || "Unknown error";
      resultDiv.innerHTML = `<p>❌ Report failed: ${errorMsg}</p>`;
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
settingsBtn.addEventListener("click", async () => {
  onboardingView.classList.add("hidden");
  mainView.classList.add("hidden");
  settingsView.classList.remove("hidden");

  // Load current format preference
  const { outputFormat = "text" } = await chrome.storage.local.get(
    "outputFormat",
  );
  document.getElementById("formatSelect").value = outputFormat;
});

// Save format preference when changed
document.getElementById("formatSelect").addEventListener("change", async (e) => {
  await chrome.storage.local.set({ outputFormat: e.target.value });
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
