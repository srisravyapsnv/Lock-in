# Lock In

A to-do list and Pomodoro timer in a neo-brutalist style, made to help you finish your list every day.

**Live site:** https://lockin-seven-psi.vercel.app/

![Lock In dashboard with the timer, task list and daily goal](screenshots/dashboard.png)

## Screenshots

*Shown with sample data.*

| Sign up | Full screen focus |
| --- | --- |
| ![Sign up page](screenshots/signup.png) | ![Full screen focus timer](screenshots/focus.png) |

![Stats page with streaks, focus chart and badges](screenshots/stats.png)

## Features

**Tasks**
- Priorities, tags, search and filters
- Break a task into small steps
- Daily repeating tasks
- Drag to reorder, or sort by priority
- Move a task to tomorrow

**Focus**
- Focus, short break and long break timer with custom lengths
- Full screen focus mode
- Background noise
- A distraction pad for thoughts you want to deal with later

**Progress**
- Daily streak and focus goal
- Levels and badges
- 7 day focus chart and 12 week activity grid

**Accounts**
- Sign up with a username, email and password
- Log in with your username or email
- Copy and restore your data as a backup

Latch, the padlock mascot, locks in while you work, sleeps on breaks and covers its eyes while you type your password.

## Keyboard shortcuts

| Key | Action |
| --- | --- |
| `Space` | Start or pause the timer |
| `N` | Add a new task |
| `D` | Write in the distraction pad |
| `F` | Full screen focus |
| `Esc` | Leave full screen focus |

## How the streak works

A day counts when every task due that day is finished. If you move an unfinished task to tomorrow, that day does not count.

## Built with

- React
- Vite
- Plain CSS
- Web Audio API for sounds
- Web Crypto API for password hashing

## Run it locally

You need [Node.js](https://nodejs.org) 22.12 or newer.

```bash
git clone https://github.com/srisravyapsnv/Lock-in.git
cd Lock-in
npm install
npm run dev
```

Then open http://localhost:5173.

To create a production build, run `npm run build`. The output goes to the `dist` folder.

## Data and privacy

There is no backend. Accounts, tasks and streaks are stored in your browser's localStorage, and passwords are saved as salted PBKDF2 hashes.

This means:
- Data does not sync between devices or browsers
- There is no password reset
- Clearing site data erases your accounts
- The login separates profiles but is not real security, so do not reuse an important password
