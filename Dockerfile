FROM node:22-slim
WORKDIR /app
COPY server.js ./server.js
COPY index.html app.js styles.css wt.css ./public/
COPY logo.b64 ./
RUN base64 -d logo.b64 > public/logo.png && rm logo.b64
ENV PORT=8080
EXPOSE 8080
CMD ["node","server.js"]
