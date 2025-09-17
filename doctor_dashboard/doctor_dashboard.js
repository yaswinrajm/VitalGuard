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
const storage = firebase.storage();

const pendingContainer = document.getElementById('pending-requests-container');
const upcomingContainer = document.getElementById('upcoming-appointments-container');
const completedContainer = document.getElementById('completed-appointments-container');
const mainContainer = document.querySelector('.dashboard-layout');

auth.onAuthStateChanged(async (user) => {
    if (user) {
        checkUserRoleAndFetchAppointments(user.uid);
    } else {
        window.location.href = '../login/login.html';
    }
});

async function checkUserRoleAndFetchAppointments(uid) {
    const userDoc = await db.collection('users').doc(uid).get();
    if (userDoc.exists && userDoc.data().role === 'doctor') {
        fetchAppointments(uid);
    } else {
        alert("Access denied.");
        window.location.href = '../dashboard/dashboard.html';
    }
}

async function fetchAppointments(doctorId) {
    pendingContainer.innerHTML = '<p>Loading...</p>';
    upcomingContainer.innerHTML = '<p>Loading...</p>';
    completedContainer.innerHTML = '<p>Loading...</p>';
    const appointmentsRef = db.collection('appointments');
    const query = appointmentsRef.where('doctorId', '==', doctorId).orderBy('appointmentTime', 'desc');

    query.onSnapshot(async (querySnapshot) => {
        let pendingHtml = '', upcomingHtml = '', completedHtml = '';
        if (querySnapshot.empty) {
            pendingContainer.innerHTML = '<p>No new requests.</p>';
            upcomingContainer.innerHTML = '<p>No upcoming appointments.</p>';
            completedContainer.innerHTML = '<p>No completed history.</p>';
            return;
        }
        for (const doc of querySnapshot.docs) {
            const appointment = doc.data();
            const appointmentId = doc.id;
            const patientDoc = await db.collection('users').doc(appointment.patientId).get();
            const patientName = patientDoc.exists ? patientDoc.data().fullName : 'Unknown Patient';

            let cardHtml = `
                <div class="request-card" id="request-${appointmentId}">
                    <h3>Request from: ${patientName}</h3>
                    <p>Time of Request: ${new Date(appointment.appointmentTime.seconds * 1000).toLocaleString()}</p>`;
            
            if (appointment.status === 'pending') {
                cardHtml += `<p>Status: <span class="status-badge status-pending">pending</span></p><button class="accept-btn" data-id="${appointmentId}">Accept</button>`;
                pendingHtml += cardHtml + `</div>`;
            } else if (appointment.status === 'confirmed') {
                cardHtml += `
                    <p>Status: <span class="status-badge status-confirmed">confirmed</span></p>
                    <a href="../video_call/video_call.html?room=${appointmentId}" target="_blank"><button>Join Video Call</button></a>
                    <div>
                        <h4>Consultation Notes & Prescription</h4>
                        <textarea id="notes-${appointmentId}" placeholder="Add consultation summary..."></textarea><br>
                        <textarea id="prescription-${appointmentId}" placeholder="Type prescription here..."></textarea><br>
                        <label for="prescriptionFile-${appointmentId}">Or, Upload File:</label>
                        <input type="file" id="prescriptionFile-${appointmentId}" accept=".pdf, image/*"><br>
                        <button class="complete-btn" data-id="${appointmentId}">Save & Complete</button>
                    </div>`;
                upcomingHtml += cardHtml + `</div>`;
            } else if (appointment.status === 'completed') {
                cardHtml += `
                    <p>Status: <span class="status-badge status-completed">completed</span></p>
                    <div>
                        <h4>Consultation Complete</h4>
                        <p><strong>Notes:</strong> ${appointment.consultationNotes || 'N/A'}</p>
                        <p><strong>Prescription (Text):</strong> ${appointment.prescription || 'N/A'}</p>
                        <p><strong>Prescription (File):</strong> ${appointment.prescriptionURL ? `<a href="${appointment.prescriptionURL}" target="_blank">View File</a>` : 'No file uploaded.'}</p>
                    </div>`;
                completedHtml += cardHtml + `</div>`;
            }
        }
        pendingContainer.innerHTML = pendingHtml || '<p>No new requests.</p>';
        upcomingContainer.innerHTML = upcomingHtml || '<p>No upcoming appointments.</p>';
        completedContainer.innerHTML = completedHtml || '<p>No completed history.</p>';
    });
}

mainContainer.addEventListener('click', async (event) => {
    const target = event.target;
    if (target.classList.contains('accept-btn')) {
        const appointmentId = target.dataset.id;
        db.collection('appointments').doc(appointmentId).update({ status: 'confirmed' });
    }
    if (target.classList.contains('complete-btn')) {
        target.textContent = "Saving...";
        target.disabled = true;
        const appointmentId = target.dataset.id;
        const notes = document.getElementById(`notes-${appointmentId}`).value;
        const prescriptionText = document.getElementById(`prescription-${appointmentId}`).value;
        const fileInput = document.getElementById(`prescriptionFile-${appointmentId}`);
        const file = fileInput.files[0];
        let prescriptionFileURL = '';
        if (file) {
            try {
                const filePath = `prescriptions/${appointmentId}/${file.name}`;
                const fileRef = storage.ref().child(filePath);
                const snapshot = await fileRef.put(file);
                prescriptionFileURL = await snapshot.ref.getDownloadURL();
            } catch (error) {
                console.error("Error uploading file: ", error);
                alert("File upload failed. Please try again.");
                target.textContent = "Save & Complete";
                target.disabled = false;
                return;
            }
        }
        try {
            await db.collection('appointments').doc(appointmentId).update({
                status: 'completed',
                consultationNotes: notes,
                prescription: prescriptionText,
                prescriptionURL: prescriptionFileURL
            });
            alert("Appointment has been marked as complete.");
        } catch (error) {
            console.error("Error completing appointment: ", error);
            alert("Could not save appointment details.");
            target.textContent = "Save & Complete";
            target.disabled = false;
        }
    }
});