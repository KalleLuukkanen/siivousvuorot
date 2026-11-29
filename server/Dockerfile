# Development (compose.yaml uses this stage): all packages, code mounted from the host, tsx watch
FROM node:22-alpine AS dev
WORKDIR /app
COPY package*.json .
RUN npm install
COPY . .
CMD [ "npm", "run", "dev" ]

# Compiles TypeScript to JavaScript in dist/
FROM dev AS build
RUN npm run build

# Production (the default, last stage): only runtime packages and the compiled code
FROM node:22-alpine AS production
WORKDIR /app
ENV NODE_ENV=production
COPY package*.json .
# The download cache is not needed after install, so it is not left in the image
RUN npm ci --omit=dev && npm cache clean --force
COPY --from=build /app/dist ./dist
# Don't run as root
USER node
# Creates missing demo data, then starts the server
CMD [ "npm", "start" ]
