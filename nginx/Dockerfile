FROM nginx:latest

RUN apt-get update && \ 
        rm -rf /var/lib/apt/lists/*

COPY conf/nginx.conf /etc/nginx/nginx.conf

EXPOSE 80