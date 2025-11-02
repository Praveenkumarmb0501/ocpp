# **App Name**: AmpControl

## Core Features:

- Phone Authentication: Authenticate users using phone number and OTP via Firebase Authentication.
- Charger Pairing via QR: Pair the app with a charger by scanning its unique QR code, linking the charger ID to the user's account in the backend.
- Real-time Dashboard: Display charger status, vehicle connection status, charging power, energy delivered, session duration, and estimated time to full charge. Send start/stop commands to the backend.
- Smart Notifications: Receive push notifications for charging start, 80% charge, 100% charge, and interrupted sessions. The backend uses FCM for Android and APNs for iOS, triggered by charge level events.
- Session History: Store user profiles, charger pairing, and session history in Firestore database. Present a history of charging sessions with details (date, time, energy, duration).
- Profile Management: Allow users to edit their phone number and charger nickname.
- Smart Suggestion: Use generative AI as a tool to analyze user charging habits and suggest optimal charging schedules.

## Style Guidelines:

- Primary color: Deep electric blue (#007BFF) to convey technological sophistication and reliability.
- Background color: Light gray (#F8F9FA) to provide a clean, neutral backdrop.
- Accent color: Bright cyan (#17A2B8) for interactive elements, providing clear affordance.
- Body and headline font: 'Inter' sans-serif for a modern, clean, and easily readable experience.
- Use minimalist line icons to represent charger status, power levels, and notification types.
- Dashboard: Prominent state-of-charge visual with key metrics displayed clearly below.
- Subtle transitions and animations to reflect real-time data updates and provide a smooth user experience.