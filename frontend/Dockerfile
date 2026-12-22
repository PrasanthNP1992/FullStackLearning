# =====================================================================
#  Recipe for the frontend image (Angular app served by nginx).
#
#  TWO stages, same idea as the backend:
#    1. "build" - a box with Node.js that turns our Angular code into plain HTML/JS/CSS files
#    2. final   - a small nginx web server box that only serves those files
#  Node, node_modules and the source code are left behind in stage 1.
# =====================================================================

# ---------- Stage 1: build the Angular files ----------
FROM node:24-alpine AS build
WORKDIR /app

# Trust extra certificates from certs/ (the antivirus certificate on this PC), so npm can download.
COPY certs/ /tmp/certs/
RUN cat /tmp/certs/*.crt > /tmp/extra-ca.pem 2>/dev/null; true
ENV NODE_EXTRA_CA_CERTS=/tmp/extra-ca.pem

# Same caching trick as Maven: the "shopping list" (package.json + lock file) first,
# then install libraries. This slow step stays CACHED until the list changes.
COPY package.json package-lock.json ./
RUN npm ci

# Now the source code, then the production build (output: dist/enterprise-ui/browser).
COPY . .
RUN npm run build

# ---------- Stage 2: the image that actually runs ----------
FROM nginx:1.27-alpine

# Our nginx settings (see nginx.conf in this folder).
COPY nginx.conf /etc/nginx/conf.d/default.conf

# Take ONLY the finished website files from stage 1.
COPY --from=build /app/dist/enterprise-ui/browser /usr/share/nginx/html

# nginx listens on port 80 inside the container.
EXPOSE 80

# No ENTRYPOINT needed: the nginx base image already starts nginx by itself.
