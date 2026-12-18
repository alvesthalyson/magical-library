# Livraria Mágica 3D

Uma biblioteca mágica em 3D que roda no navegador. Você anda em primeira pessoa pelo salão,
pega livros das estantes, abre, vira as páginas e lê. Um portal na entrada leva a uma
floresta encantada à noite.

Feito com Next.js, React Three Fiber (three.js), Rapier (física) e TypeScript.

## Como rodar

```bash
npm install     # só na primeira vez
npm run dev     # abre em http://localhost:3000
```

## Controles

| Tecla / mouse | O que faz |
| --- | --- |
| Clique na tela | Entra na biblioteca (prende o mouse) |
| `W` `A` `S` `D` | Andar |
| `Shift` | Correr |
| Mouse | Olhar em volta |
| `E` ou clique | Pegar e ler o livro apontado |
| `A` / `D`, setas ou clique nas metades da tela | Virar página (durante a leitura) |
| `Esc` | Fechar o livro / soltar o mouse |
| `M` | Liga/desliga o som |
| `Q` | Qualidade gráfica: auto → alta → média → baixa |
| `P` | Painel de desempenho (FPS, draw calls) |

O portal azul no fundo da entrada leva à floresta; o portal dourado de lá traz de volta.
O jogo lembra, neste navegador, os livros que você já leu, a posição no salão, o som e a
qualidade escolhida.

## Onde fica cada coisa

```
src/
  data/books.ts            os 12 livros (títulos, autores e textos): edite à vontade
  components/
    Library/               o salão: paredes, estantes, escada, lustres, colisores
    Books/                 selecionar, abrir e virar o livro em 3D
    Player/                andar em primeira pessoa com colisão (Rapier)
    World/                 portais, zonas (biblioteca / floresta) e fade
    Forest/                a floresta noturna
    Atmosphere/            poeira mágica, arandelas
    Audio/                 sons gerados por código (nenhum arquivo de áudio)
    Quality/               qualidade adaptativa e painel de FPS
    Progress/              progresso salvo no navegador
    UI/                    telas e textos por cima da cena
```

## Desempenho

Pensado para um PC modesto (GTX 1650, 8 GB de RAM):

- Os ~40 mil livros das estantes são desenhados em 4 chamadas (instanciamento).
- Só a zona em que você está é desenhada: dentro da floresta, a biblioteca é ignorada.
- Partículas são animadas na GPU; as chamas das arandelas são halos, não luzes reais.
- Texturas são desenhadas por código; as do livro aberto só existem enquanto ele está aberto.
- A qualidade se ajusta sozinha pelo FPS (abaixo de 40 desce, acima de 58 sobe). Aperte
  `P` para ver os números e `Q` para escolher um nível fixo.

## Publicar na internet (Vercel)

1. Antes, confira que o build de produção funciona no seu computador:
   ```bash
   npm run build
   npm run start
   ```
