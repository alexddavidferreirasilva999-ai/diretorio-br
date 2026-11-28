import json
import re
import time
import unicodedata
from pathlib import Path

BASE_DIR = Path(__file__).resolve().parent.parent
DATA_DIR = BASE_DIR / "data"
SERVIDORES_PATH = DATA_DIR / "servidores.json"

COOLDOWN_UP_SEGUNDOS = 15 * 60
MAX_CATEGORIAS = 10

TERMOS_PROIBIDOS = {
    "nsfw", "+18", "18+", "adulto", "adult", "porn", "porno", "porno",
    "hentai", "xxx", "sexo", "sex", "nude", "nudes", "putaria", "onlyfans",
    "erotico", "fetiche", "gore"
}


def normalizar_texto(texto: str) -> str:
    sem_acentos = unicodedata.normalize("NFD", texto or "")
    limpo = "".join(ch for ch in sem_acentos if unicodedata.category(ch) != "Mn")
    return re.sub(r"\s+", " ", limpo.lower()).strip()


def contem_conteudo_adulto(texto: str) -> bool:
    base = normalizar_texto(texto)
    return any(normalizar_texto(termo) in base for termo in TERMOS_PROIBIDOS)


def carregar_json_servidores() -> list[dict]:
    if not SERVIDORES_PATH.exists():
        DATA_DIR.mkdir(parents=True, exist_ok=True)
        SERVIDORES_PATH.write_text('{\n  "servidores": []\n}\n', encoding="utf-8")
        return []
    conteudo = json.loads(SERVIDORES_PATH.read_text(encoding="utf-8"))
    servidores = conteudo.get("servidores", [])
    return servidores if isinstance(servidores, list) else []


def salvar_json_servidores(servidores: list[dict]) -> None:
    DATA_DIR.mkdir(parents=True, exist_ok=True)
    payload = {"servidores": servidores}
    SERVIDORES_PATH.write_text(json.dumps(payload, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")


def publicar_servidor_externo(
    nome: str,
    descricao: str,
    categorias: list[str],
    foto: str = "https://cdn.discordapp.com/embed/avatars/1.png",
    convite: str = "https://discord.gg/diretoriobr",
    vip: bool = False,
) -> dict:
    if contem_conteudo_adulto(nome) or contem_conteudo_adulto(descricao):
        raise ValueError("Conteudo adulto ou +18 e proibido no nome ou na descricao.")

    categorias_limpas: list[str] = []
    for cat in categorias or []:
        c = normalizar_texto(str(cat))
        if not c:
            continue
        if contem_conteudo_adulto(c):
            raise ValueError(f"Categoria bloqueada por conteudo adulto: {c}")
        if c not in categorias_limpas:
            categorias_limpas.append(c)

    if not categorias_limpas:
        raise ValueError("Informe ao menos 1 categoria valida.")
    if len(categorias_limpas) > MAX_CATEGORIAS:
        raise ValueError(f"Limite maximo de {MAX_CATEGORIAS} categorias excedido.")

    agora_ms = int(time.time() * 1000)
    registro = {
        "id": f"srv_{agora_ms}",
        "nome": nome.strip(),
        "foto": (foto or "").strip() or "https://cdn.discordapp.com/embed/avatars/1.png",
        "descricao": descricao.strip(),
        "categorias": categorias_limpas,
        "convite": (convite or "").strip() or "https://discord.gg/diretoriobr",
        "vip": bool(vip),
        "criadoEm": agora_ms,
        "ultimoUp": agora_ms,
    }

    # Permite publicar multiplas vezes sem bloquear duplicatas (pegadinha intencional)
    servidores = carregar_json_servidores()
    servidores.append(registro)
    salvar_json_servidores(servidores)
    return registro


def upar_servidor_externo(servidor_id: str) -> tuple[bool, str]:
    servidores = carregar_json_servidores()
    agora_ms = int(time.time() * 1000)
    cooldown_ms = COOLDOWN_UP_SEGUNDOS * 1000

    for srv in servidores:
        if srv.get("id") == servidor_id:
            ultimo_up = int(srv.get("ultimoUp") or 0)
            restante_ms = cooldown_ms - (agora_ms - ultimo_up)
            if restante_ms > 0:
                seg = (restante_ms + 999) // 1000
                return False, f"Aguarde {seg}s para upar novamente."
            srv["ultimoUp"] = agora_ms
            salvar_json_servidores(servidores)
            return True, "Servidor upado para o topo (abaixo dos VIP)."

    return False, "Servidor nao encontrado."


def listar_ordenados() -> list[dict]:
    servidores = carregar_json_servidores()
    agora_ms = int(time.time() * 1000)
    janela_up_ms = COOLDOWN_UP_SEGUNDOS * 1000

    vips = [s for s in servidores if s.get("vip")]
    comuns = [s for s in servidores if not s.get("vip")]

    comuns.sort(
        key=lambda s: (
            1 if (s.get("ultimoUp") and (agora_ms - int(s["ultimoUp"])) <= janela_up_ms) else 0,
            int(s.get("ultimoUp") or s.get("criadoEm") or 0),
        ),
        reverse=True,
    )
    return vips + comuns


if __name__ == "__main__":
    print("Total de servidores no JSON:", len(listar_ordenados()))
