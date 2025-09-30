// ❗️ PASTE YOUR FIREBASE CONFIG OBJECT HERE
const firebaseConfig = {apiKey: "AIzaSyCaJYPNxUXLIAjXGJVS4R9hvLeXNXj7yjg",
                            authDomain: "ruralmed-d1d48.firebaseapp.com",
                            projectId: "ruralmed-d1d48",
                            storageBucket: "ruralmed-d1d48.firebasestorage.app",
                            messagingSenderId: "246871415824",
                            appId: "1:246871415824:web:a16171bfb399653ee2fe95"};

if (!firebase.apps.length) {
    firebase.initializeApp(firebaseConfig);
}
const auth = firebase.auth();
const db = firebase.firestore();

const loginButton = document.getElementById('loginButton');
const messageEl = document.getElementById('message');

loginButton.addEventListener('click', () => {
    const email = document.getElementById('email').value;
    const password = document.getElementById('password').value;
    messageEl.textContent = 'Logging in...';

    auth.signInWithEmailAndPassword(email, password)
        .then(async (userCredential) => {
            const user = userCredential.user;
            const userDoc = await db.collection('users').doc(user.uid).get();

            if (userDoc.exists) {
                const userData = userDoc.data();
                messageEl.textContent = 'Login Successful! Redirecting...';

                const urlParams = new URLSearchParams(window.location.search);
                const lang = urlParams.get('lang') || 'en';
                const langParam = `?lang=${lang}`;

                if (userData.role === 'doctor') {
                    window.location.href = `../doctor_dashboard/doctor_dashboard.html${langParam}`;
                } else {
                    window.location.href = `../dashboard/dashboard.html${langParam}`;
                }
            } else {
                throw new Error("User data not found in database.");
            }
        })
        .catch((error) => {
            messageEl.textContent = `Error: ${error.message}`;
        });
});