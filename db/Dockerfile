# Local PostGIS for development. The upstream postgis/postgis image is amd64-only, so on Apple
# Silicon we use the official multi-arch postgres image plus PostGIS from the PGDG apt repository
# (which the postgres image already configures). CI (amd64) uses postgis/postgis:18-3.7 directly.
FROM postgres:18-bookworm
RUN apt-get update \
 && apt-get install -y --no-install-recommends postgresql-18-postgis-3 postgresql-18-postgis-3-scripts \
 && rm -rf /var/lib/apt/lists/*
