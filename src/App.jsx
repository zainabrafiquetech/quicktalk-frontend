import React, { useState, useEffect, useRef } from 'react';
import io from 'socket.io-client';
import ScrollToBottom from 'react-scroll-to-bottom';
import EmojiPicker from 'emoji-picker-react';

const backendUrl = import.meta.env.VITE_BACKEND_URL || 'http://localhost:3001';

function App() {
    const [screen, setScreen] = useState('login');
    const [username, setUsername] = useState('');
    const [password, setPassword] = useState('');
    const [showPassword, setShowPassword] = useState(false);
    const [age, setAge] = useState('');
    const [gender, setGender] = useState('');
    const [error, setError] = useState('');
    const [socket, setSocket] = useState(null);
    const [loggedInUser, setLoggedInUser] = useState('');
    const [messages, setMessages] = useState([]);
    const [onlineUsers, setOnlineUsers] = useState([]);
    const [message, setMessage] = useState('');
    const [typingUser, setTypingUser] = useState(null);
    const [darkMode, setDarkMode] = useState(false);
    const [soundEnabled, setSoundEnabled] = useState(true);
    const [showDrawer, setShowDrawer] = useState(false);
    const [showEmoji, setShowEmoji] = useState(false);
    const typingTimeout = useRef(null);
    const audioRef = useRef(null);
    const drawerRef = useRef(null);

    useEffect(() => {
        const saved = localStorage.getItem('darkMode') === 'true';
        setDarkMode(saved);
        if (saved) document.body.classList.add('dark-mode');
        audioRef.current = new Audio('/ting.mp3');
    }, []);

    useEffect(() => {
        localStorage.setItem('darkMode', darkMode);
        if (darkMode) document.body.classList.add('dark-mode');
        else document.body.classList.remove('dark-mode');
    }, [darkMode]);

   const playSound = () => {
    if (soundEnabled && audioRef.current) {
        audioRef.current.currentTime = 0;
        audioRef.current.play().catch(() => {});
    }
};

    const handleSignup = async (e) => {
        e.preventDefault();
        setError('');
        if (!username || !age || !gender || !password) { setError('All fields required'); return; }
        try {
            const res = await fetch(`${backendUrl}/signup`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ username, age, gender, password })
            });
            const data = await res.json();
            if (data.success) {
                alert('Account created! Please login.');
                setScreen('login');
                setUsername(''); setPassword(''); setAge(''); setGender('');
            } else { setError(data.error); }
        } catch { setError('Server error'); }
    };

    const handleLogin = async (e) => {
        e.preventDefault();
        setError('');
        if (!username || !password) { setError('Username and password required'); return; }
        try {
            const res = await fetch(`${backendUrl}/login`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ username, password })
            });
            const data = await res.json();
            if (data.success) {
                localStorage.setItem('chatToken', data.token);
                const newSocket = io(backendUrl, { auth: { token: data.token } });
                setSocket(newSocket);
                setLoggedInUser(data.username);
                setupSocketListeners(newSocket, data.username);
                setScreen('chat');
            } else { setError(data.error); }
        } catch { setError('Server error'); }
    };

    const setupSocketListeners = (sock, user) => {
        sock.on('previousMessages', (msgs) => setMessages(msgs));
        sock.on('newMessage', (msg) => {
            setMessages(prev => [...prev, msg]);
            if (msg.username !== user) playSound();
        });
        sock.on('onlineUsers', (users) => setOnlineUsers(users));
        sock.on('userTyping', ({ username, isTyping }) => {
            if (username !== user) setTypingUser(isTyping ? username : null);
        });
        sock.on('userJoined', (data) => {
            setMessages(prev => [...prev, { id: Date.now(), type: 'system', text: `${data.username} joined the chat`, timestamp: new Date().toLocaleTimeString() }]);
            playSound();
        });
        sock.on('userLeft', (data) => {
            setMessages(prev => [...prev, { id: Date.now(), type: 'system', text: `${data.username} left the chat`, timestamp: new Date().toLocaleTimeString() }]);
            playSound();
        });
        sock.on('usernameChangedSystem', ({ oldUsername, newUsername }) => {
            setMessages(prev => [...prev, { id: Date.now(), type: 'system', text: `${oldUsername} changed their name to ${newUsername}`, timestamp: new Date().toLocaleTimeString() }]);
        });
    };

    const sendMessage = (e) => {
        e.preventDefault();
        if (message.trim() && socket) {
            socket.emit('chatMessage', message);
            setMessage('');
            setShowEmoji(false);
        }
    };

    const handleTyping = () => {
        if (!socket) return;
        socket.emit('typing', true);
        if (typingTimeout.current) clearTimeout(typingTimeout.current);
        typingTimeout.current = setTimeout(() => socket.emit('typing', false), 1000);
    };

    const changeUsername = () => {
        const newName = prompt('Enter new username:', loggedInUser);
        if (newName && newName.trim() && newName !== loggedInUser) {
            socket.emit('changeUsername', newName.trim(), (response) => {
                if (response.success) { setLoggedInUser(response.username); setShowDrawer(false); }
                else { alert(response.message); }
            });
        }
    };

    const logout = () => {
        if (socket) socket.disconnect();
        localStorage.removeItem('chatToken');
        setScreen('login');
        setUsername(''); setPassword(''); setAge(''); setGender('');
        setMessages([]); setOnlineUsers([]); setLoggedInUser('');
    };

    const onEmojiClick = (emojiObj) => {
        setMessage(prev => prev + emojiObj.emoji);
        setShowEmoji(false);
    };

    useEffect(() => {
        const handleClickOutside = (event) => {
            if (drawerRef.current && !drawerRef.current.contains(event.target) && !event.target.closest('.hamburger-btn')) {
                setShowDrawer(false);
            }
        };
        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, []);



    useEffect(() => {
    const saved = localStorage.getItem('darkMode') === 'true';
    setDarkMode(saved);
    if (saved) document.body.classList.add('dark-mode');
    audioRef.current = new Audio('/ting.mp3');
    audioRef.current.load(); // ← yeh add karo
}, []);

    // Eye Icon SVG
    const EyeIcon = () => (
        <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24"
            fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/>
            <circle cx="12" cy="12" r="3"/>
        </svg>
    );
    const EyeOffIcon = () => (
        <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24"
            fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94"/>
            <path d="M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19"/>
            <line x1="1" y1="1" x2="23" y2="23"/>
        </svg>
    );

    // ---------- Login ----------
    if (screen === 'login') {
        return (
            <div className="auth-container">
                <div className="auth-card">
                    <img src="/chat.png" alt="logo" width="70" className="mb-3" />
                    <h2>QuickTalk</h2>
                    <p>Login to chat</p>
                    <form onSubmit={handleLogin}>
                        <input type="text" placeholder="Username" value={username}
                            onChange={e => setUsername(e.target.value)} required />
                        <div className="password-wrapper">
                            <input
                                type={showPassword ? 'text' : 'password'}
                                placeholder="Password"
                                value={password}
                                onChange={e => setPassword(e.target.value)}
                                required
                            />
                            <button type="button" className="eye-btn" onClick={() => setShowPassword(!showPassword)}>
                                {showPassword ? <EyeOffIcon /> : <EyeIcon />}
                            </button>
                        </div>
                        {error && <div className="auth-error">{error}</div>}
                        <button type="submit" className="auth-btn">Login</button>
                    </form>
                    <p className="mt-3">No account?{' '}
                        <button className="link-btn" onClick={() => { setScreen('signup'); setError(''); }}>Sign up</button>
                    </p>
                    <button className="dark-toggle-btn" onClick={() => setDarkMode(!darkMode)}>
                        {darkMode ? '☀️ Light' : '🌙 Dark'}
                    </button>
                </div>
            </div>
        );
    }

    // ---------- Signup ----------
    if (screen === 'signup') {
        return (
            <div className="auth-container">
                <div className="auth-card">
                    <img src="/chat.png" alt="logo" width="70" className="mb-3" />
                    <h2>Create Account</h2>
                    <form onSubmit={handleSignup}>
                        <input type="text" placeholder="Username" value={username}
                            onChange={e => setUsername(e.target.value)} required />
                        <input type="number" placeholder="Age" value={age}
                            onChange={e => setAge(e.target.value)} required />
                        <select value={gender} onChange={e => setGender(e.target.value)} required>
                            <option value="">Select Gender</option>
                            <option value="Male">Male</option>
                            <option value="Female">Female</option>
                            <option value="Other">Other</option>
                        </select>
                        <div className="password-wrapper">
                            <input
                                type={showPassword ? 'text' : 'password'}
                                placeholder="Password"
                                value={password}
                                onChange={e => setPassword(e.target.value)}
                                required
                            />
                            <button type="button" className="eye-btn" onClick={() => setShowPassword(!showPassword)}>
                                {showPassword ? <EyeOffIcon /> : <EyeIcon />}
                            </button>
                        </div>
                        {error && <div className="auth-error">{error}</div>}
                        <button type="submit" className="auth-btn">Sign Up</button>
                    </form>
                    <p className="mt-3">Already have account?{' '}
                        <button className="link-btn" onClick={() => { setScreen('login'); setError(''); }}>Login</button>
                    </p>
                </div>
            </div>
        );
    }

    // ---------- Chat ----------
    return (
        <div className={`chat-app ${darkMode ? 'dark' : ''}`}>
            <div className="chat-card">
                <div className="chat-header">
                    <button className="hamburger-btn" onClick={() => setShowDrawer(!showDrawer)}>☰</button>
                    <img src="/chat.png" alt="Logo" className="logo-img" />
                    <div>
                        <h2>QuickTalk</h2>
                        <p>{onlineUsers.length} online</p>
                    </div>
                </div>

                <div className="online-users-navbar">
                    <div className="users-scroll">
                        {onlineUsers.map((user, idx) => (
                            <div key={idx} className="user-nav-item">
                                <span className="user-online-dot"></span>
                                <span>{user.username}</span>
                                {user.username === loggedInUser && <span className="current-user-badge-sm">You</span>}
                            </div>
                        ))}
                    </div>
                </div>

                <div className="main-content">
                    <div className="chat-area">
                        <ScrollToBottom className="messages-area">
                            {messages.map((msg, idx) => (
                                <div key={idx} className={`message-wrapper ${
                                    msg.type === 'system' ? 'system-message-wrapper' :
                                    msg.username === loggedInUser ? 'message-own' : 'message-other'
                                }`}>
                                    {msg.type === 'system' ? (
                                        <div className="system-message">{msg.text}</div>
                                    ) : (
                                        <div className="message-content">
                                            <div className="message-header">
                                                <span className="message-username">{msg.username}</span>
                                                <span className="message-time">{msg.timestamp}</span>
                                            </div>
                                            <div className="message-text">{msg.text}</div>
                                        </div>
                                    )}
                                </div>
                            ))}
                        </ScrollToBottom>

                        {typingUser && <div className="typing-indicator">{typingUser} is typing...</div>}

                        <form className="input-area" onSubmit={sendMessage}>
                            <button type="button" className="emoji-btn" onClick={() => setShowEmoji(!showEmoji)}>😊</button>
                            {showEmoji && (
                                <div className="emoji-picker-container">
                                    <EmojiPicker onEmojiClick={onEmojiClick} />
                                </div>
                            )}
                            <input
                                type="text"
                                placeholder="Type a message..."
                                value={message}
                                onChange={(e) => setMessage(e.target.value)}
                                onKeyUp={handleTyping}
                            />
                            <button type="submit" className="send-btn">Send</button>
                        </form>
                    </div>
                </div>

                {showDrawer && (
                    <div className="drawer-overlay" onClick={() => setShowDrawer(false)}>
                        <div className="drawer" ref={drawerRef} onClick={(e) => e.stopPropagation()}>
                            <div className="drawer-header">
                                <img src="/chat.png" alt="Logo" className="drawer-logo" />
                                <h3>QuickTalk</h3>
                            </div>
                            <div className="drawer-user-info">
                                <div className="drawer-username">@{loggedInUser}</div>
                                <button className="drawer-change-btn" onClick={changeUsername}>Change Username</button>
                            </div>
                            <div className="drawer-divider"></div>
                            <div className="drawer-setting-item">
                                <span>🌙 Dark Mode</span>
                                <label className="switch">
                                    <input type="checkbox" checked={darkMode} onChange={() => setDarkMode(!darkMode)} />
                                    <span className="slider"></span>
                                </label>
                            </div>
                            <div className="drawer-setting-item">
                                <span>🔊 Sound</span>
                                <label className="switch">
                                    <input type="checkbox" checked={soundEnabled} onChange={() => setSoundEnabled(!soundEnabled)} />
                                    <span className="slider"></span>
                                </label>
                            </div>
                            <div className="drawer-divider"></div>
                            <button className="drawer-logout-btn" onClick={logout}>Logout</button>
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
}

export default App;