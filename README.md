<p align="center"><img src="docs/midia/capa.png" alt="App de estudos: abra, veja uma tarefa e comece" width="100%"></p>

<p align="center">
<a href="https://odilonluccas.github.io/app-de-estudos/app/"><b>Usar agora no navegador</b></a> ·
<a href="https://odilonluccas.github.io/app-de-estudos/"><b>Ver a apresentação</b></a> ·
<a href="https://github.com/OdilonLuccas/app-de-estudos/releases/latest"><b>Baixar</b></a> ·
<a href="#como-instalar"><b>Instalar</b></a> ·
<a href="docs/DESENVOLVIMENTO.md"><b>Manual para quem quer mexer</b></a>
</p>

**App de estudos** decide com você o que estudar hoje. Ele olha a sua rotina, o tempo que sobra e o que você já sabe, e mostra **uma tarefa por vez**.

Foi feito para quem trabalha, faz plantão, chega cansado ou se perde em listas enormes. Se um dia não deu, o plano se refaz sozinho e nada vira dívida.

- **Abre em qualquer aparelho.** Celular, tablet ou computador, direto no navegador e sem instalar.
- **Funciona sem internet.** A rede só entra para montar aulas novas, achar materiais, ver notícias e avisar de versão nova.
- **Sem conta, sem anúncio e sem mensalidade.** Os dados ficam no seu computador.
- **Serve para qualquer área.** Concurso, ENEM, faculdade, enfermagem, arte, programação, violão ou o que você escrever.

![Tela Hoje, com uma tarefa em destaque](docs/midia/hoje.webp)

## Comece em seis perguntas

Conte sua rotina, seu tempo e o que quer estudar. A busca acha áreas, matérias e assuntos: escreva "derivadas" e ela mostra onde está.

![Primeiro acesso, das seis perguntas até o plano pronto](docs/midia/primeiro-acesso.gif)

A rotina pode ter **dias certos**, **plantão em escala** (12x36, 24x48, 24x72) ou **mudar toda semana**.

## Aulas que conduzem você

Cada aula relembra o que você viu antes, explica em passos curtos, resolve um exemplo e faz perguntas. O que você erra volta na mesma aula e nos dias seguintes.

![Aula guiada, do aquecimento às questões](docs/midia/aula-guiada.gif)

São **98 aulas guiadas**, com 512 questões e 177 cartões de revisão.

## Não tem aula pronta? Ele monta

Escreva qualquer assunto. O app busca um texto aberto na Wikipédia ou no Wikilivros e o transforma em **lista de assuntos, aula guiada, questões e cartões**. Você lê antes de usar, e depois tudo funciona sem internet.

![Astronomia vira uma lista de assuntos e uma aula com questões](docs/midia/montar-aula.gif)

As perguntas usam definições reais de termos do assunto. Se alguma ficar estranha, toque em **Questão ruim, tirar**.

Ele usa só frases do próprio texto e dos verbetes ligados a ele, com a fonte sempre indicada. Não usa inteligência artificial, então nada é inventado, mas ninguém revisa: confira antes de usar em prova ou trabalho.

## Do jeito que for melhor para você ler

Toque em **Aa**, no alto: dá para aumentar tudo, reforçar o contraste, separar mais as linhas, trocar a letra e tirar o movimento. Cada aula também pode ser **ouvida**, com a frase da vez marcada, e há **sons de fundo** para se concentrar.

Aperte **Ctrl + K** e escreva o que quer: abrir uma tela, achar um assunto ou começar a estudar.

## Encontre vídeos, áudios e textos

O app procura pelo seu assunto e coloca na frente o que cabe no seu tempo. Podcasts tocam ali mesmo. Dizer "Não serve" melhora as próximas sugestões.

![Busca de podcasts, textos e artigos sobre sinais vitais](docs/midia/achar-material.gif)

As fontes são Wikipédia, Wikilivros, o catálogo de podcasts da Apple e o OpenAlex. Para vídeos, ele abre a pesquisa pronta no YouTube e guarda os links que você colar.

## Mude de foco sem perder nada

São **32 áreas prontas**, e a pessoa pode criar a dela. O foco antigo fica guardado, com o progresso, e volta com um toque.

