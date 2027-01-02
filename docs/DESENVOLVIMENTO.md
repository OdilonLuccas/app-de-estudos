# Manual de desenvolvimento

Para quem quer entender, mudar ou melhorar o App de estudos. As regras para enviar mudanças estão em [CONTRIBUTING.md](../CONTRIBUTING.md).

- [Começar](#começar)
- [Como o app é montado](#como-o-app-é-montado)
- [Onde fica cada coisa](#onde-fica-cada-coisa)
- [Como uma tela funciona](#como-uma-tela-funciona)
- [Regras do código](#regras-do-código)
- Receitas: [aula](#receita-1-escrever-uma-aula), [tela](#receita-2-criar-uma-tela), [regra](#receita-3-criar-uma-regra-com-teste), [rota](#receita-4-criar-uma-rota-no-servidor), [fonte de busca](#receita-5-acrescentar-uma-fonte-de-busca)
- [Testes](#testes)
- [Dados e privacidade](#dados-e-privacidade)
- [Problemas comuns](#problemas-comuns)
- [O que ainda pode melhorar](#o-que-ainda-pode-melhorar)

## Começar

Você precisa do [Node.js](https://nodejs.org) 20 ou mais novo, do Git e, para os testes de tela, do Google Chrome.

```bash
git clone https://github.com/OdilonLuccas/app-de-estudos.git
cd app-de-estudos
npm install                            # só ferramentas de desenvolvimento
DADOS=/tmp/estudos-teste PORTA=8100 npm run servidor
```

Abra `http://localhost:8100`. Com `DADOS`, você usa uma pasta separada e não mexe no seu perfil de verdade. No Windows, rode esses comandos no Git Bash.

| Mudou | Para ver |
|---|---|
| Algo em `web/` | Recarregue a página |
| `servidor.mjs`, `servico/` ou outro `.mjs` da raiz | Pare com Ctrl+C e rode de novo |
| Algo em `conteudo/` | `node ferramentas/conteudo.mjs` e recarregue |

| Comando | O que faz |
|---|---|
| `npm run verificar` | Confere estilo e erros comuns |
| `npm run arrumar` | Corrige o que dá para corrigir sozinho |
| `npm run testar` | Testes das regras e do servidor, em segundos |
| `npm run tudo` | Todos os testes, com telas |

## Como o app é montado

```mermaid
flowchart TD
  T[Telas: app.js, centro.js, guiada.js...] --> N[Regras puras: nucleo.js, montar.js, redes.js]
  T --> A{Onde está rodando?}
  A -->|Computador| S[servidor.mjs e servico/]
  A -->|Site ou Android| L[local.js]
  S --> D[(Pasta de dados)]
  L --> G[(Navegador ou aparelho)]
  S --> F[fontes.js: busca na internet]
  L --> F
```

São três camadas:

1. **Regras puras.** Recebem dados e devolvem dados. Não conhecem tela, rede nem gravação, por isso são fáceis de testar.
2. **Telas.** Montam HTML com o resultado das regras e reagem aos toques.
3. **Gravação.** No computador é o servidor; no site e no Android é o `local.js`. As duas atendem às mesmas rotas básicas, e a tela não precisa saber qual está usando.

O programa não usa framework nem pacotes externos em execução. O leitor de PDF (`web/pdf`) já vem junto.

### Onde há classes e onde há funções

Usamos **classes** quando existe estado para proteger. Os campos com `#` só podem ser mexidos pela própria classe.

| Classe | Arquivo | Cuida de |
|---|---|---|
| `Api` | `servico/api.mjs` | Rotas e perfis abertos |
| `RepositorioDePerfis` | `servico/perfis.mjs` | Ler, gravar e proteger perfis |
| `LeitorDeNoticias` | `servico/noticias.mjs` | Buscar notícias |
| `AvisoDeVersao` | `servico/versao.mjs` | Saber se saiu versão nova |
| `ErroDoApp` | `servico/erros.mjs` | Erro que pode ser mostrado à pessoa |
| `CaixaDoNavegador`, `PerfisNoAparelho` | `web/local.js` | Gravação sem servidor |
| `FilaPorSite`, `Memoria` | `web/fontes.js` | Não sobrecarregar os sites e não repetir buscas |

Usamos **funções** nas regras, que não guardam nada, e nas telas, que são módulos com o estado fechado dentro deles.

## Onde fica cada coisa

| Arquivo | O que faz |
|---|---|
| `servidor.mjs` | Abre o servidor, entrega os arquivos e aplica a segurança |
| `servico/` | Classes do servidor (tabela acima) |
| `biblioteca.mjs`, `textos.mjs` | PDFs, áudios e pesquisa dentro dos PDFs |
| `celular.mjs` | Junta os estudos com o celular na mesma rede |
| `web/nucleo.js` | Rotina, plano do dia, revisões, domínio e números |
| `web/montar.js`, `web/montagem.js` | Transforma texto aberto em aula: regras e telas |
| `web/redes.js`, `web/laboratorio.js` | Laboratório de redes: regras e telas |
| `web/app.js` | Início, telas do dia a dia e ligação entre os módulos |
| `web/centro.js` | Objetivos, matérias, prática, simulado, caderno e progresso |
| `web/guiada.js` | Aula guiada, diagnóstico e mapa de domínio |
| `web/foco.js`, `web/provas.js` | Troca de foco; cursos organizados por prova |
| `web/achar.js`, `web/fontes.js` | Achar material: telas e buscas |
| `web/noticias.js`, `web/copias.js` | Notícias; cópia do perfil |
| `web/menu.js`, `web/html.js`, `web/ambiente.js` | Menu; peças de tela; onde o app está rodando |
| `web/conforto.js`, `web/ouvir.js` | Conforto de leitura; leitura em voz alta |
| `web/atalhos.js`, `web/sons.js` | Ir ou fazer (Ctrl+K) e atalhos; som de fundo do cronômetro |
| `web/aula.js` | Leitor de PDF e tocador de áudio |
| `web/local.js`, `web/cofre.js` | Gravação sem servidor; proteção com código |
| `conteudo/*.txt` | Aulas, cartões e questões |
| `windows/`, `android/`, `Dockerfile` | Pacotes para cada sistema |

**Não edite à mão**, porque são gerados: `web/trilhas.json`, `web/pratica.json`, `web/pos.json`, `web/provas.json` e `docs/app/`. O `docs/app/` é a versão do site e só muda quando uma versão é publicada.

## Como uma tela funciona

Cada módulo de tela é uma função que recebe o contexto (`ctx`) e devolve suas telas e ações:

```js
export function meuModulo(ctx) {
  let contador = 0; // estado só deste módulo

  const telas = {
    exemplo: () => `<h1>Exemplo</h1><button class="go" data-f="somar" data-x="2">Somar ${contador}</button>`,
  };
  const acoes = {
    somar: (valor) => {
      contador += Number(valor);
      ctx.desenhar();
    },
  };
  return { telas, acoes };
}
```

- `data-f` é o nome da ação e `data-x` é o valor que ela recebe. O `app.js` escuta os toques em um lugar só.
- `ctx.irPara('exemplo')` abre a tela. `ctx.irPara('materia:abc')` abre passando `abc`.
- `ctx.desenhar()` refaz a tela aberta. `ctx.salvar()` grava. `ctx.mudou()` marca a configuração como alterada, grava e refaz a tela.
- `ctx.perfil` é o perfil aberto e `ctx.avisar('texto')` mostra um aviso.
- O nome de uma tela ou ação não pode se repetir entre módulos. O teste visual acusa se acontecer.

**Todo texto que veio da pessoa ou da internet passa por `escapar()`** antes de entrar no HTML. Sem isso, um texto malicioso viraria código.

## Regras do código

O `npm run verificar` confere parte delas; o resto se vê na revisão.

- **Nomes em português que dizem o que a coisa é:** `perfil`, `diasSemCopia`, `precisaLembrar()`. Uma letra só em trechos de uma linha.
- **Função faz uma coisa.** Se precisa de "e" para explicar, provavelmente são duas.
- **Regra não fica na tela.** Conta e decisão vão para `nucleo.js` ou outro arquivo de regras, com teste.
- **Número com significado ganha nome:** `DIAS_ENTRE_LEMBRETES`, não `7` solto.
- **Comentário explica o porquê.** O que o código faz deve estar claro no próprio código.
- **Erro não some calado.** Mostre à pessoa ou explique no `catch` por que dá para ignorar.
- **Uma variável por linha**, `const` sempre que possível, `===` em vez de `==`.
- **Sem dependência nova em execução.**

## Receita 1: escrever uma aula

Não precisa programar. Vamos pôr "Escala de dor" em Fundamentos de enfermagem.

**1.** Em `conteudo/focos.txt`, ache a matéria, que começa com `# enf |`. Acrescente o assunto **depois do último dela**, antes do próximo `#`:

```text
## Escala de dor
> A dor é o que a pessoa diz que sente. A escala ajuda a acompanhar se melhorou.
* Na escala numérica, <b>0</b> é sem dor e <b>10</b> é a pior dor imaginada.
C Quem dá a nota da dor? :: A própria pessoa, sempre que consegue se comunicar.
Q Na escala numérica de dor, o zero quer dizer: | sem dor | dor leve | dor média | pior dor :: A escala vai de 0, sem dor, a 10, a pior dor.
```

**2.** O código da aula é o da matéria mais a posição. Enfermagem tinha 5 assuntos, então este é `enf-6`. Em `conteudo/aulas-focos.txt`, escreva a aula:

```text
## enf-6
= Para que serve :: Dar uma nota permite comparar a dor antes e depois do cuidado.
= Como perguntar :: Pergunte: "de 0 a 10, quanto dói agora?". Anote a nota e o horário.
E Às 8h a nota era 8. Às 9h, depois do cuidado, é 3. O que mudou? :: Antes: 8 | Depois: 3 | Resposta: a dor diminuiu 5 pontos
! Quem não consegue falar precisa de outra escala, feita por observação.
~ escala de dor; avaliação da dor
```

**3.** Rode `node ferramentas/conteudo.mjs`. Se algo estiver fora do formato, ele diz o arquivo e a linha.

| Começo | Significa |
|---|---|
| `# código \| nome \| área` | Matéria |
| `## nome` | Assunto. Nos arquivos `aulas-`, é o código dele |
| `>` e `*` | A ideia em uma frase; o que lembrar |
| `C pergunta :: resposta` | Cartão de revisão |
| `Q pergunta \| certa \| erradas :: explicação` | Questão. A **primeira** opção é a certa; o app embaralha |
| `= título :: texto` | Passo da aula |
| `E enunciado :: passo \| passo \| Resposta` | Exemplo resolvido, com pelo menos 3 partes |
| `!` | Cuidado comum |
| `~ termo; termo` | Palavras para achar o assunto nos PDFs |
| `@ fonte \| link \| data` | Fonte oficial |

> **Não insira, apague nem troque a ordem dos assuntos que já existem.** O código depende da posição, e o progresso de quem usa ficaria na aula errada. Acrescente sempre no fim.

`conteudo/pos.txt` e `conteudo/provas.txt` ligam perguntas às aulas de um curso seu. Aqui eles trazem só um exemplo.

## Receita 2: criar uma tela

Uma tela "Respirar", com uma ação.

**1.** Crie `web/respirar.js`:

```js
// Uma pausa curta antes de estudar.
export function respirar(ctx) {
  let voltas = 0;

  const telas = {
    respirar: () => `<h1>Respirar</h1>
<section class="stackd"><p>Puxe o ar em 4 segundos e solte em 6.</p>
<p role="status">Voltas: ${voltas}</p>
<div class="row"><button class="go" data-f="maisumavolta">Mais uma</button></div></section>`,
  };
  const acoes = {
    maisumavolta: () => {
      voltas++;
      ctx.desenhar();
    },
  };
  return { telas, acoes };
}
```

**2.** Em `web/app.js`, são três linhas: o `import`, a criação junto das outras e o nome no fim da lista `MODULOS`.

```js
import { respirar } from './respirar.js';
const telaDeRespirar = respirar(contexto);
// em MODULOS: [..., copiasDoPerfil, telaDeRespirar]
```

**3.** Em `web/menu.js`, ponha o desenho em `ICONES` e o item em um grupo de `MENU`:

```js
respirar: 'M4 12c3-6 6-6 8 0s5 6 8 0',   // em ICONES
['respirar', 'Respirar', 'pc'],          // em MENU
```

`'pc'` mostra o item só na tela larga. No celular cabem poucos itens embaixo; o resto fica em "Mais", na tela `mais` do `app.js`.

**4.** Confira nas duas larguras, no claro e no escuro, e usando só o teclado.

## Receita 3: criar uma regra com teste

**1.** Em `web/nucleo.js`:

```js
/** Quantos minutos a pessoa estudou em um dia. */
export const minutosNoDia = (perfil, data) =>
  perfil.sessoes.filter((sessao) => sessao.dia === data).reduce((total, sessao) => total + sessao.min, 0);
```

**2.** Em `testes/nucleo.test.mjs`, onde `N` é o núcleo e `a` confere:

```js
test('minutos no dia: soma só as sessões daquele dia', () => {
  const perfil = {
    sessoes: [
      { dia: '2027-03-01', min: 25 },
      { dia: '2027-03-01', min: 10 },
      { dia: '2027-03-02', min: 50 },
    ],
  };
  a.equal(N.minutosNoDia(perfil, '2027-03-01'), 35);
  a.equal(N.minutosNoDia(perfil, '2027-03-05'), 0);
});
```

**3.** `npm run testar`.

As datas são textos `AAAA-MM-DD`. Use `iso()`, `somar()` e `entre()`, do próprio núcleo, para não errar com fuso horário.

Se a regra precisa de um campo novo no perfil, ponha o valor inicial em `novoPerfil()` e confira se `completar()` o acrescenta nos perfis antigos.

## Receita 4: criar uma rota no servidor

As rotas ficam em duas tabelas de `servico/api.mjs`: `#abertas`, sem perfil, e `#doPerfil`, só para quem entrou. O nome é `MÉTODO recurso`.

```js
// em #abertas
'GET hora': () => ({ hora: new Date().toISOString() }),
```

Na tela: `const { hora } = await ctx.api('GET', 'hora');`

- Uma rota de `#doPerfil` atende em `/api/perfil/<id>/<recurso>` e exige a chave de quem entrou.
- Para recusar, use `throw new ErroDoApp(400, 'Mensagem que a pessoa entende')`.
- Se a rota também faz sentido sem servidor, crie a mesma em `web/local.js`. Se não faz, esconda o botão usando `SEM_SERVIDOR`, de `web/ambiente.js`.
- Teste em `testes/servidor.test.mjs`.

## Receita 5: acrescentar uma fonte de busca

Só entram fontes abertas, sem cadastro nem chave, e que aceitem esse uso.

**1.** Em `FONTES`, de `web/fontes.js`, diga o endereço e como ler a resposta:

```js
minhafonte: {
  url: (busca) => `https://exemplo.org/busca?q=${codificar(busca)}`,
  ler: (resposta) => resposta.itens.map((item) => ({ t: item.titulo, d: item.resumo, u: item.link, autor: 'Exemplo' })),
},
```

`t` é o título, `d` a descrição, `u` o link, e `autor` e `ano` são opcionais. A fila, a memória e a espera pedida pelo site já funcionam para ela.

**2.** Em `web/achar.js`, acrescente o nome da fonte ao grupo certo: `ler`, `audio` ou `artigos`.

**3.** No site, o navegador só deixa buscar em endereços permitidos. Diga no *pull request* qual é o endereço novo, para ele entrar nessa lista na publicação.

## Testes

| Arquivo | Confere |
|---|---|
| `nucleo.test.mjs`, `redes.test.mjs` | Regras |
| `servidor.test.mjs` | Rotas, senha, gravação e segurança |
| `telas*.mjs` | O app de verdade no Chrome, como uma pessoa usaria |
| `telas-visual.mjs` | Nada espremido, cortado, vazando ou sobreposto, em três tamanhos; nomes repetidos |
| `telas-extremos.mjs` | Nomes enormes, código no lugar de texto e outros exageros |
| `acaso.mjs` | Toques e textos ao acaso, procurando erros |

Um teste de tela é uma lista de passos:

```js
import { usar } from './navegador.mjs';

await usar('Criar perfil', async ({ clicar, por, tem, foto }) => {
  await tem('Quem vai estudar?');
  await clicar('Criar perfil');
  await por('#n-nome', 'Lia');
  await foto('perfil'); // também falha se a tela passar da largura
});
```

Para conferir o que foi salvo, use `const perfil = await gravado()`: ele espera a gravação terminar. Evite pausas fixas, que falham em computador lento.

Cada teste usa uma pasta de dados temporária, e a internet é imitada por `fonte-falsa.mjs`. Teste novo de tela entra na lista de `testes/tudo.sh`.

```bash
node testes/telas.mjs /tmp/fotos      # um teste só, guardando as imagens
node testes/acaso.mjs "" 7 60         # 60 segundos ao acaso; a semente 7 ajuda a repetir
NAVEGADOR=/caminho/do/chrome npm run tudo
```

## Dados e privacidade

- Linux: `~/.local/share/app-estudos`. Windows: `%APPDATA%\AppEstudos`. Site: armazenamento do navegador.
- Cada perfil é um arquivo JSON. O servidor grava em um arquivo ao lado e troca no fim, para uma queda de energia não estragar o perfil.
- O servidor atende só o próprio computador (`127.0.0.1`) e recusa pedidos vindos de outros sites.
- A senha separa os perfis dentro do app. Ela **não** embaralha o arquivo no disco.
- Não use perfis reais em testes, imagens ou exemplos.

## Problemas comuns

| Aparece | Tente |
|---|---|
| `EADDRINUSE` | A porta está em uso. Escolha outra com `PORTA=8101` |
| Mudei o servidor e nada mudou | Reinicie. No app instalado: `./abrir.sh --religar` |
| Mudei a aula e nada mudou | Faltou `node ferramentas/conteudo.mjs` |
| Os testes de tela não começam | Informe o Chrome em `NAVEGADOR=` |
| Um teste ao acaso falhou | Use a semente que ele mostrou para tentar repetir |

## O que ainda pode melhorar

Bons lugares para começar:

- `web/app.js` ainda é grande. O primeiro acesso, a biblioteca e a tela de foco podem virar módulos próprios.
- Algumas telas têm trechos de HTML compridos, que ficariam melhores em funções menores.
- Falta conferir no Firefox e no iPhone.
- As aulas precisam da revisão de quem é da área.
