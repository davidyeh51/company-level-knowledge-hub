// 進能服公司層級知識庫前端邏輯
// 資安架構：Google GIS ID Token (Supabase Auth) + Edge Function JWT 驗證 + 管理者/使用者權限分級

const SUPABASE_URL = "https://cowljafosekwvxithwjd.supabase.co";
const SUPABASE_ANON_KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImNvd2xqYWZvc2Vrd3Z4aXRod2pkIiwicm9sZSI6ImFub24iLCJpYXQiOjE3Nzg2NTYzODcsImV4cCI6MjA5NDIzMjM4N30.c8YXP7EXDeTOw-mJEmnYZ_DJeZv6Qt6HVDzEf8J2K_I";
const GOOGLE_CLIENT_ID = "383996846126-nnif0oek12u5iat0j61tst9hfsulv2t4.apps.googleusercontent.com";
const API_URL = `${SUPABASE_URL}/functions/v1/company-level-knowledge-hub`;
let currentRawNonce = "";

const HOT_KEYWORDS = [
  "書同文", "三區整合", "大自然電業", "OGSM", "杜邦", "戰情平台", "第 5 屆", "東達電力", "AI 治理",
  "Acme X", "Turing X", "CSI", "ATMOCE", "90 天", "22 億", "ESG"
];

const COCKPIT_SHEETS = [
  { id: "bedrock-flywheel", label: "Sheet 1｜磐石 × 飛輪事業進展" },
  { id: "dupont-finance", label: "Sheet 2｜杜邦方程式 × 財務先導" },
  { id: "fy2027-ogsm", label: "Sheet 3｜FY2027 公司級 OGSM" },
  { id: "all", label: "全部戰情總表（20 項）" },
];

const COCKPIT_DUPONT_SVG = `<svg viewBox="0 0 860 280" xmlns="http://www.w3.org/2000/svg" font-family="Noto Sans TC, Inter, sans-serif"><rect width="860" height="280" rx="14" fill="#F8FAFC"/><rect x="240" y="14" width="380" height="44" rx="10" fill="#0B1F3A"/><text x="430" y="33" text-anchor="middle" fill="#5EEAD4" font-size="11" font-weight="800">杜邦方程式（DuPont Analysis）展開經營先導數據</text><text x="430" y="50" text-anchor="middle" fill="#FFFFFF" font-size="13.5" font-weight="900">ROE ＝ 淨利率 × 總資產週轉率 × 權益乘數</text><line x1="430" y1="58" x2="430" y2="74" stroke="#64748B" stroke-width="2"/><line x1="154" y1="74" x2="706" y2="74" stroke="#64748B" stroke-width="2"/><line x1="154" y1="74" x2="154" y2="88" stroke="#0D9488" stroke-width="2"/><line x1="430" y1="74" x2="430" y2="88" stroke="#1E3A5F" stroke-width="2"/><line x1="706" y1="74" x2="706" y2="88" stroke="#B91C1C" stroke-width="2"/><rect x="24" y="88" width="260" height="178" rx="11" fill="#FFFFFF" stroke="#0D9488" stroke-width="2"/><rect x="24" y="88" width="260" height="34" rx="11" fill="#0D9488"/><text x="154" y="110" text-anchor="middle" fill="#FFFFFF" font-size="12.5" font-weight="800">① 淨利率（獲利力：營收與毛利）</text><text x="38" y="144" fill="#B91C1C" font-size="11.5" font-weight="800">🔴 商機管線覆蓋率 ＆ 簽約毛利</text><text x="38" y="166" fill="#B91C1C" font-size="11.5" font-weight="800">🔴 設計成本偏差・ECN・供應商良率</text><text x="38" y="188" fill="#0F766E" font-size="11.5" font-weight="800">🟡 AI 自動化(&gt;70%) ＆ 交付工時</text><text x="38" y="218" fill="#475569" font-size="11">115H1 營收 3.66 億(-64%)｜毛利 -8.79%</text><text x="38" y="242" fill="#0F766E" font-size="10.5" font-weight="700">來源：SF／飛書 CRM／JDE／Silvia 季報</text><rect x="300" y="88" width="260" height="178" rx="11" fill="#FFFFFF" stroke="#1E3A5F" stroke-width="2"/><rect x="300" y="88" width="260" height="34" rx="11" fill="#1E3A5F"/><text x="430" y="110" text-anchor="middle" fill="#FFFFFF" font-size="12.5" font-weight="800">② 總資產週轉率（營運效率）</text><text x="314" y="144" fill="#1E3A5F" font-size="11.5" font-weight="800">🟡 在手訂單轉化（Backlog→COD）</text><text x="314" y="166" fill="#B91C1C" font-size="11.5" font-weight="800">🔴 預付款佔總資產 ＆ 逾年帳齡</text><text x="314" y="188" fill="#1E3A5F" font-size="11.5" font-weight="800">🟡 逾期應收帳款比例（DSO）</text><text x="314" y="218" fill="#475569" font-size="11">預付款 17.8%(51%逾年)｜應收逾期 35%</text><text x="314" y="242" fill="#1D4ED8" font-size="10.5" font-weight="700">來源：Smartsheet／JDE 財報</text><rect x="576" y="88" width="260" height="178" rx="11" fill="#FFFFFF" stroke="#B91C1C" stroke-width="2"/><rect x="576" y="88" width="260" height="34" rx="11" fill="#B91C1C"/><text x="706" y="110" text-anchor="middle" fill="#FFFFFF" font-size="12.5" font-weight="800">③ 權益乘數（槓桿與現金防線）</text><text x="590" y="144" fill="#B45309" font-size="11.5" font-weight="800">🟡 負債比 ＆ 東達 Put Option 壓力</text><text x="590" y="166" fill="#B91C1C" font-size="11.5" font-weight="800">🔴 可動用現金 vs. 未來現金承諾</text><text x="590" y="188" fill="#B45309" font-size="11.5" font-weight="800">🟡 銀行授信動用率 ＆ 投資佔股本比</text><text x="590" y="218" fill="#475569" font-size="11">現金 4.57 億 vs 承諾 16.62 億｜負債 51%</text><text x="590" y="242" fill="#991B1B" font-size="10.5" font-weight="700">來源：JDE 資金調度／5-19 董事會追蹤</text></svg>`;

