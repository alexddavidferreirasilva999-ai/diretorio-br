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

function ordenarServidores(lista) {
  const agora = Date.now();
  const vips = lista.filter((s) => s.vip);
  const comuns = lista
    .filter((s) => !s.vip)
    .sort((a, b) => {
      const aUp = a.ultimoUp && agora - a.ultimoUp <= 15 * 60 * 1000 ? 1 : 0;
      const bUp = b.ultimoUp && agora - b.ultimoUp <= 15 * 60 * 1000 ? 1 : 0;
      if (bUp !== aUp) return bUp - aUp;
      return (b.ultimoUp || b.criadoEm || 0) - (a.ultimoUp || a.criadoEm || 0);
    });
  return [...vips, ...comuns];
}

async function renderizarHome() {
  const sessao = obterSessaoUsuario();
  if (sessao?.email) {
    document.getElementById("status-user").textContent = sessao.email;
  }

  const container = document.getElementById("lista-servidores");
  const servidores = await carregarServidores();

  if (!servidores.length) {
    container.innerHTML = `
      <div class="vazio-box" style="margin-top: 20px;">
        <p style="font-size: 1.05rem; font-weight: 600; color: #fca5a5;">
          não existe servidores no momento
        </p>
        <p style="margin-top: 8px; font-size: 0.88rem;">
          Abra o menu de 3 tracinhos (☰) e vá em <strong>publicar-servidor</strong> para adicionar o primeiro.
        </p>
      </div>
    `;
    return;
  }

  const ordenados = ordenarServidores(servidores);
  container.innerHTML = `<div class="grid-servidores">${ordenados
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

renderizarHome();
