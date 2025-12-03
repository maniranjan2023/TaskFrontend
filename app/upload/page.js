"use client";

import { useState, useEffect } from "react";
import { auth, db, storage } from "@/lib/firebaseClient";
import axios from "axios";
import { v4 as uuidv4 } from "uuid";
import { doc, setDoc, serverTimestamp, onSnapshot } from "firebase/firestore";
import { ref, uploadBytesResumable, getDownloadURL } from "firebase/storage";
import { useRouter } from "next/navigation";
import { useNotification } from "@/lib/useNotification";
import Notification from "@/components/Notification";
import ClientOnly from "@/components/ClientOnly";

export default function Upload() {
  const [file, setFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState(null);
  const [status, setStatus] = useState("");
  const [currentStep, setCurrentStep] = useState(0);
  const [uploadedImageUrl, setUploadedImageUrl] = useState(null);
  const [productId, setProductId] = useState(null);
  const [aiContent, setAiContent] = useState(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const router = useRouter();
  const { notification, showError, showSuccess, hideNotification } = useNotification();

  // Handle file selection with preview
  function handleFileChange(e) {
    const selectedFile = e.target.files?.[0];
    if (!selectedFile) return;
    
    // Only allow one image
    setFile(selectedFile);
    
    // Create preview URL
    const reader = new FileReader();
    reader.onloadend = () => {
      setPreviewUrl(reader.result);
    };
    reader.readAsDataURL(selectedFile);
  }

  // Reset file and preview
  function handleReupload() {
    setFile(null);
    setPreviewUrl(null);
    setStatus("");
    setCurrentStep(0);
    setUploadedImageUrl(null);
    setProductId(null);
    setAiContent(null);
    setIsProcessing(false);
    // Reset file input
    if (typeof window !== "undefined") {
      const fileInput = document.getElementById("file");
      if (fileInput) fileInput.value = "";
    }
  }

  // Listen to product updates for AI content
  useEffect(() => {
    if (!productId) return;

    const unsubscribe = onSnapshot(doc(db, "products", productId), (snapshot) => {
      if (!snapshot.exists()) return;
      
      const data = snapshot.data();
      
      // Check if AI content is ready
      if (data.originalAi && data.originalAi.title && data.originalAi.description) {
        setAiContent({
          title: data.originalAi.title,
          description: data.originalAi.description,
          keywords: data.originalAi.keywords || []
        });
        setCurrentStep(4); // Step 4: AI Generation Complete
        setIsProcessing(false);
      }
      
      // Update status based on product status
      if (data.status === "processing") {
        setCurrentStep(3); // Step 3: AI Processing
      } else if (data.status === "pending") {
        setCurrentStep(4); // Step 4: Complete
      }
    });

    return () => unsubscribe();
  }, [productId]);

  async function handleSubmit(e) {
    e.preventDefault();
    if (!file) {
      showError("Please select an image to upload");
      return;
    }
    const user = auth.currentUser;
    if (!user) {
      showError("Please login to continue");
      return;
    }

    setIsProcessing(true);
    setCurrentStep(1);
    setStatus("Step 1: Uploading image to Firebase Storage...");

    try {
      // Generate storage path
      const fileExtension = file.name.split('.').pop();
      const fileName = `${uuidv4()}.${fileExtension}`;
      const storagePath = `user_uploads/${user.uid}/${fileName}`;
      const storageRef = ref(storage, storagePath);
      
      // Upload file to Firebase Storage
      const uploadTask = uploadBytesResumable(storageRef, file);
      
      // Monitor upload progress
      uploadTask.on('state_changed',
        (snapshot) => {
          const progress = (snapshot.bytesTransferred / snapshot.totalBytes) * 100;
          setStatus(`Step 1: Uploading... ${Math.round(progress)}%`);
        },
        (error) => {
          console.error("Upload error:", error);
          setIsProcessing(false);
          showError(`Upload failed: ${error.message}`);
          setStatus(`Error: ${error.message}`);
        },
        async () => {
          // Upload completed successfully
          setCurrentStep(2);
          setStatus("Step 2: Getting download URL...");
          
          try {
            // Get download URL
            const downloadURL = await getDownloadURL(uploadTask.snapshot.ref);
            
            setUploadedImageUrl(downloadURL);
            setStatus("Step 2 Complete: Image uploaded successfully!");
            await new Promise(resolve => setTimeout(resolve, 500));

            setCurrentStep(3);
            setStatus("Step 3: Creating product record...");
            
            const newProductId = uuidv4();
            setProductId(newProductId);
            
            await setDoc(doc(db, "products", newProductId), {
              ownerId: user.uid,
              ownerEmail: user.email || null,
              storagePath,
              imageUrl: downloadURL,
              title: null,
              description: null,
              keywords: [],
              status: "processing",
              aiMeta: {},
              createdAt: serverTimestamp(),
              updatedAt: serverTimestamp()
            });

            setStatus("Step 3 Complete: Product record created!");
            await new Promise(resolve => setTimeout(resolve, 500));

            setCurrentStep(4);
            setStatus("Step 4: Generating AI content...");
            
            // call proxy which will add server API key and forward to backend /process-image
            await axios.post("/api/process-image", { 
              productId: newProductId, 
              storagePath, 
              imageUrl: downloadURL 
            });
            
            setStatus("Step 4: AI is analyzing your image and generating content...");
            // AI content will be updated via Firestore listener
          } catch (err) {
            console.error("Error creating product:", err);
            setIsProcessing(false);
            
            let errorMsg = "Unknown error";
            if (err.response?.data) {
              if (typeof err.response.data === 'string') {
                errorMsg = err.response.data;
              } else if (err.response.data.error) {
                errorMsg = typeof err.response.data.error === 'string' 
                  ? err.response.data.error 
                  : JSON.stringify(err.response.data.error);
              } else if (err.response.data.detail) {
                errorMsg = typeof err.response.data.detail === 'string'
                  ? err.response.data.detail
                  : JSON.stringify(err.response.data.detail);
              } else {
                errorMsg = JSON.stringify(err.response.data);
              }
            } else if (err.message) {
              errorMsg = err.message;
            }
            
            showError(`Failed to create product: ${errorMsg}`);
            setStatus(`Error: ${errorMsg}`);
          }
        }
      );
      
    } catch (err) {
      console.error("Upload error:", err);
      setIsProcessing(false);
      
      let errorMsg = "Unknown error";
      if (err.response?.data) {
        if (typeof err.response.data === 'string') {
          errorMsg = err.response.data;
        } else if (err.response.data.error) {
          errorMsg = typeof err.response.data.error === 'string' 
            ? err.response.data.error 
            : JSON.stringify(err.response.data.error);
        } else if (err.response.data.detail) {
          errorMsg = typeof err.response.data.detail === 'string'
            ? err.response.data.detail
            : JSON.stringify(err.response.data.detail);
        } else {
          errorMsg = JSON.stringify(err.response.data);
        }
      } else if (err.message) {
        errorMsg = err.message;
      }
      
      showError(`Upload failed: ${errorMsg}`);
      setStatus(`Error: ${errorMsg}`);
    }
  }

  const steps = [
    { id: 1, label: "Upload Image to Storage", completed: currentStep >= 2 },
    { id: 2, label: "Create Product Record", completed: currentStep >= 3 },
    { id: 3, label: "Generate AI Content", completed: currentStep >= 4 && aiContent !== null },
  ];

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-7xl mx-auto px-6 sm:px-8 lg:px-12 py-8 sm:py-12 lg:py-16">
        <div className="bg-white rounded-2xl shadow-xl p-6 sm:p-10 lg:p-12">
          <button
            onClick={() => router.push("/dashboard")}
            className="mb-6 sm:mb-8 flex items-center gap-2 text-gray-600 hover:text-gray-900 transition-colors text-sm sm:text-base"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 19l-7-7m0 0l7-7m-7 7h18" />
            </svg>
            <span className="font-medium">Back to Dashboard</span>
          </button>
          
          <div className="text-center mb-8 sm:mb-10 lg:mb-12">
            <h1 className="text-3xl sm:text-4xl lg:text-5xl font-bold text-gray-900 mb-3">Upload Product Image</h1>
            <p className="text-base sm:text-lg text-gray-600">Upload an image and our AI will generate a title and description</p>
          </div>
          
          <form onSubmit={handleSubmit} className="space-y-8 sm:space-y-10">
            {/* Image Upload Area */}
            <div>
              <label htmlFor="file" className="block text-base font-semibold text-gray-800 mb-4">
                Product Image
              </label>
              
              {previewUrl || uploadedImageUrl ? (
                <div className="relative">
                  <div className="border-2 border-gray-300 rounded-xl p-6 bg-gray-50 flex justify-center">
                    <div className="w-80 h-80">
                      <img 
                        src={uploadedImageUrl || previewUrl} 
                        alt="Product preview" 
                        className="w-full h-full object-contain rounded-lg"
                      />
                    </div>
                  </div>
                  {!isProcessing && (
                    <div className="mt-6 flex justify-center">
                      <button
                        type="button"
                        onClick={handleReupload}
                        className="px-6 py-3 bg-gray-100 text-gray-700 font-semibold rounded-lg hover:bg-gray-200 transition-colors"
                      >
                        Re-upload Image
                      </button>
                    </div>
                  )}
                </div>
              ) : (
                <div className="flex justify-center px-8 sm:px-12 pt-10 pb-12 border-2 border-gray-300 border-dashed rounded-xl hover:border-blue-400 transition-colors bg-gray-50">
                  <div className="space-y-3 text-center max-w-md mx-auto">
                    <svg className="mx-auto h-16 w-16 text-gray-400" stroke="currentColor" fill="none" viewBox="0 0 48 48">
                      <path d="M28 8H12a4 4 0 00-4 4v20m32-12v8m0 0v8a4 4 0 01-4 4H12a4 4 0 01-4-4v-4m32-4l-3.172-3.172a4 4 0 00-5.656 0L28 28M8 32l9.172-9.172a4 4 0 015.656 0L28 28m0 0l4 4m4-4h.01M17 20h.01" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                    <div className="flex text-base text-gray-600 justify-center items-center gap-2">
                      <label htmlFor="file" className="relative cursor-pointer bg-white rounded-lg font-semibold text-blue-600 hover:text-blue-700 focus-within:outline-none focus-within:ring-2 focus-within:ring-offset-2 focus-within:ring-blue-500 px-4 py-2 border border-blue-300 hover:bg-blue-50 transition-colors">
                        <span>Upload a file</span>
                        <input 
                          id="file" 
                          name="file" 
                          type="file" 
                          accept="image/*" 
                          onChange={handleFileChange}
                          className="sr-only"
                          disabled={isProcessing}
                        />
                      </label>
                      <span className="text-gray-500">or drag and drop</span>
                    </div>
                    <p className="text-sm text-gray-500">PNG, JPG, GIF up to 10MB (One image only)</p>
                  </div>
                </div>
              )}
            </div>

            {/* Step Progress Indicator */}
            {isProcessing && (
              <div className="bg-blue-50 border-2 border-blue-200 rounded-xl p-6 sm:p-8 lg:p-10">
                <h3 className="text-lg sm:text-xl font-bold text-blue-900 mb-6">Processing Steps</h3>
                <div className="space-y-4">
                  {steps.map((step, index) => (
                    <div key={step.id} className="flex items-center gap-2 sm:gap-3">
                      <div className={`shrink-0 w-7 h-7 sm:w-8 sm:h-8 rounded-full flex items-center justify-center ${
                        step.completed 
                          ? "bg-green-500" 
                          : currentStep === step.id 
                            ? "bg-blue-500 animate-pulse" 
                            : "bg-gray-300"
                      }`}>
                        {step.completed ? (
                          <svg className="w-4 h-4 sm:w-5 sm:h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                          </svg>
                        ) : currentStep === step.id ? (
                          <div className="animate-spin rounded-full h-3 w-3 sm:h-4 sm:w-4 border-2 border-white border-t-transparent"></div>
                        ) : (
                          <span className="text-white text-xs sm:text-sm font-semibold">{step.id}</span>
                        )}
                      </div>
                      <span className={`font-semibold text-base ${
                        step.completed 
                          ? "text-green-700" 
                          : currentStep === step.id 
                            ? "text-blue-700" 
                            : "text-gray-500"
                      }`}>
                        {step.completed ? `Step ${step.id} Complete: ${step.label}` : step.label}
                      </span>
                    </div>
                  ))}
                </div>
                {status && (
                  <p className="mt-6 text-sm sm:text-base text-blue-800 font-semibold">{status}</p>
                )}
              </div>
            )}

            {/* AI Generated Content Display */}
            {aiContent && (
              <div className="bg-green-50 border-2 border-green-200 rounded-xl p-8 sm:p-10 lg:p-12">
                <div className="flex items-center gap-3 mb-6">
                  <svg className="w-6 h-6 sm:w-7 sm:h-7 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                  <h3 className="text-xl sm:text-2xl font-bold text-green-900">AI Generated Content</h3>
                </div>
                <div className="space-y-6">
                  {/* Title - Blue/Purple */}
                  <div className="bg-blue-50 border-2 border-blue-200 rounded-xl p-5 sm:p-6">
                    <label className="flex items-center gap-2 text-sm font-bold text-blue-700 mb-3">
                      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 8h10M7 12h4m1 8l-4-4H5a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v8a2 2 0 01-2 2h-3l-4 4z" />
                      </svg>
                      Title
                    </label>
                    <p className="text-blue-900 font-bold text-lg sm:text-xl leading-relaxed">{aiContent.title}</p>
                  </div>
                  
                  {/* Description - Green */}
                  <div className="bg-green-50 border-2 border-green-200 rounded-xl p-5 sm:p-6">
                    <label className="flex items-center gap-2 text-sm font-bold text-green-700 mb-3">
                      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h7" />
                      </svg>
                      Description
                    </label>
                    <p className="text-green-900 text-base sm:text-lg leading-relaxed whitespace-pre-wrap">{aiContent.description}</p>
                  </div>
                  
                  {/* Keywords - Orange/Amber */}
                  {aiContent.keywords && aiContent.keywords.length > 0 && (
                    <div className="bg-amber-50 border-2 border-amber-200 rounded-xl p-5 sm:p-6">
                      <label className="flex items-center gap-2 text-sm font-bold text-amber-700 mb-4">
                        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 7h.01M7 3h5c.512 0 1.024.195 1.414.586l7 7a2 2 0 010 2.828l-7 7a2 2 0 01-2.828 0l-7-7A1.994 1.994 0 013 12V7a4 4 0 014-4z" />
                        </svg>
                        Keywords
                      </label>
                      <div className="flex flex-wrap gap-3">
                        {aiContent.keywords.map((keyword, idx) => (
                          <span key={idx} className="px-4 py-2 bg-amber-100 text-amber-800 rounded-lg text-sm font-semibold border border-amber-300">
                            {keyword}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
                <div className="mt-8 flex justify-center">
                  <button
                    type="button"
                    onClick={() => router.push("/dashboard")}
                    className="px-8 py-3.5 bg-green-600 text-white font-bold rounded-lg hover:bg-green-700 focus:outline-none focus:ring-2 focus:ring-green-500 focus:ring-offset-2 transition-colors text-base"
                  >
                    View in Dashboard
                  </button>
                </div>
              </div>
            )}
            
                {/* Upload Button */}
                {!aiContent && (
                  <div className="pt-4 flex justify-end">
                    <button
                      type="submit"
                      disabled={!file || isProcessing}
                      className="px-8 py-4 bg-blue-600 text-white font-bold rounded-lg hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 transition-colors disabled:opacity-50 disabled:cursor-not-allowed text-base sm:text-lg shadow-lg"
                    >
                      {isProcessing ? "Processing..." : "Upload & Generate AI Content"}
                    </button>
                  </div>
                )}
          </form>
        </div>
      </div>
      <ClientOnly>
        {notification && (
          <Notification
            message={notification.message}
            type={notification.type}
            onClose={hideNotification}
            duration={notification.duration}
          />
        )}
      </ClientOnly>
    </div>
  );
}

