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

const tabComuns = document.getElementById("tab-comuns");
const tabVip = document.getElementById("tab-vip");
const secaoComuns = document.getElementById("secao-comuns");
const secaoVip = document.getElementById("secao-vip");
const aviso = document.getElementById("aviso-confirmacao");

function mostrarAviso(texto) {
  aviso.textContent = texto;
  aviso.style.display = "block";
}

tabComuns.addEventListener("click", () => {
  tabComuns.classList.add("ativa");
  tabVip.classList.remove("ativa");
  secaoComuns.style.display = "block";
  secaoVip.style.display = "none";
});

tabVip.addEventListener("click", () => {
  tabVip.classList.add("ativa");
  tabComuns.classList.remove("ativa");
  secaoVip.style.display = "block";
  secaoComuns.style.display = "none";
});

async function carregarPlanos() {
  try {
    const resp = await fetch("./data/planos.json");
    const data = await resp.json();
    renderizarComuns(data.pacotes_avulsos || []);
    renderizarVip(data.vip_mensal || {});
  } catch (_) {
    renderizarComuns([
      { id: "impulso-3d", nome: "Impulso Rápido", preco: "R$ 4,90", duracao: "3 dias", destaque: "Teste rápido de visibilidade" },
      { id: "semana-7d", nome: "Destaque Semanal", preco: "R$ 9,90", duracao: "7 dias", destaque: "1 semana inteira no radar" },
      { id: "quinzena-15d", nome: "Quinzena Ativa", preco: "R$ 17,90", duracao: "15 dias", destaque: "Mais tempo de vitrine" },
      { id: "mes-30d", nome: "Mês Completo", preco: "R$ 29,90", duracao: "30 dias", destaque: "Melhor custo-benefício mensal" }
    ]);
  }
}

function renderizarComuns(pacotes) {
  const grid = document.getElementById("grid-pacotes");
  grid.innerHTML = pacotes
    .map(
      (p) => `
      <article class="plano-card">
        <div>
          <div style="font-weight:700; font-size:1.05rem;">${p.nome}</div>
          <div class="preco-destaque" style="margin:6px 0;">${p.preco}</div>
          <div style="font-size:0.86rem; color:#fecaca; margin-bottom:6px;">Duração: ${p.duracao}</div>
          <p style="font-size:0.84rem; color:var(--texto-suave);">${p.destaque}</p>
        </div>
        <button type="button" class="btn-vermelho btn-escolher" data-nome="${p.nome}" data-duracao="${p.duracao}">
          Selecionar pacote
        </button>
      </article>
    `
    )
    .join("");

  grid.querySelectorAll(".btn-escolher").forEach((btn) => {
    btn.addEventListener("click", () => {
      const nome = btn.getAttribute("data-nome");
      const duracao = btn.getAttribute("data-duracao");
      mostrarAviso(`Pacote "${nome}" (${duracao}) selecionado. Integre seu gateway Pix/pagamento ou script externo para concluir a confirmação.`);
    });
  });
}

function renderizarVip(vip) {
  const box = document.getElementById("conteudo-vip");
  const preco = vip.preco || "R$ 19,90/mês";
  const duracaoServidor = vip.duracao_servidor || "30 dias por servidor publicado";
  const beneficios = vip.beneficios || [
    "Acesso a conteúdo exclusivo VIP",
    "Servidores ficam no topo acima dos comuns",
    "Cada servidor publicado fica disponível por 30 dias"
  ];

  box.innerHTML = `
    <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:10px;">
      <div>
        <span class="badge-vip">VIP MENSAL</span>
        <h2 style="margin-top:6px;">Acesso VIP & Conteúdo Exclusivo</h2>
      </div>
      <div class="preco-destaque">${preco}</div>
    </div>
    <p style="margin-top:10px; font-size:0.9rem; color:#fecaca;">
      Tempo dos seus servidores publicados: <strong>${duracaoServidor}</strong>.
    </p>
    <ul style="margin:12px 0 18px 18px; display:flex; flex-direction:column; gap:6px; color:var(--texto-suave); font-size:0.9rem;">
      ${beneficios.map((b) => `<li>${b}</li>`).join("")}
    </ul>
    <button id="btn-ativar-vip" type="button" class="btn-vermelho">
      Ativar VIP na sessão atual
    </button>
  `;

  document.getElementById("btn-ativar-vip").addEventListener("click", () => {
    const atual = obterSessaoUsuario() || { email: "membro@diretoriobr.local", vip: false, publicacoes_realizadas: 0 };
    atual.vip = true;
    localStorage.setItem(CHAVE_USUARIO, JSON.stringify(atual));
    mostrarAviso("VIP ativado na sua sessão local! Seus próximos servidores publicados terão badge VIP no topo e prazo de 30 dias.");
  });
}

carregarPlanos();
