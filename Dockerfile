FROM node:22-alpine

# Create app directory and set ownership to the built-in 'node' user
WORKDIR /usr/src/app
RUN chown -R node:node /usr/src/app

# Switch to the non-root user before installing or copying files
USER node

# Copy dependency manifests with proper ownership
COPY --chown=node:node package*.json ./
RUN npm ci --omit=dev

# Copy application source code with proper ownership
COPY --chown=node:node . .

EXPOSE 8080
CMD ["node", "app.js"]

