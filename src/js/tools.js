/* CheckNetSolution - Interactive Tools Suite
   1. Consumer Court Fee Calculator (G.S.R. 892(E))
   2. Mumbai Suburban Jurisdiction Zone Checker + Header Generator
   3. e-Jagriti Filing Readiness Checklist (localStorage) + Revert Reply Builder
   4. India Pincode Finder (with fixed fallback & recent searches)
*/

import { copyText, showToast } from './app.js';

// =========================================================================
// 1. Consumer Court Fee Calculator (G.S.R. 892(E))
// =========================================================================
function calculateFee(amount) {
  const a = Number(amount);
  if (!Number.isFinite(a) || a < 0) return null;
  if (a <= 500000) return { level: 'District Commission', fee: 0, label: 'NIL (Free)', tier: 'district', free: true, range: 'Up to ₹5 Lakh' };
  if (a <= 1000000) return { level: 'District Commission', fee: 200, label: '₹200', tier: 'district', free: false, range: '₹5 Lakh – ₹10 Lakh' };
  if (a <= 2000000) return { level: 'District Commission', fee: 400, label: '₹400', tier: 'district', free: false, range: '₹10 Lakh – ₹20 Lakh' };
  if (a <= 5000000) return { level: 'District Commission', fee: 1000, label: '₹1,000', tier: 'district', free: false, range: '₹20 Lakh – ₹50 Lakh' };
  if (a <= 10000000) return { level: 'State Commission', fee: 2000, label: '₹2,000', tier: 'state', free: false, range: '₹50 Lakh – ₹1 Crore' };
  if (a <= 20000000) return { level: 'State Commission', fee: 2500, label: '₹2,500', tier: 'state', free: false, range: '₹1 Crore – ₹2 Crore' };
  if (a <= 40000000) return { level: 'National Commission', fee: 3000, label: '₹3,000', tier: 'national', free: false, range: '₹2 Crore – ₹4 Crore' };
  if (a <= 60000000) return { level: 'National Commission', fee: 4000, label: '₹4,000', tier: 'national', free: false, range: '₹4 Crore – ₹6 Crore' };
  if (a <= 80000000) return { level: 'National Commission', fee: 5000, label: '₹5,000', tier: 'national', free: false, range: '₹6 Crore – ₹8 Crore' };
  if (a <= 100000000) return { level: 'National Commission', fee: 6000, label: '₹6,000', tier: 'national', free: false, range: '₹8 Crore – ₹10 Crore' };
  return { level: 'National Commission', fee: 7500, label: '₹7,500', tier: 'national', free: false, range: 'Above ₹10 Crore' };
}

function initFeeCalculators() {
  document.querySelectorAll('[data-fee-calc]').forEach((root) => {
    const input = root.querySelector('.fee-input');
    const outLevel = root.querySelector('.fee-out-level');
    const outFee = root.querySelector('.fee-out-amount');
    const outRange = root.querySelector('.fee-out-range');
    const feeTile = root.querySelector('.fee-tile-amount');
    const note = root.querySelector('.fee-note');
    const segD = root.querySelector('[data-tier="district"]');
    const segS = root.querySelector('[data-tier="state"]');
    const segN = root.querySelector('[data-tier="national"]');

    const formatINR = (n) => new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(n);

    const update = () => {
      const clean = (input.value || '').replace(/[^0-9.]/g, '');
      const res = calculateFee(clean === '' ? 0 : clean);
      if (!res) return;

      outLevel.textContent = res.level;
      outFee.textContent = res.label;
      outRange.textContent = res.range;
      feeTile.classList.toggle('highlight-free', res.free);

      [segD, segS, segN].forEach((s) => s?.classList.remove('active', 'active-free'));
      const activeSeg = res.tier === 'district' ? segD : res.tier === 'state' ? segS : segN;
      if (activeSeg) activeSeg.classList.add(res.free ? 'active-free' : 'active');

      const amtNum = Number(clean || 0);
      note.textContent = res.free
        ? `At ${formatINR(amtNum)} consideration paid, your statutory court fee is completely waived (₹0) under G.S.R. 892(E). Remember to calculate fees on the consideration paid, not compensation claimed.`
        : `At ${formatINR(amtNum)} consideration paid, file online through e-Jagriti under the ${res.level} and pay ${res.label} digitally at checkout.`;
    };

    input.addEventListener('input', update);
    root.querySelectorAll('[data-preset]').forEach((chip) => {
      chip.addEventListener('click', () => {
        input.value = chip.getAttribute('data-preset');
        update();
      });
    });
    update();
  });
}

