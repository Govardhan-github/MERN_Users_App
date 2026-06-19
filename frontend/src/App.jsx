import React, { useState, useContext } from 'react';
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
                        setActivePage(data.user.role === 'admin' ? '/admin/dashboard' : '/employee/profile');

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
}