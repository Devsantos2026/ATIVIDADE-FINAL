// Interface HTML: painel da prateleira, painel geral, avisos.
import { money } from "./api.js";

const $ = (id) => document.getElementById(id);
const esc = (s) =>
  String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

let toastTimer;
export function toast(msg, isError = false) {
  const el = $("toast");
  el.textContent = msg;
  el.className = "toast" + (isError ? " err" : "");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.add("hidden"), 3200);
}

export function renderSummary(s) {
  $("st-skus").textContent = s.skus;
  $("st-units").textContent = s.units;
  $("st-value").textContent = money(s.total_value);
}

export function setPrompt(text) {
  const el = $("prompt");
  if (!text) return el.classList.add("hidden");
  el.textContent = text;
  el.classList.remove("hidden");
}

export const isShelfPanelOpen = () => !$("shelf-panel").classList.contains("hidden");
export const isDashOpen = () => !$("dash").classList.contains("hidden");

export function renderShelfPanel(shelf) {
  $("shelf-panel").classList.remove("hidden");
  $("sp-title").textContent = `Prateleira ${shelf.code} — ${shelf.name}`;
  const units = shelf.items.reduce((a, i) => a + i.quantity, 0);
  const value = shelf.items.reduce((a, i) => a + i.total, 0);
  $("sp-sub").textContent = `${shelf.items.length}/${shelf.capacity} posições · ${units} un. · ${money(value)}`;

  const box = $("sp-items");
  if (!shelf.items.length) {
    box.innerHTML = '<div class="empty">Prateleira vazia. Adicione um item abaixo.</div>';
    return;
  }
  box.innerHTML = shelf.items
    .map(
      (it) => `
    <div class="item" data-id="${it.id}">
      <div class="item-top">
        <span class="item-name">${esc(it.name)}</span>
        <span class="item-meta"><b class="${it.quantity === 0 ? "low" : ""}">${it.quantity} un.</b></span>
      </div>
      <div class="item-meta">Unitário <b>${money(it.unit_price)}</b> · Total <b>${money(it.total)}</b></div>
      <div class="item-actions">
        <input class="mv-qty" type="number" min="1" step="1" value="1" title="Quantidade">
        <input class="mv-price" type="number" min="0" step="0.01" placeholder="novo R$" title="Novo valor unitário (opcional, só na entrada)">
        <button class="btn sm" data-act="entrada">+ Entrada</button>
        <button class="btn sm" data-act="saida">− Saída</button>
        <span class="spacer"></span>
        <button class="btn sm danger" data-act="remove" title="Remover item da prateleira">Remover</button>
      </div>
    </div>`
    )
    .join("");
}

export function closeShelfPanel() {
  $("shelf-panel").classList.add("hidden");
  if (document.activeElement instanceof HTMLElement) document.activeElement.blur();
}