const COCKPIT_ROWS = [
  // Sheet 1: 磐石 × 飛輪事業進展
  { sheet: "bedrock-flywheel", group: "磐石｜EPCM", name: "在手訂單與併網轉化", baseline: "在手 43 億（永堯 19 億佔 44%）", target: "FY2027 營收 22 億；準時交付率（月會定案）", source: "Smartsheet／JDE", dri: "工程／專管主管", status: "yellow" },
  { sheet: "bedrock-flywheel", group: "磐石｜O&M", name: "維運續約、妥善率與資料授權", baseline: "既有多站維運中", target: "新簽工程／維運合約預設納資料授權 100%", source: "飛書／合約庫", dri: "維運／業務主管", status: "yellow" },
  { sheet: "bedrock-flywheel", group: "磐石｜5.2 代理", name: "CSI＋ATMOCE 固定 BOM 統購滲透", baseline: "專案導入中（國泰／老舊整新）", target: "固定 BOM 毛利達標；對小型 EPC 不放帳", source: "JDE／資材", dri: "資材主管", status: "green" },
  { sheet: "bedrock-flywheel", group: "飛輪｜Push 1", name: "試點有效納管站數與資料完整率", baseline: "啟動 90 天試點籌備", target: "第 1 月底 2 站納管；每月資料完整率 ≥95%", source: "SCADA→飛書", dri: "維運／監控窗口", status: "yellow" },
  { sheet: "bedrock-flywheel", group: "飛輪｜Push 2", name: "B2B 光伏 AM 付費首約與服務毛利", baseline: "待選案（A/B 站）與報價", target: "第 3 月底 ≥1 份付費合約、≥1 件改善案例、月報 100%", source: "試點執行表／財務", dri: "維運主管＋業務／財務", status: "yellow" },
  { sheet: "bedrock-flywheel", group: "飛輪｜Push 3", name: "售電載體與 Turing X 驗證", baseline: "評估大自然電業收購中", target: "完成大自然電業收購或自行成立售電公司決策", source: "總經理室", dri: "總經理室", status: "yellow" },

  // Sheet 2: 杜邦方程式 × 財務先導數據
  { sheet: "dupont-finance", group: "杜邦-淨利率", name: "商機管線覆蓋率 ＆ 簽約毛利率", baseline: "115H1 營收 3.66 億（-64%）；全年估 13 億", target: "FY2027 營收 22 億；商機管線覆蓋率 ≥2.5x", source: "SF／飛書 CRM", dri: "業務主管", status: "red" },
  { sheet: "dupont-finance", group: "杜邦-淨利率", name: "設計成本偏差、ECN 變更與供應商良率", baseline: "115H1 毛利率 -8.79%（含 CSP 7,000 萬罰款）", target: "導入 AI 風險估算與 FMEA；零重大設備違約罰款", source: "JDE／設計／工務", dri: "設計／資材／工務主管", status: "red" },
  { sheet: "dupont-finance", group: "杜邦-淨利率", name: "AI 自動完成率 ＆ 單案交付工時", baseline: "Phase 1 基礎建置上線", target: "核心例行 AI 自動完成 >70%；人均營收正成長", source: "飛書（Silvia 季報）", dri: "Silvia／維運主管", status: "yellow" },
  { sheet: "dupont-finance", group: "杜邦-總資產週轉率", name: "在手訂單轉化週期（Backlog → COD）", baseline: "43 億在手；Amei 學甲預計今年 COD", target: "縮短開工至 COD 天數，加速請款認列", source: "Smartsheet", dri: "專管主管", status: "yellow" },
  { sheet: "dupont-finance", group: "杜邦-總資產週轉率", name: "預付款項佔總資產比 ＆ 逾 12 個月帳齡", baseline: "3.52 億（佔總資產 17.8%，51% 逾年，永堯 1.677 億）", target: "提案訂定墊資／提前備料上限紅線（U8）並加速消化", source: "JDE 財報", dri: "財務／總經理室", status: "red" },
  { sheet: "dupont-finance", group: "杜邦-總資產週轉率", name: "逾期應收帳款比例（DSO）", baseline: "3,329 萬（佔應收 35%，全數 B 類 <90 天）", target: "壓低逾期率；嚴守小型 EPC 不放帳紅線", source: "JDE 財務", dri: "財務／業務主管", status: "yellow" },
  { sheet: "dupont-finance", group: "杜邦-權益乘數", name: "負債比率 ＆ 東達 Put Option 壓力測試", baseline: "負債比 51%（較 114 年底 44% 上升）", target: "Put Option 條件書須提董事會核准，嚴控負債比", source: "財務／董事會", dri: "財務主管／董事會", status: "yellow" },
  { sheet: "dupont-finance", group: "杜邦-權益乘數", name: "可動用現金 vs. 未來現金承諾與營業現金流", baseline: "可動用現金 4.57 億 vs. 承諾 16.62 億；營業現金流 -2.87 億", target: "12 個月滾動現金流預警；未付貨款 9.40 億逐案控管", source: "JDE 資金調度", dri: "財務主管", status: "red" },
  { sheet: "dupont-finance", group: "杜邦-權益乘數", name: "銀行授信動用率 ＆ 重大投資佔股本比", baseline: "總授信 36.74 億（使用 20%）；東達投入 6.6045 億（股本 112%）", target: "追蹤東達財務投資人 6.285 億簽約與銀行聯貸條件", source: "財務／5-19 追蹤", dri: "財務主管／總經理室", status: "yellow" },

  // Sheet 3: FY2027 公司級 OGSM
  { sheet: "fy2027-ogsm", group: "OGSM｜S1", name: "鞏固磐石交付與數據入口", baseline: "待首次月會定案各線目標值", target: "營收 22 億；新約 100% 預設納資料授權；試點回饋設計／採購", source: "經營月會", dri: "工程／維運／資材主管", status: "yellow" },
  { sheet: "fy2027-ogsm", group: "OGSM｜S2", name: "B2B 光伏 AM 90 天試點（唯一優先突破口）", baseline: "90 天試點籌備中", target: "2 站納管、≥1 件改善案例、≥1 份付費合約、單案毛利達標", source: "試點執行表", dri: "維運主管＋業務／財務", status: "yellow" },
  { sheet: "fy2027-ogsm", group: "OGSM｜S3", name: "全面落實「飛書優先＋AI+」", baseline: "Phase 1 基礎建置上線", target: "AI 自動化 >70%、紙本歸零、Dify 本地合約零漏檢、年費 ≤NT$30 萬", source: "AI 導入計畫季報", dri: "Silvia＋IT／維運團隊", status: "green" },
  { sheet: "fy2027-ogsm", group: "OGSM｜S4", name: "三區「書同文、車同軌」與梯隊建設", baseline: "北中南三區制度／流程／溝通落差盤點中", target: "跨區規章 RACI 統一 100%、正式導入 OGSM、完成接班盤點", source: "人資／經營月會", dri: "人資主管／總經理室", status: "yellow" },
  { sheet: "fy2027-ogsm", group: "OGSM｜S5", name: "集團版圖決策與公司治理防線", baseline: "評估大自然電業、核對建坤、5-19 追蹤 U1–U9", target: "售電載體定案、建坤核對、IFRS S1/S2 計畫、董監進修 6hr", source: "董事會／總經理室", dri: "總經理室／財務／法務", status: "yellow" },
];

