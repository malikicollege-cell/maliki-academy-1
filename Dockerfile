FROM oven/bun:1 AS base
WORKDIR /app

# Install system dependencies for Playwright (Chromium) + pdftotext + pdftoppm
RUN apt-get update && apt-get install -y \
    libnss3 libatk1.0-0 libatk-bridge2.0-0 libcups2 libdrm2 libxkbcommon0 \
    libxcomposite1 libxdamage1 libxfixes3 libxrandr2 libgbm1 libpango-1.0-0 \
    libcairo2 libasound2 libatspi2.0-0 libxshmfence1 \
    poppler-utils \
    fonts-cairo fonts-amiri \
    && rm -rf /var/lib/apt/lists/*

# Copy package files
COPY package.json bun.lock ./

# Install dependencies (including playwright from devDeps)
RUN bun install --frozen-lockfile

# Copy source code
COPY . .

# Generate Prisma client
RUN bun run db:generate

# Build Next.js (standalone output)
RUN bun run build

# Install Playwright Chromium browser
RUN npx playwright install chromium

# Create necessary directories
RUN mkdir -p /app/db /app/certificates /app/public/uploads/about /app/public/uploads/news /app/public/uploads/lesson /app/public/uploads/article

# Expose port
EXPOSE 3000

# Set default environment
ENV DATABASE_URL="file:/app/db/custom.db"
ENV NODE_ENV="production"
ENV PORT=3000

# Start the production server
CMD ["bun", "run", "start"]
