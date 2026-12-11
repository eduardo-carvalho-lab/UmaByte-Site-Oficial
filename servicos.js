// ===== Página de serviços da UmaByte =====
// Para mudar valores: edite o data-preco no servicos.html.
// Para mudar o preço da promoção: altere COMBO_PRECO abaixo e o texto do cartão.

const COMBO = ["diagnostico", "limpeza"]; // serviços que formam a promoção
const COMBO_PRECO = 40;                   // preço do combo

const cartoes = [...document.querySelectorAll(".servico[data-id]")];
const servicos = cartoes.filter(c => c.dataset.id !== "promo");
const escolhidos = new Set();

const $ = id => document.getElementById(id);
const dinheiro = n => "R$ " + n.toLocaleString("pt-BR");

function calcular() {
  const lista = servicos.filter(c => escolhidos.has(c.dataset.id));
  let total = 0;
  const combo = COMBO.every(id => escolhidos.has(id));
  let economia = 0;
  const fixos = [], aCombinar = [];

  lista.forEach(c => {
    const preco = c.dataset.preco ? Number(c.dataset.preco) : null;
    if (preco === null) aCombinar.push(c.dataset.nome);
    else { fixos.push({ id: c.dataset.id, nome: c.dataset.nome, preco }); total += preco; }
  });

  if (combo) {
    const soma = COMBO.reduce((s, id) => s + Number(cartoes.find(c => c.dataset.id === id).dataset.preco), 0);
    economia = soma - COMBO_PRECO;
    total -= economia;
  }
  return { lista, fixos, aCombinar, total, combo, economia };
}

function atualizar() {
  const r = calcular();

  // estado dos botões e cartões
  servicos.forEach(c => marcar(c, escolhidos.has(c.dataset.id)));
  const promo = document.querySelector('[data-id="promo"]');
  marcar(promo, r.combo);

  // lista do resumo
  const ul = $("itens");
  ul.innerHTML = "";
  r.lista.forEach(c => {
    const li = document.createElement("li");
    const preco = c.dataset.preco ? dinheiro(Number(c.dataset.preco)) : "a combinar";
    li.innerHTML = `<span>${c.dataset.nome}</span><span>${preco}</span>`;
    const x = document.createElement("button");
    x.type = "button"; x.className = "remover"; x.textContent = "✕";
    x.setAttribute("aria-label", "Remover " + c.dataset.nome);
    x.addEventListener("click", () => alternar(c.dataset.id));
    li.append(x);
    ul.append(li);
  });

  const tem = r.lista.length > 0;
  $("vazio").hidden = tem;
  $("avisoPromo").hidden = !r.combo;
  $("avisoPromo").querySelector("b").textContent = dinheiro(r.economia);
  $("combinar").hidden = r.aCombinar.length === 0;
  $("combinar").textContent = "A combinar: " + r.aCombinar.join(", ");
  $("totalBox").hidden = !(tem && r.fixos.length);
  $("total").textContent = dinheiro(r.total);
  animar($("total"));

  // barra flutuante
  $("barra").hidden = !tem;
  $("barraTexto").textContent = r.lista.length + (r.lista.length === 1 ? " item" : " itens");
  $("barraTotal").textContent = r.fixos.length ? dinheiro(r.total) + (r.aCombinar.length ? " + a combinar" : "") : "a combinar";

  $("copiar").disabled = !tem;
  localStorageSalvar();
}

function marcar(cartao, ativo) {
  cartao.classList.toggle("selecionado", ativo);
  const b = cartao.querySelector(".alternar");
  b.setAttribute("aria-pressed", String(ativo));
  if (cartao.dataset.id === "promo") b.textContent = ativo ? "Promoção aplicada ✓" : "Quero a promoção";
  else b.textContent = ativo ? "Adicionado ✓" : "Adicionar";
}

function animar(el) { el.classList.remove("pop"); void el.offsetWidth; el.classList.add("pop"); }

function alternar(id) {
  if (id === "promo") {
    const ativo = COMBO.every(i => escolhidos.has(i));
    COMBO.forEach(i => ativo ? escolhidos.delete(i) : escolhidos.add(i));
  } else {
    escolhidos.has(id) ? escolhidos.delete(id) : escolhidos.add(id);
  }
  atualizar();
}

// ----- mensagem pronta para colar no direct -----
function mensagem() {
  const r = calcular();
  if (!r.lista.length) return "Olá! Quero um orçamento na UmaByte.";
  const linhas = r.lista.map(c => "• " + c.dataset.nome + (c.dataset.preco ? " (" + dinheiro(Number(c.dataset.preco)) + ")" : " (a combinar)"));
  let txt = "Olá! Quero um orçamento na UmaByte:\n" + linhas.join("\n");
  if (r.combo) txt += "\n🎉 Promoção Diagnóstico + Limpeza aplicada (" + dinheiro(COMBO_PRECO) + ")";
  if (r.fixos.length) txt += "\nTotal: " + dinheiro(r.total) + (r.aCombinar.length ? " + itens a combinar" : "");
  return txt;
}

function aviso(texto) {
  const t = $("toast");
  t.textContent = texto; t.classList.add("mostra");
  clearTimeout(aviso.id); aviso.id = setTimeout(() => t.classList.remove("mostra"), 2600);
}

async function copiar() {
  const txt = mensagem();
  try { await navigator.clipboard.writeText(txt); }
  catch {
    const a = document.createElement("textarea");
    a.value = txt; document.body.append(a); a.select();
    try { document.execCommand("copy"); } catch {}
    a.remove();
  }
  aviso("Resumo copiado! Cole no direct.");
}

// ----- lembrar a escolha ao recarregar (opcional, não quebra se bloqueado) -----
function localStorageSalvar() {
  try { sessionStorage.setItem("umabyte-orcamento", JSON.stringify([...escolhidos])); } catch {}
}
function localStorageLer() {
  try { (JSON.parse(sessionStorage.getItem("umabyte-orcamento")) || []).forEach(i => { if (servicos.some(c => c.dataset.id === i)) escolhidos.add(i); }); } catch {}
}

// ----- eventos -----
cartoes.forEach(c => c.querySelector(".alternar").addEventListener("click", () => alternar(c.dataset.id)));

document.querySelectorAll(".filtro").forEach(b => b.addEventListener("click", () => {
  document.querySelectorAll(".filtro").forEach(f => { f.classList.toggle("ativo", f === b); f.setAttribute("aria-pressed", String(f === b)); });
  cartoes.forEach(c => { c.hidden = b.dataset.filtro !== "todos" && c.dataset.cat !== b.dataset.filtro; });
}));

$("copiar").addEventListener("click", copiar);
$("direct").addEventListener("click", copiar); // copia e segue para o Instagram
$("limpar").addEventListener("click", () => { escolhidos.clear(); atualizar(); aviso("Orçamento limpo."); });

// atalho: servicos.html#promo já seleciona a promoção
localStorageLer();
if (location.hash === "#promo" && !COMBO.every(i => escolhidos.has(i))) COMBO.forEach(i => escolhidos.add(i));
atualizar();
