// ❗️ PASTE YOUR FIREBASE CONFIG OBJECT HERE
const firebaseConfig = { apiKey: "AIzaSyCaJYPNxUXLIAjXGJVS4R9hvLeXNXj7yjg",
                             authDomain: "ruralmed-d1d48.firebaseapp.com",
                             projectId: "ruralmed-d1d48",
                             storageBucket: "ruralmed-d1d48.firebasestorage.app",
                             messagingSenderId: "246871415824",
                             appId: "1:246871415824:web:a16171bfb399653ee2fe95" };

if (!firebase.apps.length) {
    firebase.initializeApp(firebaseConfig);
}
const auth = firebase.auth();
const db = firebase.firestore();

const registerButton = document.getElementById('registerButton');
const messageEl = document.getElementById('message');

registerButton.addEventListener('click', () => {
    const fullName = document.getElementById('fullName').value;
    const email = document.getElementById('email').value;
    const password = document.getElementById('password').value;

    const urlParams = new URLSearchParams(window.location.search);
    const chatId = urlParams.get('chatId');
    const lang = urlParams.get('lang') || 'en';

    if (!fullName || !email || !password) {
        messageEl.textContent = 'Please fill out all fields.';
        return;
    }
    messageEl.textContent = 'Registering...';

    auth.createUserWithEmailAndPassword(email, password)
        .then((userCredential) => {
            const user = userCredential.user;
            return db.collection('users').doc(user.uid).set({
                fullName: fullName,
                email: email,
                role: 'patient',
                telegramChatId: chatId || null
            });
        })
        .then(() => {
            messageEl.textContent = 'Registration Successful! Redirecting to login...';
            setTimeout(() => {
                // Pass the language parameter to the login page
                window.location.href = `../login/login.html?lang=${lang}`;
            }, 2000);
        })
        .catch((error) => {
            messageEl.textContent = `Error: ${error.message}`;
        });
});