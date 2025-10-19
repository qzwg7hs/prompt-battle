FROM node:22.6.0-alpine

RUN mkdir -p /app/frontend/

WORKDIR /app/frontend

COPY ./prompt-battle/ .

# RUN npm init -y

RUN yarn install

RUN npm run build

EXPOSE 3000

CMD [ "npm", "start" ]