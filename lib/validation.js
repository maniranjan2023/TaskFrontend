// lib/validation.js

export function validateEmail(email) {
  if (!email) {
    return { valid: false, message: "Email is required" };
  }
  
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  
  if (!emailRegex.test(email)) {
    return { valid: false, message: "Please enter a valid email address" };
  }
  
  return { valid: true, message: "" };
}

export function validatePassword(password) {
  if (!password) {
    return { valid: false, message: "Password is required" };
  }
  
  if (password.length < 6) {
    return { valid: false, message: "Password must be at least 6 characters" };
  }
  
  return { valid: true, message: "" };
}

export function getFirebaseErrorMessage(error) {
  const errorCode = error?.code || "";
  const errorMessage = error?.message || "";
  
  // Check for specific Firebase error codes
  const errorMessages = {
    "auth/user-not-found": "No account found with this email address. Please check your email or sign up for a new account.",
    "auth/wrong-password": "Incorrect password. Please try again or reset your password.",
    "auth/invalid-email": "Invalid email address format. Please enter a valid email address.",
    "auth/user-disabled": "This account has been disabled. Please contact support for assistance.",
    "auth/email-already-in-use": "An account with this email already exists. Please sign in instead.",
    "auth/weak-password": "Password is too weak. Please use a stronger password (at least 6 characters).",
    "auth/network-request-failed": "Network error. Please check your internet connection and try again.",
    "auth/too-many-requests": "Too many failed login attempts. Please try again later or reset your password.",
    "auth/invalid-credential": "Invalid email or password. Please check your credentials and try again.",
    "auth/invalid-verification-code": "Invalid verification code. Please try again.",
    "auth/invalid-verification-id": "Invalid verification ID. Please try again.",
    "auth/operation-not-allowed": "This sign-in method is not enabled. Please contact support.",
    "auth/requires-recent-login": "Please sign out and sign in again to perform this action.",
  };
  
  // First, try to match exact error code
  if (errorCode && errorMessages[errorCode]) {
    return errorMessages[errorCode];
  }
  
  // Try to match error code in message string
  for (const [code, message] of Object.entries(errorMessages)) {
    if (errorCode.includes(code) || errorMessage.includes(code)) {
      return message;
    }
  }
  
  // Check for common error patterns in message
  if (errorMessage.toLowerCase().includes("user-not-found") || 
      errorMessage.toLowerCase().includes("there is no user record")) {
    return "No account found with this email address. Please check your email or sign up for a new account.";
  }
  
  if (errorMessage.toLowerCase().includes("wrong-password") || 
      errorMessage.toLowerCase().includes("invalid password")) {
    return "Incorrect password. Please try again or reset your password.";
  }
  
  if (errorMessage.toLowerCase().includes("invalid-email") || 
      errorMessage.toLowerCase().includes("invalid email")) {
    return "Invalid email address format. Please enter a valid email address.";
  }
  
  if (errorMessage.toLowerCase().includes("email-already-in-use") || 
      errorMessage.toLowerCase().includes("email already exists")) {
    return "An account with this email already exists. Please sign in instead.";
  }
  
  if (errorMessage.toLowerCase().includes("network") || 
      errorMessage.toLowerCase().includes("connection")) {
    return "Network error. Please check your internet connection and try again.";
  }
  
  // Fallback to error message or default
  return errorMessage || "An error occurred. Please try again.";
}

