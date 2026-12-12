// Catálogo dos livros que podem ser lidos na biblioteca.
// Os textos são originais (inventados para este projeto). Para trocar o conteúdo,
// basta editar este arquivo: nenhum outro código precisa mudar.
//
// O "id" é a posição do livro nas estantes (0 a 11, ver Bookshelves.tsx).
// O livro 12 é o livro secreto (SECRET_BOOK_ID).

import { LMS_BOOKS, type Genre } from "./lmsBooks";
import { CLASSICOS } from "./classicos";
import { EXTRAS } from "./acervoExtra";

export type ArtKind = "tree" | "stars" | "compass" | "waves" | "bridge" | "key" | "gear" | "quill";

export type BookPage = { text: string; art?: ArtKind };

export type BookData = {
  id: number;
  title: string;
  author: string;
  section: string;
  description: string;
  color: string; // cor da capa e da lombada
  art: ArtKind; // ilustração da capa e da folha de rosto
  pages: [BookPage, BookPage, BookPage, BookPage]; // 4 páginas de texto
  country?: string; // país de origem (usado pelo globo)
  secret?: boolean; // livro escondido: brilha de leve na estante e, lido até o fim, abre o portal secreto
};

// Quantas folhas (cada folha tem frente e verso) o livro tem:
// folha de rosto + 4 páginas de texto + "Fim" = 6 páginas = 3 folhas.
export const LEAVES = 3;

// Livro que, lido até a última página, abre o portal secreto no salão.
export const SECRET_BOOK_ID = 12;

