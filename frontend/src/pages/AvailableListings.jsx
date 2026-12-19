import React, { useCallback, useEffect, useMemo, useState } from "react";
import ThemeToggle from "../components/ThemeToggle";
import { apiRequest } from "../services/api";
import { logoIcon, arrowRightIcon } from "../assets/icons";
import plasticBottlesImg from "../assets/images/plastic-bottles.png";
import cardboardBoxesImg from "../assets/images/cardboard-boxes.png";
import aluminumCansImg from "../assets/images/aluminum-cans.png";

const INITIAL_AVAILABLE_LISTINGS = [
  {
    id: "avl-1",
    apiId: "avl-1",
    status: "Pending",
    price: "N 17,500",
    title: "Plastic Bottles 50KG",
    itemName: "Plastic Bottles",
    weight: "50KG",
    weightLocation: "50KG. Ikeja, Lagos.",
    location: "Ikeja, Lagos",
    distance: "1.5KM",
    dateLabel: "Today",
    description: "Sorted clear and blue PET bottles",
    image: plasticBottlesImg,
  },
  {
    id: "avl-2",
    apiId: "avl-2",
    status: "Available",
    price: "N 4,500",
    title: "Cardboard Boxes 30KG",
    itemName: "Cardboard Boxes",
    weight: "30KG",
    weightLocation: "30KG. Maitama, Abuja.",
    location: "Maitama, Abuja",
    distance: "2.0KM",
    dateLabel: "Today",
    description: "Neatly packed cartons",
    image: cardboardBoxesImg,
  },
  {
    id: "avl-3",
    apiId: "avl-3",
    status: "Available",
    price: "N 24,000",
    title: "Aluminum Cans 20KG",
    itemName: "Aluminum Cans",
    weight: "20KG",
    weightLocation: "20KG. Eleme, Port-Harcourt.",
    location: "Eleme, Port-Harcourt",
    distance: "3.2KM",
    dateLabel: "Today",
    description: "Crushed clean beverage cans",
    image: aluminumCansImg,
  },
];

const getFallbackImage = (raw = "") => {
  const value = String(raw).toLowerCase();
  if (value.includes("cardboard")) return cardboardBoxesImg;
  if (value.includes("can") || value.includes("alu")) return aluminumCansImg;
  return plasticBottlesImg;
};

const formatDateLabel = (isoDate) => {
  if (!isoDate) return "Today";
  const parsed = new Date(isoDate);
  if (Number.isNaN(parsed.getTime())) return String(isoDate);
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "2-digit",
    year: "numeric",
  }).format(parsed);
};

const normalizeAvailableListing = (raw) => {
  const apiId = raw._id || raw.id || raw.listingCode;
  const rawStatus = String(raw.status || "").toLowerCase();
  const status =
    rawStatus === "pending" || rawStatus === "accepted"
      ? "Pending"
      : "Available";

  const unit = (raw.unit || "KG").toUpperCase();
  const qty = raw.quantityKg ?? raw.quantity ?? "";
  const weightText = qty !== "" ? `${qty}${unit}` : "—";
  const itemName =
    raw.materialLabel || raw.material || raw.title || "Waste Listing";
  const title =
    raw.title || (qty !== "" ? `${itemName} ${weightText}` : itemName);

  const numericPrice =
    typeof raw.estimatedPriceNaira === "number"
      ? raw.estimatedPriceNaira
      : Number(raw.estimatedPriceNaira) || 0;

  const location = raw.location || "—";

  return {
    id: apiId || `avl-${Math.random().toString(36).slice(2, 8)}`,
    apiId,
    status,
    price: raw.price || `₦ ${numericPrice.toLocaleString("en-NG")}`,
    title,
    itemName,
    weight: weightText,
    weightLocation: `${weightText}. ${location}.`,
    location,
    distance: raw.distance || raw.deliveryMode || "Nearby",
    dateLabel: raw.dateLabel || formatDateLabel(raw.collectionDate),
    description: raw.description || "",
    image:
      raw.imageUrl || raw.image || getFallbackImage(raw.material || itemName),
  };
};

