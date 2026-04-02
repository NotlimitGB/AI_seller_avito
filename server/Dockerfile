FROM node:20-alpine

WORKDIR /app

COPY package.json package-lock.json ./
COPY client/package.json ./client/package.json
COPY server/package.json ./server/package.json

RUN npm ci

COPY server ./server

EXPOSE 8080

ENV PORT=8080

CMD ["npm", "--workspace", "server", "run", "start"]