// =========================================================================
// 2. Mumbai Suburban Jurisdiction Checker
// =========================================================================
const MUMBAI_ZONES = [
  // Western Suburban -> Mumbai Suburban (Bandra East)
  ...['Bandra', 'Bandra East', 'Bandra West', 'Khar', 'Santacruz', 'Vile Parle', 'Juhu', 'Andheri', 'Andheri East', 'Andheri West', 'Versova', 'Jogeshwari', 'Goregaon', 'Malad', 'Kandivali', 'Borivali', 'Dahisar'].map((name) => ({
    name,
    zone: 'Western Suburban Zone',
    commission: 'Mumbai Suburban District Commission (Bandra East)',
    isSuburban: true,
    header: 'BEFORE THE DISTRICT CONSUMER DISPUTES REDRESSAL COMMISSION, MUMBAI SUBURBAN DISTRICT, BANDRA (EAST)'
  })),
  // Eastern Suburban -> Mumbai Suburban (Bandra East)
  ...['Kurla', 'Vidyavihar', 'Ghatkopar', 'Vikhroli', 'Kanjurmarg', 'Bhandup', 'Nahur', 'Mulund', 'Powai'].map((name) => ({
    name,
    zone: 'Eastern Suburban Zone',
    commission: 'Mumbai Suburban District Commission (Bandra East)',
    isSuburban: true,
    header: 'BEFORE THE DISTRICT CONSUMER DISPUTES REDRESSAL COMMISSION, MUMBAI SUBURBAN DISTRICT, BANDRA (EAST)'
  })),
  // South-East Suburban -> Mumbai Suburban (Bandra East)
  ...['Chembur', 'Govandi', 'Mankhurd', 'Trombay', 'Deonar', 'Tilak Nagar'].map((name) => ({
    name,
    zone: 'South-East Suburban Zone',
    commission: 'Mumbai Suburban District Commission (Bandra East)',
    isSuburban: true,
    header: 'BEFORE THE DISTRICT CONSUMER DISPUTES REDRESSAL COMMISSION, MUMBAI SUBURBAN DISTRICT, BANDRA (EAST)'
  })),
  // Mumbai City (South Mumbai)
  ...['Colaba', 'Fort', 'Churchgate', 'Marine Lines', 'CST', 'CSMT', 'Byculla', 'Dadar', 'Parel', 'Lower Parel', 'Worli', 'Mahim', 'Sion', 'Matunga', 'Malabar Hill', 'Tardeo', 'Grant Road', 'Girgaon'].map((name) => ({
    name,
    zone: 'South / Island City Zone',
    commission: 'Mumbai District Commission (South Mumbai / Fort–CST)',
    isSuburban: false,
    header: 'BEFORE THE DISTRICT CONSUMER DISPUTES REDRESSAL COMMISSION, MUMBAI (SOUTH MUMBAI)'
  }))
];

