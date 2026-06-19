import pool from '../config/db.js';
import crypto from 'crypto';
import { sendJson } from '../utils/response.js';

export const getAllEmployees = async (res) => {
    const result = await pool.query(
        "SELECT u.id, u.name, u.email, r.name as role FROM users u JOIN roles r ON u.role_id = r.id WHERE r.name = 'employee'"
    );
    sendJson(res, 200, result.rows);
};

export const createEmployee = async (res, body) => {
    const { name, email, password } = body;
    const hashedPassword = crypto.createHash('sha256').update(password).digest('hex');
    await pool.query(
        "INSERT INTO users (name, email, password, role_id) VALUES ($1, $2, $3, (SELECT id FROM roles WHERE name='employee'))",
        [name, email, hashedPassword]
    );
    sendJson(res, 201, { success: true, message: 'Employee profile initialized successfully' });
};

export const updateEmployee = async (res, id, body) => {
    const { name, email } = body;
    await pool.query('UPDATE users SET name = $1, email = $2 WHERE id = $3', [name, email, id]);
    sendJson(res, 200, { success: true, message: 'Employee changes committed' });
};

export const deleteEmployee = async (res, id) => {
    await pool.query('DELETE FROM users WHERE id = $1', [id]);
    sendJson(res, 200, { success: true, message: 'Employee removed from system mapping' });
};