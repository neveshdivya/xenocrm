FROM node:24-alpine

WORKDIR /app

# The channel-service has zero external dependencies, only server.js is needed
COPY server.js ./

EXPOSE 3001
ENV PORT=3001

CMD ["node", "server.js"]
