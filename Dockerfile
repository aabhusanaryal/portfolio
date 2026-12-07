# Build the static site with Node 24, then serve dist/ with nginx on port 80 (Traefik routes to it).
FROM node:24-alpine AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci
COPY . .
# PUBLIC_* values are baked into the pages at build time: pass them as build arguments
ARG PUBLIC_SITE_URL
ARG PUBLIC_CONTACT_EMAIL
ARG PUBLIC_IDLE_UPDATE_MINUTES
ARG PUBLIC_PORTRAIT_WORD
ENV PUBLIC_SITE_URL=$PUBLIC_SITE_URL PUBLIC_CONTACT_EMAIL=$PUBLIC_CONTACT_EMAIL \
    PUBLIC_IDLE_UPDATE_MINUTES=$PUBLIC_IDLE_UPDATE_MINUTES PUBLIC_PORTRAIT_WORD=$PUBLIC_PORTRAIT_WORD
RUN npm run build

FROM nginx:1.27-alpine
COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/dist /usr/share/nginx/html
EXPOSE 80
