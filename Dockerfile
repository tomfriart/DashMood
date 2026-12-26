FROM node:22-alpine
LABEL org.opencontainers.image.title="DashMood" \
      net.unraid.docker.icon="https://raw.githubusercontent.com/tomfriart/DashMood/main/public/icon.png" \
      org.opencontainers.image.description="Self-hosted link dashboard with local URL support"
ENV NODE_ENV=production DATA_DIR=/data PORT=8080 PUID=99 PGID=100
WORKDIR /app
COPY package.json ./
COPY server ./server
COPY public ./public
EXPOSE 8080
VOLUME /data
HEALTHCHECK --interval=30s --timeout=5s --start-period=5s CMD wget -qO /dev/null "http://127.0.0.1:${PORT}/healthz" || exit 1
CMD ["node", "server/index.js"]