export const BOOKS: BookData[] = [
  {
    id: 0,
    title: "Atlas das Marés Silenciosas",
    author: "Helena Marés",
    section: "Ciência",
    description: "Um guia para ouvir o que o mar diz entre uma onda e outra.",
    color: "#14264a",
    art: "waves",
    pages: [
      {
        text: "As marés não obedecem apenas à Lua. Obedecem também ao silêncio que existe entre uma onda e a seguinte, quando o mar parece respirar fundo antes de voltar.",
        art: "waves",
      },
      {
        text: "Os antigos cartógrafos desenhavam as correntes como fios de prata. Hoje sabemos que cada fio é uma conversa lenta entre o calor e o sal.",
      },
      {
        text: "Para medir uma maré não basta uma régua: é preciso paciência. Anote a hora em que a água para de subir. Esse instante dura menos que um suspiro.",
      },
      {
        text: "Se um dia o mar ficar quieto demais, não se assuste. É apenas o oceano relendo, devagar, as suas próprias páginas.",
      },
    ],
  },
  {
    id: 1,
    title: "Cartas à Árvore Antiga",
    author: "Iara Valdez",
    section: "Poesia",
    description: "Poemas escritos a uma árvore que guarda a memória da floresta.",
    color: "#1f3b2c",
    art: "tree",
    pages: [
      {
        text: "Querida árvore,\nvenho te contar que o mundo mudou de pressa. Tu, que contas o tempo em anéis, talvez ainda não tenhas notado.",
        art: "tree",
      },
      {
        text: "Ontem a chuva passou por tuas folhas como quem lê uma carta em voz baixa. Eu fiquei debaixo, fingindo que não escutava.",
      },
      {
        text: "Dizem que as raízes se tocam no escuro e dividem notícias. Se for verdade, diz às outras que ainda há quem se sente à sombra só para agradecer.",
      },
      {
        text: "Responde-me quando puderes. Pode ser com um galho no vento, um pássaro novo, uma folha dourada caindo no meu caderno.",
      },
    ],
  },
  {
    id: 2,
    title: "Manual do Relojoeiro de Estrelas",
    author: "Teodoro Quintal",
    section: "Ciência",
    description: "Como consertar, afinar e dar corda no céu noturno.",
    color: "#6b4426",
    art: "stars",
    pages: [
      {
        text: "Toda estrela é um relógio pequeno e teimoso. Atrasa quando está triste e adianta quando alguém a observa com carinho.",
        art: "stars",
      },
      {
        text: "Ferramentas necessárias: uma pinça de luz, um frasco de silêncio, óculos de aumentar distâncias e uma xícara de chá bem quente.",
      },
      {
        text: "Nunca dê corda numa constelação inteira de uma vez. Comece pelas menores. O céu é um mecanismo educado, mas tem seu orgulho.",
      },
      {
        text: "Quando uma estrela cadente cair, não faça pedidos. Procure o relojoeiro mais próximo: alguém, em algum lugar, deixou uma engrenagem escapar.",
      },
    ],
  },
  {
    id: 3,
    title: "Breve História das Pontes Esquecidas",
    author: "Ana Beatriz Pontes",
    section: "História",
    description: "Sobre as pontes que ninguém mais atravessa e o que elas ligavam.",
    color: "#3d1f1f",
    art: "bridge",
    pages: [
      {
        text: "Existem pontes que sobrevivem aos rios que as justificaram. Ficam de pé sobre o leito seco, esperando alguém que tenha pressa de chegar.",
        art: "bridge",
      },
      {
        text: "A ponte de pedra da aldeia de Vau foi erguida em três verões, por gente que nunca se viu do outro lado e mesmo assim queria vizinhos.",
      },
      {
        text: "Os historiadores medem uma ponte pelo peso que suporta. Os moradores medem pelas despedidas e pelos regressos que já viu.",
      },
      {
        text: "Se encontrar uma ponte esquecida, atravesse-a devagar. Ela ainda lembra como se faz, e vai gostar da companhia.",
      },
    ],
  },
  {
    id: 4,
    title: "Fundamentos de Programação Encantada",
    author: "Lia Ferrolho",
    section: "Programação",
    description: "Feitiços que obedecem, desde que sejam escritos com clareza.",
    color: "#2a2a30",
    art: "gear",
    pages: [
      {
        text: "Um programa é um feitiço que precisa ser lido por alguém sem imaginação. Por isso, cada passo deve ser dito com todas as letras.",
        art: "gear",
      },
      {
        text: "Variáveis são pequenas caixas com nome. Coloque um valor dentro, e o feitiço saberá onde encontrá-lo quando precisar.",
      },
      {
        text: "Um laço repete o encantamento até que a condição se cumpra. Cuidado: um laço sem fim é a razão de muitas noites em claro.",
      },
      {
        text: "Todo erro é uma pista, não uma punição. Leia a mensagem com calma: o próprio feitiço costuma explicar onde tropeçou.",
      },
    ],
  },
  {
    id: 5,
    title: "O Jardim das Perguntas",
    author: "Caio Mendes Aurélio",
    section: "Filosofia",
    description: "Um passeio por perguntas que florescem sem precisar de respostas.",
    color: "#5c3a5e",
    art: "key",
    pages: [
      {
        text: "Neste jardim não se colhem respostas. Colhem-se perguntas, que crescem melhor quando regadas com dúvida e um pouco de curiosidade.",
        art: "key",
      },
      {
        text: "A primeira pergunta nasce junto ao portão: de onde vêm as perguntas? Ninguém sabe, mas todos concordam que o solo é fértil.",
      },
      {
        text: "Há quem tente podar o jardim para deixá-lo em ordem. O resultado é bonito, porém silencioso, e as aves não costumam voltar.",
      },
      {
        text: "Leve uma pergunta para casa. Deixe-a perto da janela. Amanhã talvez ela tenha criado outra, bem menor, para lhe fazer companhia.",
      },
    ],
  },
  {
    id: 6,
    title: "A Cartógrafa de Sombras",
    author: "Maira Solano",
    section: "Ficção",
    description: "Uma mapeadora de lugares que só existem quando anoitece.",
    color: "#7a2433",
    art: "compass",
    pages: [
      {
        text: "Maris era a única cartógrafa da cidade que desenhava o que desaparece ao amanhecer: corredores, praças e escadas feitas só de sombra.",
        art: "compass",
      },
      {
        text: "Seu compasso não apontava o norte. Apontava para onde alguém havia esquecido alguma coisa, e era sempre na direção das coisas mais valiosas.",
      },
      {
        text: "Numa noite sem lua ela encontrou um caminho que não estava em nenhum mapa. Na primeira curva, havia uma porta com o seu nome.",
      },
      {
        text: "Maris abriu a porta devagar. Atrás dela, em letras ainda úmidas, estava escrito: \"Agora desenhe o caminho de volta.\"",
      },
    ],
  },
  {
    id: 7,
    title: "Pigmentos, Luz e Paciência",
    author: "Valentina Ocre",
    section: "Arte",
    description: "O ofício de fazer cor onde antes só existia vontade.",
    color: "#8a6a2a",
    art: "quill",
    pages: [
      {
        text: "Toda cor começa como pó e termina como lembrança. O trabalho do pintor é caminhar entre as duas sem apressar nenhuma.",
        art: "quill",
      },
      {
        text: "O azul mais raro vem de uma pedra que viajou meio mundo. Por isso os mestres antigos o reservavam para os mantos e para os sonhos.",
      },
      {
        text: "A luz não se pinta: deixa-se espaço para ela entrar. O branco do papel é o pincel mais generoso que existe.",
      },
      {
        text: "Quando o quadro parecer terminado, espere uma semana. Se ainda o convidar a olhar de novo, então sim, assine no canto.",
      },
    ],
  },
  {
    id: 8,
    title: "O Último Verão na Torre do Farol",
    author: "Rosa dos Ventos",
    section: "Romance",
    description: "Um verão, um farol e duas pessoas que se descobrem à distância.",
    color: "#1f3a6a",
    art: "stars",
    pages: [
      {
        text: "Chegou à Torre do Farol com uma mala pequena e a certeza de ficar apenas até o fim do verão. A torre, porém, tinha outros planos.",
        art: "stars",
      },
      {
        text: "Todas as noites alguém acendia a luz do outro lado da baía. Ela passou a responder com uma lanterna, três piscadas curtas e uma longa.",
      },
      {
        text: "Foram semanas de recados feitos de luz. Quando se encontraram, descobriram que já sabiam tudo o que importava um do outro.",
      },
      {
        text: "O verão acabou, como acabam os verões. O farol, não: continua acendendo, toda noite, três piscadas curtas e uma longa.",
      },
    ],
  },
  {
    id: 9,
    title: "Bestiário dos Pequenos Mistérios",
    author: "Orlando Bruma",
    section: "Ficção",
    description: "Criaturas discretas que moram nos cantos esquecidos das casas.",
    color: "#a88a52",
    art: "key",
    pages: [
      {
        text: "O Esconde-Meias vive atrás das máquinas de lavar. É tímido, inofensivo e coleciona um pé de cada par apenas por gostar de simetria quebrada.",
        art: "key",
      },
      {
        text: "A Sombra-de-Gaveta só aparece quando se procura algo com pressa. Se você ficar calmo, ela empurra o objeto perdido para a frente.",
      },
      {
        text: "O Murmurador mora em escadas antigas e comenta, baixinho, cada degrau. Dizem que já elogiou muita gente que subia cansada.",
      },
      {
        text: "Nenhum destes seres é perigoso. Basta cumprimentá-los em voz alta ao chegar em casa. É uma questão de boa vizinhança.",
      },
    ],
  },
  {
    id: 10,
    title: "Lógica para Viajantes",
    author: "Nina Ferraz",
    section: "Filosofia",
    description: "Pequenos raciocínios para atravessar estradas, dúvidas e fronteiras.",
    color: "#2c4a38",
    art: "compass",
    pages: [
      {
        text: "Se todo caminho leva a algum lugar, e este lugar é onde você já está, então o viajante precisa apenas de um bom par de sapatos e de perguntas.",
        art: "compass",
      },
      {
        text: "Regra do mapa: aquilo que o mapa não mostra não deixa de existir. Regra do viajante: aquilo que você não viu ainda pode ser o melhor.",
      },
      {
        text: "Um argumento é como uma ponte. Antes de atravessar, teste cada tábua. Depois de atravessar, não esqueça de agradecer ao carpinteiro.",
      },
      {
        text: "Conclusão: quem anda com atenção chega sempre um pouco diferente de como partiu. E é exatamente para isso que se viaja.",
      },
    ],
  },
  {
    id: 11,
    title: "Cantares do Vento Norte",
    author: "Joaquim Brisa",
    section: "Poesia",
    description: "Versos curtos para dias de frio e de saudade boa.",
    color: "#6a1f2b",
    art: "waves",
    pages: [
      {
        text: "O vento norte chegou\nsem bater na porta,\nentrou pela fresta\ne sentou-se na sala.",
        art: "waves",
      },
      {
        text: "Trouxe cheiro de neve,\nnotícias de longe\ne uma canção antiga\nque ninguém ensinou.",
      },
      {
        text: "Mexeu nas cortinas,\nvirou as folhas do livro,\ne parou na página\nonde eu estava a ler.",
      },
      {
        text: "Foi embora ao amanhecer,\ndeixando na janela\num pouco de geada\ne a vontade de partir.",
      },
    ],
  },
  {
    id: 12,
    title: "A Chave sem Fechadura",
    author: "Ordem dos Guardiões",
    section: "Segredos",
    description: "Um volume discreto, que parece esperar por alguém paciente.",
    color: "#3b2466",
    art: "key",
    secret: true,
    pages: [
      {
        text: "Nem toda porta tem maçaneta. Algumas esperam que alguém leia até o fim, com paciência, e só então se lembram de existir.",
        art: "key",
      },
      {
        text: "Quando o último livro for fechado, procure do lado esquerdo do salão, rumo ao palco do fundo, onde o ar fica um pouco mais frio.",
      },
      {
        text: "Do outro lado há uma sala sem teto, onde as estrelas fazem o papel de lustres e o tempo anda mais devagar.",
      },
      {
        text: "Não toque no que brilha demais. Apenas olhe para cima e agradeça. Esta é a única regra da casa.",
      },
    ],
  },
];

