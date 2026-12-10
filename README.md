# Estoque 3D

Sistema web de **gestão de estoque em 3D**. O estoque é uma sala (galpão) com prateleiras; o usuário controla um
**avatar pelo teclado**, caminha até a prateleira, abre o painel e **adiciona ou remove itens, informando quantidade e valor**.
Todos os dados ficam **persistidos em banco de dados** (nada fixo no JavaScript).

## Integrantes e papéis

| Integrante | Conta GitHub | Papel |
|---|---|---|
| _Nome 1_ | @git_joaovitor | Backend: modelo de dados, API REST e testes |
| _Nome 2_ | @usuario2 | Frontend 3D: cena Three.js, avatar e colisão |
| _Nome 3_ | @Devsantos2026| Frontend UI: painel de itens, dashboard, estilos |
| _Nome 4_ | @usuario4 | Integração, README, revisão de PRs e testes manuais |

> Preencham com os dados reais da equipe antes da entrega.

## Tecnologias

| Camada | Tecnologia |
|---|---|
| Backend | **Flask** (Python) — blueprint de rotas, camada de modelo separada |
| Banco | **SQLite** via driver oficial `sqlite3` (tabelas `shelves`, `items`, `movements`) |
| Frontend | HTML/CSS + JavaScript (módulos ES) + **Three.js** (3D, via CDN) |
| Testes | `unittest` + cliente de teste do Flask |

### Arquitetura (separação de responsabilidades)

```
estoque3d/
├── backend/
│   ├── app/
│   │   ├── __init__.py   # fábrica da aplicação (create_app)
│   │   ├── db.py         # conexão e schema do banco
│   │   ├── models.py     # regras de negócio + consultas SQL (validação, estoque, histórico)
│   │   ├── routes.py     # controladores REST (/api/...)
│   │   └── seed.py       # layout da sala e itens de exemplo
│   ├── tests/test_api.py
│   ├── requirements.txt
│   └── run.py
└── frontend/
    ├── index.html, css/style.css
    └── js/
        ├── main.js       # loop, teclado, câmera, colisão, integração com a API
        ├── warehouse.js  # sala, prateleiras e caixas 3D
        ├── avatar.js     # personagem (capacete, camiseta, jeans, luvas)
        ├── ui.js         # painéis HTML
        └── api.js        # consumo da API
```

## Como rodar localmente

Requisitos: **Python 3.10+** e acesso à internet (o Three.js é carregado do CDN jsDelivr).

```bash
git clone <URL-DO-REPOSITORIO>
cd estoque3d/backend

# 1) ambiente virtual isolado
python -m venv venv
source venv/bin/activate          # Windows: venv\Scripts\activate

# 2) dependências
pip install -r requirements.txt

# 3) executar (cria instance/estoque.db com dados de exemplo na 1ª vez)
python run.py
```

Abra **http://127.0.0.1:5000**.

Rodar os testes: `cd backend && python -m unittest discover -s tests`

Para recomeçar do zero, apague a pasta `instance/`.

## Como usar

| Tecla | Ação |
|---|---|
| `W` `A` `S` `D` / setas | andar (relativo à câmera) |
| `Shift` | correr |
| `Q` / `R` (ou arrastar o mouse) | girar a câmera; roda do mouse = zoom |
| `E` | abrir a prateleira próxima (anel amarelo no chão) |
| `Esc` | fechar painel |

No painel da prateleira:
- **Adicionar novo item**: nome, quantidade e valor unitário.
- **+ Entrada / − Saída**: soma ou subtrai unidades (na entrada pode informar um novo valor). Saída maior que o estoque é bloqueada.
- **Remover**: retira o item da prateleira.
- **Painel & histórico** (topo): totais por prateleira e últimas movimentações.

Cada prateleira comporta 12 posições (3 níveis × 4); as caixas aparecem na prateleira com nome e quantidade.

## API REST

