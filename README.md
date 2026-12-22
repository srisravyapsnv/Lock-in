# Lock In

A to-do list and Pomodoro timer, built with React and Vite.

## Run it

You need Node.js 20.19 or newer (https://nodejs.org).

    npm install
    npm run dev

Then open http://localhost:5173.

## Build for hosting

    npm run build

The finished site is in the `dist` folder. Any static host can serve it.

## Accounts and data

Sign up with a username, email and password, then log in with either. Accounts, tasks and
streaks are saved in your browser's localStorage, and passwords are stored as salted hashes.
They stay on that device. There is no server, so there is no email password reset and no sync
between devices. Treat the login as a way to separate profiles, not as real security: anyone
who can use your browser can read the stored data with developer tools.
