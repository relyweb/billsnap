const CONFIG = {
  checkoutUrl: "https://YOURSTORE.lemonsqueezy.com/buy/REPLACE",
  validateUrl: "https://api.lemonsqueezy.com/v1/licenses/validate",
  // Your Lemon Squeezy store ID (Settings → Stores). Without it, ANY store's valid key unlocks Pro.
  storeId: 0,
};

const $ = (id) => document.getElementById(id);
const FIELDS = ["fromName", "fromInfo", "toName", "toInfo", "num", "date", "due", "currency", "taxLabel", "tax", "disc", "notes", "template", "split"];
const load = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } };
const save = (k, v) => localStorage.setItem(k, JSON.stringify(v));
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const today = () => new Date().toISOString().slice(0, 10);

let isPro = !!load("bs_license", null);
let draft = load("bs_draft", null) || { items: [{ desc: "Design work", qty: 1, rate: 500 }], date: today() };
let logo = load("bs_logo", "");

function money(n) {
  return new Intl.NumberFormat(undefined, { style: "currency", currency: $("currency").value || "USD" }).format(n || 0);
}

function calc(d) {
  const sub = d.items.reduce((s, i) => s + (+i.qty || 0) * (+i.rate || 0), 0);
  const discount = sub * (+d.disc || 0) / 100;
  const tax = (sub - discount) * (+d.tax || 0) / 100;
  return { sub, discount, tax, total: sub - discount + tax };
}

function readForm() {
  FIELDS.forEach((f) => { const el = $(f); draft[f] = el.type === "checkbox" ? el.checked : el.value; });
  draft.items = [...document.querySelectorAll(".item")].map((r) => ({
    desc: r.querySelector(".d").value, qty: r.querySelector(".q").value, rate: r.querySelector(".rt").value,
  }));
}

function writeForm() {
  FIELDS.forEach((f) => { const el = $(f); if (draft[f] === undefined) return; if (el.type === "checkbox") el.checked = !!draft[f]; else el.value = draft[f]; });
  $("items").innerHTML = "";
  draft.items.forEach(addItemRow);
}

function addItemRow(it = { desc: "", qty: 1, rate: 0 }) {
  const n = document.querySelectorAll(".item").length + 1;
  const row = document.createElement("div");
  row.className = "item";
  row.innerHTML = `<label>Item ${n} description<input class="d"></label>
    <label>Qty<input class="q" type="number" min="0" step="any"></label>
    <label>Rate<input class="rt" type="number" min="0" step="any"></label>
    <button type="button" class="x" aria-label="Remove item ${n}">×</button>`;
  row.querySelector(".d").value = it.desc; row.querySelector(".q").value = it.qty; row.querySelector(".rt").value = it.rate;
  row.querySelector(".x").onclick = () => { row.remove(); update(); };
  $("items").appendChild(row);
}

function render() {
  const d = draft, t = calc(d), pro = isPro;
  const label = esc(d.taxLabel || "Tax"), rate = +d.tax || 0;
  const taxRows = pro && d.split
    ? `<div><span>CGST (${rate / 2}%)</span><span>${money(t.tax / 2)}</span></div><div><span>SGST (${rate / 2}%)</span><span>${money(t.tax / 2)}</span></div>`
    : `<div><span>${label} (${rate}%)</span><span>${money(t.tax)}</span></div>`;
  const inv = $("invoice");
  inv.className = "t-" + (pro ? d.template || "classic" : "classic");
  inv.innerHTML = `
    <div class="ih"><div>${pro && logo ? `<img class="lg" src="${esc(logo)}" alt="Logo">` : ""}<strong>${esc(d.fromName)}</strong></div>
      <div style="text-align:right"><h2>INVOICE</h2><div class="muted"># ${esc(d.num)}</div>
      <div class="muted">Issued: ${esc(d.date)}</div>${d.due ? `<div class="muted">Due: ${esc(d.due)}</div>` : ""}</div></div>
    <div class="parties"><div><div class="muted">From</div><strong>${esc(d.fromName)}</strong>\n${esc(d.fromInfo)}</div>
      <div style="text-align:right"><div class="muted">Bill to</div><strong>${esc(d.toName)}</strong>\n${esc(d.toInfo)}</div></div>
    <table><thead><tr><th>Description</th><th class="r">Qty</th><th class="r">Rate</th><th class="r">Amount</th></tr></thead><tbody>
      ${d.items.map((i) => `<tr><td>${esc(i.desc)}</td><td class="r">${esc(i.qty)}</td><td class="r">${money(+i.rate)}</td><td class="r">${money((+i.qty || 0) * (+i.rate || 0))}</td></tr>`).join("")}
    </tbody></table>
    <div class="totals"><div><span>Subtotal</span><span>${money(t.sub)}</span></div>
      ${+d.disc ? `<div><span>Discount (${+d.disc}%)</span><span>−${money(t.discount)}</span></div>` : ""}
      ${rate ? taxRows : ""}
      <div class="grand"><span>Total</span><span>${money(t.total)}</span></div></div>
    ${d.notes ? `<div class="notes">${esc(d.notes)}</div>` : ""}
    ${pro ? "" : `<div class="made">Made with BillSnap · relyweb.github.io/billsnap</div>`}`;
}

function update() { readForm(); save("bs_draft", draft); render(); }