const NOTE_LABELS = {
  decision: "決策記錄",
  action: "行動項",
  feedback: "團隊回饋",
  question: "待討論問題",
};

const sb = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
  auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true },
});

const gate = document.getElementById("gate");
const appEl = document.getElementById("app");
const screen = document.getElementById("screen");
const nav = document.getElementById("nav");
const googleBtn = document.getElementById("google-login-btn");
const googleContainer = document.getElementById("google-signin-container");
const loginMessage = document.getElementById("login-message");
const validityEl = document.getElementById("validity");
const adminLink = document.getElementById("admin-link");
const membersNav = document.getElementById("members-nav");
const logoutBtn = document.getElementById("logout-btn");

const state = {
  token: "",
  member: null,
  decks: [],
  noteCount: 0,
  query: "",
  pillar: "",
  notesOpen: true,
  presentMode: false,
  cockpitSheet: "bedrock-flywheel",
  cockpitStatus: "",
  cockpitQuery: "",
  deckCache: new Map(),
};

let navTicket = 0;

function escapeHtml(str) {
  return String(str ?? "").replace(/[&<>"']/g, (s) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
  }[s]));
}

function highlight(text, query) {
  const safe = escapeHtml(text);
  const q = (query || "").trim();
  if (!q) return safe;
  const escaped = q.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  return safe.replace(new RegExp(`(${escaped})`, "gi"), "<mark>$1</mark>");
}

function formatDateTime(iso) {
  if (!iso) return "—";
  return new Intl.DateTimeFormat("zh-TW", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "Asia/Taipei",
  }).format(new Date(iso));
}

function showLoginError(msg) {
  loginMessage.textContent = msg;
  loginMessage.hidden = false;
}

function clearLoginError() {
  loginMessage.hidden = true;
  loginMessage.textContent = "";
}

async function getBearer() {
  const { data: { session } } = await sb.auth.getSession();
  if (session?.access_token) {
    state.token = session.access_token;
    return session.access_token;
  }
  return state.token;
}

async function api(action, payload = {}, explicitToken = null) {
  const token = explicitToken ?? (await getBearer());
  const res = await fetch(API_URL, {
    method: "POST",
    cache: "no-store",
    credentials: "omit",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({ ...payload, action }),
  });
  if (!res.ok) {
    let errCode = `HTTP ${res.status}`;
    try { const j = await res.json(); if (j?.error) errCode = j.error; } catch {}
    const err = new Error(errCode);
    err.status = res.status;
    throw err;
  }
  return res.json();
}

async function completeLogin(token) {
  const data = await api("bootstrap", {}, token);
  state.token = token;
  state.member = data.member;
  state.decks = data.decks || [];
  state.noteCount = data.note_count || 0;
  state.deckCache.clear();

  const isAdmin = state.member?.role === "admin";
  adminLink.hidden = !isAdmin;
  membersNav.hidden = !isAdmin;
  validityEl.textContent = `Google 帳號：${state.member.label}（${state.member.email} · ${isAdmin ? "🔑 管理者" : "👤 使用者"}）`;

  gate.hidden = true;
  appEl.hidden = false;
  clearLoginError();

  if (location.hash.includes("access_token=")) {
    history.replaceState(null, "", location.pathname + "#home");
  }
  await render();
}

async function logout(message = "") {
  await sb.auth.signOut().catch(() => {});
  state.token = "";
  state.member = null;
  state.decks = [];
  state.deckCache.clear();
  document.body.classList.remove("present-mode");
  appEl.hidden = true;
  gate.hidden = false;
  if (message) showLoginError(message);
  initGoogleIdentityButton();
}

async function generateNoncePair() {
  const bytes = new Uint8Array(32);
  crypto.getRandomValues(bytes);
  const rawNonce = btoa(String.fromCharCode(...bytes))
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/, "");
  const encoded = new TextEncoder().encode(rawNonce);
  const hashBuffer = await crypto.subtle.digest("SHA-256", encoded);
  const hashedNonce = Array.from(new Uint8Array(hashBuffer))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
  return { rawNonce, hashedNonce };
}

async function handleGoogleCredentialResponse(response) {
  clearLoginError();
  if (!response?.credential) {
    showLoginError("未取得 Google 登入憑證，請再試一次。");
    return;
  }
  try {
    const { data, error } = await sb.auth.signInWithIdToken({
      provider: "google",
      token: response.credential,
      nonce: currentRawNonce,
    });
    if (error) {
      showLoginError(`Google 登入驗證失敗：${error.message}`);
      initGoogleIdentityButton();
      return;
    }
    if (data?.session?.access_token) {
      await completeLogin(data.session.access_token);
    }
  } catch (err) {
    showLoginError(err.status === 403 ? "您的帳號已被管理者停用存取權限。" : `登入失敗：${err.message}`);
    initGoogleIdentityButton();
  }
}

async function initGoogleIdentityButton(attempt = 0) {
  if (!googleContainer) return;
  if (!window.google?.accounts?.id) {
    if (attempt < 30) {
      setTimeout(() => initGoogleIdentityButton(attempt + 1), 200);
    } else if (googleBtn) {
      googleBtn.hidden = false;
    }
    return;
  }
  if (googleBtn) googleBtn.hidden = true;
  const { rawNonce, hashedNonce } = await generateNoncePair();
  currentRawNonce = rawNonce;

  window.google.accounts.id.initialize({
    client_id: GOOGLE_CLIENT_ID,
    callback: handleGoogleCredentialResponse,
    nonce: hashedNonce,
    use_fedcm_for_prompt: true,
  });

  googleContainer.innerHTML = "";
  window.google.accounts.id.renderButton(googleContainer, {
    theme: "outline",
    size: "large",
    type: "standard",
    shape: "rectangular",
    text: "signin_with",
    width: 340,
    locale: "zh_TW",
  });
}

googleBtn.addEventListener("click", () => {
  clearLoginError();
  initGoogleIdentityButton(0);
});

