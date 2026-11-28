const drawer = document.getElementById("drawer");
const backdrop = document.getElementById("backdrop");

document.getElementById("abrir-menu").addEventListener("click", () => {
  drawer.classList.add("aberto");
  backdrop.classList.add("ativo");
});

function fecharDrawer() {
  drawer.classList.remove("aberto");
  backdrop.classList.remove("ativo");
}

document.getElementById("fechar-menu").addEventListener("click", fecharDrawer);
backdrop.addEventListener("click", fecharDrawer);

const SUGESTOES = ["jogos", "anime", "amizade", "musica", "programacao", "rp", "comunidade"];
let todosServidores = [];
let filtroAtivo = "";

const inputBusca = document.getElementById("busca-categoria");
const sugestoesEl = document.getElementById("sugestoes-cats");
const resultadoEl = document.getElementById("resultado-categorias");

function renderizarSugestoes() {
  sugestoesEl.innerHTML = SUGESTOES.map(
    (tag) => `<button type="button" class="chip-filtro ${filtroAtivo === tag ? "ativo" : ""}" data-tag="${tag}">#${tag}</button>`
  ).join("");

  sugestoesEl.querySelectorAll(".chip-filtro").forEach((btn) => {
    btn.addEventListener("click", () => {
      const tag = btn.getAttribute("data-tag");
      filtroAtivo = filtroAtivo === tag ? "" : tag;
      inputBusca.value = filtroAtivo;
      renderizarSugestoes();
      aplicarFiltro();
    });
  });
}

function aplicarFiltro() {
  const termo = (inputBusca.value || filtroAtivo).trim().toLowerCase();

  if (!todosServidores.length) {
    resultadoEl.innerHTML = `
      <div class="vazio-box">
        <p style="font-weight:600; color:#fca5a5;">não existe servidores no momento</p>
        <p style="margin-top:6px; font-size:0.86rem;">Cadastre um servidor em <strong>publicar-servidor</strong> para pesquisar por categorias.</p>
      </div>
    `;
    return;
  }

  const filtrados = todosServidores.filter((srv) => {
    if (!termo) return true;
    const cats = (srv.categorias || []).join(" ").toLowerCase();
    const nome = (srv.nome || "").toLowerCase();
    const desc = (srv.descricao || "").toLowerCase();
    return cats.includes(termo) || nome.includes(termo) || desc.includes(termo);
  });

  if (!filtrados.length) {
    resultadoEl.innerHTML = `
      <div class="vazio-box">
        <p style="font-weight:600; color:#fca5a5;">Nenhum servidor encontrado para "${termo}".</p>
        <p style="margin-top:6px; font-size:0.86rem;">Tente outra categoria ou tipo de grupo.</p>
      </div>
    `;
    return;
  }

  resultadoEl.innerHTML = `<div class="grid-servidores">${filtrados
    .map(
      (srv) => `
      <article class="srv-card">
        <div class="srv-topo">
          <img src="${srv.foto || "https://cdn.discordapp.com/embed/avatars/0.png"}" alt="${srv.nome}" />
          <div>
            <div style="font-weight:700;">${srv.nome}</div>
            ${srv.vip ? `<span class="badge-vip">VIP</span>` : ""}
          </div>
        </div>
        <p style="font-size:0.88rem; color:var(--texto-suave);">${srv.descricao || ""}</p>
        <div style="font-size:0.78rem; color:#fca5a5;">
          ${(srv.categorias || []).map((c) => `#${c}`).join(" ")}
        </div>
      </article>
    `
    )
    .join("")}</div>`;
}

inputBusca.addEventListener("input", () => {
  filtroAtivo = "";
  renderizarSugestoes();
  aplicarFiltro();
});

document.getElementById("limpar-busca").addEventListener("click", () => {
  inputBusca.value = "";
  filtroAtivo = "";
  renderizarSugestoes();
  aplicarFiltro();
});

(async function init() {
  todosServidores = await carregarServidores();
  renderizarSugestoes();
  aplicarFiltro();
})();
