FROM oven/bun:1 AS base
WORKDIR /app

# Install system dependencies for Playwright (Chromium)
RUN apt-get update && apt-get install -y \
    libnss3 libatk1.0-0 libatk-bridge2.0-0 libcups2 libdrm2 libxkbcommon0 \
    libxcomposite1 libxdamage1 libxfixes3 libxrandr2 libgbm1 libpango-1.0-0 \
    libcairo2 libasound2 libatspi2.0-0 libxshmfence1 \
    && rm -rf /var/lib/apt/lists/*

# Copy package files
COPY package.json bun.lock ./

# Install dependencies
RUN bun install --frozen-lockfile

# Copy source
COPY . .

# Generate Prisma client
RUN bun run db:generate

# Build Next.js
RUN bun run build

# Install Playwright Chromium
RUN npx playwright install chromium --with-deps

# Create db directory
RUN mkdir -p /app/db /app/certificates /app/public/uploads

# Expose port
EXPOSE 3000

# Set environment
ENV DATABASE_URL="file:/app/db/custom.db"
ENV NODE_ENV="production"

# Start
CMD ["bun", "run", "start"]
