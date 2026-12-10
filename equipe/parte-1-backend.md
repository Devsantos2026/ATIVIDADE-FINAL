# Parte 1 — Backend / API (Flask)

**Responsável:** _preencher_
**Branch:** `feat/parte-1-backend`
**Arquivos que você vai alterar:** `backend/app/models.py`, `backend/app/routes.py`

## Sua tarefa

Adicionar a rota **`GET /api/items/<id>`**, que retorna os dados de um item específico do estoque. Hoje a API lista prateleiras, mas não permite consultar um item pelo ID.

### 1. Abra `backend/app/models.py`

Localize a função `get_item` (perto da linha 108) e, **logo depois dela**, adicione:

```python
def item_detail(item_id):
    """Retorna um item específico já serializado para a API."""
    return _item(get_item(item_id))
```

### 2. Abra `backend/app/routes.py`

Localize a rota `create_item` (linha 41) e, **logo depois dela**, adicione:

```python
@api.get("/items/<int:item_id>")
def item_detail(item_id):
    return jsonify(models.item_detail(item_id))
```

> Se o item não existir, a função `get_item` já lança `NotFound` e a API responde **404** automaticamente.

## Como testar

```powershell
cd backend
python -m venv venv
venv\Scripts\activate
pip install -r requirements.txt
python run.py
```

Abra no navegador:

- http://127.0.0.1:5000/api/items/1 → deve retornar o JSON de um item
- http://127.0.0.1:5000/api/items/9999 → deve retornar erro 404
- http://127.0.0.1:5000 → o site deve continuar funcionando

## Preparação para o commit

```powershell
git clone https://github.com/jose75junior55-max/ATIVIDADE-FINAL.git
cd ATIVIDADE-FINAL
git config user.name "SEU NOME"
git config user.email "SEU EMAIL DO GITHUB"
git checkout -b feat/parte-1-backend
```

> Use o e-mail cadastrado na sua conta GitHub (ou `seu-usuario@users.noreply.github.com`), senão o commit não aparece no seu perfil.

## Enviar

```powershell
git add backend/app/models.py backend/app/routes.py
git commit -m "feat(api): adiciona rota de consulta de item por id"
git push -u origin feat/parte-1-backend
```

Depois, abra o **Pull Request**:

1. O terminal mostra um link — abra no navegador.
2. Confirme **base: `main`** e **compare: `feat/parte-1-backend`**.
3. Clique em **Create pull request** e avise o responsável do repositório.

## Checklist

- [ ] Rota `GET /api/items/1` retorna 200 com o JSON do item
- [ ] Rota `GET /api/items/9999` retorna 404
- [ ] O site continua abrindo normalmente
- [ ] Commit enviado na branch `feat/parte-1-backend`
- [ ] Pull Request aberto