function initJurisdictionChecker() {
  const root = document.getElementById('jurisdiction-tool');
  if (!root) return;
  const input = document.getElementById('jur-input');
  const result = document.getElementById('jur-result');

  const render = (entry) => {
    if (!entry) {
      result.innerHTML = `<div class="callout callout-warn">No exact match in our Mumbai quick index. Note: Thane, Navi Mumbai, Vasai-Virar, and Kalyan fall under their respective separate District Commissions (e.g., Thane District Commission). You can verify by PIN code using our <a href="../pincode-finder/">India Pincode Finder</a>.</div>`;
      return;
    }
    const badgeClass = entry.isSuburban ? 'pill-emerald' : 'pill-amber';
    const badgeText = entry.isSuburban ? 'Mumbai Suburban (Bandra East)' : 'Mumbai City (Not Suburban)';
    result.innerHTML = `
      <div class="result-tile ${entry.isSuburban ? 'highlight-free' : ''}" style="margin-top:16px">
        <div style="display:flex;flex-wrap:wrap;justify-content:space-between;gap:10px;align-items:center;margin-bottom:10px">
          <strong style="font-size:1.15rem">${entry.name} (${entry.zone})</strong>
          <span class="pill ${badgeClass}">${badgeText}</span>
        </div>
        <p style="font-size:0.94rem;color:var(--text-muted);margin-bottom:10px">Recommended Commission on e-Jagriti: <strong style="color:var(--text)">${entry.commission}</strong></p>
        <div class="copy-box" id="jur-header-box">${entry.header}</div>
        <button type="button" class="btn btn-secondary btn-sm" id="copy-jur-header" style="margin-top:10px">Copy Exact Court Header</button>
      </div>`;
    document.getElementById('copy-jur-header')?.addEventListener('click', () => copyText(entry.header, 'Court header copied!'));
  };

  const search = () => {
    const q = input.value.trim().toLowerCase();
    if (!q) { result.innerHTML = ''; return; }
    const exact = MUMBAI_ZONES.find((z) => z.name.toLowerCase() === q);
    const partial = exact || MUMBAI_ZONES.find((z) => z.name.toLowerCase().includes(q));
    render(partial || null);
  };

  input.addEventListener('input', search);
  root.querySelectorAll('[data-locality]').forEach((chip) => {
    chip.addEventListener('click', () => {
      input.value = chip.getAttribute('data-locality');
      search();
    });
  });
}

// =========================================================================
// 3. Filing Readiness Checklist + Revert Reply Generator
// =========================================================================
const CHECKLIST_KEY = 'cns_filing_checklist_v1';

const REVERT_REPLIES = {
  format:
    'Respected Registry Officer,\n\nIn compliance with the scrutiny remark dated [DD/MM/YYYY], the consumer complaint and annexures have been reformatted in Times New Roman, font size 14, with proper binding margins and top stamp space on page 1. The updated PDFs have been re-uploaded under the respective portal heads. Kindly place the matter for scrutiny clearance.\n\nRegards,\n[Your Full Name]\nComplainant-in-Person',
  jurisdiction:
    'Respected Registry Officer,\n\nWith reference to the scrutiny remark regarding territorial/pecuniary jurisdiction, the Complainant respectfully clarifies that [Complainant resides / Opposite Party branch operates / Cause of action arose] within the Mumbai Suburban District limits (PIN: [400XXX]). The total consideration paid is ₹[Amount], which falls within the District Commission pecuniary limit under the Consumer Protection Act, 2019. Updated jurisdiction paragraphs have been highlighted in the Complaint and Proforma.\n\nRegards,\n[Your Full Name]\nComplainant-in-Person',
  legible:
    'Respected Registry Officer,\n\nAs directed in the scrutiny remark, all unclear/cropped invoices, payment receipts, and screenshot annexures have been re-scanned at higher clarity (within the 10MB portal file limit) and re-uploaded. The Master Index pagination matches the updated attachments exactly. Kindly review and clear for registration.\n\nRegards,\n[Your Full Name]\nComplainant-in-Person',
  affidavit:
    'Respected Registry Officer,\n\nIn compliance with the scrutiny objection, the Verification clause has been completed and the Supporting Affidavit has been duly printed, signed by the Complainant, and attested/stamped by a registered Notary Public. The freshly scanned copy has been uploaded under the Complaint & Notarised Affidavit section.\n\nRegards,\n[Your Full Name]\nComplainant-in-Person'
};

