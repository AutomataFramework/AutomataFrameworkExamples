# The room server's image. Built from the repo root, so the workspace's lockfile pins every package.
FROM node:24-slim@sha256:f3690d9da7fcdea20facb2f14f08cbd0f6e442164d8b4bae44f11e850597b48f
WORKDIR /app
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
COPY servers/rooms/package.json servers/rooms/
RUN corepack enable && pnpm install --frozen-lockfile --filter rooms-server --prod
COPY servers/rooms/ servers/rooms/
WORKDIR /app/servers/rooms
ENV NODE_ENV=production PORT=2567
EXPOSE 2567
USER node
CMD ["node", "main.ts"]
