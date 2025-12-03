"use client";

import { useEffect, useState } from "react";
import { auth, db } from "@/lib/firebaseClient";
import { collection, query, where, onSnapshot, doc, getDoc } from "firebase/firestore";
import { signOut } from "firebase/auth";
import axios from "axios";
import { useRouter } from "next/navigation";
import { useNotification } from "@/lib/useNotification";
import Notification from "@/components/Notification";
import ConfirmDialog from "@/components/ConfirmDialog";
import InputDialog from "@/components/InputDialog";
import Pagination from "@/components/Pagination";
import ProductDetailModal from "@/components/ProductDetailModal";

export default function Admin() {
  const [isAdmin, setIsAdmin] = useState(false);
  const [pending, setPending] = useState([]);
  const [approved, setApproved] = useState([]);
  const [rejected, setRejected] = useState([]);
  const [activeTab, setActiveTab] = useState("pending");
  const [currentPage, setCurrentPage] = useState(1);
  const [searchQuery, setSearchQuery] = useState(""); // Search by keywords
  const itemsPerPage = 6;
  const router = useRouter();
  const { notification, showError, showSuccess, hideNotification } = useNotification();
  const [confirmDialog, setConfirmDialog] = useState({ isOpen: false, type: null, productId: null });
  const [rejectDialog, setRejectDialog] = useState({ isOpen: false, productId: null });
  const [detailModal, setDetailModal] = useState({ isOpen: false, product: null });
  const [logoutDialog, setLogoutDialog] = useState({ isOpen: false });
  const [ownerEmails, setOwnerEmails] = useState({}); // Map of ownerId -> email

  // Helper function to get timestamp from Firestore timestamp
  const getTimestamp = (timestamp) => {
    if (!timestamp) return 0;
    
    if (timestamp.toMillis) {
      return timestamp.toMillis();
    } else if (timestamp.toDate) {
      return timestamp.toDate().getTime();
    } else if (timestamp._seconds) {
      return timestamp._seconds * 1000 + (timestamp._nanoseconds || 0) / 1000000;
    } else if (timestamp.seconds) {
      return timestamp.seconds * 1000 + (timestamp.nanoseconds || 0) / 1000000;
    } else if (typeof timestamp === 'number') {
      return timestamp;
    }
    return 0;
  };

  // Filter and calculate pagination for current tab
  const currentProducts = activeTab === "pending" ? pending : activeTab === "approved" ? approved : rejected;
  
  // Apply search filter
  const filteredProducts = searchQuery.trim()
    ? currentProducts.filter(p => {
        const query = searchQuery.toLowerCase().trim();
        const title = (p.title || p.originalAi?.title || "").toLowerCase();
        const description = (p.description || p.originalAi?.description || "").toLowerCase();
        const keywords = (p.keywords || []).map(k => k.toLowerCase()).join(" ");
        const searchText = `${title} ${description} ${keywords}`;
        return searchText.includes(query);
      })
    : currentProducts;
  
  // Sort by date (newest first) - use updatedAt if available, otherwise createdAt
  const sortedProducts = [...filteredProducts].sort((a, b) => {
    const aTime = getTimestamp(a.updatedAt || a.createdAt);
    const bTime = getTimestamp(b.updatedAt || b.createdAt);
    return bTime - aTime; // Newest first (descending)
  });
  
  const totalPages = Math.ceil(sortedProducts.length / itemsPerPage);
  const validPage = totalPages > 0 && currentPage > totalPages ? 1 : currentPage;
  const startIndex = (validPage - 1) * itemsPerPage;
  const endIndex = startIndex + itemsPerPage;
  const paginatedProducts = sortedProducts.slice(startIndex, endIndex);

  // Handle page change with validation
  const handlePageChange = (page) => {
    const maxPage = Math.max(1, totalPages);
    setCurrentPage(Math.min(Math.max(1, page), maxPage));
  };

  // Reset to page 1 when tab or search changes
  const handleTabChange = (tab) => {
    setActiveTab(tab);
    setCurrentPage(1);
  };

  useEffect(() => {
    setCurrentPage(1);
  }, [searchQuery]);

  // Fetch emails for all products
  useEffect(() => {
    const allProducts = [...pending, ...approved, ...rejected];
    const uniqueOwnerIds = [...new Set(allProducts.map(p => p.ownerId).filter(Boolean))];
    
    // First, update emails from products that already have ownerEmail
    const updates = {};
    allProducts.forEach(product => {
      if (product.ownerId && product.ownerEmail) {
        updates[product.ownerId] = product.ownerEmail;
      }
    });
    
    if (Object.keys(updates).length > 0) {
      setOwnerEmails(prev => ({ ...prev, ...updates }));
    }
    
    // Fetch emails for ownerIds that we don't have yet
    uniqueOwnerIds.forEach(async (ownerId) => {
      if (!ownerId) return;
      
      // Check if product already has ownerEmail (handled above)
      const product = allProducts.find(p => p.ownerId === ownerId);
      if (product?.ownerEmail) return;
      
      // Use functional update to check current state
      setOwnerEmails(prev => {
        // If we already have this email, don't fetch
        if (prev[ownerId]) return prev;
        
        // Fetch the email
        getDoc(doc(db, "users", ownerId))
          .then(userDoc => {
            if (userDoc.exists()) {
              const email = userDoc.data().email || null;
              if (email) {
                setOwnerEmails(prevState => {
                  if (prevState[ownerId] === email) return prevState;
                  return { ...prevState, [ownerId]: email };
                });
              }
            }
          })
          .catch(error => {
            console.error("Error fetching owner email:", error);
          });
        
        return prev;
      });
    });
  }, [pending, approved, rejected]);

  useEffect(() => {
    const unsub = auth.onAuthStateChanged(async (u) => {
      if (!u) { router.push("/login"); return; }
      const tokenResult = await u.getIdTokenResult();
      if (tokenResult.claims?.admin) {
        setIsAdmin(true);
        
        // Subscribe to pending products
        const qPending = query(collection(db, "products"), where("status", "==", "pending"));
        const unsubPending = onSnapshot(qPending, (snapshot) => {
          const arr = snapshot.docs.filter(d => !d.data().deletedAt).map(d => ({ id: d.id, ...d.data() }));
          setPending(arr);
        });
        
        // Subscribe to approved products
        const qApproved = query(collection(db, "products"), where("status", "==", "approved"));
        const unsubApproved = onSnapshot(qApproved, (snapshot) => {
          const arr = snapshot.docs.filter(d => !d.data().deletedAt).map(d => ({ id: d.id, ...d.data() }));
          setApproved(arr);
        });
        
        // Subscribe to rejected products
        const qRejected = query(collection(db, "products"), where("status", "==", "rejected"));
        const unsubRejected = onSnapshot(qRejected, (snapshot) => {
          const arr = snapshot.docs.filter(d => !d.data().deletedAt).map(d => ({ id: d.id, ...d.data() }));
          setRejected(arr);
        });
        
        return () => {
          unsubPending();
          unsubApproved();
          unsubRejected();
        };
      } else {
        setIsAdmin(false);
      }
    });
    return () => unsub();
  }, [router]);

  if (!isAdmin) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center px-4">
        <div className="bg-white rounded-xl shadow-lg p-8 max-w-md w-full text-center">
          <svg className="w-16 h-16 text-red-500 mx-auto mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
          </svg>
          <h2 className="text-2xl font-bold text-gray-900 mb-2">Access Denied</h2>
          <p className="text-gray-600 mb-6">Admin access required. Please sign in with admin credentials.</p>
          <button
            onClick={() => router.push("/login")}
            className="px-6 py-3 bg-blue-600 text-white font-semibold rounded-lg hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 transition-colors"
          >
            Go to Login
          </button>
        </div>
      </div>
    );
  }

  function handleApproveClick(productId) {
    setConfirmDialog({
      isOpen: true,
      type: "approve",
      productId: productId
    });
  }

  function handleRejectClick(productId) {
    setRejectDialog({
      isOpen: true,
      productId: productId
    });
  }

  async function approve(productId) {
    try {
      const token = await auth.currentUser.getIdToken();
      await axios.post("/api/admin/approve", { productId }, { headers: { Authorization: `Bearer ${token}` }});
      showSuccess("Product approved successfully!");
    } catch (err) {
      showError(err?.response?.data?.error || "Failed to approve. Please try again.");
    }
  }

  async function reject(productId, reason) {
    try {
      const token = await auth.currentUser.getIdToken();
      await axios.post("/api/admin/reject", { productId, reason }, { headers: { Authorization: `Bearer ${token}` }});
      showSuccess("Product rejected successfully!");
    } catch (err) {
      showError(err?.response?.data?.error || "Failed to reject. Please try again.");
    }
  }

  function handleLogoutClick() {
    setLogoutDialog({ isOpen: true });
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

  function getStatusBadge(status) {
    const badges = {
      pending: "bg-yellow-100 text-yellow-800 border-yellow-300",
      processing: "bg-blue-100 text-blue-800 border-blue-300",
      approved: "bg-green-100 text-green-800 border-green-300",
      rejected: "bg-red-100 text-red-800 border-red-300",
    };
    return badges[status] || "bg-gray-100 text-gray-800 border-gray-300";
  }

  function ProductCard({ p, showActions = false }) {
    return (
      <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden hover:shadow-md transition-shadow">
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
              <div className="flex-1 min-w-0">
                <h3 className="text-lg sm:text-xl font-bold text-gray-900 truncate pr-0 sm:pr-4">
                  {p.title || p.originalAi?.title || "Untitled Product"}
                </h3>
              </div>
              <span className={`px-3 py-1 text-xs font-semibold rounded-full border ${getStatusBadge(p.status)} self-start sm:self-auto shrink-0`}>
                {p.status || "unknown"}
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
            {/* Owner Email */}
            {(p.ownerEmail || (p.ownerId && ownerEmails[p.ownerId])) && (
              <div className="mb-3 flex items-center gap-2">
                <svg className="w-4 h-4 text-gray-400 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                </svg>
                <span className="text-xs font-medium text-gray-500 shrink-0">Owner:</span>
                <span className="text-xs text-gray-700 truncate">{p.ownerEmail || ownerEmails[p.ownerId] || "Loading..."}</span>
              </div>
            )}
            <div className="flex flex-col gap-3 mt-2">
              {p.audit?.reason && (
                <div className="p-3 bg-red-50 border border-red-200 rounded-lg">
                  <div className="text-sm font-medium text-red-800 mb-1">Rejection Reason:</div>
                  <div className="text-sm text-red-700">{p.audit.reason}</div>
                </div>
              )}
              {p.audit?.byEmail && (
                <div className="text-xs text-gray-500">
                  {p.audit.lastAction === "approved" ? "Approved" : p.audit.lastAction === "rejected" ? "Rejected" : ""} by {p.audit.byEmail}
                </div>
              )}
              <div className="flex flex-col sm:flex-row gap-2 sm:gap-3">
                <button
                  onClick={() => setDetailModal({ isOpen: true, product: p })}
                  className="group flex items-center justify-center gap-2 px-4 sm:px-5 py-2 sm:py-2.5 bg-blue-50 text-blue-700 font-semibold rounded-lg border border-blue-200 hover:bg-blue-100 hover:border-blue-300 hover:shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 transition-all duration-200 text-sm sm:text-base"
                >
                  <svg className="w-4 h-4 sm:w-5 sm:h-5 group-hover:scale-110 transition-transform" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                  </svg>
                  <span>View Details</span>
                </button>
                {showActions && (
                  <>
                    <button 
                      onClick={() => handleApproveClick(p.id)} 
                      className="group flex items-center justify-center gap-2 px-4 sm:px-6 py-2 sm:py-2.5 bg-green-600 text-white font-semibold rounded-lg hover:bg-green-700 hover:shadow-lg focus:outline-none focus:ring-2 focus:ring-green-500 focus:ring-offset-2 transition-all duration-200 text-sm sm:text-base"
                    >
                      <svg className="w-4 h-4 sm:w-5 sm:h-5 group-hover:scale-110 transition-transform" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                      </svg>
                      <span>Approve</span>
                    </button>
                    <button 
                      onClick={() => handleRejectClick(p.id)} 
                      className="group flex items-center justify-center gap-2 px-4 sm:px-6 py-2 sm:py-2.5 bg-red-600 text-white font-semibold rounded-lg hover:bg-red-700 hover:shadow-lg focus:outline-none focus:ring-2 focus:ring-red-500 focus:ring-offset-2 transition-all duration-200 text-sm sm:text-base"
                    >
                      <svg className="w-4 h-4 sm:w-5 sm:h-5 group-hover:scale-110 transition-transform" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 14l2-2m0 0l2-2m-2 2l-2-2m2 2l2 2m7-2a9 9 0 11-18 0 9 9 0 0118 0z" />
                      </svg>
                      <span>Reject</span>
                    </button>
                  </>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  const tabs = [
    { id: "pending", label: "Pending", count: pending.length, color: "yellow" },
    { id: "approved", label: "Approved", count: approved.length, color: "green" },
    { id: "rejected", label: "Rejected", count: rejected.length, color: "red" },
  ];

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="bg-white shadow-sm border-b">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 sm:py-6">
          <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-4">
            <div className="flex flex-col sm:flex-row sm:items-center gap-3 sm:gap-4">
              <button
                onClick={() => router.push("/dashboard")}
                className="flex items-center gap-2 text-gray-600 hover:text-gray-900 transition-colors self-start sm:self-auto"
              >
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 19l-7-7m0 0l7-7m-7 7h18" />
                </svg>
                <span className="font-medium text-sm sm:text-base">Back</span>
              </button>
              <div>
                <h1 className="text-2xl sm:text-3xl font-bold text-gray-900">Admin Dashboard</h1>
                <p className="text-gray-600 mt-1 text-sm sm:text-base">Review and manage product listings</p>
              </div>
            </div>
            <button 
              onClick={handleLogoutClick} 
              className="w-full sm:w-auto px-4 sm:px-6 py-2 sm:py-2.5 bg-white text-gray-700 font-semibold rounded-lg border-2 border-gray-300 hover:border-gray-400 hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-gray-500 focus:ring-offset-2 transition-colors text-sm sm:text-base flex items-center justify-center gap-2"
            >
              <svg className="w-4 h-4 sm:w-5 sm:h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
              </svg>
              <span>Logout</span>
            </button>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Search Bar */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-4 mb-4 sm:mb-6">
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
                placeholder="Search products by keywords, title, or description..."
                className="block w-full pl-10 pr-10 py-2.5 border border-gray-300 rounded-lg leading-5 bg-white placeholder-gray-500 focus:outline-none focus:placeholder-gray-400 focus:ring-2 focus:ring-blue-500 focus:border-blue-500 text-sm sm:text-base"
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

        {/* Tabs */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 mb-4 sm:mb-6">
          <div className="grid grid-cols-3 border-b border-gray-200">
            {tabs.map(tab => (
              <button
                key={tab.id}
                onClick={() => handleTabChange(tab.id)}
                className={`px-3 sm:px-6 py-3 sm:py-4 font-semibold text-xs sm:text-sm transition-colors relative ${
                  activeTab === tab.id
                    ? "text-blue-600"
                    : "text-gray-600 hover:text-gray-900"
                }`}
              >
                <div className="flex items-center justify-center gap-1 sm:gap-2">
                  <span className="whitespace-nowrap">{tab.label}</span>
                  <span className={`inline-flex items-center justify-center min-w-[24px] px-1.5 sm:px-2 py-0.5 rounded-full text-xs font-bold whitespace-nowrap ${
                    activeTab === tab.id
                      ? "bg-blue-100 text-blue-700"
                      : "bg-gray-100 text-gray-600"
                  }`}>
                    {tab.count}
                  </span>
                </div>
                {activeTab === tab.id && (
                  <div className="absolute bottom-0 left-0 right-0 h-0.5 bg-blue-600"></div>
                )}
              </button>
            ))}
          </div>
        </div>

        {/* Product List */}
        <div className="space-y-6">
          {currentProducts.length === 0 ? (
            <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-12 text-center">
              <svg className="w-16 h-16 text-gray-400 mx-auto mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
              </svg>
              <h3 className="text-xl font-semibold text-gray-900 mb-2">No {activeTab} products</h3>
              <p className="text-gray-600">There are no products with {activeTab} status at this time.</p>
            </div>
          ) : sortedProducts.length === 0 ? (
            <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-12 text-center">
              <svg className="w-16 h-16 text-gray-400 mx-auto mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
              </svg>
              <h3 className="text-xl font-semibold text-gray-900 mb-2">No products found</h3>
              <p className="text-gray-600 mb-6">No products match "{searchQuery}" in {activeTab} status.</p>
              <button 
                onClick={() => setSearchQuery("")} 
                className="px-6 py-3 bg-blue-600 text-white font-semibold rounded-lg hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 transition-colors"
              >
                Clear Search
              </button>
            </div>
          ) : (
            <>
              {paginatedProducts.map(p => (
                <ProductCard key={p.id} p={p} showActions={activeTab === "pending"} />
              ))}
              
              {/* Pagination */}
              {sortedProducts.length > itemsPerPage && (
                <Pagination
                  currentPage={validPage}
                  totalPages={totalPages}
                  onPageChange={handlePageChange}
                  totalItems={sortedProducts.length}
                  itemsPerPage={itemsPerPage}
                />
              )}
            </>
          )}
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
      
      {/* Approve Confirmation Dialog */}
      <ConfirmDialog
        isOpen={confirmDialog.isOpen && confirmDialog.type === "approve"}
        onClose={() => setConfirmDialog({ isOpen: false, type: null, productId: null })}
        onConfirm={() => approve(confirmDialog.productId)}
        title="Approve Product"
        message="Are you sure you want to approve this product? It will be marked as approved and visible to users."
        confirmText="Approve"
        cancelText="Cancel"
        type="info"
      />
      
      {/* Reject Input Dialog */}
      <InputDialog
        isOpen={rejectDialog.isOpen}
        onClose={() => setRejectDialog({ isOpen: false, productId: null })}
        onConfirm={(reason) => reject(rejectDialog.productId, reason)}
        title="Reject Product"
        message="Please provide a reason for rejecting this product:"
        placeholder="Enter rejection reason..."
        confirmText="Reject"
        cancelText="Cancel"
        type="danger"
      />
      
      {/* Product Detail Modal */}
      <ProductDetailModal
        isOpen={detailModal.isOpen}
        onClose={() => setDetailModal({ isOpen: false, product: null })}
        product={detailModal.product}
      />
      
      {/* Logout Confirmation Dialog */}
      <ConfirmDialog
        isOpen={logoutDialog.isOpen}
        onClose={() => setLogoutDialog({ isOpen: false })}
        onConfirm={() => {
          setLogoutDialog({ isOpen: false });
          handleLogout();
        }}
        title="Logout"
        message="Are you sure you want to logout? You will need to login again to access the admin dashboard."
        confirmText="Logout"
        cancelText="Cancel"
        type="warning"
      />
    </div>
  );
}

