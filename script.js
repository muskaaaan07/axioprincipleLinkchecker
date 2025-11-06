// Replace with your deployed Apps Script Web App URL
const WEB_APP_URL =
  "https://script.google.com/macros/s/AKfycby_58X4fSyrt7pZ6lghn50VtQEGwx9L6aee4PgqhnihG8tNkYcvq1V0TA_K_18M94nlBA/exec";

let linksData = [];

// Fetch counts + links from backend
async function fetchData() {
  // show loaders before fetching
  document.getElementById("yt-count").innerHTML = '<span class="loader"></span>';
  document.getElementById("insta-count").innerHTML = '<span class="loader"></span>';
  document.getElementById("tg-count").innerHTML = '<span class="loader"></span>';

  try {
    const response = await fetch(WEB_APP_URL);
    const data = await response.json();

    document.getElementById("yt-count").textContent = data.counts.youtube;
    document.getElementById("insta-count").textContent = data.counts.instagram;
    document.getElementById("tg-count").textContent = data.counts.telegram;

    // Keep raw data as-is; also derive best-guess fields for link and username
    linksData = (data.links || []).map((item) => {
      // Preserve original object
      const original = { ...item };
      const platformLower = (item.platform || "").toString().trim().toLowerCase();
      // Try to detect link field
      const linkField =
        item.link || item.url || item.href || item.profileUrl || item.channelUrl || "";
      // Try to detect username/handle field (expects leading @ for accuracy)
      const usernameField =
        item.username || item.handle || item.user || item.channelHandle || "";

      const normalizedCaseUrl = normalizeCaseSensitiveUrl(linkField);
      const usernameVariants = buildUsernameVariants(item.platform, linkField, usernameField);

      return {
        ...original,
        __platformLower: platformLower,
        __linkOriginal: typeof linkField === "string" ? linkField : "",
        __usernameOriginal: typeof usernameField === "string" ? usernameField : "",
        __normalizedCaseUrl: normalizedCaseUrl,
        __usernameVariants: usernameVariants,
      };
    });
  } catch (err) {
    console.error("Error fetching data:", err);
    document.getElementById("yt-count").textContent = "⚠️";
    document.getElementById("insta-count").textContent = "⚠️";
    document.getElementById("tg-count").textContent = "⚠️";
  }
}

// Run once after DOM ready
document.addEventListener("DOMContentLoaded", () => {
  fetchData();
  // Default to single checker visible
  const single = document.getElementById('single');
  const bulk = document.getElementById('bulk');
  if (single && bulk) {
    single.style.display = '';
    bulk.style.display = 'none';
  }
  updateNavActive('single');
});

// Toggle sections via navbar
function showSection(which) {
  const single = document.getElementById('single');
  const bulk = document.getElementById('bulk');
  const about = document.getElementById('about');
  const totals = document.getElementById('totallinks');
  const instaSection = document.getElementById('instagram-section');
  if (!single || !bulk) return true;
  if (which === 'bulk') {
    single.style.display = 'none';
    bulk.style.display = '';
    if (about) about.style.display = 'none';
    if (totals) totals.style.display = 'none';
    if (instaSection) instaSection.style.display = 'none';
    document.body.classList.add('bulk-active');
  } else {
    single.style.display = '';
    bulk.style.display = 'none';
    if (about) about.style.display = '';
    if (totals) totals.style.display = '';
    if (instaSection) instaSection.style.display = '';
    document.body.classList.remove('bulk-active');
  }
  updateNavActive(which);
  return false; // prevent default anchor jump
}

function updateNavActive(which) {
  const navSingle = document.getElementById('navSingle');
  const navBulk = document.getElementById('navBulk');
  if (!navSingle || !navBulk) return;
  if (which === 'bulk') {
    navSingle.classList.remove('active');
    navBulk.classList.add('active');
  } else {
    navBulk.classList.remove('active');
    navSingle.classList.add('active');
  }
}

// Update search mode toggle label
function updateSearchMode(platform) {
  if (platform === "youtube") {
    const toggle = document.getElementById("ytSearchMode");
    const label = document.getElementById("ytModeLabel");
    label.textContent = toggle.checked ? "Condensed Search" : "Exact Match";
  }
}