2. Envie o projeto para o GitHub (já está em `alvesthalyson/magical-library`).
3. Em [vercel.com](https://vercel.com), entre com o GitHub, escolha **Add New → Project**,
   importe o repositório e clique em **Deploy**. Não é preciso configurar nada.

## Ideias para depois

Livros escondidos e passagens secretas, mais livros e seções, hera e arcos góticos no
salão, sons de ambiente da floresta, mais zonas ligadas por portais.

## Acervo, categorias e reservas

- Há **206 livros que podem ser lidos** nas estantes do térreo (paredes laterais). Os 12 primeiros e o livro secreto são originais deste projeto; os outros vêm do catálogo do projeto `lms-project` e de listas de clássicos (`src/data/lmsBooks.ts`, `classicos.ts`, `acervoExtra.ts`), todos com resumos escritos aqui (nada é copiado dos livros).
- Cada categoria (Ficção, Romance, História…) tem uma **baia** própria com uma **placa dourada** por cima. Cada compartimento guarda até 3 livros legíveis por prateleira (prateleiras 1 a 4). Livros legíveis têm uma **aura**: dourada (novo), azul (já lido), verde (reservado) e violeta (o livro secreto, na baia "Segredos", perto da entrada).
- **Reservas:** dentro de um livro, o botão "Reservar este livro" (ou a tecla **R**) reserva ou cancela. Fora da leitura, **R** abre o painel "Minhas reservas" (cancelar e copiar a lista). As reservas ficam salvas no navegador.
- Para acrescentar um livro: adicione uma linha em um dos arquivos de `src/data`. As estantes e as placas se reorganizam sozinhas (`src/components/Library/shelfLayout.ts`).

### Globo dos livros e constelações
- **Salão central:** o globo terrestre substitui a esfera armilar. Chegue perto (≈2,8 m) e pressione **E** ou clique: o globo se expande, gire-o com o mouse, escolha um país (ponto dourado ou lista), leia a sinopse e reserve.
- **Observatório (sala secreta):** perto do globo central, **E** ou clique abre o seletor de dia/mês; o holograma mostra a constelação do signo correspondente.
- A placa "Segredos" foi removida das estantes.

### Estantes do térreo
No térreo só existem as estantes das categorias (13 baias nas paredes laterais, com a placa por cima), espaçadas com pedra à mostra entre elas. As baias têm 3 m de altura. O andar de cima continua com estantes em todas as paredes. A distribuição está em `shelfLayout.ts` (`buildLayout`, campo `bays`).

## Busca e sons (fase 8)
- **F**: busca de livros por título, autor ou categoria. Ao escolher, um feixe de luz dourado aparece sobre o livro na estante (`Guide/`). O guia some ao abrir o livro.

- **Tela de carregamento** com dicas (`Guide/LoadingScreen.tsx`).
- **Sons**: passos mudam com o piso (pedra, madeira, grama, mármore); vento e grilos na floresta; zumbido no observatório (`Audio/synth.ts`).
- Escada, palco e portais agora usam madeira/pedra procedurais, balaústres, tapete e runas.
- **Constelações**: ao escolher uma data no observatório o céu toma a tela inteira e a constelação aparece (imagens em `public/constellations/`: `NN.webp` nos quadros da parede, `NN-sky.webp` com fundo transparente no céu).

## Templo do observatório (estilo Partenon)
A sala secreta agora fica dentro de um templo grego em ruínas: peristilo dórico 8 x 15 colunas
(fustes com caneluras, capitel, arquitrave, friso com tríglifos, cornija e frontão na entrada),
três degraus de mármore, tambores e blocos caídos, braseiras e colinas no horizonte.
A sala não tem mais paredes redondas nem quadros: o telescópio fica aberto, direto sobre o piso do templo.
Código: `World/Temple.tsx` (visual, tudo em instâncias) e `World/secretData.ts` (layout determinístico + colisores).

## Sistema de biblioteca (ligado ao lms-project)
O jogo conversa com a API Django do projeto `alvesthalyson/lms-project` (login JWT, livros, reservas, empréstimos).
1. Suba o lms-project (`docker compose up`) e, em `backend/.env`, deixe o CORS aceitar o jogo:
   `CORS_ALLOWED_ORIGINS=http://localhost:5173,http://localhost:3000`
2. (Opcional) copie `.env.example` para `.env.local` se a API não estiver em `http://localhost:8000/api/v1`.
3. No jogo, **L** abre "Minha conta": entrar/criar conta, ver empréstimos (renovar), reservas (cancelar) e bloqueios.
4. Dentro de um livro, **R** reserva no servidor (entra na fila) quando o título existe no sistema e você está logado;
   o leitor também mostra "X de Y exemplares disponíveis". Sem servidor, tudo segue como antes (reservas só no navegador).
Regra da API: quem registra o empréstimo é o bibliotecário (próxima etapa: balcão 3D). Código: `src/lib/api.ts`,
`src/components/Account/accountStore.ts`, `src/components/UI/AccountPanel.tsx`.

## Idiomas (português, inglês e japonês)

- O botão **PT | EN | 日本語** fica no canto superior direito; a tecla **I** troca para o próximo idioma.
- A escolha fica salva no navegador (`localStorage`). Na primeira visita usa o idioma do navegador.
- Textos da interface: `src/i18n/strings.ts` (cada chave tem `[português, inglês, japonês]`).
- Livros (títulos, autores, sinopses): `src/i18n/data/*.json`; a lógica está em `src/i18n/content.ts`.
- Para adicionar um livro novo, inclua a tradução nos JSONs usando o título em português como chave.

## Balcão da biblioteca (sistema de empréstimos)

- Perto do balcão longo do salão, a tecla **E** (ou clique) abre o painel do balcão.
- **Bibliotecário/administrador** (entre pela tecla **L**): *Emprestar* (escolhe o leitor e o livro), *Devolver* (inclusive "danificado", que pode gerar multa) e *Atrasos e multas* (receber; o administrador também pode perdoar).
- **Leitor**: vê as reservas prontas para retirar. Quem empresta é sempre o bibliotecário (regra da API do lms-project).
- Precisa do Django do lms-project rodando (ver a seção anterior sobre `NEXT_PUBLIC_API_URL`).

### Cadastrar o acervo no sistema (uma vez)

Com o Django ligado, rode (como bibliotecário ou administrador):

```
node scripts/seed-lms.mjs SEU_EMAIL SUA_SENHA
```

Use `--dry` para só simular e `--copies=3` para mudar o número de exemplares por livro (padrão 2). O script cria categorias, autores e os livros que faltarem (compara pelo título), então pode ser rodado de novo sem duplicar. Os ISBNs são fictícios. Se mudar a lista de livros em `src/data`, rode antes `node scripts/export-acervo.cjs`.
