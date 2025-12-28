import React, { useEffect, useState } from "react";
import "./App.css";

/**
 * Real-feel Rent House App (single-file)
 * Features:
 * - LocalStorage persistence
 * - Add / Edit via modal
 * - Booking confirmation modal + toast notifications
 * - View details modal
 * - Search / filter / sort / pagination
 * - Favorites (heart)
 * - Image fallback
 */

// utils
const LS_KEY = "rent-house-app-v1";

const defaultHouses = [
  {
    id: 1,
    title: "Luxury Villa in Chennai",
    location: "ECR, Chennai",
    price: 45000,
    priceLabel: "45,000/month",
    image:
      "https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&w=1200&q=60",
    liked: false,
    booked: false,
    createdAt: Date.now() - 1000 * 60 * 60 * 24 * 3,
    description: "Sea-facing luxurious villa with private pool and garden.",
  },
  {
    id: 2,
    title: "Cozy Apartment in Coimbatore",
    location: "RS Puram, Coimbatore",
    price: 18000,
    priceLabel: "18,000/month",
    image:
      "https://images.unsplash.com/photo-1560185127-6ed189bf02f4?auto=format&fit=crop&w=1200&q=60",
    liked: false,
    booked: false,
    createdAt: Date.now() - 1000 * 60 * 60 * 24 * 10,
    description: "Bright 2BHK apartment in heart of the city, near shops.",
  },
  {
    id: 3,
    title: "Modern House in Madurai",
    location: "KK Nagar, Madurai",
    price: 25000,
    priceLabel: "25,000/month",
    image:
      "https://images.unsplash.com/photo-1598928506311-c55ded91a20c?auto=format&fit=crop&w=1200&q=60",
    liked: false,
    booked: false,
    createdAt: Date.now() - 1000 * 60 * 60 * 24 * 30,
    description: "Newly built home with modern kitchen and rooftop access.",
  },
];

function useLocalStorage(key, initialValue) {
  const [state, setState] = useState(() => {
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : initialValue;
    } catch {
      return initialValue;
    }
  });
  useEffect(() => {
    try {
      localStorage.setItem(key, JSON.stringify(state));
    } catch {}
  }, [key, state]);
  return [state, setState];
}

/* ----------------------
   Small UI components
   ---------------------- */

const Header = () => (
  <div className="header">
    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
      <div style={{ fontSize: "1.2rem", fontWeight: 700 }}>🏠 Rent House Finder</div>
      <div style={{ fontSize: "0.95rem", opacity: 0.9 }}>Real-feel demo</div>
    </div>
  </div>
);

const Toast = ({ toast, onClose }) => {
  if (!toast) return null;
  return (
    <div className={`notification ${toast.type === "error" ? "notification-error" : ""}`}>
      {toast.message}
      <button className="toast-close" onClick={onClose} aria-label="close">✕</button>
    </div>
  );
};

/* Modal wrapper */
const Modal = ({ children, open, onClose }) =>
  open ? (
    <div className="modal-backdrop" onMouseDown={onClose}>
      <div className="modal" onMouseDown={(e) => e.stopPropagation()}>
        <button className="modal-close" onClick={onClose}>✕</button>
        {children}
      </div>
    </div>
  ) : null;

/* House Card */
const HouseCard = ({ house, onLike, onBookClick, onEdit, onView }) => {
  const [imgError, setImgError] = useState(false);
  return (
    <div className="house-card">
      <div className="image-wrap">
        {!imgError ? (
          <img
            src={house.image}
            alt={house.title}
            onError={() => setImgError(true)}
          />
        ) : (
          <div className="img-fallback">No Image</div>
        )}
      </div>

      <div className="house-info">
        <div className="house-top">
          <h3 title={house.title}>{house.title}</h3>
          <button className={`like-btn ${house.liked ? "liked" : ""}`} onClick={() => onLike(house.id)} aria-label="like">
            ❤️
          </button>
        </div>

        <p className="muted">📍 {house.location}</p>
        <div style={{ display: "flex", gap: 10, alignItems: "center", marginTop: 8 }}>
          <span className="price-badge">₹{house.price.toLocaleString()}</span>
          <span className="small-muted">{house.priceLabel}</span>
        </div>

        <p className="house-desc">{house.description}</p>

        <div className="house-actions">
          <button
            className={`rent-btn ${house.booked ? "booked" : ""}`}
            onClick={() => onBookClick(house)}
            disabled={house.booked}
          >
            {house.booked ? "Booked ✅" : "Rent Now"}
          </button>

          <button className="edit-btn" onClick={() => onEdit(house)}>✏️ Edit</button>

          <button className="view-btn" onClick={() => onView(house)}>🔍 View</button>
        </div>
      </div>
    </div>
  );
};

/* ----------------------
   Main App
   ---------------------- */

