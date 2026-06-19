import fs from 'fs';
import path from 'path';

const fileStructure = [
    // --- BACKEND FILES ---
    {
        path: 'backend/package.json',
        content: `{
  "name": "ums-backend",
  "version": "1.0.0",
  "type": "module",
  "main": "server.js",
  "dependencies": {
    "pg": "^8.11.5"
  }
}`
    },
    {
        path: 'backend/utils/bodyParser.js',
        content: `export const parseJsonBody = (req) => {
    return new Promise((resolve, reject) => {
        let body = '';
        req.on('data', chunk => {
            body += chunk.toString();
        });
        req.on('end', () => {
            try {
                resolve(body ? JSON.parse(body) : {});
            } catch (err) {
                reject(new Error('Invalid JSON format received'));
            }
        });
        req.on('error', (err) => reject(err));
    });
};`
    },
    {
        path: 'backend/utils/response.js',
        content: `export const sendJson = (res, statusCode, data) => {
    res.writeHead(statusCode, {
        'Content-Type': 'application/json',
        'Access-Control-Allow-Origin': 'http://localhost:5173',
        'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
        'Access-Control-Allow-Headers': 'Content-Type, Authorization'
    });
    res.end(JSON.stringify(data));
};`
    },
    {
        path: 'backend/config/db.js',
        content: `import pg from 'pg';

const pool = new pg.Pool({
    user: 'postgres',
    host: 'localhost',
    database: 'user_management',
    password: 'your_secure_password',
    port: 5432,
});

export default pool;`
    },
    {
        path: 'backend/middleware/auth.js',
        content: `import crypto from 'crypto';

export const authenticate = (req) => {
    const authHeader = req.headers['authorization'];
    if (!authHeader || !authHeader.startsWith('Bearer ')) return null;
    
    const base64Token = authHeader.split(' ')[1];
    try {
        const decodedString = Buffer.from(base64Token, 'base64').toString('utf-8');
        const userPayload = JSON.parse(decodedString);
        
        if (userPayload.exp < Date.now()) return null;
        return userPayload; 
    } catch {
        return null;
    }
};`
    },
    {
        path: 'backend/controllers/authController.js',
        content: `import pool from '../config/db.js';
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
};`
    },
    {
        path: 'backend/controllers/menuController.js',
        content: `import { sendJson } from '../utils/response.js';

const menusByRole = {
    admin: [
        { title: 'Dashboard Overview', path: '/admin/dashboard' },
        { title: 'Employee Directory (CRUD)', path: '/admin/employees' },
        { title: 'System Access Audit Logs', path: '/admin/logs' }
    ],
    employee: [
        { title: 'My Work Profile', path: '/employee/profile' },
        { title: 'Submit Leave Requests', path: '/employee/leaves' },
        { title: 'Organization Benefits', path: '/employee/benefits' }
    ]
};

export const getMenus = (req, res, user) => {
    const menus = menusByRole[user.role] || [];
    sendJson(res, 200, { menuItems: menus });
};`
    },
    {
        path: 'backend/controllers/userController.js',
        content: `import pool from '../config/db.js';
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
};`
    },
    {
        path: 'backend/server.js',
        content: `import http from 'http';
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

    const parsedUrl = new URL(req.url, \`http://\${req.headers.host}\`);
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
        return sendJson(res, 500, { error: \`Server crash segment: \${error.message}\` });
    }
});

server.listen(PORT, () => console.log(\`🚀 Native Node Architecture Active on http://localhost:\${PORT}\`));`
    },

    // --- FRONTEND FILES ---
    {
        path: 'frontend/package.json',
        content: `{
  "name": "frontend",
  "private": true,
  "version": "0.0.0",
  "type": "module",
  "scripts": {
    "dev": "vite",
    "build": "vite build",
    "preview": "vite preview"
  },
  "devDependencies": {
    "@types/react": "^18.2.66",
    "@types/react-dom": "^18.2.22",
    "@vitejs/plugin-react": "^4.2.1",
    "vite": "^5.1.6"
  }
}`
    },
    {
        path: 'frontend/src/context/AuthContext.jsx',
        content: `import React, { createContext, useState, useEffect } from 'react';

export const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
    const [user, setUser] = useState(null);
    const [token, setToken] = useState(localStorage.getItem('token'));
    const [menus, setMenus] = useState([]);

    useEffect(() => {
        if (token) {
            fetchMenus(token);
        } else {
            setMenus([]);
            setUser(null);
        }
    }, [token]);

    const fetchMenus = async (authToken) => {
        try {
            const res = await fetch('http://localhost:5000/api/navigation/menu', {
                headers: { 'Authorization': \`Bearer \${authToken}\` }
            });
            const data = await res.json();
            if (res.ok) {
                setMenus(data.menuItems);
                const base64Data = authToken.split('.')[0]; 
                setUser(JSON.parse(atob(base64Data)));
            } else {
                logout();
            }
        } catch {
            logout();
        }
    };

    const login = (authToken) => {
        localStorage.setItem('token', authToken);
        setToken(authToken);
    };

    const logout = () => {
        localStorage.removeItem('token');
        setToken(null);
    };

    return (
        <AuthContext.Provider value={{ user, token, menus, login, logout }}>
            {children}
        </AuthContext.Provider>
    );
};`
    },
    {
        path: 'frontend/src/components/Layout.jsx',
        content: `import React, { useContext } from 'react';
import { AuthContext } from '../context/AuthContext';

export const Layout = ({ activePage, setActivePage, children }) => {
    const { menus, user, logout } = useContext(AuthContext);

    return (
        <div style={{ display: 'flex', height: '100vh', fontFamily: 'sans-serif' }}>
            <div style={{ width: '260px', background: '#2C3E50', color: '#fff', padding: '20px' }}>
                <h3>🏢 System Workspace</h3>
                <p style={{ fontSize: '13px', color: '#BDC3C7' }}>Logged as: <b>\${user?.email} (\${user?.role})</b></p>
                <hr />
                <ul style={{ listStyle: 'none', padding: 0 }}>
                    {menus.map((item, index) => (
                        <li key={index} style={{ margin: '15px 0' }}>
                            <button 
                                onClick={() => setActivePage(item.path)}
                                style={{
                                    background: activePage === item.path ? '#34495E' : 'none',
                                    color: 'white', border: 'none', width: '100%', textAlign: 'left',
                                    padding: '10px', cursor: 'pointer', borderRadius: '4px'
                                }}
                            >
                                {item.title}
                            </button>
                        </li>
                    ))}
                </ul>
                <button onClick={logout} style={{ marginTop: '30px', background: '#E74C3C', border: 'none', color: '#fff', padding: '10px', width: '100%', cursor: 'pointer', borderRadius: '4px' }}>
                    Sign Out
                </button>
            </div>
            <div style={{ flex: 1, padding: '30px', background: '#F5F6FA', overflowY: 'auto' }}>
                {children}
            </div>
        </div>
    );
};`
    },
    {
        path: 'frontend/src/features/admin/EmployeeCRUD.jsx',
        content: `import React, { useState, useEffect, useContext } from 'react';
import { AuthContext } from '../../context/AuthContext';

export const EmployeeCRUD = () => {
    const { token } = useContext(AuthContext);
    const [employees, setEmployees] = useState([]);
    const [form, setForm] = useState({ id: '', name: '', email: '', password: '' });
    const [isEditing, setIsEditing] = useState(false);

    useEffect(() => { loadEmployees(); }, []);

    const loadEmployees = async () => {
        const res = await fetch('http://localhost:5000/api/admin/users', {
            headers: { 'Authorization': \`Bearer \${token}\` }
        });
        const data = await res.json();
        setEmployees(data);
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        const url = isEditing 
            ? \`http://localhost:5000/api/admin/users/\${form.id}\` 
            : 'http://localhost:5000/api/admin/users';
        const method = isEditing ? 'PUT' : 'POST';

        const res = await fetch(url, {
            method,
            headers: { 'Content-Type': 'application/json', 'Authorization': \`Bearer \${token}\` },
            body: JSON.stringify(form)
        });

        if (res.ok) {
            setForm({ id: '', name: '', email: '', password: '' });
            setIsEditing(false);
            loadEmployees();
        }
    };

    const handleDrop = async (id) => {
        if (confirm('Delete employee record permanently?')) {
            await fetch(\`http://localhost:5000/api/admin/users/\${id}\`, {
                method: 'DELETE',
                headers: { 'Authorization': \`Bearer \${token}\` }
            });
            loadEmployees();
        }
    };

    return (
        <div>
            <h2>Manage Employee Directory</h2>
            <form onSubmit={handleSubmit} style={{ background: '#fff', padding: '20px', borderRadius: '8px', marginBottom: '20px' }}>
                <input type="text" placeholder="Full Name" value={form.name} onChange={e => setForm({...form, name: e.target.value})} required style={{ marginRight: '10px', padding: '8px' }} />
                <input type="email" placeholder="Email" value={form.email} onChange={e => setForm({...form, email: e.target.value})} required style={{ marginRight: '10px', padding: '8px' }} />
                {!isEditing && <input type="password" placeholder="Password" value={form.password} onChange={e => setForm({...form, password: e.target.value})} required style={{ marginRight: '10px', padding: '8px' }} />}
                <button type="submit" style={{ padding: '8px 15px', background: '#2ECC71', color: '#fff', border: 'none', cursor: 'pointer' }}>
                    {isEditing ? 'Commit Changes' : 'Provision Employee'}
                </button>
            </form>

            <table border="1" cellPadding="10" style={{ width: '100%', borderCollapse: 'collapse', background: '#fff' }}>
                <thead>
                    <tr style={{ background: '#ECF0F1' }}>
                        <th>ID</th><th>Name</th><th>Email</th><th>Actions</th>
                    </tr>
                </thead>
                <tbody>
                    {employees.map(emp => (
                        <tr key={emp.id}>
                            <td>{emp.id}</td><td>{emp.name}</td><td>{emp.email}</td>
                            <td>
                                <button onClick={() => { setForm(emp); setIsEditing(true); }} style={{ marginRight: '10px', background: '#F1C40F', border: 'none', padding: '5px 10px', cursor: 'pointer' }}>Edit</button>
                                <button onClick={() => handleDrop(emp.id)} style={{ background: '#E74C3C', border: 'none', padding: '5px 10px', color: '#fff', cursor: 'pointer' }}>Delete</button>
                            </td>
                        </tr>
                    ))}
                </tbody>
            </table>
        </div>
    );
};`
    },
    {
        path: 'frontend/src/App.jsx',
        content: `import React, { useState, useContext } from 'react';
import { AuthContext } from './context/AuthContext';
import { Layout } from './components/Layout';
import { EmployeeCRUD } from './features/admin/EmployeeCRUD';

export default function App() {
    const { token, login } = useContext(AuthContext);
    const [activePage, setActivePage] = useState('');
    const [credentials, setCredentials] = useState({ email: '', password: '' });

    const handleLoginSubmit = async (e) => {
        e.preventDefault();
        const res = await fetch('http://localhost:5000/api/auth/login', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(credentials)
        });
        const data = await res.json();
        if (res.ok) {
            login(data.token);
            setActivePage(data.user.role === 'admin' ? '/admin/dashboard' : '/employee/profile');
        } else {
            alert(data.error);
        }
    };

    if (!token) {
        return (
            <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '100vh', background: '#EFF2F7' }}>
                <form onSubmit={handleLoginSubmit} style={{ background: '#fff', padding: '40px', borderRadius: '12px', boxShadow: '0 4px 12px rgba(0,0,0,0.1)' }}>
                    <h2>Corporate Core Sign-In</h2>
                    <div style={{ marginBottom: '15px' }}>
                        <input type="email" placeholder="Email Address" onChange={e => setCredentials({...credentials, email: e.target.value})} style={{ width: '100%', padding: '10px' }} required />
                    </div>
                    <div style={{ marginBottom: '15px' }}>
                        <input type="password" placeholder="Password" onChange={e => setCredentials({...credentials, password: e.target.value})} style={{ width: '100%', padding: '10px' }} required />
                    </div>
                    <button type="submit" style={{ width: '100%', padding: '10px', background: '#3498DB', color: '#fff', border: 'none', cursor: 'pointer' }}>Authenticate</button>
                </form>
            </div>
        );
    }

    return (
        <Layout activePage={activePage} setActivePage={setActivePage}>
            {activePage === '/admin/dashboard' && <h2>Welcome to the Administrator Command Console</h2>}
            {activePage === '/admin/employees' && <EmployeeCRUD />}
            {activePage === '/admin/logs' && <h2>Security System Event Audits (Read-Only)</h2>}
            
            {activePage === '/employee/profile' && <h2>Personal Career Profile Workspace</h2>}
            {activePage === '/employee/leaves' && <h2>Manage and Submit Time-Off Matrix</h2>}
            {activePage === '/employee/benefits' && <h2>Corporate Benefit Allocations and Claims</h2>}
        </Layout>
    );
}`
    },
    {
        path: 'frontend/src/main.jsx',
        content: `import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './App.jsx'
import { AuthProvider } from './context/AuthContext.jsx'

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <AuthProvider>
      <App />
    </AuthProvider>
  </React.StrictMode>,
)`
    },
    {
        path: 'frontend/src/index.css',
        content: `body {
  margin: 0;
  background-color: #F5F6FA;
}`
    }
];

console.log("Creating project folders and files...");

fileStructure.forEach(file => {
    const dir = path.dirname(file.path);
    if (!fs.existsSync(dir)) {
        fs.mkdirSync(dir, { recursive: true });
    }
    fs.writeFileSync(file.path, file.content, 'utf-8');
});

console.log("🎉 Project setup complete successfully!");