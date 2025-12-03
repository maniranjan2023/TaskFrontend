// components/ProductDetailModal.js
"use client";

import { useState, useEffect } from "react";

export default function ProductDetailModal({ isOpen, onClose, product }) {
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (!mounted) return;
    if (isOpen) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "unset";
    }
    return () => {
      document.body.style.overflow = "unset";
    };
  }, [isOpen, mounted]);

  if (!mounted || !isOpen || !product) return null;

  const getStatusBadge = (status) => {
    const badges = {
      pending: "bg-yellow-100 text-yellow-800 border-yellow-300",
      processing: "bg-blue-100 text-blue-800 border-blue-300",
      approved: "bg-green-100 text-green-800 border-green-300",
      rejected: "bg-red-100 text-red-800 border-red-300",
    };
    return badges[status] || "bg-gray-100 text-gray-800 border-gray-300";
  };

  const formatDate = (timestamp) => {
    if (!timestamp) return "N/A";
    try {
      let date;
      if (timestamp.toDate) {
        date = timestamp.toDate();
      } else if (timestamp._seconds) {
        date = new Date(timestamp._seconds * 1000);
      } else if (timestamp.seconds) {
        date = new Date(timestamp.seconds * 1000);
      } else {
        return "N/A";
      }
      return date.toLocaleString();
    } catch (e) {
      return "N/A";
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      {/* Blurred Background */}
      <div 
        className="absolute inset-0 bg-white bg-opacity-20 backdrop-blur-md"
        onClick={onClose}
      />
      
      {/* Modal */}
      <div className="relative bg-white rounded-2xl shadow-2xl max-w-5xl w-full max-h-[92vh] overflow-hidden animate-scale-in mx-4">
        {/* Header */}
        <div className="sticky top-0 bg-gradient-to-r from-blue-50 to-indigo-50 border-b border-gray-200 px-6 py-5 flex items-center justify-between z-10">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-blue-100 rounded-lg flex items-center justify-center">
              <svg className="w-6 h-6 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4" />
              </svg>
            </div>
            <h2 className="text-2xl font-bold text-gray-900">Product Details</h2>
          </div>
          <button
            onClick={onClose}
            className="p-2 text-gray-400 hover:text-gray-600 hover:bg-white rounded-lg transition-all duration-200"
            aria-label="Close"
          >
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        {/* Content */}
        <div className="overflow-y-auto max-h-[calc(92vh-90px)]">
          <div className="p-6">
            {/* Main Content Grid */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              {/* Left Column - Image (1 column) */}
              <div className="lg:col-span-1">
                <div className="sticky top-6 space-y-4">
                  {/* Product Image */}
                  <div className="bg-gradient-to-br from-gray-50 to-gray-100 rounded-xl p-6 border-2 border-gray-200 shadow-sm">
                    <div className="relative w-full aspect-square max-w-[400px] mx-auto">
                      <img 
                        src={product.imageUrl} 
                        alt={product.title || "Product image"} 
                        className="w-full h-full rounded-lg object-contain"
                      />
                    </div>
                  </div>
                  
                  {/* Status Badge */}
                  <div className="bg-white rounded-xl p-5 border border-gray-200 shadow-sm">
                    <div className="flex items-center gap-2 mb-3">
                      <svg className="w-5 h-5 text-gray-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                      </svg>
                      <h3 className="text-sm font-semibold text-gray-700 uppercase tracking-wide">Status</h3>
                    </div>
                    <span className={`inline-block px-4 py-2 text-sm font-bold rounded-lg border ${getStatusBadge(product.status)}`}>
                      {product.status ? product.status.charAt(0).toUpperCase() + product.status.slice(1) : "Unknown"}
                    </span>
                  </div>
                </div>
              </div>

              {/* Right Column - Details (2 columns) */}
              <div className="lg:col-span-2 space-y-5">
                {/* Title */}
                <div className="bg-white rounded-xl p-6 border border-gray-200 shadow-sm">
                  <div className="flex items-center gap-2 mb-3">
                    <svg className="w-5 h-5 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 8h10M7 12h4m1 8l-4-4H5a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v8a2 2 0 01-2 2h-3l-4 4z" />
                    </svg>
                    <h3 className="text-sm font-semibold text-gray-700 uppercase tracking-wide">Product Title</h3>
                  </div>
                  <p className="text-xl sm:text-2xl font-bold text-gray-900 leading-tight">
                    {product.title || product.originalAi?.title || "Untitled Product"}
                  </p>
                </div>

                {/* Description */}
                <div className="bg-white rounded-xl p-6 border border-gray-200 shadow-sm">
                  <div className="flex items-center gap-2 mb-4">
                    <svg className="w-5 h-5 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h7" />
                    </svg>
                    <h3 className="text-sm font-semibold text-gray-700 uppercase tracking-wide">Description</h3>
                  </div>
                  <p className="text-base text-gray-700 whitespace-pre-wrap leading-relaxed">
                    {product.description || product.originalAi?.description || "No description available"}
                  </p>
                </div>

                {/* Keywords */}
                {product.keywords && product.keywords.length > 0 && (
                  <div className="bg-white rounded-xl p-6 border border-gray-200 shadow-sm">
                    <div className="flex items-center gap-2 mb-4">
                      <svg className="w-5 h-5 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 7h.01M7 3h5c.512 0 1.024.195 1.414.586l7 7a2 2 0 010 2.828l-7 7a2 2 0 01-2.828 0l-7-7A1.994 1.994 0 013 12V7a4 4 0 014-4z" />
                      </svg>
                      <h3 className="text-sm font-semibold text-gray-700 uppercase tracking-wide">Keywords</h3>
                    </div>
                    <div className="flex flex-wrap gap-2.5">
                      {product.keywords.map((keyword, idx) => (
                        <span 
                          key={idx} 
                          className="px-4 py-2 bg-blue-50 text-blue-700 rounded-lg text-sm font-medium border border-blue-200 hover:bg-blue-100 transition-colors"
                        >
                          {keyword}
                        </span>
                      ))}
                    </div>
                  </div>
                )}

                {/* Rejection Reason */}
                {product.audit?.reason && (
                  <div className="bg-red-50 rounded-xl p-6 border-2 border-red-200 shadow-sm">
                    <div className="flex items-center gap-2 mb-3">
                      <svg className="w-5 h-5 text-red-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                      </svg>
                      <h3 className="text-sm font-semibold text-red-800 uppercase tracking-wide">Rejection Reason</h3>
                    </div>
                    <p className="text-base text-red-700 leading-relaxed">{product.audit.reason}</p>
                  </div>
                )}

                {/* Metadata Grid */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                  {/* Audit Information */}
                  {product.audit && (product.audit.byEmail || product.audit.lastAction) && (
                    <div className="bg-gradient-to-br from-gray-50 to-gray-100 rounded-xl p-5 border border-gray-200 shadow-sm">
                      <div className="flex items-center gap-2 mb-3">
                        <svg className="w-5 h-5 text-gray-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                        </svg>
                        <h3 className="text-xs font-semibold text-gray-700 uppercase tracking-wide">Audit Info</h3>
                      </div>
                      <div className="space-y-2 text-sm">
                        {product.audit.byEmail && (
                          <div className="flex items-start gap-2">
                            <span className="font-medium text-gray-600 min-w-[90px]">Reviewed by:</span>
                            <span className="text-gray-800">{product.audit.byEmail}</span>
                          </div>
                        )}
                        {product.audit.lastAction && (
                          <div className="flex items-start gap-2">
                            <span className="font-medium text-gray-600 min-w-[90px]">Action:</span>
                            <span className="text-gray-800 capitalize">{product.audit.lastAction}</span>
                          </div>
                        )}
                      </div>
                    </div>
                  )}

                  {/* Timestamps */}
                  {(product.createdAt || product.updatedAt) && (
                    <div className="bg-gradient-to-br from-gray-50 to-gray-100 rounded-xl p-5 border border-gray-200 shadow-sm">
                      <div className="flex items-center gap-2 mb-3">
                        <svg className="w-5 h-5 text-gray-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                        </svg>
                        <h3 className="text-xs font-semibold text-gray-700 uppercase tracking-wide">Timestamps</h3>
                      </div>
                      <div className="space-y-2 text-sm">
                        {product.createdAt && (
                          <div className="flex items-start gap-2">
                            <span className="font-medium text-gray-600 min-w-[90px]">Created:</span>
                            <span className="text-gray-800">{formatDate(product.createdAt)}</span>
                          </div>
                        )}
                        {product.updatedAt && (
                          <div className="flex items-start gap-2">
                            <span className="font-medium text-gray-600 min-w-[90px]">Updated:</span>
                            <span className="text-gray-800">{formatDate(product.updatedAt)}</span>
                          </div>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
