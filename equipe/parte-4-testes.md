# Parte 4 — Testes / QA

**Responsável:** _preencher_
**Branch:** `feat/parte-4-testes`
**Arquivo que você vai alterar:** `backend/tests/test_api.py`

## Sua tarefa

Adicionar **4 testes automatizados** para cobrir casos de erro que ainda não são testados:

1. corpo JSON inválido;
2. tipo de movimentação inválido e quantidade ausente;
3. edição com nome vazio;
4. limite do histórico de movimentações.

### 1. Abra `backend/tests/test_api.py`

Localize o final da classe `ApiTests` — o último teste é `test_patch` (perto da linha 88). **Depois dele e antes do `if __name__`,** adicione os métodos abaixo com a mesma indentação dos outros testes:

```python
    def test_invalid_json_body(self):
        r = self.c.post("/api/items", data="isto nao e json", content_type="application/json")
        self.assertEqual(r.status_code, 422)

    def test_movement_rejects_invalid_kind_and_missing_quantity(self):
        iid = self.add().get_json()["id"]
        r = self.c.post(f"/api/items/{iid}/movement", json={"kind": "transferencia", "quantity": 1})
        self.assertEqual(r.status_code, 422)
        r = self.c.post(f"/api/items/{iid}/movement", json={"kind": "entrada"})
        self.assertEqual(r.status_code, 422)

    def test_patch_rejects_empty_name(self):
        iid = self.add().get_json()["id"]
        r = self.c.patch(f"/api/items/{iid}", json={"name": "   "})
        self.assertEqual(r.status_code, 422)

    def test_movements_limit_is_clamped(self):
        self.add("A")
        self.add("B")
        self.assertEqual(len(self.c.get("/api/movements?limit=1").get_json()), 1)
        self.assertEqual(len(self.c.get("/api/movements?limit=0").get_json()), 1)
        self.assertEqual(len(self.c.get("/api/movements?limit=abc").get_json()), 2)
```

## Como rodar os testes

```powershell
cd backend
python -m venv venv
venv\Scripts\activate
pip install -r requirements.txt
python -m unittest discover -s tests -v
```

Todos os testes (os antigos + os 4 novos) devem passar. O resultado esperado termina com **`OK`**.

> Se algum teste antigo falhar antes de você mexer em qualquer coisa, avise o responsável: pode ser ambiente (Python/Flask) e não o seu código.

## Preparação para o commit

```powershell
git clone https://github.com/jose75junior55-max/ATIVIDADE-FINAL.git
cd ATIVIDADE-FINAL
git config user.name "SEU NOME"
git config user.email "SEU EMAIL DO GITHUB"
git checkout -b feat/parte-4-testes
```

> Use o e-mail cadastrado na sua conta GitHub (ou `seu-usuario@users.noreply.github.com`).

## Enviar

```powershell
git add backend/tests/test_api.py
git commit -m "test(api): cobre erros de validação e limite do histórico"
git push -u origin feat/parte-4-testes
```

Depois, abra o **Pull Request**:

1. Abra o link que aparece no terminal.
2. Confirme **base: `main`** e **compare: `feat/parte-4-testes`**.
3. Clique em **Create pull request** e avise o responsável do repositório.

## Checklist

- [ ] Os 4 testes novos foram adicionados
- [ ] `python -m unittest discover -s tests -v` termina com `OK`
- [ ] Nenhum arquivo do sistema foi alterado além do teste
- [ ] Commit enviado na branch `feat/parte-4-testes`
- [ ] Pull Request aberto
