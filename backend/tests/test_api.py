import os
import sys
import tempfile
import unittest

sys.path.insert(0, os.path.join(os.path.dirname(__file__), ".."))

from app import create_app  # noqa: E402


class ApiTests(unittest.TestCase):
    def setUp(self):
        fd, self.path = tempfile.mkstemp(suffix=".db")
        os.close(fd)
        os.unlink(self.path)
        self.app = create_app({"DATABASE": self.path, "SEED_DEMO_ITEMS": False, "TESTING": True})
        self.c = self.app.test_client()
        self.shelf = self.c.get("/api/shelves").get_json()[0]["id"]

    def tearDown(self):
        if os.path.exists(self.path):
            os.unlink(self.path)

    def add(self, name="Caixa", qty=10, price=2.5, shelf=None):
        return self.c.post("/api/items", json={
            "shelf_id": shelf or self.shelf, "name": name, "quantity": qty, "unit_price": price})

    def test_seed_creates_eight_shelves(self):
        self.assertEqual(len(self.c.get("/api/shelves").get_json()), 8)

    def test_create_and_persist(self):
        r = self.add("Arroz", 5, 20)
        self.assertEqual(r.status_code, 201)
        self.assertEqual(r.get_json()["total"], 100)
        # nova app apontando para o mesmo arquivo => dado persistiu
        again = create_app({"DATABASE": self.path, "SEED_DEMO_ITEMS": False}).test_client()
        items = again.get("/api/shelves").get_json()[0]["items"]
        self.assertEqual(items[0]["name"], "Arroz")

    def test_validation(self):
        self.assertEqual(self.add("", 1, 1).status_code, 422)
        self.assertEqual(self.add("x", 0, 1).status_code, 422)
        self.assertEqual(self.add("x", "abc", 1).status_code, 422)
        self.assertEqual(self.add("x", 1, -3).status_code, 422)
        self.assertEqual(self.add("x", 1, "1,50").get_json()["unit_price"], 1.5)
        self.assertEqual(self.c.post("/api/items", json={"shelf_id": 999, "name": "a",
                         "quantity": 1, "unit_price": 1}).status_code, 404)

    def test_movements_in_and_out(self):
        iid = self.add(qty=10, price=2).get_json()["id"]
        r = self.c.post(f"/api/items/{iid}/movement", json={"kind": "entrada", "quantity": 5, "unit_price": 3})
        self.assertEqual(r.get_json()["quantity"], 15)
        self.assertEqual(r.get_json()["unit_price"], 3)
        r = self.c.post(f"/api/items/{iid}/movement", json={"kind": "saida", "quantity": 4})
        self.assertEqual(r.get_json()["quantity"], 11)
        r = self.c.post(f"/api/items/{iid}/movement", json={"kind": "saida", "quantity": 99})
        self.assertEqual(r.status_code, 409)

    def test_delete_and_history(self):
        iid = self.add("Leite", 3, 5).get_json()["id"]
        self.assertEqual(self.c.delete(f"/api/items/{iid}").status_code, 204)
        self.assertEqual(self.c.delete(f"/api/items/{iid}").status_code, 404)
        kinds = [m["kind"] for m in self.c.get("/api/movements").get_json()]
        self.assertEqual(kinds, ["remocao", "cadastro"])

    def test_summary(self):
        self.add("A", 2, 10)
        self.add("B", 3, 5)
        s = self.c.get("/api/summary").get_json()
        self.assertEqual((s["skus"], s["units"], s["total_value"]), (2, 5, 35))

    def test_shelf_full(self):
        for i in range(12):
            self.assertEqual(self.add(f"i{i}").status_code, 201)
        self.assertEqual(self.add("extra").status_code, 409)

    def test_slot_is_reused_after_delete(self):
        a = self.add("a").get_json()
        self.add("b")
        self.c.delete(f"/api/items/{a['id']}")
        self.assertEqual(self.add("c").get_json()["slot"], 0)

    def test_avatar_route(self):
        r = self.c.get("/api/avatar")
        self.assertEqual(r.status_code, 200)
        self.assertIn("url", r.get_json())

    def test_patch(self):
        iid = self.add("Velho", 1, 1).get_json()["id"]
        r = self.c.patch(f"/api/items/{iid}", json={"name": "Novo", "unit_price": 9.99})
        self.assertEqual((r.get_json()["name"], r.get_json()["unit_price"]), ("Novo", 9.99))


if __name__ == "__main__":
    unittest.main()
