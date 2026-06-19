import React, { createContext, useState, useEffect } from 'react';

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
                headers: { 'Authorization': `Bearer ${authToken}` }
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
};