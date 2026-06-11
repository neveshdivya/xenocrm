FROM node:24-alpine

WORKDIR /app

# Copy dependency configs
COPY package.json package-lock.json ./

# Install packages
RUN npm ci

# Copy rest of the files
COPY . .

# Generate Prisma Client
RUN npx prisma generate

# Build Next.js project
RUN npm run build

EXPOSE 3000

ENV PORT=3000
ENV NODE_ENV=production

# Start Next.js server
CMD ["npm", "run", "start"]
