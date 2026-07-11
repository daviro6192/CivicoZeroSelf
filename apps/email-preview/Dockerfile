FROM node:20-alpine

WORKDIR /workspace/apps/email-preview

COPY package.json .
RUN npm install

# expose preview's node_modules to api templates (so react/react-email resolve)
RUN mkdir -p /workspace/apps/api && ln -s /workspace/apps/email-preview/node_modules /workspace/apps/api/node_modules

COPY emails/ emails/

EXPOSE 3002

CMD ["npx", "email", "dev", "--dir", "./emails", "--port", "3002"]
