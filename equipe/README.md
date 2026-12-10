# Divisão do projeto em 5 partes

Este diretório contém **um guia por colaborador**. Cada pessoa recebe o seu arquivo, faz a tarefa da sua área e envia o commit para o repositório.

> **Importante:** não divida o projeto em pastas/arquivos separados. O repositório é **um só** — cada colaborador clona o projeto completo e altera apenas os arquivos da sua parte. É isso que permite que todos commitem sem quebrar o sistema.

## As 5 partes

| Parte | Área | Arquivos que a pessoa altera | Branch sugerida |
|---|---|---|---|
| 1 | Backend / API | `backend/app/models.py`, `backend/app/routes.py` | `feat/parte-1-backend` |
| 2 | Cena 3D | `frontend/js/warehouse.js` | `feat/parte-2-cena-3d` |
| 3 | Interface / UI | `frontend/index.html`, `frontend/js/ui.js`, `frontend/css/style.css` | `feat/parte-3-interface` |
| 4 | Testes / QA | `backend/tests/test_api.py` | `feat/parte-4-testes` |
| 5 | Documentação | `README.md` | `feat/parte-5-documentacao` |

## Arquivos para enviar

- `parte-1-backend.md` → colaborador de backend
- `parte-2-cena-3d.md` → colaborador da cena 3D
- `parte-3-interface.md` → colaborador da interface
- `parte-4-testes.md` → colaborador de testes
- `parte-5-documentacao.md` → colaborador de documentação

Cada guia é **autossuficiente**: contém a preparação (aceitar convite, clonar, configurar) e a tarefa daquela pessoa.

## Pré-requisitos para todos

1. Ter aceitado o convite de colaborador no GitHub.
2. Ter o **Git** instalado (`git --version` deve funcionar).
3. Para as partes 1, 4 e para testar o site: **Python 3.10+**.
4. Para as partes 2 e 3: um navegador (Chrome/Edge/Firefox).

## Ordem recomendada

As partes 1 a 4 são independentes entre si. A parte 5 (documentação) deve ser a última, para registrar o estado final. Depois de cada Pull Request aprovado, o responsável do repositório faz o merge.
