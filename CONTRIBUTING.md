# Como ajudar

Obrigado pelo interesse. Você não precisa saber programar para melhorar o App de estudos.

| Você quer | Faça assim |
|---|---|
| Contar um erro ou dar uma ideia | Abra uma [issue](https://github.com/OdilonLuccas/app-de-estudos/issues). Diga o que fez, o que esperava e o que apareceu |
| Corrigir ou escrever uma aula | Edite um arquivo de texto. Veja [Escrever uma aula](docs/DESENVOLVIMENTO.md#receita-1-escrever-uma-aula) |
| Mudar telas ou regras | Leia o [manual de desenvolvimento](docs/DESENVOLVIMENTO.md) |

**Não publique dados pessoais** na issue: nem a cópia do seu perfil, nem fotos de tela com seu nome.

## Enviar uma mudança

1. Faça um *fork* do projeto e crie um ramo: `git switch -c minha-melhoria`.
2. Mude uma coisa por vez. Mudança pequena é mais fácil de conferir.
3. Rode as duas conferências:

   ```bash
   npm install         # só na primeira vez
   npm run verificar   # estilo do código
   npm run tudo        # todos os testes
   ```

4. Abra o *pull request* contando **o que muda para quem estuda**. Se mexeu em tela, junte uma imagem no tamanho de computador e outra no de celular.

O GitHub repete os testes no Linux, no Windows e no Docker.

## O que uma mudança precisa respeitar

- **Uma tarefa por vez.** O app existe para quem se perde em listas. Se a novidade aumenta a escolha na tela Hoje, repense.
- **Sem culpa.** Nada de "você está atrasado", sequência perdida ou dívida acumulada.
- **Funciona sem internet.** A rede só acrescenta. Sem ela, o app continua inteiro.
- **Nada do perfil sai do aparelho.** Para as fontes de busca vai somente o assunto.
- **Leve para rodar.** Quem usa não instala pacotes. ESLint e Prettier servem só para desenvolver.
- **Texto simples**, em português, sem jargão.
- **Conteúdo com fonte.** Em lei e saúde, cite a página oficial e a data da conferência.

Ao enviar, você concorda em publicar sua contribuição sob a [licença MIT](LICENSE).
