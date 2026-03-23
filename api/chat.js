const express = require('express');
const cors = require('cors');
const jwt = require('jsonwebtoken');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3001;

// Secret key (keep in env in real projects)
const JWT_SECRET = process.env.JWT_SECRET || 'omkar-ai-super-secret-key-2026-dashboard';

// Middleware
app.use(cors());
app.use(express.json());

// FIX 1: safer static folder (avoid exposing full project)
app.use(express.static(path.join(__dirname, 'public')));

// Mock user database
const VALID_USERS = [
    { username: 'student', password: 'learn', name: 'Alex Chen' },
    { username: 'teacher', password: 'teach123', name: 'Dr. Rivera' },
    { username: 'demo', password: 'demo123', name: 'Demo User' }
];

// Dashboard data generator
function generateDashboardData(username) {
    const userSpecific = {
        student: {
            progress: 68,
            streak: 12,
            weakTopics: ['Calculus Integration', 'Quantum Mechanics Basics', 'Essay Structuring'],
            recommendations: [
                'Complete Integration by Parts module',
                'Review Calculus flashcards',
                'Take Physics quiz'
            ],
            subjects: [
                { name: 'Mathematics', progress: 72 },
                { name: 'Physics', progress: 54 },
                { name: 'English Literature', progress: 81 },
                { name: 'Computer Science', progress: 65 }
            ]
        },
        teacher: {
            progress: 92,
            streak: 28,
            weakTopics: ['Advanced JavaScript Patterns', 'Curriculum Design'],
            recommendations: [
                'Review student submissions',
                'Update course materials',
                'Schedule office hours'
            ],
            subjects: [
                { name: 'Web Development', progress: 95 },
                { name: 'Data Structures', progress: 88 },
                { name: 'Pedagogy', progress: 93 }
            ]
        },
        demo: {
            progress: 45,
            streak: 4,
            weakTopics: ['HTML/CSS Layouts', 'JavaScript Arrays', 'Responsive Design'],
            recommendations: [
                'Start CSS Grid module',
                'Practice array methods',
                'Build mini project'
            ],
            subjects: [
                { name: 'Frontend Basics', progress: 48 },
                { name: 'JavaScript Core', progress: 38 },
                { name: 'UI/UX Principles', progress: 52 }
            ]
        }
    };

    return {
        ...(userSpecific[username] || userSpecific.demo),
        lastUpdated: new Date().toISOString(),
        username
    };
}

// FIX 2: safer auth middleware (prevents crash on bad header)
function authenticateToken(req, res, next) {
    const authHeader = req.headers['authorization'];

    if (!authHeader || !authHeader.startsWith('Bearer ')) {
        return res.status(401).json({ error: 'Access denied. No token provided.' });
    }

    const token = authHeader.split(' ')[1];

    jwt.verify(token, JWT_SECRET, (err, user) => {
        if (err) {
            return res.status(403).json({ error: 'Invalid or expired token.' });
        }
        req.user = user;
        next();
    });
}

// LOGIN API
app.post('/api/login', (req, res) => {
    const { username, password } = req.body;

    if (!username || !password) {
        return res.status(400).json({
            success: false,
            message: 'Username and password are required'
        });
    }

    const user = VALID_USERS.find(u => u.username === username && u.password === password);

    if (!user) {
        return res.status(401).json({
            success: false,
            message: 'Invalid username or password'
        });
    }

    // FIX 3: proper JWT expiration (no manual exp)
    const token = jwt.sign(
        {
            username: user.username,
            name: user.name
        },
        JWT_SECRET,
        { expiresIn: '24h' }
    );

    res.json({
        success: true,
        message: 'Login successful',
        token,
        user: {
            username: user.username,
            name: user.name
        }
    });
});

// DASHBOARD API
app.get('/api/dashboard', authenticateToken, (req, res) => {
    const data = generateDashboardData(req.user.username);

    res.json({
        success: true,
        data
    });
});

// HEALTH CHECK
app.get('/api/health', (req, res) => {
    res.json({
        status: 'OK',
        service: 'Omkar AI Backend',
        timestamp: new Date().toISOString()
    });
});

// SPA fallback
app.get('*', (req, res) => {
    res.sendFile(path.join(__dirname, 'index.html'));
});

// START SERVER
app.listen(PORT, () => {
    console.log(`Server running on http://localhost:${PORT}`);
});
