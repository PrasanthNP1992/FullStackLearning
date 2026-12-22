# Extra trusted certificates for the Docker build

Antivirus tools (here: Norton) inspect HTTPS traffic using their own certificate.
Windows trusts it, but the Linux box inside `docker build` does not, so `npm ci` downloads fail
with certificate errors.

Put such certificates here as `*.crt` (PEM format). The Dockerfile hands them to Node
(`NODE_EXTRA_CA_CERTS`) before npm runs. The `.crt` files are PC-specific, so git ignores them.