| Método | Rota | Descrição |
|---|---|---|
| GET | `/api/shelves` | prateleiras com seus itens |
| GET | `/api/summary` | totais (SKUs, unidades, valor) e por prateleira |
| GET | `/api/movements?limit=30` | histórico de movimentações |
| POST | `/api/items` | `{shelf_id, name, quantity, unit_price}` |
| POST | `/api/items/<id>/movement` | `{kind: "entrada"\|"saida", quantity, unit_price?}` |
| PATCH | `/api/items/<id>` | `{name?, unit_price?}` |
| DELETE | `/api/items/<id>` | remove o item |

## Fluxo de Git (obrigatório)

- Branch `main` protegida; cada integrante trabalha em `feature/<nome>` e abre Pull Request.
- Commits pequenos e descritivos, por exemplo: `feat(api): rota de movimentação de estoque`,
  `feat(3d): colisão do avatar com prateleiras`, `test: validação de saída acima do estoque`, `docs: passo a passo no README`.
- Nunca versionar `venv/`, `.env`, `instance/` ou `*.db` (já no `.gitignore`).

## Personagem 3D e animações

O operador utiliza o modelo `frontend/models/operador.fbx` e o pacote de movimentos em `frontend/models/animations/`. O carregador `FBXLoader` (Three.js) importa o personagem e os clipes do mesmo rig. O `AnimationMixer` alterna as animações com base nos controles do usuário.

| Controle | Animação / ação |
|---|---|
| Sem movimento | Idle (parado) |
| W / S | Walking (caminhada) |
| A / D | Strafe left / right (passo lateral) |
| Shift + movimento | Standard run (corrida) |
| Espaço | Jump (pulo) |

Os clipes são carregados separadamente de `frontend/models/animations/`. Para que a animação funcione, mantenha os arquivos FBX juntos e preserve seus nomes. O personagem principal e os arquivos do pacote devem usar o mesmo esqueleto/nomes de ossos.


## Melhorias visuais e escala do galpão

- O cenário usa escala aproximada de **1 unidade 3D = 1 metro**; o operador é normalizado para 1,85 m.
- O galpão recebeu piso de concreto, marcações de corredores, área de recebimento/expedição, portão de carga, colunas de proteção, paletes, vigas e luminárias industriais.
- A câmera de terceira pessoa acompanha o operador mais de perto e permite zoom entre 4,2 e 10 unidades.
- A caminhada foi ajustada para cerca de 2,25 m/s e a corrida para 4,1 m/s, com cadência de animação mais compatível. O raio de colisão e a distância para interagir com as prateleiras também foram reduzidos para combinar com a escala do personagem.
- O painel, a API Flask e o banco SQLite permanecem com o mesmo funcionamento.


### Ajustes de movimentação e posicionamento
- Movimento com aceleração e frenagem progressivas para evitar arrancadas e paradas bruscas.
- Velocidade de caminhada de 2,55 m/s e corrida de 4,35 m/s, considerando 1 unidade 3D como 1 metro.
- Colisões com subpassos e deslizamento pelos obstáculos, reduzindo bloqueios em quinas.
- Colisão arredondada com prateleiras, colunas e paletes.
- Animações FBX sem deslocamento horizontal duplicado na raiz/quadril, evitando que a animação dispute a posição com o controlador.

## Câmera e terminal de controle

- Segure o botão direito do mouse e arraste para girar a câmera ao redor do operador.
- Use a roda do mouse para aproximar ou afastar a câmera.
- Aproxime-se do computador fixado na parede lateral e pressione **E** para abrir o dashboard.
- No dashboard, use as abas **Visão geral**, **Prateleiras** e **Movimentações**. As listas possuem busca e o botão **Atualizar** consulta novamente a API.
- Pressione **Esc** ou use o botão de fechar para sair do dashboard e voltar ao galpão.


## Tela inicial Pronto Estoque

Ao abrir o endereço local, o sistema apresenta uma tela de inicialização com a marca Pronto Estoque, a identificação “Dos mesmos criadores de Pronto Peças”, botão **Iniciar jogo** e painel de **Configurações**. As configurações de qualidade gráfica, sensibilidade da câmera e inversão vertical são salvas no navegador. O mundo 3D e os dados são preparados em segundo plano; o loop de jogo e os controles do personagem só são liberados após clicar em **Iniciar jogo**.