let dashboardSummary = null;
let dashboardMoves = [];
const moveLabel = { cadastro: "Cadastro", entrada: "Entrada", saida: "Saída", remocao: "Remoção" };
function shelfTable(rows, includeTotal = false, summary = dashboardSummary) {
  const body = rows.map((s) => `<tr><td><b>${esc(s.code)}</b></td><td>${esc(s.name)}</td><td class="num">${s.skus}</td><td class="num">${s.units}</td><td class="num">${money(s.value)}</td></tr>`).join("");
  const total = includeTotal && summary ? `<tr class="total-row"><th colspan="2">Total geral</th><th class="num">${summary.skus}</th><th class="num">${summary.units}</th><th class="num">${money(summary.total_value)}</th></tr>` : "";
  return `<thead><tr><th>Código</th><th>Localização</th><th class="num">SKUs</th><th class="num">Unid.</th><th class="num">Valor</th></tr></thead><tbody>${body || '<tr><td colspan="5" class="empty">Nenhuma prateleira encontrada.</td></tr>'}${total}</tbody>`;
}
function movesTable(rows) {
  return `<thead><tr><th>Quando</th><th>Tipo</th><th>Item / Prateleira</th><th class="num">Qtd.</th><th class="num">Valor un.</th></tr></thead><tbody>${rows.length ? rows.map((m) => `<tr><td>${esc(m.created_at.slice(5,16))}</td><td><span class="tag ${m.kind}">${moveLabel[m.kind] || esc(m.kind)}</span></td><td>${esc(m.item_name)} <small>(${esc(m.shelf_code)})</small></td><td class="num">${m.quantity}</td><td class="num">${money(m.unit_price)}</td></tr>`).join("") : '<tr><td colspan="5" class="empty">Sem movimentações.</td></tr>'}</tbody>`;
}
export function renderDashboard(summary, moves) {
  dashboardSummary = summary; dashboardMoves = moves;
  $("dash").classList.remove("hidden");
  $("dash-skus").textContent = summary.skus;
  $("dash-units").textContent = summary.units;
  $("dash-value").textContent = money(summary.total_value);
  $("dash-shelves").innerHTML = shelfTable(summary.shelves.slice(0, 6), true);
  $("dash-shelves-all").innerHTML = shelfTable(summary.shelves, true);
  $("dash-moves").innerHTML = movesTable(moves.slice(0, 6));
  $("dash-moves-all").innerHTML = movesTable(moves);
  $("dash-shelf-count").textContent = `${summary.shelves.length} locais`;
  filterDashboardTables();
  showDashboardTab("overview");
}
function showDashboardTab(tab) {
  const pages = { overview: "dash-overview", shelves: "dash-shelves-page", moves: "dash-moves-page" };
  Object.entries(pages).forEach(([key, id]) => $(id).classList.toggle("hidden", key !== tab));
  document.querySelectorAll(".app-tab").forEach((b) => b.classList.toggle("active", b.dataset.tab === tab));
}
function filterDashboardTables() {
  if (!dashboardSummary) return;
  const shelfQuery = ($("dash-shelf-search")?.value || "").trim().toLowerCase();
  const shelves = dashboardSummary.shelves.filter((s) => `${s.code} ${s.name}`.toLowerCase().includes(shelfQuery));
  $("dash-shelves-all").innerHTML = shelfTable(shelves, true);
  $("dash-shelf-count").textContent = `${shelves.length} de ${dashboardSummary.shelves.length} locais`;
  const moveQuery = ($("dash-move-search")?.value || "").trim().toLowerCase();
  const moves = dashboardMoves.filter((m) => `${m.item_name} ${m.shelf_code} ${moveLabel[m.kind] || m.kind}`.toLowerCase().includes(moveQuery));
  $("dash-moves-all").innerHTML = movesTable(moves);
}

export const closeDashboard = () => $("dash").classList.add("hidden");

// Liga eventos da interface aos callbacks do controlador (main.js).
export function bindUI({ onAdd, onMove, onRemove, onCloseShelf, onOpenDash, onRefreshDash }) {
  $("sp-close").onclick = onCloseShelf;
  $("btn-dash").onclick = onOpenDash;
  $("dash-close").onclick = closeDashboard;
  $("dash-refresh").onclick = onRefreshDash;
  document.querySelectorAll(".app-tab").forEach((b) => b.addEventListener("click", () => showDashboardTab(b.dataset.tab)));
  document.querySelectorAll("[data-go-tab]").forEach((b) => b.addEventListener("click", () => showDashboardTab(b.dataset.goTab)));
  $("dash-shelf-search").addEventListener("input", filterDashboardTables);
  $("dash-move-search").addEventListener("input", filterDashboardTables);
  $("dash").onclick = (e) => e.target.id === "dash" && closeDashboard();

  $("sp-items").addEventListener("click", (e) => {
    const btn = e.target.closest("button[data-act]");
    if (!btn) return;
    const row = btn.closest(".item");
    const id = Number(row.dataset.id);
    const act = btn.dataset.act;
    if (act === "remove") return onRemove(id);
    const qty = row.querySelector(".mv-qty").value;
    const price = act === "entrada" ? row.querySelector(".mv-price").value : null;
    onMove(id, act, qty, price);
  });

  $("add-form").addEventListener("submit", (e) => {
    e.preventDefault();
    const f = new FormData(e.target);
    onAdd({ name: f.get("name"), quantity: f.get("quantity"), unit_price: f.get("unit_price") });
  });
}

export function resetAddForm() {
  const f = $("add-form");
  f.reset();
  f.elements.quantity.value = 1;
  f.elements.unit_price.value = "0.00";
}
