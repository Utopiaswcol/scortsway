# Base de datos de Scortsway

## Estado actual

Si `DATABASE_URL` abre el proyecto de Scortsway, el servidor Express lee y escribe **Postgres**. SQLite (`data/sway.sqlite` o `SWAY_DB_PATH`) queda como respaldo y no se borra. Si Postgres no abre, el servidor sigue en SQLite.

El proyecto Supabase de Scortsway (`lbimslqxpmuzaivcmalb`) ya tiene el esquema de las tablas principales: usuarios, perfiles, tokens, pagos, retiros y el resto de tablas públicas usadas por la app. Las filas se copiaron desde SQLite. RLS está activo y los roles de la Data API (`anon`, `authenticated`, `service_role`) no tienen grants sobre esas tablas. La app no debe consultar esas tablas desde el navegador.

## Qué falta para activar PostgreSQL

1. El servidor ya incluye el cliente `pg` y puede comprobar la conexión. SQLite sigue siendo el motor de lectura y escritura.
2. Crear un archivo `.env` local (no subirlo a Git) con `DATABASE_URL` del **Session pooler** del proyecto Scortsway, puerto 5432. La conexión directa `db.<ref>.supabase.co` es solo IPv6 salvo el add-on IPv4. No pegar esa URL en el chat.
3. No usar el Transaction pooler (puerto 6543): no soporta prepared statements, y el servidor los necesita.
4. Sustituir las consultas de `src/server/swayDb.ts`. Hoy hay cientos de `db().prepare(...)` con SQL de SQLite (`datetime('now')`, `lastInsertRowid`, `INSERT OR IGNORE`).
5. Conservar las transacciones atómicas (`withTx`) al gastar o acreditar tokens, para evitar el doble gasto.
6. Dejar SQLite como fallback mientras el adaptador no esté activo o la conexión no responda.

Hasta completar el adaptador, `DATABASE_URL` no cambia el motor. El health check `GET /api/sway/health` informa `database.engine: "sqlite"`, y además `postgresConfigured` y `postgresReachable`.

## Qué no hacer

- No exponer la clave secreta ni `DATABASE_URL` en el frontend.
- No abrir las tablas a la Data API del navegador.
- No usar Supabase Auth mientras la sesión siga siendo el token HMAC propio de la app.
- No tocar otros proyectos Supabase.
