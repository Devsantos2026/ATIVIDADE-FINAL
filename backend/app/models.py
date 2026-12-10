"""Camada de modelo: regras de negócio e consultas SQL do estoque."""
import math

from .db import get_db

SLOTS_PER_SHELF = 12  # 3 níveis x 4 posições


class AppError(Exception):
    status = 400

    def __init__(self, message):
        super().__init__(message)
        self.message = message


class NotFound(AppError):
    status = 404


class Conflict(AppError):
    status = 409


class Invalid(AppError):
    status = 422


# ---------- validação ----------
def parse_name(value):
    name = str(value or "").strip()
    if not name:
        raise Invalid("Informe o nome do item.")
    if len(name) > 60:
        raise Invalid("O nome deve ter no máximo 60 caracteres.")
    return name


def parse_quantity(value, minimum=1):
    try:
        qty = int(value)
        if str(value).strip() != str(qty) and not isinstance(value, int):
            raise ValueError
    except (TypeError, ValueError):
        raise Invalid("Quantidade inválida (use um número inteiro).")
    if qty < minimum:
        raise Invalid(f"A quantidade deve ser pelo menos {minimum}.")
    if qty > 1_000_000:
        raise Invalid("Quantidade acima do limite permitido.")
    return qty


def parse_price_cents(value):
    try:
        price = float(str(value).replace(",", "."))
    except (TypeError, ValueError):
        raise Invalid("Valor inválido.")
    if not math.isfinite(price) or price < 0:
        raise Invalid("O valor não pode ser negativo.")
    if price > 10_000_000:
        raise Invalid("Valor acima do limite permitido.")
    return round(price * 100)


# ---------- serialização ----------
def _item(row):
    return {
        "id": row["id"],
        "shelf_id": row["shelf_id"],
        "slot": row["slot"],
        "name": row["name"],
        "quantity": row["quantity"],
        "unit_price": row["price_cents"] / 100,
        "total": row["quantity"] * row["price_cents"] / 100,
        "updated_at": row["updated_at"],
    }


def _log(item_name, shelf_code, kind, quantity, price_cents):
    get_db().execute(
        "INSERT INTO movements (item_name, shelf_code, kind, quantity, price_cents)"
        " VALUES (?, ?, ?, ?, ?)",
        (item_name, shelf_code, kind, quantity, price_cents),
    )


# ---------- prateleiras ----------
def list_shelves():
    db = get_db()
    shelves = [dict(r) for r in db.execute("SELECT * FROM shelves ORDER BY id")]
    by_id = {s["id"]: s for s in shelves}
    for s in shelves:
        s["items"] = []
        s["capacity"] = SLOTS_PER_SHELF
    for row in db.execute("SELECT * FROM items ORDER BY shelf_id, slot"):
        by_id[row["shelf_id"]]["items"].append(_item(row))
    return shelves


def get_shelf(shelf_id):
    row = get_db().execute("SELECT * FROM shelves WHERE id = ?", (shelf_id,)).fetchone()
    if row is None:
        raise NotFound("Prateleira não encontrada.")
    return row


# ---------- itens ----------
def get_item(item_id):
    row = get_db().execute("SELECT * FROM items WHERE id = ?", (item_id,)).fetchone()
    if row is None:
        raise NotFound("Item não encontrado.")
    return row


def create_item(shelf_id, name, quantity, unit_price):
    db = get_db()
    shelf = get_shelf(shelf_id)
    name = parse_name(name)
    qty = parse_quantity(quantity, minimum=1)
    cents = parse_price_cents(unit_price)

    used = {r["slot"] for r in db.execute("SELECT slot FROM items WHERE shelf_id = ?", (shelf_id,))}
    free = next((s for s in range(SLOTS_PER_SHELF) if s not in used), None)
    if free is None:
        raise Conflict(f"A prateleira {shelf['code']} está cheia ({SLOTS_PER_SHELF} posições).")

    cur = db.execute(
        "INSERT INTO items (shelf_id, slot, name, quantity, price_cents) VALUES (?, ?, ?, ?, ?)",
        (shelf_id, free, name, qty, cents),
    )
    _log(name, shelf["code"], "cadastro", qty, cents)
    db.commit()
    return _item(get_item(cur.lastrowid))


def move_item(item_id, kind, quantity, unit_price=None):
    """Entrada (soma) ou saída (subtrai) de unidades de um item existente."""
    if kind not in ("entrada", "saida"):
        raise Invalid("Tipo de movimentação inválido.")
    db = get_db()
    item = get_item(item_id)
    shelf = get_shelf(item["shelf_id"])
    qty = parse_quantity(quantity, minimum=1)
    cents = item["price_cents"]

    if kind == "saida":
        if qty > item["quantity"]:
            raise Conflict(f"Estoque insuficiente: há apenas {item['quantity']} un. em {item['name']}.")
        new_qty = item["quantity"] - qty
    else:
        new_qty = item["quantity"] + qty
        if unit_price not in (None, ""):
            cents = parse_price_cents(unit_price)

    db.execute(
        "UPDATE items SET quantity = ?, price_cents = ?, updated_at = datetime('now') WHERE id = ?",
        (new_qty, cents, item_id),
    )
    _log(item["name"], shelf["code"], kind, qty, cents)
    db.commit()
    return _item(get_item(item_id))


def update_item(item_id, name=None, unit_price=None):
    db = get_db()
    item = get_item(item_id)
    new_name = parse_name(name) if name is not None else item["name"]
    cents = parse_price_cents(unit_price) if unit_price is not None else item["price_cents"]
    db.execute(
        "UPDATE items SET name = ?, price_cents = ?, updated_at = datetime('now') WHERE id = ?",
        (new_name, cents, item_id),
    )
    db.commit()
    return _item(get_item(item_id))


def delete_item(item_id):
    db = get_db()
    item = get_item(item_id)
    shelf = get_shelf(item["shelf_id"])
    db.execute("DELETE FROM items WHERE id = ?", (item_id,))
    _log(item["name"], shelf["code"], "remocao", item["quantity"], item["price_cents"])
    db.commit()


# ---------- relatórios ----------
def summary():
    db = get_db()
    tot = db.execute(
        "SELECT COUNT(*) AS skus, COALESCE(SUM(quantity),0) AS units,"
        " COALESCE(SUM(quantity*price_cents),0) AS cents FROM items"
    ).fetchone()
    per_shelf = [
        {
            "shelf_id": r["id"],
            "code": r["code"],
            "name": r["name"],
            "skus": r["skus"],
            "units": r["units"],
            "value": r["cents"] / 100,
        }
        for r in db.execute(
            "SELECT s.id, s.code, s.name, COUNT(i.id) AS skus,"
            " COALESCE(SUM(i.quantity),0) AS units,"
            " COALESCE(SUM(i.quantity*i.price_cents),0) AS cents"
            " FROM shelves s LEFT JOIN items i ON i.shelf_id = s.id GROUP BY s.id ORDER BY s.id"
        )
    ]
    return {
        "skus": tot["skus"],
        "units": tot["units"],
        "total_value": tot["cents"] / 100,
        "shelves": per_shelf,
    }


def list_movements(limit=30):
    limit = max(1, min(int(limit), 200))
    rows = get_db().execute(
        "SELECT * FROM movements ORDER BY id DESC LIMIT ?", (limit,)
    ).fetchall()
    return [
        {
            "id": r["id"],
            "item_name": r["item_name"],
            "shelf_code": r["shelf_code"],
            "kind": r["kind"],
            "quantity": r["quantity"],
            "unit_price": r["price_cents"] / 100,
            "created_at": r["created_at"],
        }
        for r in rows
    ]