logoutBtn.addEventListener("click", () => logout());

// ================= SEARCH ENGINE =================
function searchKnowledge(query, pillarFilter) {
  const q = (query || "").trim().toLowerCase();
  const hits = [];
  for (const deck of state.decks) {
    if (pillarFilter && deck.pillar !== pillarFilter) continue;
    if (!q) continue;
    const deckText = [deck.title, deck.subtitle, deck.summary, ...(deck.tags || [])].join(" ").toLowerCase();
    deck.slides.forEach((s, idx) => {
      const hay = `${s.stage} ${s.title} ${s.text}`.toLowerCase();
      if (hay.includes(q) || (idx === 0 && deckText.includes(q))) {
        const pos = s.text.toLowerCase().indexOf(q);
        const snippet = pos >= 0
          ? (pos > 35 ? "…" : "") + s.text.slice(Math.max(0, pos - 35), pos + 95) + "…"
          : s.text.slice(0, 120) + "…";
        hits.push({
          deckId: deck.id,
          pillar: deck.pillar_name,
          deckTitle: deck.title,
          slideIndex: idx + 1,
          stage: s.stage,
          slideTitle: s.title,
          snippet,
        });
      }
    });
  }
  return hits;
}

// ================= VIEWS =================
function renderHome() {
  const totalSlides = state.decks.reduce((acc, d) => acc + d.slides.length, 0);
  const totalSvgs = state.decks.reduce((acc, d) => acc + (d.svg_count || 0), 0);
  const filteredDecks = state.pillar ? state.decks.filter((d) => d.pillar === state.pillar) : state.decks;
  const hits = searchKnowledge(state.query, state.pillar);

  screen.innerHTML = `
    <section class="hero-banner">
      <p class="hero-eyebrow">ACMEPOINT CORPORATE GOVERNANCE &amp; OPERATIONS HUB · FY2027</p>
      <h1>進能服・公司層級知識庫（2.0–2.2 治理 × 經營 × OGSM）</h1>
      <p>依麥肯錫金字塔原理完整萃取 Notion《2.0 公司層級》、《2.1 董事會》、《2.2 事業經營》與《FY2027 公司級 OGSM》，提供 10 分鐘高階簡報、客製 SVG 視覺圖表、跨頁關鍵字全文檢索與 Supabase 團隊決策備忘。</p>
      <div class="hero-stats">
        <div class="hero-stat"><strong>${state.decks.length} 份</strong><span>麥肯錫 10 分鐘完整簡報</span></div>
        <div class="hero-stat"><strong>${totalSlides} 頁</strong><span>金字塔結構化簡報投影片</span></div>
        <div class="hero-stat"><strong>${totalSvgs} 張</strong><span>客製繪製治理與營運 SVG 圖表</span></div>
        <div class="hero-stat"><strong>${state.noteCount} 則</strong><span>Supabase 團隊決策備忘</span></div>
      </div>
    </section>

    <section class="search-panel">
      <div class="search-bar-row">
        <input id="global-search" class="search-input" type="search" placeholder="🔍 搜尋關鍵字（例如：書同文、三區整合、大自然電業、OGSM、第 5 屆、AI 治理、Acme X、TurningX、90 天、ESG…）" value="${escapeHtml(state.query)}" />
        <select id="pillar-filter" class="select-input">
          <option value="">全部公司層級模組（2.0–2.2 ＋ OGSM）</option>
          ${state.decks.map((d) => `<option value="${d.pillar}" ${state.pillar === d.pillar ? "selected" : ""}>${escapeHtml(d.pillar_name)}</option>`).join("")}
        </select>
        <button id="clear-search-btn" type="button" class="btn">重設</button>
      </div>
      <div class="hot-keywords">
        <span>熱門檢索：</span>
        ${HOT_KEYWORDS.map((kw) => `<button type="button" class="chip ${state.query === kw ? "active" : ""}" data-kw="${escapeHtml(kw)}">${escapeHtml(kw)}</button>`).join("")}
      </div>
      ${state.query.trim() ? `
        <div class="search-hits">
          <div style="font-size:12.5px;font-weight:700;color:#0F766E;">找到 ${hits.length} 筆符合「${escapeHtml(state.query)}」的簡報內容：</div>
          ${hits.length === 0 ? `<div class="empty-box" style="padding:18px;">查無符合關鍵字的內容，請嘗試其他詞彙。</div>` : hits.map((h) => `
            <div class="hit-card">
              <div>
                <div style="font-size:11px;font-weight:800;color:#0D9488;margin-bottom:2px;">${escapeHtml(h.pillar)} · 第 ${h.slideIndex} 頁（${escapeHtml(h.stage)}）</div>
                <h4>${highlight(h.slideTitle, state.query)}</h4>
                <p>${highlight(h.snippet, state.query)}</p>
              </div>
              <a class="btn primary sm" href="#deck/${h.deckId}/${h.slideIndex}">直達此頁 →</a>
            </div>
          `).join("")}
        </div>
      ` : ""}
    </section>

    <section class="deck-grid">
      ${filteredDecks.map((d) => `
        <article class="deck-card">
          <div>
            <div class="deck-badges">
              <span class="badge">${escapeHtml(d.pillar_name)}</span>
              <span class="badge teal">10 分鐘簡報 · ${d.slides.length} 頁</span>
              <span class="badge amber">${d.svg_count || 0} 張 SVG</span>
            </div>
            <h3>${escapeHtml(d.title)}</h3>
            <p class="subtitle">${escapeHtml(d.subtitle)}</p>
            <p class="summary">${escapeHtml(d.summary)}</p>
            <div class="tag-list">${(d.tags || []).map((t) => `<span class="tag">#${escapeHtml(t)}</span>`).join("")}</div>
          </div>
          <div>
            <div class="deck-meta">
              <span>受眾：${escapeHtml((d.audience || []).join(" / "))}</span>
              <span>更新：${escapeHtml(d.date)}</span>
            </div>
            <a class="btn primary full" href="#deck/${d.id}/1">開啟麥肯錫 10 分鐘簡報 →</a>
          </div>
        </article>
      `).join("")}
    </section>
  `;

  const searchInput = document.getElementById("global-search");
  searchInput.addEventListener("input", (e) => {
    state.query = e.target.value;
    renderHome();
    const el = document.getElementById("global-search");
    if (el) { el.focus(); el.setSelectionRange(el.value.length, el.value.length); }
  });
  document.getElementById("pillar-filter").addEventListener("change", (e) => {
    state.pillar = e.target.value;
    renderHome();
  });
  document.getElementById("clear-search-btn").addEventListener("click", () => {
    state.query = "";
    state.pillar = "";
    renderHome();
  });
  screen.querySelectorAll(".chip[data-kw]").forEach((btn) => {
    btn.addEventListener("click", () => {
      state.query = btn.dataset.kw;
      renderHome();
    });
  });
}

