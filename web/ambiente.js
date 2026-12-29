// Onde o app está rodando. No Android e no site não há servidor: a gravação fica no próprio aparelho.
export const NO_ANDROID = !!window.Android;
export const NO_SITE = !NO_ANDROID && !!document.querySelector('meta[name=modo][content=web]');
export const SEM_SERVIDOR = NO_ANDROID || NO_SITE;
