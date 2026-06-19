import pool from '../config/db.js';
import crypto from 'crypto';
import { sendJson } from '../utils/response.js';

export const login = async (req, res, body) => {
    const { email, password } = body;
    try {
        const result = await pool.query(
            'SELECT u.*, r.name as role FROM users u JOIN roles r ON u.role_id = r.id WHERE u.email = $1', 
            [email]
        );
        const user = result.rows[0];

        const systemHash = crypto.createHash('sha256').update(password).digest('hex');
        if (!user || user.password !== systemHash) {
            return sendJson(res, 401, { error: 'Invalid credentials provided' });
        }

        const payload = { id: user.id, email: user.email, role: user.role, exp: Date.now() + 3600000 };
        const token = Buffer.from(JSON.stringify(payload)).toString('base64');

        sendJson(res, 200, { token, user: { name: user.name, email: user.email, role: user.role } });
    } catch (err) {
        sendJson(res, 500, { error: err.message });
    }
};