async function loadDeck(deckId) {
  if (state.deckCache.has(deckId)) return state.deckCache.get(deckId);
  const res = await api("deck", { id: deckId });
  state.deckCache.set(deckId, res);
  return res;
}

function renderDeck(deck, notes, slideNum) {
  const total = deck.slides.length;
  const idx = Math.max(1, Math.min(total, slideNum));
  const slide = deck.slides[idx - 1];
  const slideNotes = notes.filter((n) => Number(n.slide_index) === idx);
  const isAdmin = state.member?.role === "admin";
  const myEmail = (state.member?.email || "").toLowerCase();

  screen.innerHTML = `
    <div class="deck-header">
      <div>
        <div style="font-size:12px;font-weight:800;color:#0D9488;">${escapeHtml(deck.pillar_name)} · 麥肯錫 10 分鐘完整簡報</div>
        <h1>${escapeHtml(deck.title)}</h1>
      </div>
      <div class="deck-controls">
        <a class="btn sm" href="#home">← 返回知識庫</a>
        <button id="toggle-notes-btn" type="button" class="btn sm">${state.notesOpen ? "隱藏講稿 (N)" : "顯示講稿 (N)"}</button>
        <button id="present-btn" type="button" class="btn teal sm">全螢幕簡報 (F)</button>
        <button id="print-btn" type="button" class="btn sm">列印 / PDF</button>
      </div>
    </div>

    <div class="deck-layout">
      <article class="slide-stage">
        <div class="slide-top-meta">
          <span>${escapeHtml(slide.stage)}</span>
          <span>第 ${idx} / ${total} 頁 · 建議講述 ${slide.seconds || 110} 秒</span>
        </div>
        <h2 class="slide-action-title">${escapeHtml(slide.title)}</h2>
        <p class="slide-lead">${escapeHtml(slide.lead)}</p>

        ${slide.metrics?.length ? `
          <div class="metrics-row">
            ${slide.metrics.map((m) => `
              <div class="metric-box ${escapeHtml(m.tone || "")}">
                <strong>${escapeHtml(m.value)}</strong>
                <span>${escapeHtml(m.label)}</span>
              </div>
            `).join("")}
          </div>
        ` : ""}

        ${slide.figure?.svg ? `
          <figure class="svg-figure">
            <div class="svg-wrap">${slide.figure.svg}</div>
            <figcaption class="svg-caption">${escapeHtml(slide.figure.caption)}</figcaption>
          </figure>
        ` : ""}

        ${slide.points?.length ? `
          <div class="points-grid">
            ${slide.points.map(([k, v]) => `
              <div class="point-card">
                <strong>${escapeHtml(k)}</strong>
                <p>${escapeHtml(v)}</p>
              </div>
            `).join("")}
          </div>
        ` : ""}

        ${slide.callout ? `
          <div class="callout-box">
            <small>${escapeHtml(slide.callout.label)}</small>
            <strong>${escapeHtml(slide.callout.title)}</strong>
            <p>${escapeHtml(slide.callout.body)}</p>
          </div>
        ` : ""}

        <div id="speaker-notes" class="speaker-notes" ${state.notesOpen ? "" : "hidden"}>
          <strong>🎙️ 10 分鐘口頭簡報講稿備忘：</strong>${escapeHtml(slide.notes)}
        </div>

        <div class="slide-nav-bar">
          <a class="btn sm ${idx <= 1 ? "disabled" : ""}" href="${idx > 1 ? `#deck/${deck.id}/${idx - 1}` : `#deck/${deck.id}/1`}">← 上一頁</a>
          <div class="slide-dots">
            ${deck.slides.map((s, i) => `<a class="slide-dot ${i + 1 === idx ? "active" : ""}" href="#deck/${deck.id}/${i + 1}">${i + 1}</a>`).join("")}
          </div>
          <a class="btn primary sm" href="${idx < total ? `#deck/${deck.id}/${idx + 1}` : "#home"}">${idx < total ? "下一頁 →" : "完成返回總覽 ✓"}</a>
        </div>
      </article>

      <aside class="side-panel">
        <h3>📝 本頁團隊備忘（Supabase 同步）</h3>
        <form id="note-form" class="note-form">
          <select id="note-category" class="select-input" style="padding:8px 11px;font-size:13px;">
            <option value="decision">決策記錄</option>
            <option value="action">行動項（Next Action）</option>
            <option value="feedback">團隊回饋</option>
            <option value="question">待討論問題</option>
          </select>
          <textarea id="note-body" class="note-textarea" rows="3" placeholder="以 ${escapeHtml(state.member?.label || "目前帳號")} 身分記錄決策、行動項或建議…" required></textarea>
          <button type="submit" class="btn teal sm full">儲存備忘至 Supabase</button>
        </form>

        <div class="note-list">
          ${slideNotes.length === 0 ? `<p style="font-size:12.5px;color:#64748B;margin:4px 0;">本頁尚無團隊備忘，歡迎成為第一位記錄者。</p>` : slideNotes.map((n) => {
            const canDelete = isAdmin || (n.author_email || "").toLowerCase() === myEmail;
            return `
              <div class="note-item">
                <div class="note-item-head">
                  <span class="badge teal">${escapeHtml(NOTE_LABELS[n.category] || n.category)}</span>
                  ${canDelete ? `<button type="button" class="btn sm" data-del-note="${n.id}" style="padding:2px 7px;font-size:11px;">刪除</button>` : ""}
                </div>
                <div>${escapeHtml(n.body)}</div>
                <div class="note-meta">${escapeHtml(n.author_label)} · ${formatDateTime(n.created_at)}</div>
              </div>
            `;
          }).join("")}
        </div>

        ${deck.sources?.length ? `
          <div style="border-top:1px solid #E2E8F0;padding-top:12px;font-size:12px;color:#475569;">
            <strong>原始來源（Notion）：</strong>
            <ul style="margin:6px 0 0;padding-left:18px;">
              ${deck.sources.map((s) => `<li><a href="${escapeHtml(s.url)}" target="_blank" rel="noopener">${escapeHtml(s.label)} ↗</a></li>`).join("")}
            </ul>
          </div>
        ` : ""}
      </aside>
    </div>
  `;

  document.getElementById("toggle-notes-btn").addEventListener("click", () => {
    state.notesOpen = !state.notesOpen;
    document.getElementById("speaker-notes").hidden = !state.notesOpen;
    document.getElementById("toggle-notes-btn").textContent = state.notesOpen ? "隱藏講稿 (N)" : "顯示講稿 (N)";
  });
  document.getElementById("present-btn").addEventListener("click", () => {
    state.presentMode = !state.presentMode;
    document.body.classList.toggle("present-mode", state.presentMode);
  });
  document.getElementById("print-btn").addEventListener("click", () => window.print());

  document.getElementById("note-form").addEventListener("submit", async (e) => {
    e.preventDefault();
    const category = document.getElementById("note-category").value;
    const body = document.getElementById("note-body").value.trim();
    if (!body) return;
    const { note } = await api("add_note", { deck_id: deck.id, slide_index: idx, category, body });
    notes.unshift(note);
    state.noteCount += 1;
    renderDeck(deck, notes, idx);
  });

  screen.querySelectorAll("[data-del-note]").forEach((btn) => {
    btn.addEventListener("click", async () => {
      const id = btn.dataset.delNote;
      await api("delete_note", { id });
      const pos = notes.findIndex((x) => x.id === id);
      if (pos >= 0) notes.splice(pos, 1);
      state.noteCount = Math.max(0, state.noteCount - 1);
      renderDeck(deck, notes, idx);
    });
  });
}

async function renderAllNotes(ticket) {
  screen.innerHTML = `<div class="empty-box">正在載入 Supabase 團隊決策備忘…</div>`;
  const { notes } = await api("notes");
  if (ticket !== navTicket) return;
  const deckMap = new Map(state.decks.map((d) => [d.id, d]));

  screen.innerHTML = `
    <div class="deck-header">
      <div>
        <div style="font-size:12px;font-weight:800;color:#0D9488;">SUPABASE COLLABORATIVE LOGS</div>
        <h1>公司層級・團隊決策與行動備忘彙整（${notes.length} 則）</h1>
      </div>
      <a class="btn sm" href="#home">← 返回知識庫</a>
    </div>
    ${notes.length === 0
      ? `<div class="empty-box">目前尚無團隊備忘。請進入任一簡報右側面板新增決策記錄或行動項。</div>`
      : `<div class="search-hits">
          ${notes.map((n) => {
            const d = deckMap.get(n.deck_id);
            return `
              <div class="hit-card">
                <div>
                  <div style="display:flex;gap:8px;align-items:center;margin-bottom:4px;">
                    <span class="badge teal">${escapeHtml(NOTE_LABELS[n.category] || n.category)}</span>
                    <span style="font-size:12px;font-weight:700;color:#1E3A5F;">${escapeHtml(d ? d.pillar_name : n.deck_id)} · 第 ${n.slide_index} 頁</span>
                  </div>
                  <p style="color:#0F172A;font-size:13.5px;margin-bottom:4px;">${escapeHtml(n.body)}</p>
                  <div class="note-meta">${escapeHtml(n.author_label)} · ${formatDateTime(n.created_at)}</div>
                </div>
                <a class="btn primary sm" href="#deck/${n.deck_id}/${n.slide_index}">前往該頁 →</a>
              </div>
            `;
          }).join("")}
        </div>`}
  `;
}

async function renderMembers(ticket) {
  if (state.member?.role !== "admin") {
    screen.innerHTML = `<div class="empty-box">此頁面僅限管理者檢視。</div>`;
    return;
  }
  screen.innerHTML = `<div class="empty-box">正在載入已登入 Google 成員清單…</div>`;
  const { members } = await api("list_members");
  if (ticket !== navTicket) return;

  screen.innerHTML = `
    <div class="deck-header">
      <div>
        <div style="font-size:12px;font-weight:800;color:#0D9488;">ADMIN ACCESS CONTROL · SUPABASE PORTAL_MEMBERS</div>
        <h1>成員權限管理（共 ${members.length} 位）</h1>
      </div>
      <div class="deck-controls">
        <a class="btn sm" href="#home">← 返回知識庫</a>
        <a class="btn teal sm" href="https://davidyeh51.github.io/account-admin/" target="_blank" rel="noopener">開啟帳號管理總平台 ↗</a>
      </div>
    </div>
    <div class="indicator-card">
      <p style="margin:0;font-size:13px;color:#475569;">所有透過 Google 帳號登入本知識庫的成員皆會自動記錄於此（預設身分為「使用者」）。您可隨時點擊「停用權限」立即撤銷任何非管理者帳號的存取權限。</p>
      <div class="data-table-wrap">
        <table class="data-table">
          <thead>
            <tr>
              <th>顯示名稱</th>
              <th>Google Email</th>
              <th>角色</th>
              <th>狀態</th>
              <th>最近使用時間</th>
              <th>操作</th>
            </tr>
          </thead>
          <tbody>
            ${members.map((m) => `
              <tr>
                <td><strong>${escapeHtml(m.display_name || "—")}</strong></td>
                <td>${escapeHtml(m.email)}</td>
                <td><span class="badge ${m.role === "admin" ? "amber" : "teal"}">${m.role === "admin" ? "🔑 管理者" : "👤 使用者"}</span></td>
                <td>${m.active ? `<span style="color:#0F766E;font-weight:700;">● 啟用中</span>` : `<span style="color:#DC2626;font-weight:700;">✕ 已停用</span>`}</td>
                <td>${formatDateTime(m.last_used_at)}</td>
                <td>
                  ${m.role === "admin"
                    ? `<span style="font-size:12px;color:#94A3B8;">管理者不可停用</span>`
                    : `<button type="button" class="btn sm" data-toggle-member="${m.id}" data-next-active="${m.active ? "false" : "true"}">${m.active ? "停用權限" : "恢復啟用"}</button>`}
                </td>
              </tr>
            `).join("")}
          </tbody>
        </table>
      </div>
    </div>
  `;

  screen.querySelectorAll("[data-toggle-member]").forEach((btn) => {
    btn.addEventListener("click", async () => {
      const id = btn.dataset.toggleMember;
      const active = btn.dataset.nextActive === "true";
      btn.disabled = true;
      await api("toggle_member", { id, active });
      await renderMembers(ticket);
    });
  });
}

function exportCockpitCsv(rows, sheetName) {
  const headers = ["戰情分頁", "構面／分類", "指標名稱", "115Q2 基準／現況", "FY2027 目標／紅線", "數據來源", "負責窗口 (DRI)", "燈號"];
  const statusMap = { red: "🔴 警戒", yellow: "🟡 追蹤中", green: "🟢 正常" };
  const sheetMap = { "bedrock-flywheel": "1. 磐石×飛輪", "dupont-finance": "2. 杜邦財務先導", "fy2027-ogsm": "3. FY2027 OGSM" };
  const esc = (v) => `"${String(v ?? "").replace(/"/g, '""')}"`;
  const lines = [headers.map(esc).join(",")];
  for (const r of rows) {
    lines.push([sheetMap[r.sheet] || r.sheet, r.group, r.name, r.baseline, r.target, r.source, r.dri, statusMap[r.status] || r.status].map(esc).join(","));
  }
  const blob = new Blob(["\uFEFF" + lines.join("\r\n")], { type: "text/csv;charset=utf-8;" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = `進能服_2.2.4戰情平台_${sheetName}_${new Date().toISOString().slice(0, 10)}.csv`;
  a.click();
  URL.revokeObjectURL(a.href);
}

function renderCockpit() {
  const redCnt = COCKPIT_ROWS.filter((r) => r.status === "red").length;
  const yellowCnt = COCKPIT_ROWS.filter((r) => r.status === "yellow").length;
  const greenCnt = COCKPIT_ROWS.filter((r) => r.status === "green").length;
  const q = state.cockpitQuery.trim().toLowerCase();

  const filtered = COCKPIT_ROWS.filter((r) => {
    if (state.cockpitSheet !== "all" && r.sheet !== state.cockpitSheet) return false;
    if (state.cockpitStatus && r.status !== state.cockpitStatus) return false;
    if (q) {
      const hay = `${r.group} ${r.name} ${r.baseline} ${r.target} ${r.source} ${r.dri}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });

  const statusBadge = (st) => {
    if (st === "red") return `<span class="badge" style="background:#FEE2E2;color:#B91C1C;border:1px solid #FECACA;">🔴 警戒</span>`;
    if (st === "green") return `<span class="badge teal">🟢 正常</span>`;
    return `<span class="badge amber">🟡 追蹤中</span>`;
  };

  const curSheetObj = COCKPIT_SHEETS.find((s) => s.id === state.cockpitSheet) || COCKPIT_SHEETS[0];

  screen.innerHTML = `
    <div class="deck-header">
      <div>
        <div style="font-size:12px;font-weight:800;color:#0D9488;">2.2.4 EXECUTIVE COCKPIT SHEETS · SYNCED WITH NOTION</div>
        <h1>進能服・2.2.4 經營戰情平台（磐石飛輪 × 杜邦先導 × OGSM）</h1>
      </div>
      <div class="deck-controls">
        <a class="btn sm" href="#deck/2-2-business-operations/5">查看簡報說明 →</a>
        <a class="btn sm" href="https://app.notion.com/p/29a36f9d70d24c5481361922470dfb84" target="_blank" rel="noopener">Notion 總表 ↗</a>
        <button id="export-csv-btn" type="button" class="btn teal sm">匯出目前 Sheet (CSV)</button>
      </div>
    </div>

    <div class="metrics-row" style="margin-bottom:16px;">
      <div class="metric-box navy"><strong>${COCKPIT_ROWS.length} 項</strong><span>戰情總追蹤指標（3 大 Sheet）</span></div>
      <div class="metric-box amber"><strong>🔴 ${redCnt} 項</strong><span>財務／現金紅燈警戒（立即介入）</span></div>
      <div class="metric-box"><strong>🟡 ${yellowCnt} 項</strong><span>月會滾動追蹤項目</span></div>
      <div class="metric-box teal"><strong>🟢 ${greenCnt} 項</strong><span>正常達標推進</span></div>
    </div>

    <section class="search-panel" style="margin-bottom:18px;">
      <div style="display:flex;flex-wrap:wrap;gap:8px;margin-bottom:12px;">
        ${COCKPIT_SHEETS.map((s) => `
          <button type="button" class="btn sm ${state.cockpitSheet === s.id ? "primary" : ""}" data-sheet="${s.id}">${escapeHtml(s.label)}</button>
        `).join("")}
      </div>
      <div class="search-bar-row">
        <input id="cockpit-search" class="search-input" type="search" placeholder="🔍 篩選戰情指標（例如：杜邦、永堯、現金、CSP、AI、大自然、90 天、Silvia…）" value="${escapeHtml(state.cockpitQuery)}" />
        <select id="cockpit-status" class="select-input">
          <option value="">全部燈號（${COCKPIT_ROWS.length}）</option>
          <option value="red" ${state.cockpitStatus === "red" ? "selected" : ""}>🔴 僅看警戒（${redCnt}）</option>
          <option value="yellow" ${state.cockpitStatus === "yellow" ? "selected" : ""}>🟡 僅看追蹤中（${yellowCnt}）</option>
          <option value="green" ${state.cockpitStatus === "green" ? "selected" : ""}>🟢 僅看正常（${greenCnt}）</option>
        </select>
        <button id="cockpit-reset" type="button" class="btn">重設</button>
      </div>
    </section>

    ${state.cockpitSheet === "dupont-finance" || state.cockpitSheet === "all" ? `
      <figure class="svg-figure" style="margin-bottom:18px;background:#FFFFFF;padding:14px;border-radius:14px;border:1px solid #E2E8F0;">
        <div class="svg-wrap">${COCKPIT_DUPONT_SVG}</div>
        <figcaption class="svg-caption">杜邦方程式展開：將 ROE（淨利率 × 總資產週轉率 × 權益乘數）轉化為可提前 1–3 個月預警的 9 大經營先導數據</figcaption>
      </figure>
    ` : ""}

    ${state.cockpitSheet === "fy2027-ogsm" ? `
      <div class="callout-box" style="margin-bottom:18px;">
        <small>FY2027 OBJECTIVE ＆ RESOURCE RED LINE</small>
        <strong>O：磐石做穩（22 億）、飛輪驗證付費（B2B 光伏 AM 首約）、組織書同文車同軌</strong>
        <p>資源紀律紅線：在簽下首份外部 B2B 付費資產管理合約前，不分散核心人力進行大規模平台（Acme X）開發；每月經營月會依紅／黃／綠燈提出 3W 矯正行動。</p>
      </div>
    ` : ""}

    <div class="indicator-card">
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;">
        <strong style="color:#0B1F3A;font-size:14px;">${escapeHtml(curSheetObj.label)}（顯示 ${filtered.length} 筆）</strong>
        <span style="font-size:12px;color:#64748B;">基準財報：115Q2（5-19 董事會）｜目標年度：FY2027</span>
      </div>
      <div class="data-table-wrap">
        <table class="data-table">
          <thead>
            <tr>
              <th style="width:130px;">構面／分類</th>
              <th style="width:210px;">經營指標名稱</th>
              <th>115Q2 基準／現況</th>
              <th>FY2027 目標／警戒紅線</th>
              <th style="width:120px;">數據來源</th>
              <th style="width:120px;">負責窗口 (DRI)</th>
              <th style="width:92px;">燈號</th>
            </tr>
          </thead>
          <tbody>
            ${filtered.length === 0 ? `<tr><td colspan="7" style="text-align:center;color:#64748B;padding:24px;">查無符合條件的戰情指標。</td></tr>` : filtered.map((r) => `
              <tr>
                <td><span class="badge">${escapeHtml(r.group)}</span></td>
                <td><strong>${highlight(r.name, state.cockpitQuery)}</strong></td>
                <td>${highlight(r.baseline, state.cockpitQuery)}</td>
                <td>${highlight(r.target, state.cockpitQuery)}</td>
                <td>${escapeHtml(r.source)}</td>
                <td>${escapeHtml(r.dri)}</td>
                <td>${statusBadge(r.status)}</td>
              </tr>
            `).join("")}
          </tbody>
        </table>
      </div>
    </div>
  `;

  screen.querySelectorAll("[data-sheet]").forEach((btn) => {
    btn.addEventListener("click", () => {
      state.cockpitSheet = btn.dataset.sheet;
      renderCockpit();
    });
  });
  document.getElementById("cockpit-search").addEventListener("input", (e) => {
    state.cockpitQuery = e.target.value;
    renderCockpit();
    const el = document.getElementById("cockpit-search");
    if (el) { el.focus(); el.setSelectionRange(el.value.length, el.value.length); }
  });
  document.getElementById("cockpit-status").addEventListener("change", (e) => {
    state.cockpitStatus = e.target.value;
    renderCockpit();
  });
  document.getElementById("cockpit-reset").addEventListener("click", () => {
    state.cockpitQuery = "";
    state.cockpitStatus = "";
    renderCockpit();
  });
  document.getElementById("export-csv-btn").addEventListener("click", () => {
    exportCockpitCsv(filtered, curSheetObj.id);
  });
}

// ================= ROUTER =================
async function render() {
  if (!state.token) return;
  const ticket = ++navTicket;
  const hash = location.hash.slice(1) || "home";

  for (const a of nav.querySelectorAll("a[data-route]")) {
    const r = a.dataset.route;
    const isActive = (r === "home" && (hash === "home" || hash === ""))
      || (r === "cockpit" && hash === "cockpit")
      || (r === "notes" && hash === "notes")
      || (r === "members" && hash === "members")
      || (r === "OGSM" && hash.startsWith("deck/2-3-fy2027-ogsm"))
      || (r !== "OGSM" && r !== "cockpit" && hash.startsWith(`deck/${r.replace(".", "-")}`));
    if (isActive) a.setAttribute("aria-current", "page");
    else a.removeAttribute("aria-current");
  }

  try {
    if (hash === "cockpit") {
      renderCockpit();
    } else if (hash === "notes") {
      await renderAllNotes(ticket);
    } else if (hash === "members") {
      await renderMembers(ticket);
    } else if (hash.startsWith("deck/")) {
      const m = hash.match(/^deck\/([a-z0-9-]+)(?:\/(\d+))?$/);
      if (m) {
        screen.innerHTML = `<div class="empty-box">正在從 Supabase 載入麥肯錫 10 分鐘簡報與 SVG 圖表…</div>`;
        const { deck, notes } = await loadDeck(m[1]);
        if (ticket !== navTicket) return;
        renderDeck(deck, notes, Number(m[2]) || 1);
      } else {
        renderHome();
      }
    } else {
      renderHome();
    }
  } catch (err) {
    if (ticket !== navTicket) return;
    if (err.status === 401) {
      await logout("Google 登入憑證已過期，請重新登入。");
    } else if (err.status === 403) {
      await logout("您的帳號已被管理者停用存取權限，請聯繫系統管理者。");
    } else {
      screen.innerHTML = `<div class="empty-box">載入發生錯誤（${escapeHtml(err.message)}），請重新整理或稍後再試。</div>`;
    }
  }
}

window.addEventListener("hashchange", render);

document.addEventListener("keydown", (e) => {
  if (!state.token || e.altKey || e.ctrlKey || e.metaKey) return;
  if (e.key === "Escape" && state.presentMode) {
    state.presentMode = false;
    document.body.classList.remove("present-mode");
    return;
  }
  if (e.target.closest("input, select, textarea, button, a")) return;
  const m = location.hash.match(/^#deck\/([a-z0-9-]+)\/(\d+)$/);
  if (!m) return;
  const deckObj = state.deckCache.get(m[1])?.deck;
  if (!deckObj) return;
  const cur = Number(m[2]);
  if (e.key === "ArrowRight" && cur < deckObj.slides.length) location.hash = `#deck/${deckObj.id}/${cur + 1}`;
  else if (e.key === "ArrowLeft" && cur > 1) location.hash = `#deck/${deckObj.id}/${cur - 1}`;
  else if (e.key.toLowerCase() === "n") {
    state.notesOpen = !state.notesOpen;
    const el = document.getElementById("speaker-notes");
    if (el) el.hidden = !state.notesOpen;
  } else if (e.key.toLowerCase() === "f") {
    state.presentMode = !state.presentMode;
    document.body.classList.toggle("present-mode", state.presentMode);
  }
});

// Listen for Supabase Auth state changes (including cross-tab / SSO login)
sb.auth.onAuthStateChange(async (event, session) => {
  if (session?.access_token && !state.token) {
    try {
      await completeLogin(session.access_token);
    } catch (err) {
      await logout(err.status === 403 ? "您的帳號已被管理者停用存取權限。" : "驗證失敗，請重新以 Google 帳號登入。");
    }
  }
});

// Initial session check
(async () => {
  const { data: { session } } = await sb.auth.getSession();
  if (session?.access_token && !state.token) {
    try {
      await completeLogin(session.access_token);
      return;
    } catch (err) {
      await logout(err.status === 403 ? "您的帳號已被管理者停用存取權限。" : "登入狀態已失效，請重新以 Google 帳號登入。");
      return;
    }
  }
  initGoogleIdentityButton();
})();