function initChecklistTool() {
  const root = document.getElementById('checklist-tool');
  if (!root) return;
  const boxes = [...root.querySelectorAll('input[type="checkbox"][data-check-id]')];
  const pctEl = document.getElementById('chk-pct');
  const countEl = document.getElementById('chk-count');
  const fillEl = document.getElementById('chk-fill');
  const resetBtn = document.getElementById('chk-reset');

  let state = {};
  try { state = JSON.parse(localStorage.getItem(CHECKLIST_KEY) || '{}'); } catch {}

  const update = () => {
    let done = 0;
    boxes.forEach((b) => {
      const checked = Boolean(state[b.dataset.checkId]);
      b.checked = checked;
      b.closest('.check-item')?.classList.toggle('checked', checked);
      if (checked) done++;
    });
    const pct = Math.round((done / boxes.length) * 100);
    if (pctEl) pctEl.textContent = `${pct}%`;
    if (countEl) countEl.textContent = `${done} of ${boxes.length} completed`;
    if (fillEl) fillEl.style.width = `${pct}%`;
  };

  boxes.forEach((b) => {
    b.addEventListener('change', () => {
      state[b.dataset.checkId] = b.checked;
      localStorage.setItem(CHECKLIST_KEY, JSON.stringify(state));
      update();
    });
  });

  resetBtn?.addEventListener('click', () => {
    state = {};
    localStorage.removeItem(CHECKLIST_KEY);
    update();
    showToast('Checklist reset.');
  });

  update();

  // Revert Reply Builder
  const replyOut = document.getElementById('revert-reply-out');
  const copyReplyBtn = document.getElementById('copy-revert-reply');
  const replyBtns = [...document.querySelectorAll('[data-revert-type]')];
  if (replyOut && replyBtns.length) {
    const setType = (type) => {
      replyBtns.forEach((b) => b.classList.toggle('active', b.dataset.revertType === type));
      replyOut.textContent = REVERT_REPLIES[type] || '';
    };
    replyBtns.forEach((b) => b.addEventListener('click', () => setType(b.dataset.revertType)));
    copyReplyBtn?.addEventListener('click', () => copyText(replyOut.textContent, 'Revert reply copied!'));
    setType('format');
  }
}

// =========================================================================
// 4. India Pincode Finder
// =========================================================================
const PIN_HISTORY_KEY = 'cns_pin_history_v1';

