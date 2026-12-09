import React, { useState } from "react";
import ThemeToggle from "../components/ThemeToggle";
import {
  logoIcon,
  addIcon,
  locationIcon,
  calendarIcon,
  arrowRightIcon,
} from "../assets/icons";

const MATERIALS = [
  { value: "pet", label: "PET Plastic Bottles (15 pts/kg)" },
  { value: "cans", label: "Aluminium Cans (120 pts/kg)" },
  { value: "light-alu", label: "Light Aluminium (200 pts/kg)" },
];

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

const CreateWasteListing = ({ onBackToDashboard }) => {
  const [material, setMaterial] = useState("");
  const [quantity, setQuantity] = useState("");
  const [description, setDescription] = useState("");
  const [location, setLocation] = useState("");
  const [collectionDate, setCollectionDate] = useState("");
  const [imagePreview, setImagePreview] = useState(null);
  const [submittedMessage, setSubmittedMessage] = useState("");

  const numericQty = parseFloat(quantity);
  const isPickupEligible = !Number.isNaN(numericQty) && numericQty >= 20;

  const handleImageChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setImagePreview(URL.createObjectURL(file));
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    setSubmittedMessage(
      `Listing created (${material || "Recyclable"} • ${quantity || 0} kg/units).`,
    );
  };

  return (
    <div className="supplier-content">
      <div className="supplier-topbar">
        <div className="supplier-topbar__left">
          <div className="supplier-mobile-brand">
            <img
              src={logoIcon}
              alt="EcoLoop Logo"
              className="brand-logo__img"
            />
            <span className="supplier-brand__name">EcoLoop</span>
          </div>
        </div>

        <div className="supplier-header__actions">
          <ThemeToggle />

          <button
            type="button"
            className="supplier-icon-btn"
            aria-label="Notifications"
          >
            <MonochromeBellIcon />
          </button>
        </div>
      </div>

      <header className="supplier-welcome">
        <h1 className="create-listing-header__title">Create Waste Listing</h1>
        <p className="supplier-header__subtitle">
          Provide details about your recyclable waste.
        </p>
      </header>

      <form className="listing-form-card" onSubmit={handleSubmit}>
        <div className="listing-form-grid">
          {/* Left Column */}
          <div className="listing-form-col">
            <div className="auth-field">
              <label htmlFor="material-type" className="auth-label">
                Material Type
              </label>
              <select
                id="material-type"
                className="listing-select"
                value={material}
                onChange={(e) => setMaterial(e.target.value)}
                required
              >
                <option value="">Select Material</option>
                {MATERIALS.map((item) => (
                  <option key={item.value} value={item.value}>
                    {item.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="auth-field">
              <label htmlFor="waste-quantity" className="auth-label">
                Quantity
              </label>
              <input
                id="waste-quantity"
                type="number"
                min="0.1"
                step="any"
                className="listing-input"
                placeholder="Enter Quantity[Kg or Units]"
                value={quantity}
                onChange={(e) => setQuantity(e.target.value)}
                required
              />
              {!Number.isNaN(numericQty) && numericQty > 0 && (
                <span className="listing-helper-text">
                  {isPickupEligible
                    ? "20 kg+ unlocked: Doorstep pickup & bulk bonus eligible."
                    : "Under 20 kg: Drop-off mode (20 kg+ unlocks pickup)."}
                </span>
              )}
            </div>

            <div className="auth-field">
              <label htmlFor="waste-description" className="auth-label">
                Description
              </label>
              <textarea
                id="waste-description"
                className="listing-textarea"
                placeholder="Add description"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
              />
            </div>
          </div>

          {/* Right Column: Upload Image */}
          <div className="listing-form-col">
            <span className="auth-label">Upload Image</span>
            <label htmlFor="waste-image-input" className="upload-dropzone">
              {imagePreview ? (
                <img
                  src={imagePreview}
                  alt="Selected recyclable waste preview"
                  className="upload-dropzone__preview"
                />
              ) : (
                <>
                  <span className="upload-dropzone__plus-box">
                    <img
                      src={addIcon}
                      alt=""
                      aria-hidden="true"
                      className="upload-dropzone__plus-icon"
                    />
                  </span>
                  <span className="upload-dropzone__text">Choose an image</span>
                </>
              )}
              <input
                id="waste-image-input"
                type="file"
                accept="image/*"
                onChange={handleImageChange}
                className="sr-only"
              />
            </label>
          </div>
        </div>

        {/* Bottom Row: Location & Collection Date */}
        <div className="listing-bottom-grid">
          <div className="auth-field">
            <label htmlFor="collection-location" className="auth-label">
              Collection Location
            </label>
            <div className="listing-input-icon-wrap">
              <img
                src={locationIcon}
                alt=""
                aria-hidden="true"
                className="listing-input-icon"
              />
              <input
                id="collection-location"
                type="text"
                className="listing-input listing-input--with-left-icon"
                placeholder="Enter Location"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                required
              />
            </div>
          </div>

          <div className="auth-field">
            <label htmlFor="collection-date" className="auth-label">
              Preferred Collection Date
            </label>
            <div className="listing-input-icon-wrap listing-input-icon-wrap--date">
              <img
                src={calendarIcon}
                alt=""
                aria-hidden="true"
                className="listing-input-icon"
              />
              <input
                id="collection-date"
                type="date"
                className="listing-input listing-input--date"
                value={collectionDate}
                onChange={(e) => setCollectionDate(e.target.value)}
                required
              />
              <img
                src={arrowRightIcon}
                alt=""
                aria-hidden="true"
                className="listing-date-arrow"
              />
            </div>
          </div>
        </div>

        <hr className="listing-divider" />

        {submittedMessage && (
          <p className="listing-feedback" role="status">
            {submittedMessage}
          </p>
        )}

        <div className="listing-actions">
          {onBackToDashboard && (
            <button
              type="button"
              className="btn btn--dark-pill"
              onClick={onBackToDashboard}
            >
              Back to Dashboard
            </button>
          )}
          <button type="submit" className="listing-submit-btn">
            <span>Submit Listing</span>
            <img
              src={arrowRightIcon}
              alt=""
              aria-hidden="true"
              className="listing-submit-arrow"
            />
          </button>
        </div>
      </form>
    </div>
  );
};

export default CreateWasteListing;
