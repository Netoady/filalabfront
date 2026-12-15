#!/bin/sh
set -eu

: "${API_URL:=http://localhost:8081}"
export API_URL
envsubst '${API_URL}' < /usr/share/nginx/html/config.template.js > /usr/share/nginx/html/config.js