function initPincodeFinder() {
  const root = document.getElementById('pincode-tool');
  if (!root) return;

  let mode = 'pin';
  const tabPin = document.getElementById('po-tab-pin');
  const tabArea = document.getElementById('po-tab-area');
  const input = document.getElementById('po-query');
  const submitBtn = document.getElementById('po-search-btn');
  const statusEl = document.getElementById('po-status');
  const resultsEl = document.getElementById('po-results');
  const recentWrap = document.getElementById('po-recent');

  const getHistory = () => {
    try { return JSON.parse(localStorage.getItem(PIN_HISTORY_KEY) || '[]'); } catch { return []; }
  };

  const renderHistory = () => {
    if (!recentWrap) return;
    const hist = getHistory();
    if (!hist.length) { recentWrap.innerHTML = ''; return; }
    recentWrap.innerHTML = `<span style="font-size:0.8rem;color:var(--text-soft);align-self:center">Recent:</span>` +
      hist.map((h) => `<button type="button" class="chip" data-quick-pin="${h.q}" data-quick-mode="${h.m}">${h.q}</button>`).join('');
    recentWrap.querySelectorAll('[data-quick-pin]').forEach((btn) => {
      btn.addEventListener('click', () => {
        switchMode(btn.dataset.quickMode);
        input.value = btn.dataset.quickPin;
        doSearch();
      });
    });
  };

  const addHistory = (q, m) => {
    const next = [{ q, m }, ...getHistory().filter((x) => x.q.toLowerCase() !== q.toLowerCase())].slice(0, 6);
    localStorage.setItem(PIN_HISTORY_KEY, JSON.stringify(next));
    renderHistory();
  };

  const switchMode = (next) => {
    mode = next;
    tabPin.classList.toggle('active', mode === 'pin');
    tabArea.classList.toggle('active', mode === 'area');
    input.placeholder = mode === 'pin' ? 'Enter 6-digit PIN code (e.g., 400051)' : 'Enter area or city name (e.g., Borivali)';
    input.maxLength = mode === 'pin' ? 6 : 50;
    statusEl.innerHTML = '';
    resultsEl.innerHTML = '';
  };

  const renderCards = (offices) => {
    statusEl.innerHTML = `<div class="callout" style="margin:14px 0">Found <strong>${offices.length}</strong> Post Office record(s).</div>`;
    resultsEl.innerHTML = offices
      .map(
        (po) => `
      <div class="po-card">
        <div class="po-card-top">
          <div class="po-name">${po.name} <span style="font-weight:500;color:var(--text-soft)">(${po.type})</span></div>
          <div style="display:flex;gap:6px;align-items:center">
            <span class="po-pin">${po.pincode}</span>
            <button type="button" class="btn btn-ghost btn-sm" data-copy-pin="${po.pincode}" style="padding:3px 8px;font-size:0.74rem">Copy</button>
          </div>
        </div>
        <div class="po-meta">
          <strong>District:</strong> ${po.district || 'N/A'} · <strong>State:</strong> ${po.state || 'N/A'}<br/>
          <strong>Division:</strong> ${po.division || 'N/A'} · <strong>Region:</strong> ${po.region || 'N/A'}<br/>
          <strong>Delivery:</strong> <span class="${String(po.delivery).toLowerCase().includes('non') ? '' : 'pill-free'}" style="font-size:0.76rem;padding:1px 7px">${po.delivery || 'N/A'}</span>
        </div>
      </div>`
      )
      .join('');
    resultsEl.querySelectorAll('[data-copy-pin]').forEach((b) => {
      b.addEventListener('click', () => copyText(b.dataset.copyPin, `Copied PIN ${b.dataset.copyPin}!`));
    });
  };

  const doSearch = async () => {
    const query = input.value.trim();
    resultsEl.innerHTML = '';
    if (mode === 'pin' && !/^\d{6}$/.test(query)) {
      statusEl.innerHTML = `<div class="callout callout-warn">Please enter a valid 6-digit Indian PIN code (e.g., 400051).</div>`;
      return;
    }
    if (mode === 'area' && query.length < 3) {
      statusEl.innerHTML = `<div class="callout callout-warn">Please enter at least 3 characters for the area or post office name.</div>`;
      return;
    }
    statusEl.innerHTML = `<p style="color:var(--text-muted);margin-top:14px">Searching India Post directory…</p>`;

    // 1. Primary static GitHub Pages JSON API for PIN code lookups
    if (mode === 'pin') {
      try {
        const ghRes = await fetch(`https://aniket-thapa.github.io/india-pincode-api/pincodes/${encodeURIComponent(query)}.json`);
        if (ghRes.ok) {
          const ghData = await ghRes.json();
          if (ghData?.offices?.length) {
            addHistory(query, mode);
            renderCards(
              ghData.offices.map((o) => ({
                name: o.officeName || 'Post Office',
                type: o.officeType || 'PO',
                pincode: query,
                district: ghData.district || '',
                state: ghData.state || '',
                division: o.divisionName || '',
                region: o.regionName || '',
                delivery: o.deliveryStatus || ''
              }))
            );
            return;
          }
        }
      } catch {}
    }

    // 2. Direct India Post API (plus fixed CORS proxy fallbacks)
    const apiUrl = `https://api.postalpincode.in/${mode === 'pin' ? 'pincode' : 'postoffice'}/${encodeURIComponent(query)}`;
    const endpoints = [
      apiUrl,
      `https://corsproxy.io/?url=${encodeURIComponent(apiUrl)}`,
      `https://api.allorigins.win/raw?url=${encodeURIComponent(apiUrl)}`
    ];

    for (const url of endpoints) {
      try {
        const res = await fetch(url);
        if (!res.ok) continue;
        const raw = await res.json();
        const record = Array.isArray(raw) ? raw[0] : raw;
        if (record?.Status === 'Success' && record.PostOffice?.length) {
          addHistory(query, mode);
          renderCards(
            record.PostOffice.map((po) => ({
              name: po.Name,
              type: po.BranchType,
              pincode: po.Pincode,
              district: po.District,
              state: po.State,
              division: po.Division,
              region: po.Region,
              delivery: po.DeliveryStatus
            }))
          );
          return;
        }
        if (record?.Status === 'Error') {
          statusEl.innerHTML = `<div class="callout callout-warn">No post office records found for "<strong>${query}</strong>". Please verify spelling or digits.</div>`;
          return;
        }
      } catch {}
    }

    statusEl.innerHTML = `<div class="callout callout-warn">Could not reach the India Post directory right now. Please check your internet connection and try again.</div>`;
  };

  tabPin.addEventListener('click', () => switchMode('pin'));
  tabArea.addEventListener('click', () => switchMode('area'));
  submitBtn.addEventListener('click', doSearch);
  input.addEventListener('keydown', (e) => { if (e.key === 'Enter') doSearch(); });
  root.querySelectorAll('[data-preset-pin]').forEach((c) => {
    c.addEventListener('click', () => {
      switchMode(c.dataset.presetMode || 'pin');
      input.value = c.dataset.presetPin;
      doSearch();
    });
  });

  renderHistory();
}

document.addEventListener('DOMContentLoaded', () => {
  initFeeCalculators();
  initJurisdictionChecker();
  initChecklistTool();
  initPincodeFinder();
});
