// ❗️ PASTE YOUR FIREBASE CONFIG OBJECT HERE
const firebaseConfig = { apiKey: "AIzaSyCaJYPNxUXLIAjXGJVS4R9hvLeXNXj7yjg",
                                                      authDomain: "ruralmed-d1d48.firebaseapp.com",
                                                      projectId: "ruralmed-d1d48",
                                                      storageBucket: "ruralmed-d1d48.firebasestorage.app",
                                                      messagingSenderId: "246871415824",
                                                      appId: "1:246871415824:web:a16171bfb399653ee2fe95"  };

// --- TRANSLATION LOGIC ---
const translations = {
    'hi': {
        'patient_dashboard_title': 'रोगी डैशबोर्ड',
        'available_doctors': 'उपलब्ध डॉक्टर',
        'my_appointments': 'मेरी नियुक्तियाँ'
    },
    'te': {
        'patient_dashboard_title': 'రోగి డాష్‌బోర్డ్',
        'available_doctors': 'అందుబాటులో ఉన్న వైద్యులు',
        'my_appointments': 'నా అపాయింట్‌మెంట్లు'
    }
};

function translatePage(lang) {
    if (lang && translations[lang]) {
        const langTranslations = translations[lang];
        document.querySelectorAll('[data-translate-key]').forEach(element => {
            const key = element.getAttribute('data-translate-key');
            if (langTranslations[key]) {
                element.textContent = langTranslations[key];
            }
        });
    }
}

// --- INITIALIZE FIREBASE ---
if (!firebase.apps.length) {
    firebase.initializeApp(firebaseConfig);
}
const auth = firebase.auth();
const db = firebase.firestore();

// --- GET HTML ELEMENTS ---
const doctorListContainer = document.getElementById('doctor-list-container');
const myAppointmentsContainer = document.getElementById('my-appointments-container');
const welcomeMessage = document.getElementById('welcomeMessage');
const signOutButton = document.getElementById('signOutButton');
let currentPatientId = null;

// --- MAIN AUTHENTICATION LISTENER ---
auth.onAuthStateChanged(async (user) => {
    if (user) {
        currentPatientId = user.uid;

        // 1. Handle Navbar
        const userDoc = await db.collection('users').doc(user.uid).get();
        if (userDoc.exists) {
            welcomeMessage.textContent = `Welcome, ${userDoc.data().fullName}`;
        }
        signOutButton.addEventListener('click', () => {
            auth.signOut().then(() => window.location.href = '/index.html');
        });

        // 2. Handle Translation
        const urlParams = new URLSearchParams(window.location.search);
        const lang = urlParams.get('lang');
        translatePage(lang);

        // 3. Fetch Page Data
        fetchAndDisplayDoctors();
        fetchMyApointments(user.uid);

    } else {
        window.location.href = '/login/login.html';
    }
});

// --- DATA FETCHING AND EVENT FUNCTIONS ---

async function fetchAndDisplayDoctors() {
    doctorListContainer.innerHTML = '<p>Loading...</p>';
    const urlParams = new URLSearchParams(window.location.search);
    const lang = urlParams.get('lang') || 'en';

    try {
        const doctorsRef = db.collection('Doctors');
        const query = doctorsRef.where('languagesSpoken', 'array-contains', lang);
        const doctorsSnapshot = await query.get();

        if (doctorsSnapshot.empty) {
            doctorListContainer.innerHTML = '<p>No doctors available for your selected language.</p>';
            return;
        }
        let doctorsHtml = '';
        for (const doc of doctorsSnapshot.docs) {
            const doctorProfile = doc.data();
            const doctorId = doc.id;
            const userDoc = await db.collection('users').doc(doctorId).get();
            const doctorName = userDoc.exists ? userDoc.data().fullName : 'Unavailable';

            doctorsHtml += `
                <div class="doctor-card">
                    <h3>${doctorName}</h3>
                    <p>Specialization: ${doctorProfile.specialization}</p>
                    <p>Experience: ${doctorProfile.experience} years</p>
                    <p>Availability: ${doctorProfile.availability}</p>
                    <button class="book-btn" data-doctor-id="${doctorId}" data-doctor-name="${doctorName}">Book Appointment</button>
                </div>`;
        }
        doctorListContainer.innerHTML = doctorsHtml;
    } catch (error) {
        console.error("Error fetching doctors: ", error);
        doctorListContainer.innerHTML = '<p>Error loading doctors.</p>';
    }
}

async function bookAppointment(doctorId, doctorName, bookButton) {
    if (!currentPatientId) { return alert("Please log in first."); }
    bookButton.textContent = "Booking...";
    bookButton.disabled = true;
    const appointmentData = {
        patientId: currentPatientId,
        doctorId: doctorId,
        appointmentTime: firebase.firestore.FieldValue.serverTimestamp(),
        status: 'pending'
    };
    try {
        await db.collection('appointments').add(appointmentData);
        bookButton.textContent = "Requested";
    } catch (error) {
        console.error("Error booking appointment: ", error);
        bookButton.textContent = "Try Again";
        bookButton.disabled = false;
    }
}

doctorListContainer.addEventListener('click', (event) => {
    if (event.target.classList.contains('book-btn')) {
        const doctorId = event.target.dataset.doctorId;
        const doctorName = event.target.dataset.doctorName;
        bookAppointment(doctorId, doctorName, event.target);
    }
});

async function fetchMyApointments(patientId) {
    myAppointmentsContainer.innerHTML = '<p>Loading...</p>';
    const appointmentsRef = db.collection('appointments');
    const query = appointmentsRef.where('patientId', '==', patientId).orderBy('appointmentTime', 'desc');

    query.onSnapshot(async (querySnapshot) => {
        if (querySnapshot.empty) {
            myAppointmentsContainer.innerHTML = '<p>You have no appointments.</p>';
            return;
        }
        let appointmentsHtml = '';
        for (const doc of querySnapshot.docs) {
            const appointment = doc.data();
            const appointmentId = doc.id;
            const doctorDoc = await db.collection('users').doc(appointment.doctorId).get();
            const doctorName = doctorDoc.exists ? doctorDoc.data().fullName : 'Unknown Doctor';

            appointmentsHtml += `
                <div class="request-card">
                    <h3>Appointment with: ${doctorName}</h3>
                    <p>Status: <span class="status-badge status-${appointment.status}">${appointment.status}</span></p>`;
            if (appointment.status === 'confirmed') {
                appointmentsHtml += `<a href="../video_call/video_call.html?room=${appointmentId}" target="_blank"><button>Join Video Call</button></a>`;
            } else if (appointment.status === 'completed') {
                appointmentsHtml += `
                    <div style="margin-top: 10px; padding: 1.5em; background-color: #f8f9fa; border-radius: 8px;">
                        <h4>Consultation Summary</h4>
                        <p><strong>Doctor's Notes:</strong> ${appointment.consultationNotes || 'N/A'}</p>
                        <p><strong>Prescription (Text):</strong> ${appointment.prescription || 'N/A'}</p>
                        <p><strong>Prescription (File):</strong> ${appointment.prescriptionURL ? `<a href="${appointment.prescriptionURL}" target="_blank">View File</a>` : 'No file uploaded.'}</p>
                    </div>`;
            }
            appointmentsHtml += `</div>`;
        }
        myAppointmentsContainer.innerHTML = appointmentsHtml;
    });
}