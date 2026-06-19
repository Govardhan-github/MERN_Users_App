import http from 'http';
import { parseJsonBody } from './utils/bodyParser.js';
import { sendJson } from './utils/response.js';
import { login } from './controllers/authController.js';
import { getMenus } from './controllers/menuController.js';
import { authenticate } from './middleware/auth.js';
import { getAllEmployees, createEmployee, updateEmployee, deleteEmployee } from './controllers/userController.js';

const PORT = 5000;

const server = http.createServer(async (req, res) => {
    if (req.method === 'OPTIONS') {
        res.writeHead(204, {
            'Access-Control-Allow-Origin': 'http://localhost:5173',
            'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
            'Access-Control-Allow-Headers': 'Content-Type, Authorization'
        });
        return res.end();
    }

    const parsedUrl = new URL(req.url, `http://${req.headers.host}`);
    const pathname = parsedUrl.pathname;
    const method = req.method;

    try {
        if (pathname === '/api/auth/login' && method === 'POST') {
            const body = await parseJsonBody(req);
            return login(req, res, body);
        }

        const user = authenticate(req);
        if (!user) return sendJson(res, 401, { error: 'Access unauthorized: Token absent or dead' });

        if (pathname === '/api/navigation/menu' && method === 'GET') {
            return getMenus(req, res, user);
        }

        if (pathname.startsWith('/api/admin/users')) {
            if (user.role !== 'admin') return sendJson(res, 403, { error: 'Forbidden: Admin clearance required' });

            const pathSegments = pathname.split('/');
            const id = pathSegments[4];

            if (method === 'GET') return getAllEmployees(res);
            if (method === 'POST') {
                const body = await parseJsonBody(req);
                return createEmployee(res, body);
            }
            if (method === 'PUT' && id) {
                const body = await parseJsonBody(req);
                return updateEmployee(res, id, body);
            }
            if (method === 'DELETE' && id) {
                return deleteEmployee(res, id);
            }
        }

        return sendJson(res, 404, { error: 'Resource path target unmapped' });
    } catch (error) {
        return sendJson(res, 500, { error: `Server crash segment: ${error.message}` });
    }
});

server.listen(PORT, () => console.log(`🚀 Native Node Architecture Active on http://localhost:${PORT}`));