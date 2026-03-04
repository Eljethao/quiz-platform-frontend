import React, { createContext, useState, useEffect, ReactNode } from 'react';

interface PlayerState {
    pin: string;
    nickname: string;
    avatar: string;
}

interface PlayerContextType {
    player: PlayerState;
    setPlayerState: (pin: string, nickname: string, avatar: string) => void;
    clearPlayerState: () => void;
}

export const PlayerContext = createContext<PlayerContextType>({
    player: { pin: '', nickname: '', avatar: '' },
    setPlayerState: () => { },
    clearPlayerState: () => { }
});

export const PlayerProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
    const [player, setPlayer] = useState<PlayerState>({ pin: '', nickname: '', avatar: '' });

    // Load from localStorage on mount
    useEffect(() => {
        const storedPin = localStorage.getItem('player_pin');
        const storedNickname = localStorage.getItem('player_nickname');
        const storedAvatar = localStorage.getItem('player_avatar');

        if (storedPin && storedNickname && storedAvatar) {
            setPlayer({ pin: storedPin, nickname: storedNickname, avatar: storedAvatar });
        }
    }, []);

    const setPlayerState = (pin: string, nickname: string, avatar: string) => {
        setPlayer({ pin, nickname, avatar });
        localStorage.setItem('player_pin', pin);
        localStorage.setItem('player_nickname', nickname);
        localStorage.setItem('player_avatar', avatar);
    };

    const clearPlayerState = () => {
        setPlayer({ pin: '', nickname: '', avatar: '' });
        localStorage.removeItem('player_pin');
        localStorage.removeItem('player_nickname');
        localStorage.removeItem('player_avatar');
    };

    return (
        <PlayerContext.Provider value={{ player, setPlayerState, clearPlayerState }}>
            {children}
        </PlayerContext.Provider>
    );
};
