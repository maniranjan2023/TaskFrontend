"use client";

import { useEffect, useState } from "react";
import { auth, db } from "@/lib/firebaseClient";
import { collection, query, where, onSnapshot } from "firebase/firestore";
import { useRouter } from "next/navigation";
import { signOut } from "firebase/auth";
import axios from "axios";
import { useNotification } from "@/lib/useNotification";
import Notification from "@/components/Notification";
import ConfirmDialog from "@/components/ConfirmDialog";
import Pagination from "@/components/Pagination";
import ProductDetailModal from "@/components/ProductDetailModal";

export default function Dashboard() {
  const [user, setUser] = useState(null);
  const [products, setProducts] = useState([]);
  const [currentPage, setCurrentPage] = useState(1);
  const [statusFilter, setStatusFilter] = useState("all"); // "all", "pending", "approved", "rejected"
  const [searchQuery, setSearchQuery] = useState(""); // Search by keywords
  const itemsPerPage = 6;
  const router = useRouter();
  const { notification, showError, showSuccess, hideNotification } = useNotification();
  const [deleteDialog, setDeleteDialog] = useState({ isOpen: false, productId: null });
  const [detailModal, setDetailModal] = useState({ isOpen: false, product: null });

  // Sort and filter products
  const sortedAndFilteredProducts = products
    .filter(p => {
      // Status filter
      if (statusFilter !== "all") {
        const productStatus = p.status || "pending";
        if (productStatus !== statusFilter) return false;
      }
      
      // Search filter (by keywords, title, or description)
      if (searchQuery.trim()) {
        const query = searchQuery.toLowerCase().trim();
        const title = (p.title || p.originalAi?.title || "").toLowerCase();
        const description = (p.description || p.originalAi?.description || "").toLowerCase();
        const keywords = (p.keywords || []).map(k => k.toLowerCase()).join(" ");
        const searchText = `${title} ${description} ${keywords}`;
        if (!searchText.includes(query)) return false;
      }
      
      return true;
    })
    .sort((a, b) => {
      // Status priority: pending (1) > approved (2) > rejected (3) > others
      const statusPriority = { 
        pending: 1, 
        approved: 2, 
        rejected: 3, 
        processing: 4, 
        deleted: 5 
      };
      const aStatus = a.status || "pending";
      const bStatus = b.status || "pending";
      const aPriority = statusPriority[aStatus] || 99;
      const bPriority = statusPriority[bStatus] || 99;
      
      // If same status, sort by creation date (newest first)
      if (aPriority === bPriority) {
        // Handle Firestore Timestamp objects
        let aTime = 0;
        let bTime = 0;
        
        if (a.createdAt) {
          if (a.createdAt.toMillis) {
            aTime = a.createdAt.toMillis();
          } else if (a.createdAt._seconds) {
            aTime = a.createdAt._seconds * 1000 + (a.createdAt._nanoseconds || 0) / 1000000;
          } else if (a.createdAt.seconds) {
            aTime = a.createdAt.seconds * 1000 + (a.createdAt.nanoseconds || 0) / 1000000;
          } else if (typeof a.createdAt === 'number') {
            aTime = a.createdAt;
          }
        }
        
        if (b.createdAt) {
          if (b.createdAt.toMillis) {
            bTime = b.createdAt.toMillis();
          } else if (b.createdAt._seconds) {
            bTime = b.createdAt._seconds * 1000 + (b.createdAt._nanoseconds || 0) / 1000000;
          } else if (b.createdAt.seconds) {
            bTime = b.createdAt.seconds * 1000 + (b.createdAt.nanoseconds || 0) / 1000000;
          } else if (typeof b.createdAt === 'number') {
            bTime = b.createdAt;
          }
        }
        
        return bTime - aTime; // Newest first (descending)
      }
      
      return aPriority - bPriority; // Lower priority number = higher in list
    });

  // Calculate pagination
  const totalPages = Math.ceil(sortedAndFilteredProducts.length / itemsPerPage);
  const validPage = totalPages > 0 && currentPage > totalPages ? 1 : currentPage;
  const startIndex = (validPage - 1) * itemsPerPage;
  const endIndex = startIndex + itemsPerPage;
  const paginatedProducts = sortedAndFilteredProducts.slice(startIndex, endIndex);

  // Reset to page 1 when filter or search changes
  useEffect(() => {
    setCurrentPage(1);
  }, [statusFilter, searchQuery]);

  // Handle page change with validation
  const handlePageChange = (page) => {
    const maxPage = Math.max(1, totalPages);
    setCurrentPage(Math.min(Math.max(1, page), maxPage));
  };

  useEffect(() => {
    const unsub = auth.onAuthStateChanged((u) => {
      setUser(u);
      if (!u) {
        router.push("/login");
        return;
      }
      const q = query(collection(db, "products"), where("ownerId", "==", u.uid));
      const unsub2 = onSnapshot(q, (snapshot) => {
        const arr = snapshot.docs.filter(d => !d.data().deletedAt).map(d => ({ id: d.id, ...d.data() }));
        setProducts(arr);
      });
      return () => unsub2();
    });
    return () => unsub();
  }, [router]);

  function handleDeleteClick(productId) {
    setDeleteDialog({ isOpen: true, productId });
  }

  async function handleSoftDelete(productId) {
    const user = auth.currentUser;
    if (!user) {
      showError("Sign in required");
      return;
    }
    try {
      const idToken = await user.getIdToken();
      await axios.post("/api/product/soft-delete", { productId }, { headers: { Authorization: `Bearer ${idToken}` }});
      showSuccess("Product deleted successfully");
    } catch (err) {
      console.error(err);
      showError(err?.response?.data?.error || "Delete failed. Please try again.");
    }
  }

  async function handleLogout() {
    try {
      await signOut(auth);
      showSuccess("Logged out successfully");
      setTimeout(() => router.push("/"), 500);
    } catch (err) {
      console.error(err);
      showError("Logout failed. Please try again.");
    }
  }

  if (!user) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-gray-600">Loading...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="bg-white shadow-sm border-b">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 sm:py-6">
          <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-4">
            <div className="flex flex-col sm:flex-row sm:items-center gap-3 sm:gap-4">
              <button
                onClick={() => router.push("/")}
                className="flex items-center gap-2 text-gray-600 hover:text-gray-900 transition-colors self-start sm:self-auto"
              >
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 19l-7-7m0 0l7-7m-7 7h18" />
                </svg>
                <span className="font-medium text-sm sm:text-base">Back to Home</span>
              </button>
              <div>
                <h1 className="text-2xl sm:text-3xl font-bold text-gray-900">Your Products</h1>
                <p className="text-gray-600 mt-1 text-sm sm:text-base">Manage your product listings</p>
              </div>
            </div>
            <div className="flex flex-col sm:flex-row gap-2 sm:gap-3">
              <button 
                onClick={() => router.push("/upload")} 
                className="w-full sm:w-auto px-4 sm:px-6 py-2 sm:py-2.5 bg-blue-600 text-white font-semibold rounded-lg hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 transition-colors flex items-center justify-center gap-2 text-sm sm:text-base"
              >
                <svg className="w-4 h-4 sm:w-5 sm:h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                </svg>
                <span>Add Product</span>
              </button>
              <button 
                onClick={handleLogout} 
                className="w-full sm:w-auto px-4 sm:px-6 py-2 sm:py-2.5 bg-white text-gray-700 font-semibold rounded-lg border-2 border-gray-300 hover:border-gray-400 focus:outline-none focus:ring-2 focus:ring-gray-500 focus:ring-offset-2 transition-colors text-sm sm:text-base"
              >
                Logout
              </button>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
        {/* Welcome Greeting */}
        {user?.email && (
          <div className="mb-6 sm:mb-8">
            <div className="bg-gradient-to-r from-blue-50 to-indigo-50 border border-blue-200 rounded-lg p-4 sm:p-5">
              <div className="flex items-center gap-3">
                <div className="shrink-0 w-10 h-10 sm:w-12 sm:h-12 bg-blue-100 rounded-full flex items-center justify-center">
                  <svg className="w-5 h-5 sm:w-6 sm:h-6 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                  </svg>
                </div>
                <div>
                  <h2 className="text-lg sm:text-xl font-bold text-gray-900">
                    Hello, {typeof user.email === 'string' ? user.email.split('@')[0].split('.').map(part => part.charAt(0).toUpperCase() + part.slice(1)).join(' ') : 'User'}
                  </h2>
                  <p className="text-sm sm:text-base text-gray-600 mt-0.5">
                    Welcome back! Here are your product listings.
                  </p>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Search and Filter */}
        {products.length > 0 && (
          <div className="mb-6 space-y-4">
            {/* Search Bar */}
            <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-4">
              <div className="flex flex-col sm:flex-row gap-3">
                <div className="flex-1 relative">
                  <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                    <svg className="h-5 w-5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                    </svg>
                  </div>
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search by keywords, title, or description..."
                    className="block w-full pl-10 pr-3 py-2.5 border border-gray-300 rounded-lg leading-5 bg-white placeholder-gray-500 focus:outline-none focus:placeholder-gray-400 focus:ring-2 focus:ring-blue-500 focus:border-blue-500 text-sm sm:text-base"
                  />
                  {searchQuery && (
                    <button
                      onClick={() => setSearchQuery("")}
                      className="absolute inset-y-0 right-0 pr-3 flex items-center"
                      aria-label="Clear search"
                    >
                      <svg className="h-5 w-5 text-gray-400 hover:text-gray-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                      </svg>
                    </button>
                  )}
                </div>
              </div>
            </div>

            {/* Status Filter */}
            <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-4">
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                <div className="flex items-center gap-2">
                  <svg className="w-5 h-5 text-gray-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 4a1 1 0 011-1h16a1 1 0 011 1v2.586a1 1 0 01-.293.707l-6.414 6.414a1 1 0 00-.293.707V17l-4 4v-6.586a1 1 0 00-.293-.707L3.293 7.293A1 1 0 013 6.586V4z" />
                  </svg>
                  <span className="text-sm font-medium text-gray-700">Filter by Status:</span>
                </div>
                <div className="flex flex-wrap gap-2">
                  {[
                    { value: "all", label: "All", count: products.length, color: "gray" },
                    { value: "pending", label: "Pending", count: products.filter(p => (p.status || "pending") === "pending").length, color: "yellow" },
                    { value: "approved", label: "Approved", count: products.filter(p => p.status === "approved").length, color: "green" },
                    { value: "rejected", label: "Rejected", count: products.filter(p => p.status === "rejected").length, color: "red" },
                  ].map(filter => (
                    <button
                      key={filter.value}
                      onClick={() => setStatusFilter(filter.value)}
                      className={`px-4 py-2 text-sm font-semibold rounded-lg border-2 transition-all ${
                        statusFilter === filter.value
                          ? filter.value === "all"
                            ? "bg-gray-100 text-gray-900 border-gray-400"
                            : filter.value === "pending"
                              ? "bg-yellow-100 text-yellow-900 border-yellow-400"
                              : filter.value === "approved"
                                ? "bg-green-100 text-green-900 border-green-400"
                                : "bg-red-100 text-red-900 border-red-400"
                          : "bg-white text-gray-700 border-gray-300 hover:border-gray-400"
                      }`}
                    >
                      <span>{filter.label}</span>
                      {filter.count > 0 && (
                        <span className={`ml-2 px-2 py-0.5 rounded-full text-xs font-bold ${
                          statusFilter === filter.value
                            ? "bg-white"
                            : filter.value === "pending"
                              ? "bg-yellow-50 text-yellow-700"
                              : filter.value === "approved"
                                ? "bg-green-50 text-green-700"
                                : filter.value === "rejected"
                                  ? "bg-red-50 text-red-700"
                                  : "bg-gray-50 text-gray-700"
                        }`}>
                          {filter.count}
                        </span>
                      )}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}

        {products.length === 0 ? (
          <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-12 text-center">
            <svg className="w-16 h-16 text-gray-400 mx-auto mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4" />
            </svg>
            <h3 className="text-xl font-semibold text-gray-900 mb-2">No products yet</h3>
            <p className="text-gray-600 mb-6">Get started by uploading your first product image</p>
            <button 
              onClick={() => router.push("/upload")} 
              className="px-6 py-3 bg-blue-600 text-white font-semibold rounded-lg hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 transition-colors"
            >
              Upload Your First Product
            </button>
          </div>
        ) : sortedAndFilteredProducts.length === 0 ? (
          <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-12 text-center">
            <svg className="w-16 h-16 text-gray-400 mx-auto mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
            </svg>
            <h3 className="text-xl font-semibold text-gray-900 mb-2">No products found</h3>
            <p className="text-gray-600 mb-6">
              {searchQuery ? `No products match "${searchQuery}"` : `No products with ${statusFilter} status`}
            </p>
            {(searchQuery || statusFilter !== "all") && (
              <button 
                onClick={() => {
                  setSearchQuery("");
                  setStatusFilter("all");
                }} 
                className="px-6 py-3 bg-blue-600 text-white font-semibold rounded-lg hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 transition-colors"
              >
                Clear Filters
              </button>
            )}
          </div>
        ) : (
          <>
            <div className="grid grid-cols-1 gap-6">
              {paginatedProducts.map(p => {
              const status = p.status || "unknown";
              const statusConfig = {
                pending: { 
                  bg: "bg-yellow-50", 
                  text: "text-yellow-800", 
                  border: "border-yellow-200",
                  icon: "⏸️",
                  message: "Waiting for admin review..."
                },
                processing: { 
                  bg: "bg-blue-50", 
                  text: "text-blue-800", 
                  border: "border-blue-200",
                  icon: "⏳",
                  message: "AI is processing your product image..."
                },
                approved: { 
                  bg: "bg-green-50", 
                  text: "text-green-800", 
                  border: "border-green-200",
                  icon: "✓",
                  message: "Your product has been approved!"
                },
                rejected: { 
                  bg: "bg-red-50", 
                  text: "text-red-800", 
                  border: "border-red-200",
                  icon: "✗",
                  message: "Product was rejected"
                },
                deleted: { 
                  bg: "bg-gray-50", 
                  text: "text-gray-800", 
                  border: "border-gray-200",
                  icon: "🗑️",
                  message: "Product has been deleted"
                },
              };
              const config = statusConfig[status] || statusConfig.pending;
              
              return (
                <div key={p.id} className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden hover:shadow-md transition-shadow">
                  <div className="p-4 sm:p-6 flex flex-col sm:flex-row gap-4 sm:gap-6">
                    <div className="w-full sm:w-40 h-48 sm:h-40 shrink-0">
                      <img 
                        src={p.imageUrl} 
                        alt={p.title || "Product image"} 
                        className="w-full h-full object-cover rounded-lg border border-gray-200" 
                      />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-2 sm:gap-3 mb-2">
                        <h3 className="text-lg sm:text-xl font-bold text-gray-900 truncate pr-0 sm:pr-4 flex-1 min-w-0">
                          {p.title || p.originalAi?.title || "Untitled Product"}
                        </h3>
                        <span className={`px-3 py-1 text-xs font-semibold rounded-full border ${config.bg} ${config.text} ${config.border} self-start sm:self-auto shrink-0`}>
                          {status.charAt(0).toUpperCase() + status.slice(1)}
                        </span>
                      </div>
                      
                      {/* Description - 2 lines */}
                      <p className="text-gray-600 mb-3 line-clamp-2 text-sm sm:text-base leading-relaxed">
                        {p.description || p.originalAi?.description || "No description available"}
                      </p>
                      
                      {/* Keywords - 1 line */}
                      {p.keywords && p.keywords.length > 0 && (
                        <div className="mb-3 flex items-center gap-2 flex-wrap">
                          <span className="text-xs font-medium text-gray-500 shrink-0">Keywords:</span>
                          <div className="flex items-center gap-1.5 flex-wrap min-w-0">
                            {p.keywords.slice(0, 5).map((keyword, idx) => (
                              <span key={idx} className="px-2 py-0.5 bg-gray-100 text-gray-700 rounded text-xs font-medium truncate max-w-[120px]">
                                {keyword}
                              </span>
                            ))}
                            {p.keywords.length > 5 && (
                              <span className="text-xs text-gray-500">+{p.keywords.length - 5} more</span>
                            )}
                          </div>
                        </div>
                      )}
                      
                      {/* Status message */}
                      <div className={`mb-4 p-3 rounded-lg border ${config.bg} ${config.border}`}>
                        <div className="text-sm font-medium flex items-center gap-2">
                          <span>{config.icon}</span>
                          <span className={config.text}>{config.message}</span>
                        </div>
                        {status === "rejected" && p.audit?.reason && (
                          <div className="mt-2 text-sm text-red-700">
                            <strong>Reason:</strong> {p.audit.reason}
                          </div>
                        )}
                      </div>
                      
                      {/* Actions */}
                      <div className="flex flex-col sm:flex-row gap-2 sm:gap-3">
                        <button
                          onClick={() => setDetailModal({ isOpen: true, product: p })}
                          className="group flex items-center justify-center gap-2 px-4 sm:px-5 py-2 sm:py-2.5 bg-indigo-50 text-indigo-700 font-semibold rounded-lg border border-indigo-200 hover:bg-indigo-100 hover:border-indigo-300 hover:shadow-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2 transition-all duration-200 text-sm sm:text-base"
                        >
                          <svg className="w-4 h-4 sm:w-5 sm:h-5 group-hover:scale-110 transition-transform" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                          </svg>
                          <span>View Details</span>
                        </button>
                        <button 
                          onClick={() => router.push(`/edit/${p.id}`)} 
                          className="group flex items-center justify-center gap-2 px-4 sm:px-5 py-2 sm:py-2.5 bg-blue-50 text-blue-700 font-semibold rounded-lg border border-blue-200 hover:bg-blue-100 hover:border-blue-300 hover:shadow-sm focus:outline-none focus:ring-2 focus:ring-gray-500 focus:ring-offset-2 transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:bg-blue-50 text-sm sm:text-base"
                          disabled={status === "deleted"}
                        >
                          <svg className="w-4 h-4 sm:w-5 sm:h-5 group-hover:scale-110 transition-transform" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                          </svg>
                          <span>Edit</span>
                        </button>
                        <button 
                          onClick={() => handleDeleteClick(p.id)} 
                          className="group flex items-center justify-center gap-2 px-4 sm:px-5 py-2 sm:py-2.5 bg-red-50 text-red-700 font-semibold rounded-lg border border-red-200 hover:bg-red-100 hover:border-red-300 hover:shadow-sm focus:outline-none focus:ring-2 focus:ring-red-500 focus:ring-offset-2 transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:bg-red-50 text-sm sm:text-base"
                          disabled={status === "deleted"}
                        >
                          <svg className="w-4 h-4 sm:w-5 sm:h-5 group-hover:scale-110 transition-transform" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                          </svg>
                          <span>Delete</span>
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              );
              })}
            </div>
            
            {/* Pagination */}
            {sortedAndFilteredProducts.length > itemsPerPage && (
              <Pagination
                currentPage={validPage}
                totalPages={totalPages}
                onPageChange={handlePageChange}
                totalItems={sortedAndFilteredProducts.length}
                itemsPerPage={itemsPerPage}
              />
            )}
          </>
        )}
      </div>
      {notification && (
        <Notification
          message={notification.message}
          type={notification.type}
          onClose={hideNotification}
          duration={notification.duration}
        />
      )}
      
      {/* Delete Confirmation Dialog */}
      <ConfirmDialog
        isOpen={deleteDialog.isOpen}
        onClose={() => setDeleteDialog({ isOpen: false, productId: null })}
        onConfirm={() => handleSoftDelete(deleteDialog.productId)}
        title="Delete Product"
        message="Are you sure you want to delete this product? This action cannot be undone."
        confirmText="Delete"
        cancelText="Cancel"
        type="danger"
      />
      
      {/* Product Detail Modal */}
      <ProductDetailModal
        isOpen={detailModal.isOpen}
        onClose={() => setDetailModal({ isOpen: false, product: null })}
        product={detailModal.product}
      />
    </div>
  );
}

