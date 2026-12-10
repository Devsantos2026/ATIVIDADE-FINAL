# Parte 2 — Cena 3D (Three.js)

**Responsável:** _preencher_
**Branch:** `feat/parte-2-cena-3d`
**Arquivo que você vai alterar:** `frontend/js/warehouse.js`

## Sua tarefa

Adicionar um **letreiro 3D acima do portão de carga**, no fundo do galpão, com o texto "DOCA DE CARGA — RECEBIMENTO · EXPEDIÇÃO". É uma melhoria visual simples que usa a função `labelTexture` que já existe no arquivo.

### 1. Abra `frontend/js/warehouse.js`

Localize o final da função `buildRoom()` — ela termina logo **depois** do bloco que cria os paletes e caixas (perto da linha 209), com uma chave `}` fechando a função.

**Antes dessa chave final**, adicione:

```js
  // Letreiro da doca de carga (parte 2)
  const dockSignTex = labelTexture(
    [
      { text: "DOCA DE CARGA", size: 54, bold: true, y: 46 },
      { text: "RECEBIMENTO · EXPEDIÇÃO", size: 28, y: 100 },
    ],
    "#1c2a30",
    "#f0c24d",
    512,
    144
  );
  const dockSign = new THREE.Mesh(
    new THREE.PlaneGeometry(4.8, 1.35),
    new THREE.MeshBasicMaterial({ map: dockSignTex })
  );
  dockSign.position.set(0, 5.8, -16.55);
  scene.add(dockSign);
```

> A parede do fundo fica em `z = -17`. O letreiro fica um pouco à frente (`-16.55`), acima do portão, virado para dentro do galpão.

## Como testar

```powershell
cd backend
python -m venv venv
venv\Scripts\activate
pip install -r requirements.txt
python run.py
```

Abra http://127.0.0.1:5000, clique em **INICIAR JOGO** e olhe para o fundo do galpão (portão central). O letreiro deve aparecer acima da porta.

## Preparação para o commit

```powershell
git clone https://github.com/jose75junior55-max/ATIVIDADE-FINAL.git
cd ATIVIDADE-FINAL
git config user.name "SEU NOME"
git config user.email "SEU EMAIL DO GITHUB"
git checkout -b feat/parte-2-cena-3d
```

> Use o e-mail cadastrado na sua conta GitHub (ou `seu-usuario@users.noreply.github.com`).

## Enviar

```powershell
git add frontend/js/warehouse.js
git commit -m "feat(3d): adiciona letreiro na doca de carga"
git push -u origin feat/parte-2-cena-3d
```

Depois, abra o **Pull Request**:

1. Abra o link que aparece no terminal.
2. Confirme **base: `main`** e **compare: `feat/parte-2-cena-3d`**.
3. Clique em **Create pull request** e avise o responsável do repositório.

## Checklist

- [ ] O letreiro aparece acima do portão de carga
- [ ] O restante da cena continua normal (piso, prateleiras, avatar)
- [ ] Commit enviado na branch `feat/parte-2-cena-3d`
- [ ] Pull Request aberto
