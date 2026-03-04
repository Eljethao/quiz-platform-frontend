import React, { createContext, useState, useEffect, ReactNode } from 'react';
import { API_BASE_URL } from '../config/api';
import axios from 'axios';

interface UserData {
    id?: string;
    username?: string;
    email?: string;
    loggedIn?: boolean;
}

interface AuthContextType {
    token: string | null;
    user: UserData | null;
    login: (email: string, password: string) => Promise<boolean>;
    register: (username: string, email: string, password: string) => Promise<boolean>;
    logout: () => void;
    loading: boolean;
}

export const AuthContext = createContext<AuthContextType>({} as AuthContextType);

interface AuthProviderProps {
    children: ReactNode;
}

export const AuthProvider: React.FC<AuthProviderProps> = ({ children }) => {
    const [token, setToken] = useState<string | null>(localStorage.getItem('token'));
    const [user, setUser] = useState<UserData | null>(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        if (token) {
            localStorage.setItem('token', token);
            // Detailed user verification could go here 
            setUser({ loggedIn: true });
        } else {
            localStorage.removeItem('token');
            setUser(null);
        }
        setLoading(false);
    }, [token]);

    const login = async (email: string, password: string): Promise<boolean> => {
        try {
            const res = await axios.post(`${API_BASE_URL}/api/auth/login`, { email, password });
            setToken(res.data.token);
            setUser(res.data.user);
            return true;
        } catch (err) {
            console.error(err);
            return false;
        }
    };

    const register = async (username: string, email: string, password: string): Promise<boolean> => {
        try {
            const res = await axios.post(`${API_BASE_URL}/api/auth/register`, { username, email, password });
            setToken(res.data.token);
            setUser(res.data.user);
            return true;
        } catch (err) {
            console.error(err);
            return false;
        }
    };

    const logout = () => {
        setToken(null);
    };

    return (
        <AuthContext.Provider value={{ token, user, login, register, logout, loading }}>
            {children}
        </AuthContext.Provider>
    );
};
