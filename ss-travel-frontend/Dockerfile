# Build stage
FROM node:22-alpine AS builder

WORKDIR /app

COPY package.json yarn.lock ./
RUN yarn install --frozen-lockfile

COPY . .

ARG VITE_API_URL="https://ss-travel-api-831269165580.asia-southeast2.run.app/"
ARG VITE_STORAGE_SECRET="ss-travel-secure-storage-secret-key-2026"
ARG VITE_THEME_STORAGE_KEY="ss-travel-theme"
ARG VITE_APP_NAME="SS TRAVELINK"

ENV VITE_API_URL=$VITE_API_URL
ENV VITE_STORAGE_SECRET=$VITE_STORAGE_SECRET
ENV VITE_THEME_STORAGE_KEY=$VITE_THEME_STORAGE_KEY
ENV VITE_APP_NAME=$VITE_APP_NAME

RUN yarn build

# Production Nginx runner stage
FROM nginx:alpine AS runner

COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=builder /app/dist /usr/share/nginx/html

EXPOSE 8080

CMD ["nginx", "-g", "daemon off;"]
