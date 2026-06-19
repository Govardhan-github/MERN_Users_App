import crypto from 'crypto';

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
};