"""Dados iniciais: layout da sala (8 prateleiras) e alguns itens de exemplo."""
import math

from .db import get_db

# Fileira de trás (z=-9) olha para +z; fileira da frente (z=+7) olha para -z.
SHELVES = [
    ("A1", "Bebidas", -12, -9, 0),
    ("A2", "Mercearia", -4, -9, 0),
    ("A3", "Limpeza", 4, -9, 0),
    ("A4", "Higiene", 12, -9, 0),
    ("B1", "Enlatados", -12, 7, math.pi),
    ("B2", "Snacks", -4, 7, math.pi),
    ("B3", "Padaria", 4, 7, math.pi),
    ("B4", "Diversos", 12, 7, math.pi),
]

DEMO_ITEMS = {
    "A1": [("Refrigerante Cola 2L", 48, 8.9), ("Suco de Laranja 1L", 30, 6.5), ("Água Mineral 500ml", 120, 2.0)],
    "A2": [("Arroz 5kg", 25, 28.9), ("Feijão 1kg", 40, 8.5), ("Macarrão 500g", 60, 4.2)],
    "A3": [("Detergente 500ml", 70, 2.8), ("Sabão em Pó 1kg", 22, 12.9)],
    "A4": [("Sabonete", 90, 1.9), ("Shampoo 350ml", 18, 15.5)],
    "B1": [("Milho em Lata", 55, 4.3), ("Atum em Lata", 35, 9.9)],
    "B2": [("Batata Chips", 44, 7.5), ("Biscoito Recheado", 80, 3.9)],
}


def seed_if_empty(with_demo_items=True):
    db = get_db()
    if db.execute("SELECT COUNT(*) FROM shelves").fetchone()[0] > 0:
        return
    for code, name, x, z, rot in SHELVES:
        db.execute(
            "INSERT INTO shelves (code, name, pos_x, pos_z, rotation) VALUES (?, ?, ?, ?, ?)",
            (code, name, x, z, rot),
        )
    if with_demo_items:
        ids = {r["code"]: r["id"] for r in db.execute("SELECT id, code FROM shelves")}
        for code, items in DEMO_ITEMS.items():
            for slot, (name, qty, price) in enumerate(items):
                db.execute(
                    "INSERT INTO items (shelf_id, slot, name, quantity, price_cents) VALUES (?, ?, ?, ?, ?)",
                    (ids[code], slot, name, qty, round(price * 100)),
                )
    db.commit()
