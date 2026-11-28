const IMAGEM_FALLBACK = "https://placehold.co/400x300/141821/94a3b8?text=Oferta+Verificada";

let produtosAtuais = [];
let configSite = { afiliado_ml: "", afiliado_shopee: "", afiliado_amazon: "" };
let ultimoTermoBuscado = "";

function formatarMoeda(valor) {
  const num = Number(valor);
  if (!Number.isFinite(num)) return "R$ 0,00";
  return num.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
}

function calcularDesconto(precoOriginal, precoAtual) {
  const orig = Number(precoOriginal);
  const atual = Number(precoAtual);
  if (!orig || orig <= atual) return 0;
  return Math.round(((orig - atual) / orig) * 100);
}

function calcularScoreCustoBeneficio(p) {
  const estrelas = Math.min(5, Math.max(0, Number(p.estrelas) || 0));
  const vendas = Math.log10((Number(p.avaliacoes) || 1) + 1);
  const desconto = calcularDesconto(p.preco_original, p.preco_atual);
  return (estrelas * 25) + (vendas * 8) + (desconto * 0.4);
}

function exibirErro(mensagem) {
  const box = document.getElementById("alerta-erro");
  if (!mensagem) {
    box.classList.add("oculto");
    box.textContent = "";
    return;
  }
  box.textContent = mensagem;
  box.classList.remove("oculto");
}

function montarLinkAfiliadoML(permalink) {
  if (!permalink) return "#";
  const tag = (configSite.afiliado_ml || "").trim();
  if (!tag) return permalink;
  const sep = permalink.includes("?") ? "&" : "?";
  return `${permalink}${sep}matt_tool=${encodeURIComponent(tag)}`;
}

async function buscarAoVivoMercadoLivre(termo) {
  const url = `https://api.mercadolibre.com/sites/MLB/search?q=${encodeURIComponent(termo)}&limit=36`;
  const resp = await fetch(url);
  if (!resp.ok) throw new Error(`Falha na busca ao vivo (HTTP ${resp.status})`);
  const dados = await resp.json();

  const lista = [];
  for (const item of (dados.results || [])) {
    const precoAtual = Number(item.price || 0);
    if (precoAtual <= 0) continue;

    const precoOrig = Number(item.original_price || precoAtual);
    const reviews = item.reviews || {};
    const estrelas = Number(reviews.rating_average || 4.6);
    const totalAv = parseInt(reviews.total || item.sold_quantity || 10, 10);
    const thumb = String(item.thumbnail || "")
      .replace("http://", "https://")
      .replace("-I.jpg", "-O.jpg");

    lista.push({
      id: `mlb-${item.id}`,
      titulo: String(item.title || "").trim(),
      loja: "Mercado Livre",
      preco_original: precoOrig,
      preco_atual: precoAtual,
      estrelas: Math.min(5, Math.max(0, estrelas)),
      avaliacoes: Math.max(0, totalAv),
      frete_gratis: Boolean(item.shipping && item.shipping.free_shipping),
      imagem: thumb || IMAGEM_FALLBACK,
      link: montarLinkAfiliadoML(item.permalink)
    });
  }
  return lista;
}

async function executarPesquisa(termoDigitado) {
  const termo = String(termoDigitado || "").trim() || "mais vendidos";
  ultimoTermoBuscado = termo;

  const contador = document.getElementById("contador-resultados");
  const grid = document.getElementById("grid-produtos");
  const vazio = document.getElementById("estado-vazio");

  contador.textContent = `Buscando "${termo}" nas plataformas...`;
  grid.innerHTML = "";
  vazio.classList.add("oculto");
  exibirErro("");

  try {
    produtosAtuais = await buscarAoVivoMercadoLivre(termo);
    const agora = new Date().toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" });
    document.getElementById("ultima-atualizacao").textContent = `Busca ao vivo às ${agora}`;
    aplicarFiltrosLocais();
  } catch (err) {
    produtosAtuais = [];
    contador.textContent = "0 produto(s) encontrado(s)";
    exibirErro(`Não foi possível concluir a busca ao vivo: ${err.message}`);
  }
}

