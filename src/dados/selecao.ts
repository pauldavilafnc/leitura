/** Seleção própria do Ravenhall: título | autor | etiquetas | título original (ajuda a achar). Só títulos e autores; capa e ficha vêm da base de livros. */
const LISTA = `
Drácula | Bram Stoker | gotico assustar | Dracula
Frankenstein | Mary Shelley | gotico assustar pensar
O Médico e o Monstro | Robert Louis Stevenson | gotico curtos assustar | Dr Jekyll and Mr Hyde
O Retrato de Dorian Gray | Oscar Wilde | gotico pensar | The Picture of Dorian Gray
O Morro dos Ventos Uivantes | Emily Brontë | gotico emocionar | Wuthering Heights
Noite na Taverna | Álvares de Azevedo | gotico curtos assustar
Histórias Extraordinárias | Edgar Allan Poe | gotico assustar | Tales of Mystery and Imagination
O Corvo | Edgar Allan Poe | gotico curtos | The Raven
Carmilla | Joseph Sheridan Le Fanu | gotico curtos assustar
O Fantasma da Ópera | Gaston Leroux | gotico misterio | Le Fantôme de l'Opéra
O Corcunda de Notre-Dame | Victor Hugo | gotico | Notre-Dame de Paris
A Volta do Parafuso | Henry James | gotico curtos assustar | The Turn of the Screw
Jane Eyre | Charlotte Brontë | gotico emocionar
O Chamado de Cthulhu | H. P. Lovecraft | gotico curtos assustar | The Call of Cthulhu
Rebecca | Daphne du Maurier | gotico misterio
Entrevista com o Vampiro | Anne Rice | gotico | Interview with the Vampire
Dom Casmurro | Machado de Assis | brasil pensar
Memórias Póstumas de Brás Cubas | Machado de Assis | brasil rir pensar
O Alienista | Machado de Assis | brasil curtos rir
Quincas Borba | Machado de Assis | brasil
O Cortiço | Aluísio Azevedo | brasil
Capitães da Areia | Jorge Amado | brasil emocionar
Vidas Secas | Graciliano Ramos | brasil curtos emocionar
São Bernardo | Graciliano Ramos | brasil
Grande Sertão: Veredas | João Guimarães Rosa | brasil pensar
A Hora da Estrela | Clarice Lispector | brasil curtos emocionar
A Paixão Segundo G.H. | Clarice Lispector | brasil pensar
Triste Fim de Policarpo Quaresma | Lima Barreto | brasil rir
Iracema | José de Alencar | brasil curtos
Macunaíma | Mário de Andrade | brasil rir
Auto da Compadecida | Ariano Suassuna | brasil rir curtos
Morte e Vida Severina | João Cabral de Melo Neto | brasil curtos
Quarto de Despejo | Carolina Maria de Jesus | brasil emocionar
Torto Arado | Itamar Vieira Junior | hoje emocionar
O Avesso da Pele | Jeferson Tenório | hoje emocionar
Um Defeito de Cor | Ana Maria Gonçalves | hoje aprender
Olhos d'Água | Conceição Evaristo | hoje curtos emocionar
Ponciá Vicêncio | Conceição Evaristo | hoje curtos
Cidade de Deus | Paulo Lins | hoje
Dois Irmãos | Milton Hatoum | hoje
Nove Noites | Bernardo Carvalho | hoje misterio
O Filho Eterno | Cristovão Tezza | hoje emocionar
Budapeste | Chico Buarque | hoje rir
Bom Dia, Verônica | Raphael Montes | hoje misterio assustar
Jantar Secreto | Raphael Montes | hoje misterio assustar
Assassinato no Expresso do Oriente | Agatha Christie | misterio | Murder on the Orient Express
E Não Sobrou Nenhum | Agatha Christie | misterio | And Then There Were None
Morte no Nilo | Agatha Christie | misterio | Death on the Nile
Um Estudo em Vermelho | Arthur Conan Doyle | misterio curtos | A Study in Scarlet
O Cão dos Baskerville | Arthur Conan Doyle | misterio | The Hound of the Baskervilles
O Nome da Rosa | Umberto Eco | misterio aprender | Il nome della rosa
Garota Exemplar | Gillian Flynn | misterio | Gone Girl
O Silêncio dos Inocentes | Thomas Harris | misterio assustar | The Silence of the Lambs
A Sombra do Vento | Carlos Ruiz Zafón | misterio sonhar | La sombra del viento
O Iluminado | Stephen King | assustar | The Shining
It: A Coisa | Stephen King | assustar | It
O Cemitério | Stephen King | assustar | Pet Sematary
O Exorcista | William Peter Blatty | assustar | The Exorcist
O Hobbit | J. R. R. Tolkien | fantasia sonhar | The Hobbit
A Sociedade do Anel | J. R. R. Tolkien | fantasia sonhar | The Fellowship of the Ring
A Guerra dos Tronos | George R. R. Martin | fantasia | A Game of Thrones
O Nome do Vento | Patrick Rothfuss | fantasia sonhar | The Name of the Wind
As Crônicas de Nárnia | C. S. Lewis | fantasia sonhar | The Chronicles of Narnia
A História Sem Fim | Michael Ende | fantasia sonhar | Die unendliche Geschichte
Alice no País das Maravilhas | Lewis Carroll | fantasia curtos sonhar | Alice's Adventures in Wonderland
Duna | Frank Herbert | fantasia pensar | Dune
O Guia do Mochileiro das Galáxias | Douglas Adams | fantasia rir | The Hitchhiker's Guide to the Galaxy
Fahrenheit 451 | Ray Bradbury | fantasia pensar
1984 | George Orwell | pensar | Nineteen Eighty-Four
A Revolução dos Bichos | George Orwell | curtos pensar | Animal Farm
Admirável Mundo Novo | Aldous Huxley | pensar | Brave New World
O Conto da Aia | Margaret Atwood | pensar | The Handmaid's Tale
Dom Quixote | Miguel de Cervantes | rir sonhar | Don Quijote de la Mancha
O Pequeno Príncipe | Antoine de Saint-Exupéry | curtos sonhar emocionar | Le Petit Prince
A Metamorfose | Franz Kafka | curtos pensar | Die Verwandlung
O Estrangeiro | Albert Camus | curtos pensar | L'Étranger
O Velho e o Mar | Ernest Hemingway | curtos emocionar | The Old Man and the Sea
Crime e Castigo | Fiódor Dostoiévski | pensar | Crime and Punishment
Ensaio sobre a Cegueira | José Saramago | pensar emocionar
Cem Anos de Solidão | Gabriel García Márquez | sonhar | Cien años de soledad
Orgulho e Preconceito | Jane Austen | emocionar rir | Pride and Prejudice
O Sol é para Todos | Harper Lee | emocionar | To Kill a Mockingbird
A Menina que Roubava Livros | Markus Zusak | emocionar | The Book Thief
O Caçador de Pipas | Khaled Hosseini | emocionar | The Kite Runner
A Biblioteca da Meia-Noite | Matt Haig | sonhar emocionar | The Midnight Library
O Diário de Anne Frank | Anne Frank | emocionar aprender | Het Achterhuis
Sapiens | Yuval Noah Harari | aprender pensar
Cosmos | Carl Sagan | aprender sonhar
O Mundo Assombrado pelos Demônios | Carl Sagan | aprender pensar | The Demon-Haunted World
Uma Breve História do Tempo | Stephen Hawking | aprender | A Brief History of Time
O Mundo de Sofia | Jostein Gaarder | aprender pensar | Sofies verden
O Poder do Hábito | Charles Duhigg | aprender | The Power of Habit
Rápido e Devagar | Daniel Kahneman | aprender | Thinking, Fast and Slow
A Arte da Guerra | Sun Tzu | aprender curtos | The Art of War
Meditações | Marco Aurélio | aprender pensar | Meditations
O Príncipe | Nicolau Maquiavel | aprender curtos | Il principe Machiavelli`;
export interface Escolhido { id: string; titulo: string; autor: string; tags: string[]; original: string }
export const plano = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
export const SELECAO: Escolhido[] = LISTA.trim().split('\n').map((l) => { const [titulo, autor, tags, original = ''] = l.split('|').map((x) => x.trim()); return { id: 's-' + plano(titulo).replace(/ /g, '-'), titulo, autor, tags: tags.split(' '), original }; });
export const VITRINES = [['gotico', 'Noites góticas'], ['brasil', 'Clássicos brasileiros'], ['curtos', 'Curtos'], ['misterio', 'Mistérios'], ['hoje', 'Brasil contemporâneo'], ['fantasia', 'Outros mundos'], ['aprender', 'Para entender o mundo']] as const;
export const CLIMAS = [{ id: 'assustar', nome: 'Assustar' }, { id: 'rir', nome: 'Rir' }, { id: 'emocionar', nome: 'Emocionar' }, { id: 'pensar', nome: 'Pensar' }, { id: 'sonhar', nome: 'Sonhar' }];
