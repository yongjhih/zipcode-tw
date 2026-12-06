FROM node:22-alpine AS builder
WORKDIR /app

COPY package.json package-lock.json* ./
RUN npm ci

COPY tsconfig.json vite.config.ts ./
COPY data ./data
COPY scripts ./scripts
COPY src ./src
COPY bin ./bin
RUN npm run copy:data && npm run build:cli

FROM node:22-alpine AS runtime
WORKDIR /app
ENV NODE_ENV=production

COPY --from=builder /app/dist/cli.mjs /app/dist/cli.mjs
COPY --from=builder /app/dist/data /app/dist/data
COPY --from=builder /app/bin/zipcode-tw /app/bin/zipcode-tw
RUN chmod +x /app/bin/zipcode-tw

ENTRYPOINT ["node", "/app/dist/cli.mjs"]
