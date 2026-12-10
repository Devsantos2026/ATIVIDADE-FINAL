# Parte 3 — Interface / UI e acessibilidade

**Responsável:** _preencher_
**Branch:** `feat/parte-3-interface`
**Arquivos que você vai alterar:** `frontend/index.html`, `frontend/js/ui.js`, `frontend/css/style.css`

## Sua tarefa

Melhorar a **acessibilidade** da interface: leitores de tela precisam anunciar os avisos, os botões de ícone precisam ter nome, e a navegação por teclado precisa mostrar onde o foco está.

### 1. `frontend/index.html`

**a)** Localize a linha do toast (perto da linha 107) e troque:

```html
<div id="toast" class="toast hidden"></div>
```

por:

```html
<div id="toast" class="toast hidden" role="status" aria-live="polite"></div>
```

**b)** Localize a linha do carregamento (perto da linha 108) e troque:

```html
<div id="loading" class="loading">Carregando estoque…</div>
```

por:

```html
<div id="loading" class="loading" role="status" aria-live="polite">Carregando estoque…</div>
```

**c)** Nos botões de fechar, adicione `aria-label`.

Troque:

```html
<button class="icon" id="sp-close" title="Fechar (Esc)">✕</button>
```

por:

```html
<button class="icon" id="sp-close" title="Fechar (Esc)" aria-label="Fechar painel da prateleira">✕</button>
```

E troque:

```html
<button class="icon" id="dash-close" title="Fechar aplicativo">✕</button>
```

por:

```html
<button class="icon" id="dash-close" title="Fechar aplicativo" aria-label="Fechar painel de controle">✕</button>
```

### 2. `frontend/js/ui.js`

No template dos itens (perto das linhas 55 e 56), adicione `aria-label` nos dois campos:

```html
<input class="mv-qty" type="number" min="1" step="1" value="1" title="Quantidade" aria-label="Quantidade da movimentação">
<input class="mv-price" type="number" min="0" step="0.01" placeholder="novo R$" title="Novo valor unitário (opcional, só na entrada)" aria-label="Novo valor unitário (opcional)">
```

### 3. `frontend/css/style.css`

Adicione no **final do arquivo**:

```css
/* Acessibilidade: foco visível para navegação por teclado (parte 3) */
button:focus-visible,
input:focus-visible,
select:focus-visible,
a:focus-visible {
  outline: 2px solid #ffc928;
  outline-offset: 2px;
}
```

## Como testar

```powershell
cd backend
python -m venv venv
venv\Scripts\activate
pip install -r requirements.txt
python run.py
```

Abra http://127.0.0.1:5000 e:

1. Pressione **Tab** várias vezes — o elemento em foco deve ganhar um contorno amarelo.
2. Adicione/remova um item — o aviso (toast) deve aparecer normalmente.
3. Abra o painel da prateleira e o dashboard — os botões de fechar devem funcionar.

## Preparação para o commit

```powershell
git clone https://github.com/jose75junior55-max/ATIVIDADE-FINAL.git
cd ATIVIDADE-FINAL
git config user.name "SEU NOME"
git config user.email "SEU EMAIL DO GITHUB"
git checkout -b feat/parte-3-interface
```

> Use o e-mail cadastrado na sua conta GitHub (ou `seu-usuario@users.noreply.github.com`).

## Enviar

```powershell
git add frontend/index.html frontend/js/ui.js frontend/css/style.css
git commit -m "feat(ui): melhora acessibilidade dos painéis e avisos"
git push -u origin feat/parte-3-interface
```

Depois, abra o **Pull Request**:

1. Abra o link que aparece no terminal.
2. Confirme **base: `main`** e **compare: `feat/parte-3-interface`**.
3. Clique em **Create pull request** e avise o responsável do repositório.

## Checklist

- [ ] Toast e carregamento com `role="status"` e `aria-live`
- [ ] Botões de fechar com `aria-label`
- [ ] Campos de movimentação com `aria-label`
- [ ] Foco visível ao navegar com Tab
- [ ] Interface continua funcionando
- [ ] Commit enviado na branch `feat/parte-3-interface`
- [ ] Pull Request aberto
