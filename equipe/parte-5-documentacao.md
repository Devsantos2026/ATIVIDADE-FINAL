# Parte 5 — Documentação e integração

**Responsável:** _preencher_
**Branch:** `feat/parte-5-documentacao`
**Arquivo que você vai alterar:** `README.md`

## Sua tarefa

Atualizar a documentação do projeto: preencher a tabela de integrantes (agora com **5 pessoas**) e adicionar uma seção **"Como contribuir"** com o passo a passo para colaboradores.

### 1. Abra `README.md`

**a)** Localize a seção `## Integrantes e papéis` e substitua a tabela inteira por:

```markdown
| Integrante | Conta GitHub | Papel |
|---|---|---|
| _Nome 1_ | @git_joaovitor | Backend: modelo de dados, API REST e testes |
| _Nome 2_ | @usuario2 | Frontend 3D: cena Three.js, avatar e colisão |
| _Nome 3_ | @usuario3 | Frontend UI: painel de itens, dashboard e estilos |
| _Nome 4_ | @usuario4 | Testes, QA e revisão de Pull Requests |
| _Nome 5_ | @usuario5 | Documentação, deploy e integração |
```

> **Não apague os dados de quem já preencheu** (ex.: `@git_joaovitor`). Complete apenas as linhas que ainda estão com `_Nome`/`@usuario`.

**b)** Localize a seção `## Fluxo de Git (obrigatório)` (perto da linha 106). **Depois dela**, adicione:

````markdown
## Como contribuir (colaboradores)

1. Aceite o convite de colaborador no GitHub.
2. Clone o repositório:
   ```bash
   git clone https://github.com/jose75junior55-max/ATIVIDADE-FINAL.git
   cd ATIVIDADE-FINAL
   ```
3. Configure sua identidade (o e-mail precisa ser o da sua conta GitHub):
   ```bash
   git config user.name "Seu Nome"
   git config user.email "seu-email@exemplo.com"
   ```
4. Crie uma branch para a sua parte:
   ```bash
   git checkout -b feat/minha-parte
   ```
5. Faça as alterações, teste e envie:
   ```bash
   git add -A
   git commit -m "feat: descreva sua alteração"
   git push -u origin feat/minha-parte
   ```
6. Abra um **Pull Request** no GitHub (base `main`) e peça a revisão do responsável.

Cada colaborador tem um guia próprio na pasta [`equipe/`](equipe/).
````

**c)** Na tabela `## API REST`, adicione a linha da rota criada na Parte 1 (somente se essa parte já tiver sido mesclada):

```markdown
| GET | `/api/items/<id>` | consulta um item específico |
```

### 2. Atualize também (opcional, mas recomendado)

No final do README, adicione uma seção com o status do projeto:

```markdown
## Status da entrega

- [x] Backend Flask + SQLite
- [x] Frontend 3D com Three.js
- [x] API REST documentada
- [x] Testes automatizados
- [x] Repositório publicado no GitHub
```

## Como testar

A documentação não altera o código. Para conferir:

1. Abra o README no GitHub e veja se a formatação ficou correta.
2. Confirme que todos os links funcionam.

## Preparação para o commit

```powershell
git clone https://github.com/jose75junior55-max/ATIVIDADE-FINAL.git
cd ATIVIDADE-FINAL
git config user.name "SEU NOME"
git config user.email "SEU EMAIL DO GITHUB"
git checkout -b feat/parte-5-documentacao
```

> Use o e-mail cadastrado na sua conta GitHub (ou `seu-usuario@users.noreply.github.com`).

## Enviar

```powershell
git add README.md
git commit -m "docs: atualiza equipe, contribuição e status da entrega"
git push -u origin feat/parte-5-documentacao
```

Depois, abra o **Pull Request**:

1. Abra o link que aparece no terminal.
2. Confirme **base: `main`** e **compare: `feat/parte-5-documentacao`**.
3. Clique em **Create pull request** e avise o responsável do repositório.

## Checklist

- [ ] Tabela de integrantes com as 5 pessoas reais
- [ ] Seção "Como contribuir" adicionada
- [ ] Link para a pasta `equipe/` funcionando
- [ ] README renderizando corretamente no GitHub
- [ ] Commit enviado na branch `feat/parte-5-documentacao`
- [ ] Pull Request aberto
