# Extra trusted certificates for the Docker build

Antivirus tools (here: Norton) inspect HTTPS traffic using their own certificate.
Windows trusts it, but the Linux box inside `docker build` does not, so Maven downloads fail with
`PKIX path building failed`.

Put such certificates here as `*.crt` (PEM format). The Dockerfile adds every one of them
to Java's trusted list before Maven runs. The `.crt` files are PC-specific, so git ignores them.
