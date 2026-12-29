/** Erro com código HTTP. A mensagem aparece para a pessoa, então deve ser clara. */
export class ErroDoApp extends Error {
  constructor(status, mensagem) {
    super(mensagem);
    this.name = 'ErroDoApp';
    this.status = status;
  }
}
