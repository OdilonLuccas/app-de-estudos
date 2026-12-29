# Para quem programa

Servidor em Node.js e telas em JavaScript puro, sem dependências para instalar. O servidor atende só em `127.0.0.1`.

| Onde | O que faz |
|---|---|
| `servidor.mjs` | Gravação dos perfis, notícias e arquivos |
| `web/fontes.js` | Busca em Wikipédia, Wikilivros, podcasts da Apple e OpenAlex |
| `biblioteca.mjs`, `textos.mjs` | PDFs, áudios e pesquisa dentro dos PDFs |
| `web/montar.js`, `web/montagem.js` | Transforma texto aberto em aula (regras e telas) |
| `web/local.js` | Gravação sem servidor: navegador e Android |
| `web/nucleo.js` | Regras puras: rotina, plano, revisões, domínio |
| `web/app.js` | Telas do dia a dia e ligação entre os módulos |
| `web/guiada.js`, `centro.js`, `foco.js`, `achar.js`, `laboratorio.js`, `provas.js` | Uma área do app em cada arquivo |
| `conteudo/*.txt` | Aulas, questões e cartões em texto simples |

Os dados ficam em `~/.local/share/app-estudos` no Linux e em `%APPDATA%\AppEstudos` no Windows.

A versão do navegador fica em `docs/app` e é uma cópia de `web/` gerada na publicação: mude sempre `web/`.

## Comandos

```bash
./abrir.sh                              # abre o app
./abrir.sh --religar                    # depois de mudar o servidor
./testes/tudo.sh                        # todos os testes (usa o Chrome)
node ferramentas/conteudo.mjs           # refaz os .json depois de mexer em conteudo/
node ferramentas/midia.mjs docs/midia   # regrava os GIFs e as imagens (usa ffmpeg)
./windows/montar-pacote.sh              # instalador do Windows (usa NSIS)
```

## Escrever conteúdo

Edite os arquivos de `conteudo/` e rode o gerador. Não edite `web/trilhas.json` nem `web/pratica.json` à mão.

`conteudo/pos.txt` e `conteudo/provas.txt` servem para ligar perguntas às aulas de um curso seu. Aqui eles trazem só um exemplo.

O conteúdo de lei traz a data da conferência. Ao corrigir, cite a fonte oficial.

## Teste ao acaso

`node testes/acaso.mjs "" 7 60` clica e escreve ao acaso por 60 segundos, com a semente 7. A mesma semente ajuda a repetir um erro. Com `ALVO=http://localhost:8000/app/`, testa a versão do navegador.
