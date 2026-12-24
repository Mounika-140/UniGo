#!/bin/sh
set -eu

if [ "${SPRING_PROFILES_ACTIVE:-}" = "postgres" ] && [ -z "${DB_URL:-}" ]; then
  : "${DATABASE_URL:?Set DATABASE_URL or a PostgreSQL JDBC DB_URL}"

  case "$DATABASE_URL" in
    postgres://*@*|postgresql://*@*) target="${DATABASE_URL##*@}" ;;
    *) echo "Expected a PostgreSQL connection URI" >&2; exit 1 ;;
  esac

  case "$target" in
    *\?*) DB_URL="jdbc:postgresql://$target&sslmode=require" ;;
    *) DB_URL="jdbc:postgresql://$target?sslmode=require" ;;
  esac

  export DB_URL
fi

exec java -jar /app/app.jar