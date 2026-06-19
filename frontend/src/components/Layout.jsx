import React, { useContext } from 'react';
import { AuthContext } from '../context/AuthContext';

export const Layout = ({ activePage, setActivePage, children }) => {
    const { menus, user, logout } = useContext(AuthContext);

    return (
        <div style={{ display: 'flex', height: '100vh', fontFamily: 'sans-serif' }}>
            <div style={{ width: '260px', background: '#2C3E50', color: '#fff', padding: '20px' }}>
                <h3>🏢 System Workspace</h3>
                <p style={{ fontSize: '13px', color: '#BDC3C7' }}>Logged as: <b>${user?.email} (${user?.role})</b></p>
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
};