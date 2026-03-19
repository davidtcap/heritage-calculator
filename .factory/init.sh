#!/bin/bash
set -e

cd /Users/davidtell/heritage-calculator

# Skip dependency installation if package.json doesn't exist yet
# (the setup-worker will create the project first)
if [ -f "package.json" ]; then
  if [ ! -d "node_modules" ] || [ "package.json" -nt "node_modules/.package-lock.json" ]; then
    echo "Installing dependencies..."
    npm install
  fi
  echo "Heritage Calculator environment ready."
else
  echo "Project not yet scaffolded — setup-worker will handle this."
fi
