import { sendJson } from '../utils/response.js';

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
};