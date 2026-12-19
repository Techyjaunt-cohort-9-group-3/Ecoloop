import React, { useEffect, useState } from "react";
import ThemeToggle from "../components/ThemeToggle";
import { apiRequest } from "../services/api";
import {
  logoIcon,
  addIcon,
  locationIcon,
  calendarIcon,
  arrowRightIcon,
} from "../assets/icons";

const DEFAULT_MATERIALS = [
  { value: "pet", label: "PET Plastic Bottles (10 pts/kg)" },
  { value: "cans", label: "Aluminium Cans (15 pts/kg)" },
  { value: "light-alu", label: "Light Aluminium (15 pts/kg)" },
  { value: "cardboard", label: "Cardboard (15 pts/kg)" },
];

const MAX_IMAGE_BYTES = 5 * 1024 * 1024;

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
  const [materials, setMaterials] = useState(DEFAULT_MATERIALS);
  const [pickupThresholdKg, setPickupThresholdKg] = useState(20);
  const [material, setMaterial] = useState("");
  const [quantity, setQuantity] = useState("");
  const [description, setDescription] = useState("");
  const [location, setLocation] = useState("");
  const [collectionDate, setCollectionDate] = useState("");
  const [imageFile, setImageFile] = useState(null);
  const [imagePreview, setImagePreview] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [submittedMessage, setSubmittedMessage] = useState("");

  useEffect(() => {
    let isMounted = true;

    const loadMaterials = async () => {
      try {
        const data = await apiRequest("/materials");
        if (!isMounted || !data) return;

        if (typeof data.pickupMinKg === "number" && data.pickupMinKg > 0) {
          setPickupThresholdKg(data.pickupMinKg);
        }

        const list = Array.isArray(data.materials)
          ? data.materials
          : Array.isArray(data.data)
            ? data.data
            : null;

        if (list && list.length > 0) {
          const mapped = list.map((item) => {
            const slug =
              item.slug || item.key || item.code || item.id || item.value;
            const name = item.label || item.name || item.title || slug;
            const rate = item.pointsPerKg ?? item.rate;
            return {
              value: slug,
              label:
                rate !== undefined && !String(name).includes("pts/kg")
                  ? `${name} (${rate} pts/kg)`
                  : name,
            };
          });
          setMaterials(mapped);
        }
      } catch {
        // Keep DEFAULT_MATERIALS if /materials isn't reachable yet
      }
    };

    loadMaterials();

    return () => {
      isMounted = false;
    };
  }, []);

  useEffect(() => {
    return () => {
      if (imagePreview) {
        URL.revokeObjectURL(imagePreview);
      }
    };
  }, [imagePreview]);

  const numericQty = parseFloat(quantity);
  const isPickupEligible =
    !Number.isNaN(numericQty) && numericQty >= pickupThresholdKg;

  const handleImageChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setErrorMsg("");

    if (file.size > MAX_IMAGE_BYTES) {
      setErrorMsg("Image must be 5 MB or smaller.");
      e.target.value = "";
      return;
    }

    if (imagePreview) {
      URL.revokeObjectURL(imagePreview);
    }

    setImageFile(file);
    setImagePreview(URL.createObjectURL(file));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg("");
    setSubmittedMessage("");
    setSubmitting(true);

    try {
      const formData = new FormData();
      formData.append("material", material);
      formData.append("quantity", String(quantity));
      formData.append("description", description.trim());
      formData.append("location", location.trim());
      formData.append("collectionDate", collectionDate);

      if (imageFile) {
        formData.append("image", imageFile);
      }

      const created = await apiRequest("/listings", {
        method: "POST",
        body: formData,
      });

      const code =
        created?.listing?.listingCode ||
        created?.data?.listingCode ||
        created?.listingCode;

      setSubmittedMessage(
        code
          ? `Listing ${code} created successfully.`
          : `Listing created (${material} • ${quantity} kg).`,
      );

      setMaterial("");
      setQuantity("");
      setDescription("");
      setLocation("");
      setCollectionDate("");
      setImageFile(null);
      if (imagePreview) {
        URL.revokeObjectURL(imagePreview);
        setImagePreview(null);
      }
    } catch (err) {
      setErrorMsg(
        err?.message || "Failed to create listing. Please try again.",
      );
    } finally {
      setSubmitting(false);
    }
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
                disabled={submitting}
                required
              >
                <option value="">Select Material</option>
                {materials.map((item) => (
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
                disabled={submitting}
                required
              />
              {!Number.isNaN(numericQty) && numericQty > 0 && (
                <span className="listing-helper-text">
                  {isPickupEligible
                    ? `${pickupThresholdKg} kg+ unlocked: Doorstep pickup & bulk bonus eligible.`
                    : `Under ${pickupThresholdKg} kg: Drop-off mode (${pickupThresholdKg} kg+ unlocks pickup).`}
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
                disabled={submitting}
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
                disabled={submitting}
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
                disabled={submitting}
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
                disabled={submitting}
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

        {errorMsg && (
          <p className="auth-error" role="alert">
            {errorMsg}
          </p>
        )}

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
              disabled={submitting}
            >
              Back to Dashboard
            </button>
          )}
          <button
            type="submit"
            className="listing-submit-btn"
            disabled={submitting}
          >
            <span>{submitting ? "Submitting..." : "Submit Listing"}</span>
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