function aplicarFiltrosLocais() {
  const ordem = document.getElementById("filtro-ordenar").value;
  const loja = document.getElementById("filtro-loja").value;
  const estrelasMin = Number(document.getElementById("filtro-estrelas").value) || 0;
  const precoMaxRaw = document.getElementById("filtro-preco-max").value;
  const precoMax = precoMaxRaw ? Number(precoMaxRaw) : Infinity;
  const apenasFreteGratis = document.getElementById("filtro-frete-gratis").checked;

  const filtrados = produtosAtuais.filter((p) => {
    if (loja !== "todas" && p.loja !== loja) return false;
    if (p.estrelas < estrelasMin) return false;
    if (Number.isFinite(precoMax) && precoMax > 0 && p.preco_atual > precoMax) return false;
    if (apenasFreteGratis && !p.frete_gratis) return false;
    return true;
  });

  filtrados.sort((a, b) => {
    if (ordem === "menor-preco") return a.preco_atual - b.preco_atual;
    if (ordem === "mais-estrelas") return b.estrelas - a.estrelas || a.preco_atual - b.preco_atual;
    if (ordem === "maior-desconto") {
      return calcularDesconto(b.preco_original, b.preco_atual) - calcularDesconto(a.preco_original, a.preco_atual);
    }
    return calcularScoreCustoBeneficio(b) - calcularScoreCustoBeneficio(a);
  });

  renderizarProdutos(filtrados);
}

function renderizarProdutos(lista) {
  const grid = document.getElementById("grid-produtos");
  const vazio = document.getElementById("estado-vazio");
  const contador = document.getElementById("contador-resultados");

  contador.textContent = `${lista.length} produto(s) encontrado(s) para "${ultimoTermoBuscado}"`;
  grid.innerHTML = "";

  if (lista.length === 0) {
    vazio.classList.remove("oculto");
    document.getElementById("texto-vazio").textContent =
      `Nenhum item de "${ultimoTermoBuscado}" passou nos filtros atuais. Tente diminuir a nota mínima ou aumentar o preço máximo.`;
    return;
  }

  vazio.classList.add("oculto");

  for (const p of lista) {
    const desconto = calcularDesconto(p.preco_original, p.preco_atual);
    const card = document.createElement("article");
    card.className = "card-produto";

    card.innerHTML = `
      <div class="card-img-wrap">
        <img src="${p.imagem}" alt="${p.titulo.replace(/"/g, "&quot;")}" loading="lazy" />
        <span class="tag-loja">${p.loja}</span>
        ${desconto > 0 ? `<span class="tag-desconto">-${desconto}%</span>` : ""}
      </div>
      <div class="card-corpo">
        <h3 class="card-titulo">${p.titulo}</h3>
        <div class="card-meta">
          <span class="estrelas">${p.estrelas.toFixed(1)} ★</span>
          <span class="avaliacoes">(${p.avaliacoes})</span>
          ${p.frete_gratis ? `<span class="frete-badge">Frete Grátis</span>` : ""}
        </div>
        <div class="card-precos">
          ${p.preco_original > p.preco_atual ? `<span class="preco-antigo">${formatarMoeda(p.preco_original)}</span>` : ""}
          <span class="preco-atual">${formatarMoeda(p.preco_atual)}</span>
        </div>
        <a href="${p.link}" target="_blank" rel="noopener noreferrer nofollow" class="btn-comprar">
          Ver Oferta na ${p.loja}
        </a>
      </div>
    `;

    const img = card.querySelector("img");
    img.addEventListener("error", () => {
      if (img.src !== IMAGEM_FALLBACK) img.src = IMAGEM_FALLBACK;
    });

    grid.appendChild(card);
  }
}

async function iniciar() {
  try {
    const respCfg = await fetch("data/config.json", { cache: "no-store" });
    if (respCfg.ok) configSite = await respCfg.json();
  } catch (_) {}

  document.getElementById("form-busca").addEventListener("submit", (e) => {
    e.preventDefault();
    executarPesquisa(document.getElementById("input-busca").value);
  });

  ["filtro-ordenar", "filtro-loja", "filtro-estrelas", "filtro-preco-max", "filtro-frete-gratis"].forEach((id) => {
    const el = document.getElementById(id);
    el.addEventListener("input", aplicarFiltrosLocais);
    el.addEventListener("change", aplicarFiltrosLocais);
  });

  document.getElementById("btn-limpar-filtros").addEventListener("click", () => {
    document.getElementById("filtro-ordenar").value = "custo-beneficio";
    document.getElementById("filtro-loja").value = "todas";
    document.getElementById("filtro-estrelas").value = "4.5";
    document.getElementById("filtro-preco-max").value = "";
    document.getElementById("filtro-frete-gratis").checked = false;
    aplicarFiltrosLocais();
  });

  executarPesquisa("ofertas em destaque");
}

iniciar();