![Troca de programação para artes e volta](docs/midia/trocar-foco.gif)

## Um laboratório de redes para errar à vontade

Siga um pacote pela rede, corte sub-redes e resolva chamados de suporte em um terminal simulado. Nada afeta o seu computador.

![Viagem do pacote e chamado resolvido no terminal](docs/midia/laboratorio.gif)

## Veja o que você sabe de verdade

O domínio vem das suas respostas, e não do que foi marcado como lido.

| Mapa do que você já sabe | Progresso de 16 semanas |
|---|---|
| ![Domínio por assunto](docs/midia/mapa.webp) | ![Progresso](docs/midia/progresso.webp) |
| **Objetivos, com prazo e matérias** | **Tema escuro** |
| ![Objetivo com prazo](docs/midia/objetivo.webp) | ![Tela Hoje no tema escuro](docs/midia/hoje-escuro.webp) |

## E também

- **Biblioteca:** abre seus PDFs e áudios lado a lado, lembra onde parou e pesquisa dentro dos PDFs.
- **Edital:** cole o conteúdo programático, e ele separa matérias e assuntos.
- **Simulados** com tempo e caderno de erros.
- **Faculdade:** notas, faltas e quanto falta para passar.
- **Provas por disciplina:** separe o que já sabe do que precisa rever.
- **Vários perfis** no mesmo computador, com senha opcional.
- **Cópia de segurança** todos os dias.

## Como instalar

**Sem instalar:** abra [o app no navegador](https://odilonluccas.github.io/app-de-estudos/app/). No celular, use a opção **Adicionar à tela inicial**. Os dados ficam só naquele navegador, então guarde uma cópia de vez em quando em Perfil. Esta versão não tem a Biblioteca de PDFs nem as notícias.

**Linux** (precisa de [Node.js](https://nodejs.org) 20 ou mais novo e de Chrome, Chromium ou Edge):

```bash
git clone https://github.com/OdilonLuccas/app-de-estudos.git
cd app-de-estudos
./instalar.sh
```

**Windows:** baixe o instalador em [Releases](https://github.com/OdilonLuccas/app-de-estudos/releases/latest). Ele traz tudo o que precisa. Como não tem assinatura paga, o Windows pode mostrar um aviso antes de abrir.

**Docker**, para quem já usa:

```bash
git clone https://github.com/OdilonLuccas/app-de-estudos.git
cd app-de-estudos
MATERIAIS=/pasta/dos/seus/pdfs docker compose up -d
```

Abra `http://localhost:8095`. Na Biblioteca, os seus arquivos aparecem em `/materiais`, só para leitura. Os perfis ficam no volume `dados` e continuam lá quando você atualiza. Para usar outra porta, ponha `PORTA=8100` antes do comando. Só o próprio computador acessa: não abra o app para a internet. A conexão com o celular não funciona pelo Docker.

| Sistema | Situação |
|---|---|
| Linux | Testado e em uso (Debian 13) |
| Windows | Instalador testado do começo ao fim em Windows, a cada mudança |
| Docker | Testado no Linux |
| Navegador | Testado no Chrome, no tamanho de celular e de computador. Em iPhone, ainda não |

## Antes de confiar no conteúdo

As aulas e questões são para estudo e **não foram revisadas por professores**. Leis mudam: confira a versão atual. Na área da saúde, siga sempre o protocolo do serviço. Achou um erro? [Conte aqui](https://github.com/OdilonLuccas/app-de-estudos/issues).

## Quer mexer ou melhorar?

O código é aberto. Dá para ajudar corrigindo uma aula, que é um arquivo de texto, ou criando telas novas.

- [Como ajudar](CONTRIBUTING.md): por onde começar e como enviar a mudança.
- [Manual de desenvolvimento](docs/DESENVOLVIMENTO.md): como o app é montado, regras do código e receitas passo a passo.

## Licença

Código sob a [licença MIT](LICENSE). Criado por [Odilon Luccas](https://odilonluccas.github.io). O leitor usa [pdf.js](https://mozilla.github.io/pdf.js/) (Apache 2.0), e a letra é a [Atkinson Hyperlegible Next](https://github.com/googlefonts/atkinson-hyperlegible-next) (OFL), criada para facilitar a leitura.
