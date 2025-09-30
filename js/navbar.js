document.addEventListener("DOMContentLoaded", () => {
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

    const navbarPlaceholder = document.getElementById('navbar-placeholder');
    if (navbarPlaceholder) {
        fetch('/navbar.html')
            .then(response => response.text())
            .then(data => {
                navbarPlaceholder.innerHTML = data;

                const welcomeMessage = document.getElementById('welcomeMessage');
                const signOutButton = document.getElementById('signOutButton');

                auth.onAuthStateChanged(async (user) => {
                    if (user) {
                        const userDoc = await db.collection('users').doc(user.uid).get();
                        if (userDoc.exists) {
                            welcomeMessage.textContent = `Welcome, ${userDoc.data().fullName}`;
                        } else {
                            welcomeMessage.textContent = 'Welcome!';
                        }
                        signOutButton.style.display = 'block';
                        signOutButton.addEventListener('click', () => {
                            auth.signOut().then(() => window.location.href = '/index.html');
                        });
                    } else {
                        welcomeMessage.textContent = '';
                        signOutButton.style.display = 'none';
                    }
                });
            });
    }
});