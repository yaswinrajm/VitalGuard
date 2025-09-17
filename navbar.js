// This script will load the navbar and make it dynamic
document.addEventListener("DOMContentLoaded", () => {
    // ❗️ PASTE YOUR FIREBASE CONFIG OBJECT HERE
    const firebaseConfig = {
    apiKey: "AIzaSyCaJYPNxUXLIAjXGJVS4R9hvLeXNXj7yjg",
    authDomain: "ruralmed-d1d48.firebaseapp.com",
    projectId: "ruralmed-d1d48",
    storageBucket: "ruralmed-d1d48.firebasestorage.app",
    messagingSenderId: "246871415824",
    appId: "1:246871415824:web:a16171bfb399653ee2fe95" };

    // Initialize Firebase if it hasn't been already
    if (!firebase.apps.length) {
        firebase.initializeApp(firebaseConfig);
    }

    const navbarPlaceholder = document.getElementById('navbar-placeholder');
    if (navbarPlaceholder) {
        fetch('/navbar.html')
            .then(response => response.text())
            .then(data => {
                navbarPlaceholder.innerHTML = data;

                const auth = firebase.auth();
                const db = firebase.firestore();

                const welcomeMessage = document.getElementById('welcomeMessage');
                const signOutButton = document.getElementById('signOutButton');

                auth.onAuthStateChanged(async (user) => {
                    if (user) {
                        const userDoc = await db.collection('users').doc(user.uid).get();
                        if (userDoc.exists) {
                            welcomeMessage.textContent = `Welcome, ${userDoc.data().fullName}`;
                        }
                        signOutButton.style.display = 'block';

                        signOutButton.addEventListener('click', () => {
                            auth.signOut().then(() => {
                                // Go to the home page on sign out
                                window.location.href = '/index.html';
                            }).catch(error => console.error(error));
                        });

                    } else {
                        welcomeMessage.textContent = '';
                        signOutButton.style.display = 'none';
                    }
                });
            });
    }
});