const MonochromeBellIcon = () => (
  <svg
    width="18"
    height="18"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.9"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    <path d="M18 8a6 6 0 0 0-12 0c0 7-3 9-3 9h18s-3-2-3-9" />
    <path d="M13.73 21a2 2 0 0 1-3.46 0" />
  </svg>
);

const SearchIcon = () => (
  <svg
    width="18"
    height="18"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    <circle cx="11" cy="11" r="8" />
    <line x1="21" y1="21" x2="16.65" y2="16.65" />
  </svg>
);

const PinIcon = () => (
  <svg
    width="15"
    height="15"
    viewBox="0 0 24 24"
    fill="currentColor"
    aria-hidden="true"
  >
    <path d="M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7zm0 9.5a2.5 2.5 0 1 1 0-5 2.5 2.5 0 0 1 0 5z" />
  </svg>
);

const CalendarIcon = () => (
  <svg
    width="15"
    height="15"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    <rect x="3" y="4" width="18" height="18" rx="2" ry="2" />
    <line x1="16" y1="2" x2="16" y2="6" />
    <line x1="8" y1="2" x2="8" y2="6" />
    <line x1="3" y1="10" x2="21" y2="10" />
  </svg>
);

const ArrowLeftIcon = () => (
  <svg
    width="15"
    height="15"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2.2"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    <line x1="19" y1="12" x2="5" y2="12" />
    <polyline points="12 19 5 12 12 5" />
  </svg>
);

