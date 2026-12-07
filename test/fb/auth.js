export const getAuth = () => ({ currentUser: window.__mockUser || null });
export const getRedirectResult = () => Promise.resolve(null);
export const onAuthStateChanged = (a, cb) => { setTimeout(() => cb(window.__mockUser || null), 50); return () => {}; };
export class GoogleAuthProvider { setCustomParameters() {} }
export const signInWithPopup = async () => {}; export const signInWithRedirect = async () => {}; export const signOut = async () => {};
export const signInWithEmailAndPassword = async () => {}; export const createUserWithEmailAndPassword = async () => {}; export const sendPasswordResetEmail = async () => {};
