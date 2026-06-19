import pg from 'pg';

const pool = new pg.Pool({
    user: 'postgres',
    host: 'localhost',
    database: 'user_management',
    password: 'your_secure_password',
    port: 5432,
});

export default pool;