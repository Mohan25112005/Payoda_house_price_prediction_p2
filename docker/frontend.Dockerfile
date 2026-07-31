# Stage 1: Build the React Application
FROM node:18-alpine AS builder
WORKDIR /app

# Install dependencies
COPY frontend/package.json /app/
RUN npm install

# Copy code and build
COPY frontend /app
RUN npm run build

# Stage 2: Serve the build directory via Nginx
FROM nginx:alpine
COPY --from=builder /app/dist /usr/share/nginx/html
COPY docker/nginx.conf /etc/nginx/conf.d/default.conf

EXPOSE 80
CMD ["nginx", "-g", "daemon off;"]