// ---------------------------------------------------------------------------------------------
// Livros do lms-project (ids 13 em diante): gerados a partir de lmsBooks.ts.
// Cada um tem 4 páginas: resumo, sobre o autor/obra, ficha e uma despedida da estante.
// ---------------------------------------------------------------------------------------------
const ART_BY_GENRE: Record<Genre, ArtKind> = {
  Ficção: "quill",
  Romance: "waves",
  Aventura: "compass",
  Fantasia: "stars",
  Poesia: "waves",
  História: "bridge",
  Biografia: "quill",
  Filosofia: "tree",
  Ciência: "stars",
  Arte: "tree",
  Programação: "gear",
  Mistério: "key",
};

const CLOSING: Record<Genre, string> = {
  Ficção: "Se gostou desta história, as outras desta baia levam a países e épocas bem diferentes.",
  Romance: "Amores de épocas e lugares distantes moram nesta estante. Escolha o próximo com calma.",
  Aventura: "Mapas, bandos e estradas: mais aventuras esperam nas prateleiras ao lado.",
  Fantasia: "Entre épicos e lendas, a imaginação ganha asas. Há mais por aqui.",
  Poesia: "Poesia se lê devagar, em voz baixa. Volte a este livro quando quiser.",
  História: "O passado tem muitas versões. Compare esta com as outras desta estante.",
  Biografia: "Toda vida conta uma história. Veja o que as outras estantes guardam.",
  Filosofia: "Boas perguntas valem mais que respostas rápidas. Continue perguntando.",
  Ciência: "A curiosidade é o melhor telescópio. Há mais para descobrir logo ao lado.",
  Arte: "Olhar também se aprende. Passe os olhos pelas outras obras desta baia.",
  Programação: "Código bom é escrito para pessoas. Releia e pratique um pouco a cada dia.",
  Mistério: "Toda pista importa. Releia as páginas com calma: o detalhe decisivo costuma estar à vista.",
};

// Cores de capa (variam de livro para livro, mas sempre escuras e discretas)
const COVER_COLORS = ["#6a1f2b", "#1f3b2c", "#14264a", "#4a2c18", "#5c3a5e", "#2a3a4a", "#7a2433", "#2c4a38", "#1f3a6a", "#6b4426"];

[...LMS_BOOKS, ...CLASSICOS, ...EXTRAS].forEach(([title, author, country, genre, year, blurb, about], i) => {
  const art = ART_BY_GENRE[genre];
  const ficha = `Autor: ${author}\nGênero: ${genre}\nPaís: ${country}${year ? ` · Ano: ${year}` : ""}`;
  BOOKS.push({
    id: 13 + i,
    title,
    author,
    section: genre,
    country,
    description: blurb,
    color: COVER_COLORS[(i * 7) % COVER_COLORS.length],
    art,
    pages: [{ text: blurb, art }, { text: about }, { text: ficha }, { text: CLOSING[genre] }],
  });
});