// ---- Pro UI ----
function renderPro() {
  $("proBox").classList.toggle("locked", !isPro);
  $("proBadge").textContent = isPro ? "Active" : "Locked";
  $("unlockArea").hidden = isPro;
  const clients = load("bs_clients", []);
  $("clientPick").innerHTML = `<option value="">— pick client —</option>` + clients.map((c, i) => `<option value="${i}">${esc(c.toName)}</option>`).join("");
  const hist = load("bs_history", []);
  $("history").querySelector("ul").innerHTML = hist.map((h, i) => `<li><span>${esc(h.num)} · ${esc(h.toName)} · ${esc(h.totalStr)}</span>
    <span><button type="button" class="btn ghost sm" data-open="${i}">Open</button>
    <button type="button" class="btn sm" data-paid="${i}" aria-pressed="${!!h.paid}" style="background:${h.paid ? "#16a34a" : "#dc2626"}">${h.paid ? "Paid" : "Unpaid"}</button></span></li>`).join("");
}

function nextNum(n) {
  const m = String(n).match(/^(.*?)(\d+)(\D*)$/);
  return m ? m[1] + String(+m[2] + 1).padStart(m[2].length, "0") + m[3] : n + "-2";
}

async function activate() {
  const key = $("licKey").value.trim();
  if (!key) return;
  $("licMsg").textContent = "Checking…";
  try {
    const res = await fetch(CONFIG.validateUrl, {
      method: "POST",
      headers: { Accept: "application/json", "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({ license_key: key }),
    });
    const j = await res.json();
    if (licenseOk(j)) {
      save("bs_license", key); isPro = true; $("licMsg").textContent = "";
      renderPro(); render();
    } else $("licMsg").textContent = "Invalid license key.";
  } catch { $("licMsg").textContent = "Could not reach license server. Try again."; }
}

// ---- wire up ----
writeForm();
render();
renderPro();

$("form").addEventListener("input", update);
$("form").addEventListener("change", update);
$("addItem").onclick = () => { addItemRow(); update(); };
$("print").onclick = () => window.print();
$("reset").onclick = () => { if (confirm("Clear this invoice?")) { draft = { items: [{ desc: "", qty: 1, rate: 0 }], date: today(), currency: draft.currency }; writeForm(); update(); } };
["getPro", "getPro2"].forEach((id) => { $(id).href = CONFIG.checkoutUrl; $(id).target = "_blank"; $(id).rel = "noopener"; });
$("activate").onclick = activate;

$("logo").onchange = (e) => {
  const f = e.target.files[0];
  if (!f || !f.type.startsWith("image/")) return;
  const r = new FileReader();
  r.onload = () => { logo = r.result; try { save("bs_logo", logo); } catch { alert("Logo too large to save; use a smaller image."); } render(); };
  r.readAsDataURL(f);
};
$("rmLogo").onclick = () => { logo = ""; localStorage.removeItem("bs_logo"); render(); };

$("saveClient").onclick = () => {
  if (!draft.toName) return alert("Enter a client name first.");
  const c = load("bs_clients", []).filter((x) => x.toName !== draft.toName);
  c.push({ toName: draft.toName, toInfo: draft.toInfo });
  save("bs_clients", c); renderPro();
};
$("clientPick").onchange = (e) => {
  const c = load("bs_clients", [])[e.target.value];
  if (c) { $("toName").value = c.toName; $("toInfo").value = c.toInfo; update(); }
};

$("saveInv").onclick = () => {
  const h = load("bs_history", []);
  const i = h.findIndex((x) => x.num === draft.num);
  const entry = { ...draft, totalStr: money(calc(draft).total), paid: i >= 0 ? h[i].paid : false };
  if (i >= 0) h[i] = entry; else h.unshift(entry);
  save("bs_history", h); save("bs_lastNum", draft.num); renderPro();
};
$("newInv").onclick = () => {
  const last = load("bs_lastNum", draft.num);
  draft = { ...draft, num: nextNum(last), date: today(), due: "", items: [{ desc: "", qty: 1, rate: 0 }] };
  writeForm(); update();
};
$("history").onclick = (e) => {
  const h = load("bs_history", []);
  const o = e.target.dataset.open, p = e.target.dataset.paid;
  if (o !== undefined) { const { totalStr, paid, ...d } = h[o]; draft = d; writeForm(); update(); }
  if (p !== undefined) { h[p].paid = !h[p].paid; save("bs_history", h); renderPro(); }
};

// ---- license guard ----
function licenseOk(j) { return j.valid === true && (!CONFIG.storeId || j.meta?.store_id === CONFIG.storeId); }
// Re-check the stored key weekly so cancelled/expired subscriptions lose Pro. Network errors keep Pro.
(async () => {
  const key = load("bs_license", null), stamp = "billsnap_lic_checked";
  if (!key || Date.now() - (+localStorage.getItem(stamp) || 0) < 7 * 864e5) return;
  try {
    const j = await (await fetch(CONFIG.validateUrl, { method: "POST", headers: { Accept: "application/json", "Content-Type": "application/x-www-form-urlencoded" }, body: new URLSearchParams({ license_key: key }) })).json();
    if (licenseOk(j)) localStorage.setItem(stamp, Date.now());
    else if ("valid" in j) { localStorage.removeItem("bs_license"); location.reload(); }
  } catch {}
})();
