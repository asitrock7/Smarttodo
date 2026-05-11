const express = require('express');
const sqlite3 = require('sqlite3').verbose();
const cron = require('node-cron');
const path = require('path');

const app = express();
const db = new sqlite3.Database('./tasks.db');

app.use(express.json());
app.use(express.static('public'));

// Initialize Database
db.run(`CREATE TABLE IF NOT EXISTS tasks (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    title TEXT,
    due_time DATETIME,
    alarm_triggered INTEGER DEFAULT 0
)`);

// API: Add Task
app.post('/api/tasks', (req, res) => {
    const { title, due_time } = req.body;
    db.run(`INSERT INTO tasks (title, due_time) VALUES (?, ?)`, [title, due_time], function(err) {
        if (err) return res.status(500).send(err.message);
        res.json({ id: this.lastID });
    });
});

// BACKGROUND ALARM LOGIC (App-Dependent)
// This runs every minute regardless of any browser state
cron.schedule('* * * * *', () => {
    const now = new Date();
    db.all(`SELECT * FROM tasks WHERE alarm_triggered = 0`, [], (err, rows) => {
        if (err) return console.error(err);

        rows.forEach(task => {
            const due = new Date(task.due_time);
            const diffMinutes = Math.floor((due - now) / 60000);

            // Trigger if task is exactly 4 minutes away
            if (diffMinutes === 4) {
                triggerAppAlarm(task);
                db.run(`UPDATE tasks SET alarm_triggered = 1 WHERE id = ?`, [task.id]);
            }
        });
    });
});

function triggerAppAlarm(task) {
    // In a server environment, "sounding" an alarm usually means 
    // sending a push notification, an email, or a webhook signal.
    console.log(`[ALARM] Task "${task.title}" is due in 4 minutes!`);
    
    // Example: Integration with a notification service could go here
}

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`Server running on port ${PORT}`));