export default function App() {
  const [houses, setHouses] = useLocalStorage(LS_KEY, defaultHouses);
  const [query, setQuery] = useState("");
  const [minPrice, setMinPrice] = useState("");
  const [maxPrice, setMaxPrice] = useState("");
  const [sort, setSort] = useState("newest"); // newest | price-asc | price-desc
  const [toast, setToast] = useState(null);

  // modals
  const [editModalOpen, setEditModalOpen] = useState(false);
  const [selectedHouse, setSelectedHouse] = useState(null); // used by edit/view/book
  const [viewModalOpen, setViewModalOpen] = useState(false);
  const [confirmModalOpen, setConfirmModalOpen] = useState(false);
  const [formMode, setFormMode] = useState("add"); // add | edit
  const [formState, setFormState] = useState({ title: "", location: "", price: "", image: "", description: "" });

  // pagination
  const [page, setPage] = useState(1);
  const PAGE_SIZE = 6;

  // derived filtered list
  const filtered = houses.filter((h) => {
    const q = query.trim().toLowerCase();
    if (q) {
      if (!(`${h.title} ${h.location}`.toLowerCase().includes(q))) return false;
    }
    if (minPrice && h.price < Number(minPrice)) return false;
    if (maxPrice && h.price > Number(maxPrice)) return false;
    return true;
  });

  const sorted = filtered.slice().sort((a, b) => {
    if (sort === "newest") return b.createdAt - a.createdAt;
    if (sort === "price-asc") return a.price - b.price;
    if (sort === "price-desc") return b.price - a.price;
    return 0;
  });

  // pagination slice
  const totalPages = Math.max(1, Math.ceil(sorted.length / PAGE_SIZE));
  useEffect(() => {
    if (page > totalPages) setPage(1);
  }, [totalPages, page]);

  const pageItems = sorted.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  // small helpers
  const showToast = (message, type = "success") => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3500);
  };

  const addHouse = () => {
    // open modal in add mode
    setFormMode("add");
    setFormState({ title: "", location: "", price: "", image: "", description: "" });
    setEditModalOpen(true);
  };

  const saveHouse = (payload) => {
    // payload contains validated fields
    if (formMode === "add") {
      const newHouse = {
        id: Date.now() + Math.floor(Math.random() * 999),
        ...payload,
        price: Number(payload.price),
        priceLabel: `${Number(payload.price).toLocaleString()}/month`,
        liked: false,
        booked: false,
        createdAt: Date.now(),
      };
      setHouses([newHouse, ...houses]);
      showToast("House added successfully ✅");
    } else if (formMode === "edit" && selectedHouse) {
      setHouses(
        houses.map((h) =>
          h.id === selectedHouse.id
            ? {
                ...h,
                ...payload,
                price: Number(payload.price),
                priceLabel: `${Number(payload.price).toLocaleString()}/month`,
              }
            : h
        )
      );
      showToast("House updated successfully ✏️");
    }
    setEditModalOpen(false);
  };

  const onEdit = (house) => {
    setFormMode("edit");
    setSelectedHouse(house);
    setFormState({
      title: house.title,
      location: house.location,
      price: house.price,
      image: house.image,
      description: house.description || "",
    });
    setEditModalOpen(true);
  };

  const onView = (house) => {
    setSelectedHouse(house);
    setViewModalOpen(true);
  };

  const toggleLike = (id) => {
    setHouses(houses.map((h) => (h.id === id ? { ...h, liked: !h.liked } : h)));
    const the = houses.find((x) => x.id === id);
    showToast(the && !the.liked ? "Added to favorites ❤️" : "Removed from favorites");
  };

  const requestBooking = (house) => {
    // open confirm modal
    setSelectedHouse(house);
    setConfirmModalOpen(true);
  };

  const confirmBooking = (houseId) => {
    setHouses(houses.map((h) => (h.id === houseId ? { ...h, booked: true } : h)));
    showToast(`Booked: ${houses.find(h => h.id === houseId)?.title} ✅`);
    setConfirmModalOpen(false);
  };

  const cancelBooking = (houseId) => {
    setHouses(houses.map((h) => (h.id === houseId ? { ...h, booked: false } : h)));
    showToast(`Booking cancelled ❌`, "error");
  };

  const removeHouse = (houseId) => {
    if (!window.confirm("Delete this house? This action is permanent.")) return;
    setHouses(houses.filter((h) => h.id !== houseId));
    showToast("House removed 🗑️", "error");
  };

  // basic validation for form
  const validateAndSave = () => {
    const { title, location, price } = formState;
    if (!title.trim() || !location.trim() || !price || Number.isNaN(Number(price))) {
      showToast("Please provide valid Title, Location and numeric Price", "error");
      return;
    }
    saveHouse(formState);
  };

  // UI JSX
  return (
    <div className="app">
      <Header />

      {/* controls */}
      <div className="controls">
        <div className="search-row">
          <input
            className="search-input"
            placeholder="Search by title or location..."
            value={query}
            onChange={(e) => { setQuery(e.target.value); setPage(1); }}
          />
          <button className="primary-btn" onClick={() => { addHouse(); }}>
            + Add House
          </button>
        </div>

        <div className="filters-row">
          <div className="filter">
            <label>Min Price </label>
            <input type="number" value={minPrice} onChange={(e) => setMinPrice(e.target.value)} placeholder="e.g. 10000" />
          </div>
          <div className="filter">
            <label>Max Price </label>
            <input type="number" value={maxPrice} onChange={(e) => setMaxPrice(e.target.value)} placeholder="e.g. 50000" />
          </div>

          <div className="filter">
            <label>Sort </label>
            <select value={sort} onChange={(e) => setSort(e.target.value)}>
              <option value="newest">Newest</option>
              <option value="price-asc">Price: Low → High</option>
              <option value="price-desc">Price: High → Low</option>
            </select>
          </div>
        </div>
      </div>

      {/* list */}
      <div className="house-list">
        {pageItems.length === 0 ? (
          <div className="empty-state">No houses found. Try adjusting search or filters.</div>
        ) : (
          pageItems.map((house) => (
            <HouseCard
              key={house.id}
              house={house}
              onLike={toggleLike}
              onBookClick={(h) => requestBooking(h)}
              onEdit={onEdit}
              onView={onView}
            />
          ))
        )}
      </div>

      {/* pagination */}
      <div className="pagination">
        <button onClick={() => setPage((p) => Math.max(1, p - 1))} disabled={page === 1}>‹ Prev</button>
        <div className="page-info">Page {page} / {totalPages}</div>
        <button onClick={() => setPage((p) => Math.min(totalPages, p + 1))} disabled={page === totalPages}>Next ›</button>
      </div>

      {/* Edit / Add Modal */}
      <Modal open={editModalOpen} onClose={() => setEditModalOpen(false)}>
        <h2>{formMode === "add" ? "Add New House" : "Edit House"}</h2>
        <div className="modal-form">
          <label>Title</label>
          <input value={formState.title} onChange={(e) => setFormState({ ...formState, title: e.target.value })} />
          <label>Location</label>
          <input value={formState.location} onChange={(e) => setFormState({ ...formState, location: e.target.value })} />
          <label>Price (numeric)</label>
          <input value={formState.price} onChange={(e) => setFormState({ ...formState, price: e.target.value })} />
          <label>Image URL</label>
          <input value={formState.image} onChange={(e) => setFormState({ ...formState, image: e.target.value })} />
          <label>Description</label>
          <textarea value={formState.description} onChange={(e) => setFormState({ ...formState, description: e.target.value })} rows={3} />
          <div style={{ display: "flex", gap: 10, marginTop: 12 }}>
            <button className="primary-btn" onClick={validateAndSave}>{formMode === "add" ? "Add House" : "Save Changes"}</button>
            <button className="secondary-btn" onClick={() => setEditModalOpen(false)}>Cancel</button>
          </div>
        </div>
      </Modal>

      {/* View Details Modal */}
      <Modal open={viewModalOpen} onClose={() => setViewModalOpen(false)}>
        {selectedHouse && (
          <>
            <div className="view-image-wrap">
              <img src={selectedHouse.image} alt={selectedHouse.title} onError={(e) => (e.target.style.display = "none")} />
            </div>
            <h2>{selectedHouse.title}</h2>
            <p className="muted">📍 {selectedHouse.location}</p>
            <p><strong>Price:</strong> ₹{selectedHouse.price.toLocaleString()}</p>
            <p>{selectedHouse.description}</p>
            <div style={{ display: "flex", gap: 8, marginTop: 12 }}>
              {!selectedHouse.booked ? (
                <button className="primary-btn" onClick={() => { setViewModalOpen(false); requestBooking(selectedHouse); }}>
                  Rent Now
                </button>
              ) : (
                <button className="secondary-btn" onClick={() => cancelBooking(selectedHouse.id)}>Cancel Booking</button>
              )}
              <button className="secondary-btn" onClick={() => { setViewModalOpen(false); onEdit(selectedHouse); }}>Edit</button>
              <button className="danger-btn" onClick={() => { removeHouse(selectedHouse.id); setViewModalOpen(false); }}>Delete</button>
            </div>
          </>
        )}
      </Modal>

      {/* Confirm Booking Modal */}
      <Modal open={confirmModalOpen} onClose={() => setConfirmModalOpen(false)}>
        {selectedHouse && (
          <>
            <h3>Confirm Booking</h3>
            <p>Do you want to book <strong>{selectedHouse.title}</strong> in <strong>{selectedHouse.location}</strong> for <strong>₹{selectedHouse.price.toLocaleString()}</strong>?</p>
            <div style={{ display: "flex", gap: 10, marginTop: 12 }}>
              <button className="primary-btn" onClick={() => confirmBooking(selectedHouse.id)}>Confirm Booking</button>
              <button className="secondary-btn" onClick={() => setConfirmModalOpen(false)}>Cancel</button>
            </div>
          </>
        )}
      </Modal>

      {/* toast */}
      <Toast toast={toast} onClose={() => setToast(null)} />
    </div>
  );
}
