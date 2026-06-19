import React, { useState, useEffect, useContext } from 'react';
import { AuthContext } from '../../context/AuthContext';

export const EmployeeCRUD = () => {
    const { token } = useContext(AuthContext);
    const [employees, setEmployees] = useState([]);
    const [form, setForm] = useState({ id: '', name: '', email: '', password: '' });
    const [isEditing, setIsEditing] = useState(false);

    useEffect(() => { loadEmployees(); }, []);

    const loadEmployees = async () => {
        const res = await fetch('http://localhost:5000/api/admin/users', {
            headers: { 'Authorization': `Bearer ${token}` }
        });
        const data = await res.json();
        setEmployees(data);
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        const url = isEditing 
            ? `http://localhost:5000/api/admin/users/${form.id}` 
            : 'http://localhost:5000/api/admin/users';
        const method = isEditing ? 'PUT' : 'POST';

        const res = await fetch(url, {
            method,
            headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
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
            await fetch(`http://localhost:5000/api/admin/users/${id}`, {
                method: 'DELETE',
                headers: { 'Authorization': `Bearer ${token}` }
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
};