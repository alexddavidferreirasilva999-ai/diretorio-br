const IMAGEM_FALLBACK = "https://placehold.co/400x300/141821/94a3b8?text=Oferta+Verificada";

let todosProdutos = [];
let configSite = { webhook_busca_bot: "" };

function normalizarTexto(txt) {
  return String(txt || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();
}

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

function validarProduto(item) {
  if (!item || typeof item !== "object") return null;
  const precoAtual = Number(item.preco_atual);
  if (!item.titulo || !Number.isFinite(precoAtual) || precoAtual <= 0) return null;

  let linkSeguro = "#";
  try {
    const u = new URL(String(item.link || ""));
    if (u.protocol === "https:" || u.protocol === "http:") {
      linkSeguro = u.href;
    }
  } catch (_) {
    linkSeguro = "#";
  }

  return {
    id: String(item.id || Math.random().toString(36).slice(2)),
    titulo: String(item.titulo).trim(),
    loja: String(item.loja || "Loja").trim(),
    preco_original: Number(item.preco_original) || precoAtual,
    preco_atual: precoAtual,
    estrelas: Math.min(5, Math.max(0, Number(item.estrelas) || 0)),
    avaliacoes: Math.max(0, parseInt(item.avaliacoes, 10) || 0),
    frete_gratis: Boolean(item.frete_gratis),
    imagem: String(item.imagem || IMAGEM_FALLBACK).trim(),
    link: linkSeguro,
    tags: Array.isArray(item.tags) ? item.tags.map(String) : []
  };
}

function aplicarFiltros() {
  const termo = normalizarTexto(document.getElementById("input-busca").value);
  const ordem = document.getElementById("filtro-ordenar").value;
  const loja = document.getElementById("filtro-loja").value;
  const estrelasMin = Number(document.getElementById("filtro-estrelas").value) || 0;
  const precoMaxRaw = document.getElementById("filtro-preco-max").value;
  const precoMax = precoMaxRaw ? Number(precoMaxRaw) : Infinity;
  const apenasFreteGratis = document.getElementById("filtro-frete-gratis").checked;

  let filtrados = todosProdutos.filter((p) => {
    if (loja !== "todas" && p.loja !== loja) return false;
    if (p.estrelas < estrelasMin) return false;
    if (Number.isFinite(precoMax) && precoMax > 0 && p.preco_atual > precoMax) return false;
    if (apenasFreteGratis && !p.frete_gratis) return false;

    if (termo) {
      const alvo = normalizarTexto(`${p.titulo} ${p.loja} ${p.tags.join(" ")}`);
      const palavras = termo.split(/\s+/);
      const bateTodas = palavras.every((pal) => alvo.includes(pal));
      if (!bateTodas) return false;
    }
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

  renderizarProdutos(filtrados, termo);
}

function renderizarProdutos(lista, termoBuscado) {
  const grid = document.getElementById("grid-produtos");
  const vazio = document.getElementById("estado-vazio");
  const contador = document.getElementById("contador-resultados");

  contador.textContent = `${lista.length} produto(s) encontrado(s)`;
  grid.innerHTML = "";

  if (lista.length === 0) {
    vazio.classList.remove("oculto");
    const txtVazio = document.getElementById("texto-vazio");
    txtVazio.textContent = termoBuscado
      ? `Ainda não temos "${termoBuscado}" com esses filtros no catálogo. Você pode acionar o bot para procurar nas lojas agora.`
      : "Tente diminuir a nota mínima ou aumentar o preço máximo nos filtros.";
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

async function solicitarBuscaAoBot() {
  const termo = document.getElementById("input-busca").value.trim();
  const feedback = document.getElementById("feedback-pedido-bot");
  feedback.classList.remove("oculto");

  if (!termo) {
    feedback.textContent = "Digite o nome do produto na barra de pesquisa acima antes de acionar o bot.";
    return;
  }

  if (!configSite.webhook_busca_bot) {
    feedback.textContent = `Pedido registrado localmente para "${termo}". Rode no Termux: python scripts/buscador_ofertas.py "${termo}"`;
    return;
  }

  feedback.textContent = `Enviando pedido de busca por "${termo}" para o bot...`;
  try {
    const resp = await fetch(configSite.webhook_busca_bot, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        content: `🔎 **Nova solicitação de busca no site:** \`${termo}\``
      })
    });
    if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
    feedback.textContent = `Pedido enviado ao bot! Em instantes "${termo}" aparecerá no catálogo.`;
  } catch (err) {
    feedback.textContent = `Não foi possível acionar o webhook agora (${err.message}). Você ainda pode rodar o script no Termux.`;
  }
}

async function iniciar() {
  try {
    const respCfg = await fetch("data/config.json", { cache: "no-store" });
    if (respCfg.ok) {
      configSite = await respCfg.json();
    }
  } catch (_) {
    // Segue com config padrao sem quebrar o site
  }

  try {
    const resp = await fetch("data/produtos.json", { cache: "no-store" });
    if (!resp.ok) throw new Error(`Falha ao carregar catálogo (HTTP ${resp.status})`);
    const dados = await resp.json();

    const listaBruta = Array.isArray(dados.produtos) ? dados.produtos : Array.isArray(dados) ? dados : [];
    todosProdutos = listaBruta.map(validarProduto).filter(Boolean);

    if (dados.atualizado_em) {
      document.getElementById("ultima-atualizacao").textContent = `Atualizado em: ${dados.atualizado_em}`;
    }
    exibirErro("");
  } catch (err) {
    todosProdutos = [];
    exibirErro(`Erro ao carregar os produtos: ${err.message}. Verifique o arquivo data/produtos.json.`);
  }

  document.getElementById("form-busca").addEventListener("submit", (e) => {
    e.preventDefault();
    aplicarFiltros();
  });

  ["input-busca", "filtro-ordenar", "filtro-loja", "filtro-estrelas", "filtro-preco-max", "filtro-frete-gratis"].forEach((id) => {
    const el = document.getElementById(id);
    el.addEventListener("input", aplicarFiltros);
    el.addEventListener("change", aplicarFiltros);
  });

  document.getElementById("btn-limpar-filtros").addEventListener("click", () => {
    document.getElementById("input-busca").value = "";
    document.getElementById("filtro-ordenar").value = "custo-beneficio";
    document.getElementById("filtro-loja").value = "todas";
    document.getElementById("filtro-estrelas").value = "4.5";
    document.getElementById("filtro-preco-max").value = "";
    document.getElementById("filtro-frete-gratis").checked = false;
    aplicarFiltros();
  });

  document.getElementById("btn-pedir-bot").addEventListener("click", solicitarBuscaAoBot);

  aplicarFiltros();
}

iniciar();
