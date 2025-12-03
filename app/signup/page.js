"use client";

import { useState } from "react";
import { auth, db } from "@/lib/firebaseClient";
import { createUserWithEmailAndPassword } from "firebase/auth";
import { doc, setDoc, serverTimestamp } from "firebase/firestore";
import { useRouter } from "next/navigation";
import { useNotification } from "@/lib/useNotification";
import { validateEmail, validatePassword, getFirebaseErrorMessage } from "@/lib/validation";
import Notification from "@/components/Notification";

export default function Signup() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [emailError, setEmailError] = useState("");
  const [passwordError, setPasswordError] = useState("");
  const [touched, setTouched] = useState({ email: false, password: false });
  const router = useRouter();
  const { notification, showError, showSuccess, hideNotification } = useNotification();

  function handleEmailChange(e) {
    const value = e.target.value;
    setEmail(value);
    if (touched.email) {
      const validation = validateEmail(value);
      setEmailError(validation.message);
    }
  }

  function handleEmailBlur() {
    setTouched({ ...touched, email: true });
    const validation = validateEmail(email);
    setEmailError(validation.message);
  }

  function handlePasswordChange(e) {
    const value = e.target.value;
    setPassword(value);
    if (touched.password) {
      const validation = validatePassword(value);
      setPasswordError(validation.message);
    }
  }

  function handlePasswordBlur() {
    setTouched({ ...touched, password: true });
    const validation = validatePassword(password);
    setPasswordError(validation.message);
  }

  async function handleSubmit(e) {
    e.preventDefault();
    
    // Validate all fields
    const emailValidation = validateEmail(email);
    const passwordValidation = validatePassword(password);
    
    setTouched({ email: true, password: true });
    setEmailError(emailValidation.message);
    setPasswordError(passwordValidation.message);

    if (!emailValidation.valid) {
      showError(emailValidation.message);
      return;
    }

    if (!passwordValidation.valid) {
      showError(passwordValidation.message);
      return;
    }

    try {
      const cred = await createUserWithEmailAndPassword(auth, email, password);
      await setDoc(doc(db, "users", cred.user.uid), {
        email,
        displayName: "",
        roles: { admin: false },
        createdAt: serverTimestamp()
      });
      showSuccess("Account created successfully! Redirecting...");
      setTimeout(() => router.push("/dashboard"), 1000);
    } catch (err) {
      console.error("Signup error:", err);
      const errorMessage = getFirebaseErrorMessage(err);
      
      // Special handling for email already in use
      if (err.code === "auth/email-already-in-use" || 
          err.message?.includes("email-already-in-use") ||
          errorMessage.includes("already exists")) {
        showError(errorMessage, 6000); // Show longer for important messages
      } else {
        showError(errorMessage);
      }
    }
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-indigo-50 flex items-center justify-center px-4 sm:px-6 lg:px-8">
      <div className="max-w-md w-full">
        <div className="bg-white rounded-xl shadow-xl p-8 sm:p-10">
          <button
            onClick={() => router.push("/")}
            className="mb-6 flex items-center gap-2 text-gray-600 hover:text-gray-900 transition-colors"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 19l-7-7m0 0l7-7m-7 7h18" />
            </svg>
            <span className="font-medium">Back to Home</span>
          </button>
          <div className="text-center mb-6 sm:mb-8">
            <h2 className="text-2xl sm:text-3xl font-bold text-gray-900 mb-2">Create Account</h2>
            <p className="text-sm sm:text-base text-gray-600">Get started with your free account</p>
          </div>
          
          <form onSubmit={handleSubmit} className="space-y-6">
            <div>
              <label htmlFor="email" className="block text-sm font-medium text-gray-700 mb-2">
                Email Address
              </label>
              <input
                id="email"
                required
                type="email"
                placeholder="you@example.com"
                value={email}
                onChange={handleEmailChange}
                onBlur={handleEmailBlur}
                className={`w-full px-4 py-3 border rounded-lg focus:ring-2 focus:ring-blue-500 outline-none transition-all ${
                  emailError 
                    ? "border-red-300 focus:border-red-500 bg-red-50" 
                    : "border-gray-300 focus:border-blue-500"
                }`}
              />
              {emailError && (
                <p className="mt-1 text-sm text-red-600 flex items-center gap-1">
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                  {emailError}
                </p>
              )}
            </div>
            
            <div>
              <label htmlFor="password" className="block text-sm font-medium text-gray-700 mb-2">
                Password
              </label>
              <input
                id="password"
                required
                type="password"
                placeholder="Create a strong password (min. 6 characters)"
                value={password}
                onChange={handlePasswordChange}
                onBlur={handlePasswordBlur}
                className={`w-full px-4 py-3 border rounded-lg focus:ring-2 focus:ring-blue-500 outline-none transition-all ${
                  passwordError 
                    ? "border-red-300 focus:border-red-500 bg-red-50" 
                    : "border-gray-300 focus:border-blue-500"
                }`}
              />
              {passwordError && (
                <p className="mt-1 text-sm text-red-600 flex items-center gap-1">
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                  {passwordError}
                </p>
              )}
              {!passwordError && password && (
                <p className="mt-1 text-sm text-green-600 flex items-center gap-1">
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                  </svg>
                  Password looks good
                </p>
              )}
            </div>
            
            <button
              type="submit"
              className="w-full px-6 py-3 bg-blue-600 text-white font-semibold rounded-lg hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 transition-colors"
            >
              Create Account
            </button>
          </form>
          
          <div className="mt-6 text-center">
            <p className="text-sm text-gray-600">
              Already have an account?{" "}
              <a href="/login" className="font-medium text-blue-600 hover:text-blue-700">
                Sign in
              </a>
            </p>
          </div>
        </div>
      </div>
      {notification && (
        <Notification
          message={notification.message}
          type={notification.type}
          onClose={hideNotification}
          duration={notification.duration}
        />
      )}
    </div>
  );
}