// Normalize link for comparison
function normalizeCaseSensitiveUrl(link) {
  if (!link) return "";
  let value = String(link).trim();
  // Fix common protocol typos like https;// → https://
  value = value.replace(/^(https?:);\/+/, "$1//");
  // Remove protocol (http, https) but preserve case in the rest
  value = value.replace(/^https?:\/\//i, "");
  // Remove www. (case-insensitive)
  value = value.replace(/^www\./i, "");
  // Remove trailing slashes
  value = value.replace(/\/+$/, "");
  return value;
}

// Build exact, case-sensitive username variants that start with @ when possible
function buildUsernameVariants(platform, link, username) {
  const variants = new Set();

  // From explicit username field
  if (typeof username === "string" && username.trim()) {
    const u = username.trim();
    if (u.startsWith("@")) {
      variants.add(u);
    } else {
      variants.add("@" + u);
    }
  }

  // From link patterns (keep case as-is)
  if (typeof link === "string" && link.trim()) {
    const raw = link.trim();
    // YouTube: /@Handle
    const yt = raw.match(/\/(@[A-Za-z0-9._-]+)/);
    if (yt && yt[1]) variants.add(yt[1]);

    // Instagram: instagram.com/username
    const ig = raw.match(/instagram\.com\/(?!p\/)([A-Za-z0-9._]+)/i);
    if (ig && ig[1]) variants.add("@" + ig[1]);

    // Telegram: t.me/username or telegram.me/username
    const tg = raw.match(/(?:t\.me|telegram\.me|telegram\.org)\/([A-Za-z0-9_]+)/i);
    if (tg && tg[1]) variants.add("@" + tg[1]);
  }

  return Array.from(variants);
}

// Check link by platform (now allows partial match)
function checkPlatform(platform) {
  let linkInputEl, userInputEl, linkResultEl, userResultEl;

  if (platform === "youtube") {
    linkInputEl = document.getElementById("ytLinkInput");
    userInputEl = document.getElementById("ytUserInput");
    linkResultEl = document.getElementById("ytLinkResult");
    userResultEl = document.getElementById("ytUserResult");
  } else if (platform === "instagram") {
    linkInputEl = document.getElementById("instaLinkInput");
    userInputEl = document.getElementById("instaUserInput");
    linkResultEl = document.getElementById("instaLinkResult");
    userResultEl = document.getElementById("instaUserResult");
  } else if (platform === "telegram") {
    linkInputEl = document.getElementById("tgLinkInput");
    userInputEl = document.getElementById("tgUserInput");
    linkResultEl = document.getElementById("tgLinkResult");
    userResultEl = document.getElementById("tgUserResult");
  }

  // Clear previous results styling
  const setResult = (el, content, type) => {
    if (!el) return;
    
    if (typeof content === 'string') {
      el.innerHTML = content;
    } else {
      el.innerHTML = content;
    }
    
    el.className = `result ${type}`;
    
    // Set text color based on type
    if (type === 'success') el.style.color = 'var(--success)';
    else if (type === 'error') el.style.color = 'var(--danger)';
    else if (type === 'warning') el.style.color = '#f59e0b';
    else el.style.color = 'var(--text)';
  };

  // LINK CHECK (exact or condensed based on platform)
  const rawLinkInput = (linkInputEl?.value || "").trim();
  if (rawLinkInput) {
    const normalizedInputUrl = normalizeCaseSensitiveUrl(rawLinkInput);
    
    if (platform === "youtube") {
      const isCondensed = document.getElementById("ytSearchMode")?.checked || false;
      
      if (isCondensed) {
        // Condensed search: find all links containing the keyword
        const matchingLinks = linksData.filter(
          (item) => (item.__platformLower || item.platform) === platform && 
                   (item.__normalizedCaseUrl.includes(normalizedInputUrl) || 
                    item.__linkOriginal.toLowerCase().includes(rawLinkInput.toLowerCase()) ||
                    item.__normalizedCaseUrl.toLowerCase().includes(rawLinkInput.toLowerCase()))
        );
        
        if (matchingLinks.length > 0) {
          const tableHTML = `
            <div class="result-header">
              <span class="result-icon">✅</span>
              <span class="result-title">Found ${matchingLinks.length} matching link(s)</span>
            </div>
            <div class="result-table">
              <div class="table-header">
                <div class="col-row">Row</div>
                <div class="col-link">Link</div>
              </div>
              ${matchingLinks.map(link => `
                <div class="table-row">
                  <div class="col-row">${link.row}</div>
                  <div class="col-link">${link.__linkOriginal || 'Link not available'}</div>
                </div>
              `).join('')}
            </div>
          `;
          setResult(linkResultEl, tableHTML, "success");
        } else {
          setResult(linkResultEl, `<span class="result-icon">❌</span> No matching links found`, "error");
        }
      } else {
        // Exact search: find exact match
        const foundLink = linksData.find(
          (item) => (item.__platformLower || item.platform) === platform && item.__normalizedCaseUrl === normalizedInputUrl
        );
        if (foundLink) {
          const tableHTML = `
            <div class="result-header">
              <span class="result-icon">✅</span>
              <span class="result-title">Link found</span>
            </div>
            <div class="result-table">
              <div class="table-header">
                <div class="col-row">Row</div>
                <div class="col-link">Link</div>
              </div>
              <div class="table-row">
                <div class="col-row">${foundLink.row}</div>
                <div class="col-link">${foundLink.__linkOriginal || 'Link not available'}</div>
              </div>
            </div>
          `;
          setResult(linkResultEl, tableHTML, "success");
        } else {
          setResult(linkResultEl, `<span class="result-icon">❌</span> Link not found`, "error");
        }
      }
    } else {
      // Other platforms: exact search only
      const foundLink = linksData.find(
        (item) => (item.__platformLower || item.platform) === platform && item.__normalizedCaseUrl === normalizedInputUrl
      );
      if (foundLink) {
        const tableHTML = `
          <div class="result-header">
            <span class="result-icon">✅</span>
            <span class="result-title">Link found</span>
          </div>
          <div class="result-table">
            <div class="table-header">
              <div class="col-row">Row</div>
              <div class="col-link">Link</div>
            </div>
            <div class="table-row">
              <div class="col-row">${foundLink.row}</div>
              <div class="col-link">${foundLink.__linkOriginal || 'Link not available'}</div>
            </div>
          </div>
        `;
        setResult(linkResultEl, tableHTML, "success");
      } else {
        setResult(linkResultEl, `<span class="result-icon">❌</span> Link not found`, "error");
      }
    }
  } else {
    setResult(linkResultEl, "", "");
  }

  // USERNAME CHECK (exact or condensed based on platform)
  const rawUserInput = (userInputEl?.value || "").trim();
  if (rawUserInput) {
    if (!rawUserInput.startsWith("@")) {
      setResult(userResultEl, `<span class="result-icon">⚠️</span> Username must start with @ for exact match`, "warning");
    } else {
      if (platform === "youtube") {
        const isCondensed = document.getElementById("ytSearchMode")?.checked || false;
        
        if (isCondensed) {
          // Condensed search: find all usernames containing the keyword
          const matchingUsers = linksData.filter(
            (item) => (item.__platformLower || item.platform) === platform && 
                     Array.isArray(item.__usernameVariants) && 
                     item.__usernameVariants.some(variant => 
                       variant.toLowerCase().includes(rawUserInput.toLowerCase()) ||
                       variant.toLowerCase().includes(rawUserInput.toLowerCase().replace('@', ''))
                     )
          );
          
          if (matchingUsers.length > 0) {
            const tableHTML = `
              <div class="result-header">
                <span class="result-icon">✅</span>
                <span class="result-title">Found ${matchingUsers.length} matching username(s)</span>
              </div>
              <div class="result-table">
                <div class="table-header">
                  <div class="col-row">Row</div>
                  <div class="col-username">Username</div>
                </div>
                ${matchingUsers.map(user => `
                  <div class="table-row">
                    <div class="col-row">${user.row}</div>
                    <div class="col-username">${user.__usernameOriginal || 'Username not available'}</div>
                  </div>
                `).join('')}
              </div>
            `;
            setResult(userResultEl, tableHTML, "success");
          } else {
            setResult(userResultEl, `<span class="result-icon">❌</span> No matching usernames found`, "error");
          }
        } else {
          // Exact search: find exact match
          const foundUser = linksData.find(
            (item) => (item.__platformLower || item.platform) === platform && Array.isArray(item.__usernameVariants) && item.__usernameVariants.includes(rawUserInput)
          );
          if (foundUser) {
            const tableHTML = `
              <div class="result-header">
                <span class="result-icon">✅</span>
                <span class="result-title">Username found</span>
              </div>
              <div class="result-table">
                <div class="table-header">
                  <div class="col-row">Row</div>
                  <div class="col-username">Username</div>
                </div>
                <div class="table-row">
                  <div class="col-row">${foundUser.row}</div>
                  <div class="col-username">${foundUser.__usernameOriginal || 'Username not available'}</div>
                </div>
              </div>
            `;
            setResult(userResultEl, tableHTML, "success");
          } else {
            setResult(userResultEl, `<span class="result-icon">❌</span> Username not found`, "error");
          }
        }
      } else {
        // Other platforms: exact search only
        const foundUser = linksData.find(
          (item) => (item.__platformLower || item.platform) === platform && Array.isArray(item.__usernameVariants) && item.__usernameVariants.includes(rawUserInput)
        );
        if (foundUser) {
          const tableHTML = `
            <div class="result-header">
              <span class="result-icon">✅</span>
              <span class="result-title">Username found</span>
            </div>
            <div class="result-table">
              <div class="table-header">
                <div class="col-row">Row</div>
                <div class="col-username">Username</div>
              </div>
              <div class="table-row">
                <div class="col-row">${foundUser.row}</div>
                <div class="col-username">${foundUser.__usernameOriginal || 'Username not available'}</div>
              </div>
            </div>
          `;
          setResult(userResultEl, tableHTML, "success");
        } else {
          setResult(userResultEl, `<span class="result-icon">❌</span> Username not found`, "error");
        }
      }
    }
  } else {
    setResult(userResultEl, "", "");
  }
}

// Auto-refresh every 60s
setInterval(fetchData, 60000);

// Initial load
fetchData();

// Bulk link checker
function checkBulkLinks(platform) {
  let inputEl, resultEl;
  if (platform === 'youtube') {
    inputEl = document.getElementById('bulkYoutubeInput');
    resultEl = document.getElementById('bulkYoutubeResult');
  } else if (platform === 'instagram') {
    inputEl = document.getElementById('bulkInstagramInput');
    resultEl = document.getElementById('bulkInstagramResult');
  } else if (platform === 'telegram') {
    inputEl = document.getElementById('bulkTelegramInput');
    resultEl = document.getElementById('bulkTelegramResult');
  }
  if (!inputEl || !resultEl) return;

  const raw = inputEl.value || '';
  const lines = raw
    .split(/\r?\n/)
    .map(l => l.trim())
    .filter(l => l.length > 0)
    .slice(0, 50);

  if (lines.length === 0) {
    resultEl.className = 'result warning';
    resultEl.style.color = '#f59e0b';
    resultEl.innerHTML = '<span class="result-icon">⚠️</span> Please paste at least one link.';
    return;
  }

  const rows = lines.map((raw, idx) => {
    const isUsername = raw.startsWith('@') || (!raw.includes('http://') && !raw.includes('https://') && !raw.includes('www.'));
    let present = false;
    if (isUsername) {
      const username = raw.startsWith('@') ? raw : ('@' + raw);
      present = linksData.some(item => (item.__platformLower || item.platform) === platform && Array.isArray(item.__usernameVariants) && item.__usernameVariants.includes(username));
      return { index: idx + 1, link: username, present, platform };
    } else {
      const normalized = normalizeCaseSensitiveUrl(raw);
      present = linksData.some(item => (item.__platformLower || item.platform) === platform && item.__normalizedCaseUrl === normalized);
      return { index: idx + 1, link: raw, present, platform };
    }
  });

  const tableHTML = `
    <div class="result-header">
      <span class="result-icon">📋</span>
      <span class="result-title">Bulk results (${rows.length})</span>
    </div>
    <div class="result-table">
      <div class="table-header" style="grid-template-columns: 60px 1fr 120px;">
        <div class="col-row">#</div>
        <div class="col-link">Link</div>
        <div class="col-username">Present</div>
      </div>
      ${rows.map(r => `
        <div class="table-row" style="grid-template-columns: 60px 1fr 120px;">
          <div class="col-row">${r.index}</div>
          <div class="col-link">${r.link}</div>
          <div class="col-username" style="color:${r.present ? 'var(--success)' : 'var(--danger)'}">${r.present ? 'True' : 'False'}</div>
        </div>
      `).join('')}
    </div>
  `;

  resultEl.className = 'result success';
  resultEl.style.color = 'var(--text)';
  resultEl.innerHTML = tableHTML;
}

function detectPlatformFromUrl(url) {
  const u = (url || '').toLowerCase();
  if (u.includes('youtube.com') || u.includes('youtu.be')) return 'youtube';
  if (u.includes('instagram.com')) return 'instagram';
  if (u.includes('t.me') || u.includes('telegram.me') || u.includes('telegram.org')) return 'telegram';
  return '';
}
