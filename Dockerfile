# Lightweight Node.js app Dockerfile with shell, curl, wget, and python3
FROM node:20-alpine

# Install bash, curl, wget, and python3
RUN apk add --no-cache bash curl wget python3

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
