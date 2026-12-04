# Gym Client Manager

A web app for personal trainers to manage their clients, track body measurements over time, and plan training sessions.

**Live:** https://gym-client-manager.vercel.app (accounts are created by the owner; public sign-up is disabled)

## Features

- **Secure login** with Firebase Authentication (email and password).
- **Clients**: add clients, edit their details, and open a full client profile.
- **Progress tracking**: record weight and other measurements, and see the progress on a chart.
- **Appointments**: plan and view training sessions (schedules) for each client.
- **Dashboard**: quick stats about clients and upcoming sessions.

## Tech stack

- React + Vite, React Router
- Firebase Authentication and Cloud Firestore
- Deployed on Vercel

## Security

- Firestore rules deny everything by default (`firestore.rules`).
- Each client document stores an `ownerId`. A trainer can only read, create, update or delete their own clients, and `ownerId` can never be changed.
- Measurements and schedules are sub-collections, checked against the parent client's owner.
- Firebase config values in the browser are public by design. The real protection is the security rules above.

## Run locally

```bash
npm install
npm run dev
```

To run it on your own Firebase project, replace the values in `src/services/firebase.js` with your project's web config.

Deploy the security rules to your Firebase project:

```bash
firebase deploy --only firestore:rules
```

## Author

Mohamad Amara, Information Systems student (Cybersecurity), University of Haifa.

© Mohamad Amara. All rights reserved. The code is shared for viewing only.
