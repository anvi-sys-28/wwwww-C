# Production Dockerfile for Backend + Headless Cricket Worker on Railway
FROM node:20-slim

# Install Chromium dependencies for headless Puppeteer scraping
RUN apt-get update && apt-get install -y \
    chromium \
    fonts-ipafont-gothic \
    fonts-wqy-zenhei \
    fonts-thai-tlwg \
    fonts-kacst \
    fonts-freefont-ttf \
    --no-install-recommends \
    && rm -rf /var/lib/apt/lists/*

ENV PUPPETEER_EXECUTABLE_PATH=/usr/bin/chromium
ENV PUPPETEER_SKIP_CHROMIUM_DOWNLOAD=true
ENV NODE_ENV=production
ENV PORT=5000

WORKDIR /app

# Copy package specifications
COPY package*.json ./
RUN npm install --omit=dev

# Copy source files
COPY . .

EXPOSE 5000

# Start server
CMD ["node", "src/server.js"]
