-- Usuarios con roles (admin | customer).
--
-- La autenticacion se delega a Clerk (frontend), pero el rol se almacena aqui
-- para que el backend pueda autorizar el acceso al panel de administracion.
-- `clerk_id` vincula el usuario de Clerk con su registro local.
--
-- `role` es 'customer' por defecto; solo un admin puede cambiarlo a 'admin'.
-- La restriccion CHECK evita valores fuera del dominio permitido.

CREATE TABLE IF NOT EXISTS users (
    id TEXT PRIMARY KEY,
    clerk_id TEXT UNIQUE,
    email TEXT NOT NULL UNIQUE,
    name TEXT NOT NULL DEFAULT '',
    role TEXT NOT NULL DEFAULT 'customer' CHECK(role IN ('admin', 'customer')),
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_users_email ON users(email);
CREATE INDEX IF NOT EXISTS idx_users_clerk_id ON users(clerk_id);
CREATE INDEX IF NOT EXISTS idx_users_role ON users(role);
