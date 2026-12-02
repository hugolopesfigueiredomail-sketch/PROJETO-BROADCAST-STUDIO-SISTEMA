# Conteúdos Globais - Grafix Air

Sistema de grafismo televisivo em direto, executado inteiramente no browser. Interface de controlo
(preview/program) e uma página **OUTPUT** independente, pronta para um monitor HDMI ligado a uma
Blackmagic ATEM Mini.

> **Importante:** o HDMI de um computador não transporta transparência alfa verdadeira. A OUTPUT
> envia vídeo opaco; use **chroma key** (fundo verde) ou **luma key** (fundo preto) na ATEM.

---

## Instalação

Requisitos: Chrome/Chromium atualizado e Node.js 18+ **ou** Bun.

```bash
npm install        # ou: bun install
npm run dev        # ou: bun run dev
```

Abrir **http://127.0.0.1:5173**.

Para emissão real, compilar e servir localmente (sem HMR nem recarregamentos automáticos):

```bash
npm run build      # ou: bun run build
npm run preview    # serve a versão compilada em http://127.0.0.1:4173
```

A aplicação funciona offline após o primeiro carregamento. Não usa APIs externas obrigatórias.

---

## Utilização em 7 passos

1. Abrir a aplicação.
2. Escolher um template (Templates, Notícias ou Futebol).
3. Editar o texto no preview.
4. Confirmar o resultado no **PREVIEW**.
5. Clicar **TAKE** — o grafismo entra na saída com animação.
6. Clicar **CLEAR** para retirar (ou **CUT** para remover no instante).
7. Em emergência, **EMERGENCY CLEAR** (ou `Ctrl+Alt+X`) limpa tudo de imediato.

O grafismo em emissão é sempre uma cópia. Continuar a editar o preview **nunca** altera o que está no ar.

---

## Página OUTPUT e ATEM Mini

1. Ligue o computador à ATEM Mini por HDMI (monitor secundário).
2. No painel de controlo, clique **OUTPUT** (abre uma janela dedicada) e arraste-a para o monitor HDMI.
3. Clique na página OUTPUT ou prima `F` para ecrã inteiro. O cursor desaparece.
4. Em **Definições → Saída gráfica**, escolha:
   - **Chroma verde** — recomendado (verde padrão `#00B140`).
   - **Luma preto** — fundo preto para luma key.
   - **Transparente** — apenas para captura de browser/NDI com alfa.
5. Na ATEM, ative o keyer (chroma) e faça a amostragem do verde. Ajuste pré-corte e corte até as
   bordas dos grafismos ficarem limpas.

Teclas na página OUTPUT: `F` ecrã inteiro · `D` diagnóstico de ligação · `H` mostrar/ocultar a dica.
A página OUTPUT não está ligada a menus de controlo e mantém-se estável mesmo que o painel de controlo
seja fechado ou recarregado.

---

## Módulos

| Módulo | Conteúdo |
| --- | --- |
| **Dashboard** | ON AIR/OFF AIR, program e preview, template atual, último no ar, TAKE, CUT TO CLEAR, acesso rápido. |
| **Notícias** | Breaking News, Headline, Lower Third, Live Report, Full Width, Ticker, News Alert. Limites de caracteres e contagem em tempo real. |
| **Futebol** | Score, Goal, Starting XI, Line-up (campo), Stats, Player Profile, Substitution, Full Time, League Table, Fixtures, Timeline. Cronómetro, resultado, períodos, equipas e plantéis. |
| **Templates** | Miniatura real, EDIT, PREVIEW, TAKE, duplicar, favorito, exportar/importar, editor de cores, tipografia, tamanho, posição, imagens e animação. |
| **Biblioteca** | Imagens/logótipos, notícias guardadas, equipas, cópia de segurança JSON. |
| **Controlo de emissão** | Preview/Program, TAKE, CLEAR, PLAY, STOP, NEXT, CUT, animações, SAFE ON AIR, emergência, watchdog e grelha. |
| **Definições** | Modo de saída, chroma, FPS, área segura, atalhos configuráveis, armazenamento, guia ATEM. |

---

## Atalhos (configuráveis em Definições)

| Tecla | Ação |
| --- | --- |
| `Espaço` | TAKE (colocar preview no ar) |
| `Esc` | CLEAR (com confirmação se SAFE ON AIR estiver ativo) |
| `P` | PLAY — repetir animação de entrada |
| `S` | STOP — animação de saída |
| `N` | NEXT — próximo item da grelha no preview |
| `1`…`9` | Carregar template para o preview |
| `Enter` | Confirmar ação / TAKE |
| `Ctrl+Alt+X` | Paragem de emergência |

Os atalhos ficam inativos enquanto o foco está num campo de texto, `select` ou botão, e enquanto um
modal estiver aberto.

---

## Fiabilidade

- **Autosave** com IndexedDB (espelho em localStorage), após cada alteração.
- **Sem internet** durante a emissão; nenhuma API externa é necessária.
- **Watchdog** do controlo para a OUTPUT (4,2 s sem sinal) com indicação clara na interface.
- **Outra via de comunicação**: BroadcastChannel com fallback para `storage` events (duas vias).
- Se a comunicação falhar, a OUTPUT mantém a última frame válida — nunca desenha estado corrompido.
- A OUTPUT guarda localmente o último grafismo: se a página for recarregada, volta a mostrar o estado.
- **SAFE ON AIR** exige confirmação para CLEAR e destaca o estado ativo.
- Dados em direto (resultado/minuto) atualizam o grafismo no ar **sem** tocar no texto ou estilo;
  pode ser congelado no painel de controlo.

---

## Estrutura

```
src/
  core/       tipos, store, armazenamento IndexedDB, bus local, watchdog, dados demo
  graphics/   palco 1920×1080, motor de animação e renderers SVG/CSS
  ui/         componentes, editor, monitores, ícones
  pages/      Dashboard, News, Football, Templates, Library, Control, Settings, Output
```

Sem dependências além de React e Vite. Armazenamento local, SVG/CSS para os grafismos.

---

## Limitações assumidas

- Não existe transparência alfa por HDMI; a composição na ATEM usa chroma/luma key.
- Os grafismos são desenhados para 1920×1080 (16:9) e escalados para o ecrã.
- A página OUTPUT deve permanecer aberta e em ecrã inteiro durante a emissão.
- Não há sincronização multi-dispositivo: os dados são locais a este browser.
