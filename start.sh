#!/bin/bash
echo "=== CRM de Vendas ==="
echo ""

# Start PostgreSQL if not running
if ! pg_isready -q 2>/dev/null; then
  echo "A iniciar PostgreSQL..."
  sudo service postgresql start
fi

# Start local PostgreSQL cluster
if ! /usr/lib/postgresql/18/bin/pg_isready -p 5433 -q 2>/dev/null; then
  echo "A iniciar PostgreSQL local (porta 5433)..."
  /usr/lib/postgresql/18/bin/pg_ctl -D /tmp/crm_pgdata -l /tmp/crm_pgdata/logfile -o "-p 5433" start 2>/dev/null
fi

# Start backend
echo "A iniciar backend (porta 3001)..."
cd backend
PORT=3001 node dist/main.js &
BACKEND_PID=$!
cd ..

sleep 3

# Start frontend
echo "A iniciar frontend (porta 5173)..."
cd frontend
npx vite --host &
FRONTEND_PID=$!
cd ..

echo ""
echo "Backend:  http://localhost:3001"
echo "Frontend: http://localhost:5173"
echo ""
echo "Prima Ctrl+C para parar"

trap "kill $BACKEND_PID $FRONTEND_PID 2>/dev/null; exit" INT TERM
wait
