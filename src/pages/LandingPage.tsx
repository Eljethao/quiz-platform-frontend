import React, { useState, useContext } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { SocketContext } from '../context/SocketContext';
import { PlayerContext } from '../context/PlayerContext';
import { createAvatar } from '@dicebear/core';
import { adventurer } from '@dicebear/collection';

const AVATAR_SEEDS = ['Felix', 'Aneka', 'Jack', 'Mimi', 'Bella', 'Max', 'Luna', 'Charlie', 'Lucy', 'Cooper', 'Daisy', 'Milo', 'Kiki', 'Oreo', 'Coco', 'Simba'];


const LandingPage: React.FC = () => {
    const [pin, setPin] = useState('');
    const [nickname, setNickname] = useState('');
    const [avatarSeed, setAvatarSeed] = useState(AVATAR_SEEDS[0]);
    const [error, setError] = useState('');
    const socket = useContext(SocketContext);
    const { setPlayerState } = useContext(PlayerContext);
    const navigate = useNavigate();

    const handleJoin = (e: React.FormEvent) => {
        e.preventDefault();
        if (!pin || !nickname) {
            setError('Please enter a PIN and a Nickname');
            return;
        }

        // Calculate the raw string synchronously to ensure we capture the most recent state
        const finalAvatarUri = `data:image/svg+xml;utf8,${encodeURIComponent(createAvatar(adventurer, { seed: avatarSeed }).toString())}`;

        // Persist to Context & LocalStorage before navigating so it's immune to reloads
        setPlayerState(pin, nickname, finalAvatarUri);

        if (socket) {
            socket.emit('player-join', { pin, nickname, avatar: finalAvatarUri });

            socket.once('joined-lobby', () => {
                navigate('/play/waiting'); // State now pulled from context
            });

            socket.once('error', (msg: string) => {
                setError(msg);
            });
        }
    };

    const currentAvatarDataUri = `data:image/svg+xml;utf8,${encodeURIComponent(createAvatar(adventurer, { seed: avatarSeed }).toString())}`;

    return (
        <div className="min-h-screen bg-kahootPurple flex flex-col items-center justify-center p-4">
            <div className="absolute top-4 right-4">
                <Link to="/login" className="text-white font-bold hover:underline">Host Login</Link>
            </div>

            <div className="bg-white p-8 rounded shadow-xl w-full max-w-sm flex flex-col items-center relative">
                <h1 className="text-4xl font-extrabold text-gray-800 mb-6 font-sans tracking-tight">K!haoot</h1>

                {error && <p className="text-red-500 mb-4 font-semibold text-center">{error}</p>}

                <form onSubmit={handleJoin} className="w-full flex flex-col gap-4">
                    {/* DiceBear Avatar Preview & Selection List */}
                    <div className="flex flex-col items-center mb-2 gap-4">
                        <div className="relative w-28 h-28 bg-gray-100 rounded-full flex items-center justify-center shadow-inner border-4 border-gray-200 overflow-hidden">
                            <img src={currentAvatarDataUri} alt="Player Avatar Preview" className="w-full h-full object-cover" />
                        </div>

                        <div className="w-full flex gap-3 overflow-x-auto pb-2 scrollbar-thin scrollbar-thumb-gray-300">
                            {AVATAR_SEEDS.map((seed) => {
                                const isSelected = seed === avatarSeed;
                                const dataUri = `data:image/svg+xml;utf8,${encodeURIComponent(createAvatar(adventurer, { seed }).toString())}`;
                                return (
                                    <button
                                        key={seed}
                                        type="button"
                                        onClick={() => setAvatarSeed(seed)}
                                        className={`flex-shrink-0 w-16 h-16 rounded-full overflow-hidden transition-all duration-200 border-4 shadow-sm ${isSelected ? 'border-kahootPurple scale-110 shadow-md' : 'border-gray-200 hover:border-gray-400 opacity-70 hover:opacity-100'
                                            }`}
                                    >
                                        <img src={dataUri} alt={seed} className="w-full h-full object-cover bg-gray-50" />
                                    </button>
                                );
                            })}
                        </div>
                    </div>

                    <input
                        type="text"
                        className="w-full p-4 border-2 border-gray-200 rounded text-center text-xl font-bold focus:border-kahootPurple focus:outline-none"
                        placeholder="Game PIN"
                        value={pin}
                        onChange={(e) => setPin(e.target.value)}
                    />
                    <input
                        type="text"
                        className="w-full p-4 border-2 border-gray-200 rounded text-center text-xl font-bold focus:border-kahootPurple focus:outline-none"
                        placeholder="Nickname"
                        value={nickname}
                        onChange={(e) => setNickname(e.target.value)}
                    />
                    <button
                        type="submit"
                        className="w-full bg-gray-900 text-white font-bold text-xl p-4 rounded mt-4 hover:bg-black transition-colors"
                    >
                        Enter
                    </button>
                </form>
            </div>
        </div>
    );
};

export default LandingPage;
