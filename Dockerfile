# Lightweight Node.js app Dockerfile with shell, curl, and wget
FROM node:20-alpine

# Install bash, curl, and wget
RUN apk add --no-cache bash curl wget

# Set working directory
WORKDIR /app

# Copy necessary files
COPY package.json ./
COPY package-lock.json ./
RUN npm install --production
COPY . .

# Expose port if needed (adjust if your app uses a different port)
EXPOSE 3000

# Default command
CMD ["npm", "start"]
