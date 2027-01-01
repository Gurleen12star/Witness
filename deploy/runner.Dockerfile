# Where students' programs run: the real toolchains, and nothing worth stealing. The server is root
# only to start each program as "student", who owns nothing but the folder of that one run.
# It gets no database, no keys but its own token, and a network that lets nothing out (infra/).
#   docker build -f deploy/runner.Dockerfile -t witness-runner .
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

FROM ubuntu:24.04
ENV DEBIAN_FRONTEND=noninteractive
RUN apt-get update && apt-get install -y --no-install-recommends \
      tini util-linux ca-certificates libaio1t64 \
      python3 python3-pip openjdk-21-jdk-headless g++ dotnet-sdk-8.0 mysql-server-8.0 \
 && rm -rf /var/lib/apt/lists/* /var/lib/mysql
COPY --from=golang:1.24-bookworm /usr/local/go /usr/local/go
COPY --from=node:22-bookworm-slim /usr/local/bin/node /usr/local/bin/node
COPY apps/api/requirements-ml.txt /tmp/requirements-ml.txt
RUN pip install --no-cache-dir --break-system-packages \
      -r /tmp/requirements-ml.txt "django>=5,<7" "fastapi>=0.115" "httpx>=0.27" \
 && useradd --create-home --uid 1500 --shell /usr/sbin/nologin student
WORKDIR /app
ENV NODE_ENV=production NODE_OPTIONS=--enable-source-maps WITNESS_RUN_UID=1500 PORT=8788
COPY --from=build /out ./
# What a program can read of this folder teaches it nothing, but it has no reason to look.
RUN chmod -R go-rwx /app/node_modules && chmod go+rx /app
EXPOSE 8788
ENTRYPOINT ["tini", "--"]
CMD ["node", "dist/runner.js"]
