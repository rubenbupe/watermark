# Lightweight multi-stage Node.js app Dockerfile with shell, curl, wget, and python3

# Build stage
FROM node:20-alpine AS build

# Install build dependencies for canvas
RUN apk add --no-cache bash curl wget python3 \
	build-base cairo-dev pango-dev jpeg-dev giflib-dev librsvg-dev

WORKDIR /app

COPY package.json ./
COPY package-lock.json ./
RUN npm install --production
COPY . .

# Production stage
FROM node:20-alpine AS prod

# Install only runtime dependencies for canvas and ttf-ancient-fonts
RUN apk add --no-cache bash curl wget python3 \
	cairo pango jpeg giflib librsvg

# Create font directory
RUN mkdir -p /usr/share/fonts/apple-emoji

# Download AppleColorEmoji.ttf font
RUN wget -O /usr/share/fonts/apple-emoji/AppleColorEmoji.ttf https://github.com/samuelngs/apple-emoji-linux/releases/latest/download/AppleColorEmoji.ttf

# Download Symbola font
RUN wget -O /usr/share/fonts/symbola.ttf https://github.com/ChiefMikeK/ttf-symbola/raw/refs/heads/master/Symbola.ttf

# Update font cache
RUN fc-cache -f -v

WORKDIR /app

COPY --from=build /app .

EXPOSE 3000

CMD ["npm", "start"]
