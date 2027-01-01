# The API: accounts, lessons, progress and grading. Students' programs in Python, Java, C++, Go, C#
# and MySQL don't run here but in the runner (see runner.Dockerfile).
#   docker build -f deploy/api.Dockerfile -t witness-api .
FROM node:22-bookworm-slim AS build
WORKDIR /src
RUN corepack enable
ENV CI=true HUSKY=0
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
COPY packages packages
COPY apps/api apps/api
RUN pnpm install --frozen-lockfile --filter "@witness/api..." \
 && pnpm --filter "@witness/api..." build \
 && pnpm --filter @witness/api deploy --prod --legacy --ignore-scripts /out \
 && rm -rf /out/src /out/scripts /out/tsconfig*.json /out/*.config.*

FROM node:22-bookworm-slim
RUN apt-get update && apt-get install -y --no-install-recommends tini && rm -rf /var/lib/apt/lists/*
WORKDIR /app
ENV NODE_ENV=production NODE_OPTIONS=--enable-source-maps
COPY --from=build --chown=node:node /out ./
USER node
EXPOSE 8787
ENTRYPOINT ["tini", "--"]
# Migrations take a lock in the database, so several copies starting at once run them one by one.
CMD ["sh", "-c", "node dist/db/migrate-cli.js && exec node dist/server.js"]
