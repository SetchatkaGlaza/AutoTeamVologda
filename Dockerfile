# Сборка и запуск сайта AutoTeamVologda (Amvera Cloud или любой Docker-хостинг)

# ---------- 1. Сборка: ставим всё, собираем стили и скрипты ----------
FROM node:22-bookworm-slim AS build
WORKDIR /app
ENV npm_config_fund=false npm_config_audit=false
COPY package.json package-lock.json ./
RUN npm ci
COPY . .
# vite → public/dist, затем убираем инструменты сборки (они не нужны для работы сайта)
RUN npm run build && npm prune --omit=dev

# ---------- 2. Запуск: только то, что нужно сайту ----------
FROM node:22-bookworm-slim
WORKDIR /app
ENV NODE_ENV=production \
    HOST=0.0.0.0 \
    PORT=80 \
    DATA_DIR=/data
COPY --from=build /app/package.json ./package.json
COPY --from=build /app/node_modules ./node_modules
COPY --from=build /app/src ./src
COPY --from=build /app/views ./views
COPY --from=build /app/public ./public
COPY --from=build /app/data/default-content.json ./data/default-content.json
# /data — постоянное хранилище: контент из админки, загруженные фото, копии, пароль.
# На Amvera монтируется автоматически (persistenceMount в amvera.yml) и не теряется при обновлениях.
# Запуск от root: смонтированное хранилище хостинга может принадлежать root — так запись в /data гарантирована.
RUN mkdir -p /data
EXPOSE 80
CMD ["node", "src/server.js"]
