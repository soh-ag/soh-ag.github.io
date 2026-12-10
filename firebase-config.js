/* firebase-config.js
 * Firebase Console → Project settings → "Your apps" → Web app থেকে এই মানগুলো কপি করে বসাও।
 * (এই কী গোপন নয়; নিরাপত্তা আসে Firestore Rules ও Authorized domains থেকে।)
 * মান না বসালে কুইজ আগের মতোই শুধু ব্রাউজারে সেভ হবে — কিছু ভাঙবে না।
 */
window.AR_FIREBASE = {
  apiKey: "YOUR_API_KEY",
  authDomain: "YOUR_PROJECT_ID.firebaseapp.com",
  projectId: "YOUR_PROJECT_ID",
  appId: "YOUR_APP_ID"
};