const AvailableListings = () => {
  const [listings, setListings] = useState(INITIAL_AVAILABLE_LISTINGS);
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");
  const [selectedListingId, setSelectedListingId] = useState(null);
  const [detailStep, setDetailStep] = useState("details"); // "details" | "verify"
  const [accepting, setAccepting] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [feedbackMsg, setFeedbackMsg] = useState("");

  const fetchAvailableListings = useCallback(async () => {
    setErrorMsg("");
    try {
      const data = await apiRequest("/listings");
      const rawList = Array.isArray(data.listings)
        ? data.listings
        : Array.isArray(data.data)
          ? data.data
          : [];

      setListings(rawList.map(normalizeAvailableListing));
    } catch (err) {
      setErrorMsg(
        err?.message || "Showing sample listings while backend is unavailable.",
      );
      setListings(INITIAL_AVAILABLE_LISTINGS);
    }
  }, []);

  useEffect(() => {
    fetchAvailableListings();
  }, [fetchAvailableListings]);

  const selectedListing = useMemo(
    () => listings.find((item) => item.id === selectedListingId) || null,
    [listings, selectedListingId],
  );

  const filteredListings = useMemo(() => {
    return listings.filter((item) => {
      const matchesStatus =
        statusFilter === "All" ||
        item.status.toLowerCase() === statusFilter.toLowerCase();

      const q = searchQuery.trim().toLowerCase();
      const matchesQuery =
        !q ||
        item.title.toLowerCase().includes(q) ||
        item.location.toLowerCase().includes(q) ||
        item.description.toLowerCase().includes(q);

      return matchesStatus && matchesQuery;
    });
  }, [listings, searchQuery, statusFilter]);

  const handleOpenDetails = (id) => {
    setSelectedListingId(id);
    setDetailStep("details");
    setErrorMsg("");
  };

  const handleBack = () => {
    if (detailStep === "verify") {
      setDetailStep("details");
      return;
    }
    setSelectedListingId(null);
    setErrorMsg("");
  };

  const handleVerifyAccept = async (item) => {
    if (!item) return;
    setAccepting(true);
    setErrorMsg("");
    setFeedbackMsg("");

    try {
      await apiRequest("/collections", {
        method: "POST",
        body: JSON.stringify({
          listingId: item.apiId,
        }),
      });

      setListings((prev) =>
        prev.map((entry) =>
          entry.id === item.id ? { ...entry, status: "Pending" } : entry,
        ),
      );
      setFeedbackMsg(`Collection accepted for ${item.title}.`);
      setDetailStep("details");
      setSelectedListingId(null);
      await fetchAvailableListings();
    } catch (err) {
      setErrorMsg(err?.message || "Could not accept collection.");
    } finally {
      setAccepting(false);
    }
  };

  const handleVerifyDecline = () => {
    setDetailStep("details");
  };

  // DETAIL & QUANTITY VERIFICATION VIEW

  if (selectedListing) {
    const isPending = selectedListing.status === "Pending";

    return (
      <div className="supplier-content available-listings-page">
        <div className="available-header">
          <div>
            <div
              className="supplier-mobile-brand"
              style={{ marginBottom: "10px" }}
            >
              <img
                src={logoIcon}
                alt="EcoLoop Logo"
                className="brand-logo__img"
              />
              <span className="supplier-brand__name">EcoLoop</span>
            </div>

            <h1 className="available-header__title">Listing Details</h1>
            <p className="available-header__subtitle">
              View and collect waste listings near you.
            </p>
          </div>

          <div className="supplier-header__actions">
            <ThemeToggle />

            <button
              type="button"
              className="supplier-icon-btn available-bell-btn"
              aria-label="Notifications"
            >
              <MonochromeBellIcon />
            </button>
          </div>
        </div>

        <section
          className="listing-detail-panel"
          aria-label="Waste listing details"
        >
          <div className="listing-detail-panel__top">
            <button
              type="button"
              className="listing-detail-back"
              onClick={handleBack}
              disabled={accepting}
            >
              <ArrowLeftIcon />
              <span>Back</span>
            </button>

            <span
              className={`available-badge ${
                isPending
                  ? "available-badge--pending"
                  : "available-badge--available"
              }`}
            >
              {selectedListing.status}
            </span>
          </div>

          {errorMsg && (
            <p className="auth-error" role="alert">
              {errorMsg}
            </p>
          )}

          <div className="listing-detail-body">
            <div className="listing-detail-image-wrap">
              <img
                src={selectedListing.image}
                alt={selectedListing.itemName}
                className="listing-detail-image"
              />
            </div>

            {detailStep === "verify" ? (
              <div className="listing-detail-right">
                <div className="qty-verify-card">
                  <h2 className="qty-verify-card__title">
                    Verify Collected Quantity
                  </h2>
                  <p className="qty-verify-card__subtitle">
                    Is this figure the actual quantity?
                  </p>

                  <div className="qty-verify-box">
                    <span className="qty-verify-box__value">
                      {selectedListing.weight}
                    </span>
                  </div>
                </div>

                <div className="qty-verify-actions">
                  <button
                    type="button"
                    className="btn btn--green-pill qty-verify-btn"
                    disabled={accepting}
                    onClick={() => handleVerifyAccept(selectedListing)}
                  >
                    {accepting ? "Accepting..." : "Accept"}
                  </button>

                  <button
                    type="button"
                    className="qty-verify-btn qty-verify-btn--decline"
                    disabled={accepting}
                    onClick={handleVerifyDecline}
                  >
                    Decline
                  </button>
                </div>
              </div>
            ) : (
              <div className="listing-detail-right">
                <div className="listing-detail-info-card">
                  <p className="listing-detail-price">
                    {selectedListing.price}
                  </p>
                  <h2 className="listing-detail-name">
                    {selectedListing.itemName}
                  </h2>
                  <p className="listing-detail-sub">
                    {selectedListing.weightLocation}
                  </p>

                  <div className="listing-detail-meta">
                    <span className="listing-detail-meta__item">
                      <PinIcon />
                      <span>{selectedListing.distance}</span>
                    </span>

                    <span className="listing-detail-meta__item">
                      <CalendarIcon />
                      <span>{selectedListing.dateLabel}</span>
                    </span>
                  </div>

                  <div className="listing-detail-desc">
                    <h3>Description:</h3>
                    <p>{selectedListing.description}</p>
                  </div>
                </div>

                <button
                  type="button"
                  className="btn btn--green-pill listing-detail-accept-btn"
                  disabled={isPending || accepting}
                  onClick={() => setDetailStep("verify")}
                >
                  <span>
                    {isPending ? "Collection Accepted" : "Accept Collection"}
                  </span>
                  <img
                    src={arrowRightIcon}
                    alt=""
                    aria-hidden="true"
                    className="btn__arrow-icon"
                  />
                </button>
              </div>
            )}
          </div>
        </section>
      </div>
    );
  }

  // LIST VIEW (Available Listings)

  return (
    <div className="supplier-content available-listings-page">
      <div className="available-header">
        <div>
          <div
            className="supplier-mobile-brand"
            style={{ marginBottom: "10px" }}
          >
            <img
              src={logoIcon}
              alt="EcoLoop Logo"
              className="brand-logo__img"
            />
            <span className="supplier-brand__name">EcoLoop</span>
          </div>

          <h1 className="available-header__title">Available Listings</h1>
          <p className="available-header__subtitle">
            View and collect waste listings near you.
          </p>
        </div>

        <div className="supplier-header__actions">
          <ThemeToggle />

          <button
            type="button"
            className="supplier-icon-btn available-bell-btn"
            aria-label="Notifications"
          >
            <MonochromeBellIcon />
            <span className="available-bell-dot" aria-hidden="true" />
          </button>
        </div>
      </div>

      {errorMsg && (
        <p className="auth-error" role="alert">
          {errorMsg}
        </p>
      )}

      {feedbackMsg && (
        <p className="listing-feedback" role="status">
          {feedbackMsg}
        </p>
      )}

      {/* Search & Filter Controls */}
      <div className="available-toolbar">
        <label className="available-search">
          <span className="available-search__icon">
            <SearchIcon />
          </span>
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search Waste"
            aria-label="Search Waste"
            className="available-search__input"
          />
        </label>

        <div className="available-filter-wrap">
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            aria-label="Filter listings"
            className="available-filter-select"
          >
            <option value="All">Filter</option>
            <option value="Available">Available</option>
            <option value="Pending">Pending</option>
          </select>
        </div>
      </div>

      {/* Listings Stack */}
      <section className="available-list" aria-label="Waste listings">
        {filteredListings.length === 0 ? (
          <div className="available-empty">
            <p>No waste listings match your search or filter.</p>
          </div>
        ) : (
          filteredListings.map((item) => {
            const isPending = item.status === "Pending";

            return (
              <article key={item.id} className="available-card">
                <div className="available-card__left">
                  <div
                    className={`available-card__thumb-wrap ${
                      isPending
                        ? "available-card__thumb-wrap--pending"
                        : "available-card__thumb-wrap--available"
                    }`}
                  >
                    <img
                      src={item.image}
                      alt={item.title}
                      className="available-card__thumb"
                    />
                  </div>

                  <div className="available-card__info">
                    <span
                      className={`available-badge ${
                        isPending
                          ? "available-badge--pending"
                          : "available-badge--available"
                      }`}
                    >
                      {item.status}
                    </span>

                    <p className="available-card__price">{item.price}</p>
                    <h2 className="available-card__title">{item.title}</h2>
                    <p className="available-card__location">{item.location}</p>

                    <div className="available-card__distance">
                      <PinIcon />
                      <span>{item.distance}</span>
                    </div>
                  </div>
                </div>

                <div className="available-card__right">
                  <button
                    type="button"
                    className="btn btn--green-pill available-card__btn"
                    onClick={() => handleOpenDetails(item.id)}
                  >
                    <span>View Details</span>
                    <img
                      src={arrowRightIcon}
                      alt=""
                      aria-hidden="true"
                      className="btn__arrow-icon"
                    />
                  </button>
                </div>
              </article>
            );
          })
        )}
      </section>
    </div>
  );
};

export default AvailableListings;
