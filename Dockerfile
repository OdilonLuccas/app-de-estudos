FROM node:22-alpine
WORKDIR /app
COPY package.json *.mjs ./
COPY servico ./servico
COPY web ./web
ENV NODE_ENV=production PORTA=8095 DADOS=/dados MATERIAIS=/materiais ESCUTA=0.0.0.0
RUN mkdir -p /dados /materiais && chown node:node /dados
USER node
VOLUME /dados
EXPOSE 8095
HEALTHCHECK --interval=30s --timeout=4s --start-period=5s CMD wget -qO /dev/null http://127.0.0.1:$PORTA/ || exit 1
CMD ["node", "servidor.mjs"]
