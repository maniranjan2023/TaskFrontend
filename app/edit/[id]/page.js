"use client";

import { useParams, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { auth, db } from "@/lib/firebaseClient";
import { doc, getDoc } from "firebase/firestore";
import axios from "axios";
import { useNotification } from "@/lib/useNotification";
import Notification from "@/components/Notification";
import ConfirmDialog from "@/components/ConfirmDialog";

export default function EditPage() {
  const params = useParams();
  const id = params.id;
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [product, setProduct] = useState(null);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [keywords, setKeywords] = useState("");
  const [saving, setSaving] = useState(false);
  const { notification, showError, showSuccess, hideNotification } = useNotification();
  const [saveDialog, setSaveDialog] = useState({ isOpen: false });

  useEffect(() => {
    if (!id) return;
    async function load() {
      setLoading(true);
      // fetch doc directly from Firestore for initial display
      const docRef = doc(db, "products", id);
      const snap = await getDoc(docRef);
      if (!snap.exists()) {
        showError("Product not found");
        setTimeout(() => router.push("/dashboard"), 2000);
        return;
      }
      const data = snap.data();
      setProduct({ id: snap.id, ...data });
      setTitle(data.title || "");
      setDescription(data.description || "");
      setKeywords((data.keywords || []).join(", "));
      setLoading(false);
    }
    load();
  }, [id, router, showError]);

  function handleSaveClick(e) {
    e.preventDefault();
    if (!id) return;
    
    // Check if there are changes
    const hasChanges = title !== (product?.title || "") || 
                      description !== (product?.description || "") ||
                      keywords !== ((product?.keywords || []).join(", "));
    
    if (!hasChanges) {
      showError("No changes to save");
      return;
    }
    
    setSaveDialog({ isOpen: true });
  }

  async function handleSave() {
    if (!id) return;
    setSaving(true);
    const user = auth.currentUser;
    if (!user) {
      showError("Please sign in to continue");
      setTimeout(() => router.push("/login"), 2000);
      setSaving(false);
      return;
    }
    try {
      const idToken = await user.getIdToken();
      await axios.put(
        "/api/product/edit",
        { productId: id, title, description, keywords: keywords.split(",").map(s=>s.trim()).filter(Boolean) },
        { headers: { Authorization: `Bearer ${idToken}` } }
      );
      showSuccess("Product updated successfully!");
      setTimeout(() => router.push("/dashboard"), 1000);
    } catch (err) {
      console.error(err);
      showError(err?.response?.data?.error || err?.message || "Save failed. Please try again.");
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-gray-600">Loading product...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-12">
        <div className="bg-white rounded-xl shadow-lg p-4 sm:p-8 lg:p-10">
          <button
            onClick={() => router.push("/dashboard")}
            className="mb-4 sm:mb-6 flex items-center gap-2 text-gray-600 hover:text-gray-900 transition-colors text-sm sm:text-base"
          >
            <svg className="w-4 h-4 sm:w-5 sm:h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 19l-7-7m0 0l7-7m-7 7h18" />
            </svg>
            <span className="font-medium">Back to Dashboard</span>
          </button>
          <div className="mb-6 sm:mb-8">
            <h1 className="text-2xl sm:text-3xl font-bold text-gray-900 mb-2">Edit Product</h1>
            <p className="text-sm sm:text-base text-gray-600">Update your product information</p>
          </div>
          
          <form onSubmit={handleSave} className="space-y-6">
            <div className="flex justify-center">
              <div className="w-full max-w-md aspect-square">
                <img 
                  src={product.imageUrl} 
                  alt="Product preview" 
                  className="w-full h-full object-contain rounded-xl border-4 border-gray-200 shadow-sm bg-gray-50" 
                />
              </div>
            </div>
            
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-6">
              <div>
                <label htmlFor="title" className="block text-sm font-medium text-gray-700 mb-2">
                  Product Title
                </label>
                <input
                  id="title"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Enter product title"
                  className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition-all"
                />
              </div>
              
              <div>
                <label htmlFor="keywords" className="block text-sm font-medium text-gray-700 mb-2">
                  Keywords
                </label>
                <input
                  id="keywords"
                  value={keywords}
                  onChange={(e) => setKeywords(e.target.value)}
                  placeholder="Comma separated keywords (e.g., product, feature, material)"
                  className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition-all"
                />
                <p className="mt-1 text-sm text-gray-500">Separate keywords with commas</p>
              </div>
            </div>
            
            <div>
              <label htmlFor="description" className="block text-sm font-medium text-gray-700 mb-2">
                Description
              </label>
              <textarea
                id="description"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Enter product description"
                rows={15}
                className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition-all resize-y min-h-[300px]"
              />
            </div>
            
            <div className="flex flex-col sm:flex-row gap-3 pt-4">
              <button
                type="submit"
                onClick={handleSaveClick}
                disabled={saving}
                className="group flex-1 flex items-center justify-center gap-2 px-4 sm:px-6 py-2.5 sm:py-3 bg-blue-600 text-white font-semibold rounded-lg hover:bg-blue-700 hover:shadow-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:bg-blue-600 disabled:hover:shadow-none text-sm sm:text-base"
              >
                {saving ? (
                  <>
                    <div className="animate-spin rounded-full h-4 w-4 sm:h-5 sm:w-5 border-2 border-white border-t-transparent"></div>
                    <span>Saving...</span>
                  </>
                ) : (
                  <>
                    <svg className="w-4 h-4 sm:w-5 sm:h-5 group-hover:scale-110 transition-transform" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                    </svg>
                    <span>Save Changes</span>
                  </>
                )}
              </button>
              <button
                type="button"
                onClick={() => router.push("/dashboard")}
                className="group flex-1 flex items-center justify-center gap-2 px-4 sm:px-6 py-2.5 sm:py-3 bg-white text-gray-700 font-semibold rounded-lg border-2 border-gray-300 hover:border-gray-400 hover:bg-gray-50 hover:shadow-sm focus:outline-none focus:ring-2 focus:ring-gray-500 focus:ring-offset-2 transition-all duration-200 text-sm sm:text-base"
              >
                <svg className="w-4 h-4 sm:w-5 sm:h-5 group-hover:scale-110 transition-transform" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
                <span>Cancel</span>
              </button>
            </div>
          </form>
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
      
      {/* Save Confirmation Dialog */}
      <ConfirmDialog
        isOpen={saveDialog.isOpen}
        onClose={() => setSaveDialog({ isOpen: false })}
        onConfirm={handleSave}
        title="Save Changes"
        message="Are you sure you want to save these changes to the product?"
        confirmText="Save"
        cancelText="Cancel"
        type="info"
      />
    </div>
  );
}

