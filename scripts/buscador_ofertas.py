import datetime
import json
import os
import subprocess
import sys
import urllib.parse
import urllib.request

BASE_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ARQ_PRODUTOS = os.path.join(BASE_DIR, "data", "produtos.json")
ARQ_CONFIG = os.path.join(BASE_DIR, "data", "config.json")


def carregar_config() -> dict:
    if not os.path.exists(ARQ_CONFIG):
        return {}
    with open(ARQ_CONFIG, "r", encoding="utf-8") as f:
        return json.load(f)


def carregar_produtos_atuais() -> list[dict]:
    if not os.path.exists(ARQ_PRODUTOS):
        return []
    with open(ARQ_PRODUTOS, "r", encoding="utf-8") as f:
        dados = json.load(f)
        return dados.get("produtos", []) if isinstance(dados, dict) else []


def buscar_mercado_livre(termo: str, limite: int = 12, tag_afiliado: str = "") -> list[dict]:
    query = urllib.parse.quote(termo)
    url = f"https://api.mercadolibre.com/sites/MLB/search?q={query}&limit={limite}&sort=relevance"
    req = urllib.request.Request(
        url,
        headers={"User-Agent": "Mozilla/5.0 (RadarOfertasBot/1.0)"},
    )
    with urllib.request.urlopen(req, timeout=15) as resp:
        payload = json.loads(resp.read().decode("utf-8"))

    encontrados = []
    for item in payload.get("results", []):
        preco_atual = float(item.get("price") or 0)
        if preco_atual <= 0:
            continue

        preco_orig = float(item.get("original_price") or preco_atual)
        reviews = item.get("reviews") or {}
        estrelas = float(reviews.get("rating_average") or 4.7)
        total_av = int(reviews.get("total") or item.get("sold_quantity") or 10)

        # Filtra apenas itens bem avaliados
        if estrelas < 4.3:
            continue

        thumb = str(item.get("thumbnail") or "").replace("http://", "https://").replace("-I.jpg", "-O.jpg")
        link = str(item.get("permalink") or "")
        if tag_afiliado and "?" not in link:
            link = f"{link}?matt_tool={urllib.parse.quote(tag_afiliado)}"

        frete = bool((item.get("shipping") or {}).get("free_shipping"))

        encontrados.append({
            "id": f"mlb-{item.get('id')}",
            "titulo": str(item.get("title") or "").strip(),
            "loja": "Mercado Livre",
            "preco_original": round(preco_orig, 2),
            "preco_atual": round(preco_atual, 2),
            "estrelas": round(estrelas, 1),
            "avaliacoes": total_av,
            "frete_gratis": frete,
            "imagem": thumb,
            "link": link,
            "tags": [termo.lower()],
        })

    # Ordena priorizando mais estrelas e menor preco
    encontrados.sort(key=lambda x: (-x["estrelas"], x["preco_atual"]))
    return encontrados[:8]


def salvar_catalogo(produtos: list[dict]) -> None:
    agora = datetime.datetime.now().strftime("%d/%m/%Y %H:%M")
    saida = {
        "atualizado_em": agora,
        "produtos": produtos,
    }
    with open(ARQ_PRODUTOS, "w", encoding="utf-8") as f:
        json.dump(saida, f, ensure_ascii=False, indent=2)


def publicar_github(mensagem: str) -> None:
    try:
        subprocess.run(["git", "-C", BASE_DIR, "add", "data/produtos.json"], check=True)
        subprocess.run(["git", "-C", BASE_DIR, "commit", "-m", mensagem], check=False)
        subprocess.run(["git", "-C", BASE_DIR, "push", "origin", "main"], check=True)
        print("Catalogo atualizado e enviado ao GitHub Pages!")
    except Exception as exc:
        print(f"Aviso ao sincronizar Git: {exc}")


def main() -> None:
    cfg = carregar_config()
    termos = sys.argv[1:] if len(sys.argv) > 1 else ["fone bluetooth", "teclado mecanico", "smartwatch"]
    existentes = {p["id"]: p for p in carregar_produtos_atuais()}

    for termo in termos:
        print(f"Buscando melhores ofertas para: {termo}...")
        try:
            novos = buscar_mercado_livre(termo, tag_afiliado=cfg.get("afiliado_ml", ""))
            for prod in novos:
                existentes[prod["id"]] = prod
            print(f" -> {len(novos)} ofertas selecionadas para '{termo}'.")
        except Exception as exc:
            print(f" -> Erro ao buscar '{termo}': {exc}")

    lista_final = list(existentes.values())
    salvar_catalogo(lista_final)
    print(f"Total de produtos salvos em data/produtos.json: {len(lista_final)}")

    if "--push" in sys.argv:
        publicar_github("Atualiza catalogo de ofertas automaticamente")


if __name__ == "__main__":
    main()
