"use client";

import { useState } from "react";
import { auth } from "@/lib/firebaseClient";
import { signInWithEmailAndPassword, signInWithCustomToken } from "firebase/auth";
import axios from "axios";
import { useRouter } from "next/navigation";
import { useNotification } from "@/lib/useNotification";
import { validateEmail, getFirebaseErrorMessage } from "@/lib/validation";
import Notification from "@/components/Notification";

export default function Login() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [emailError, setEmailError] = useState("");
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

  async function handleSubmit(e) {
    e.preventDefault();
    
    // Validate email
    const emailValidation = validateEmail(email);
    if (!emailValidation.valid) {
      setEmailError(emailValidation.message);
      setTouched({ ...touched, email: true });
      showError(emailValidation.message);
      return;
    }

    if (!password) {
      showError("Password is required");
      return;
    }

    if (password.length < 6) {
      showError("Password must be at least 6 characters long");
      return;
    }

    try {
      // Try admin route (server-side proxy) first
      const resp = await axios.post("/api/auth/login", { email, password });
      if (resp.data?.ok && resp.data.customToken) {
        // sign in with custom token returned from backend
        await signInWithCustomToken(auth, resp.data.customToken);
        showSuccess("Admin login successful!");
        setTimeout(() => router.push("/admin"), 500);
        return;
      }
    } catch (err) {
      // Check if it's a specific admin login error
      if (err.response?.status === 401 || err.response?.data?.reason === "not_admin") {
        // Not an admin, continue to regular login
        console.log("Not an admin account, trying regular login...");
      } else {
        // Some other error in admin login, log it but continue
        console.log("Admin login error:", err?.response?.data || err.message);
      }
    }
    
    // fallback to firebase email/password sign-in
    try {
      await signInWithEmailAndPassword(auth, email, password);
      showSuccess("Login successful! Redirecting...");
      setTimeout(() => router.push("/dashboard"), 500);
    } catch (err) {
      console.error("Login error:", err);
      const errorMessage = getFirebaseErrorMessage(err);
      
      // Special handling for user-not-found
      if (err.code === "auth/user-not-found" || 
          err.message?.includes("user-not-found") ||
          errorMessage.includes("No account found")) {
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
            <h2 className="text-2xl sm:text-3xl font-bold text-gray-900 mb-2">Welcome Back</h2>
            <p className="text-sm sm:text-base text-gray-600">Sign in to your account to continue</p>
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
                placeholder="Enter your password"
                value={password}
                onChange={e => setPassword(e.target.value)}
                className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition-all"
              />
            </div>
            
            <button
              type="submit"
              className="w-full px-6 py-3 bg-blue-600 text-white font-semibold rounded-lg hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 transition-colors"
            >
              Sign In
            </button>
          </form>
          
          <div className="mt-6 text-center">
            <p className="text-sm text-gray-600">
              Don&apos;t have an account?{" "}
              <a href="/signup" className="font-medium text-blue-600 hover:text-blue-700">
                Sign up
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

