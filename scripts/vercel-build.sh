#!/bin/sh
set -e

npx prisma generate

if [ "$VERCEL_ENV" = "production" ]; then
  npx prisma migrate deploy
fi

npx next build
