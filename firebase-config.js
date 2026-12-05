// CONFIGURACIÓN DE FIREBASE - SOMOSPADEL BCN
const firebaseConfig = {
    apiKey: "AIzaSyDYeT0NirzCvUZuypXWto8Dlwyy5gAsVQE",
    authDomain: "somospadelbarcelona-5def2.firebaseapp.com",
    databaseURL: "https://somospadelbarcelona-5def2-default-rtdb.europe-west1.firebasedatabase.app",
    projectId: "somospadelbarcelona-5def2",
    storageBucket: "somospadelbarcelona-5def2.firebasestorage.app",
    messagingSenderId: "486590022834",
    appId: "1:486590022834:web:069bc966e1e11c0edb75ab",
    measurementId: "G-21KF2Q5Z90"
};

window.db = null;
window.auth = null;
window.isFirebaseActive = false;

if (firebaseConfig.apiKey && firebaseConfig.apiKey !== "TU_API_KEY") {
    try {
        if (typeof firebase === 'undefined') {
            throw new Error("Firebase SDK no está cargado.");
        }

        if (!firebase.apps.length) {
            firebase.initializeApp(firebaseConfig);
        }

        if (!firebaseConfig.databaseURL) {
            throw new Error("Falta databaseURL en la configuración de Firebase.");
        }

        window.db = firebase.database();
        if (typeof firebase.auth === 'function') {
            window.auth = firebase.auth();
        }

        window.isFirebaseActive = Boolean(window.db);
        console.log("Firebase Live Sync: ACTIVADO");
    } catch (err) {
        console.error("Error inicializando Firebase:", err);
        window.isFirebaseActive = false;
        window.db = null;
        window.auth = null;
    }
} else {
    console.warn("Firebase no configurado. Usando almacenamiento local.");
}
