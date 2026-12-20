import React, { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import EcoLoopDiagram from "../components/EcoLoopDiagram";
import Footer from "../components/Footer";
import ThemeToggle from "../components/ThemeToggle";
import { EmptyState, LoadError, LoadingState } from "../components/AsyncState";
import { apiRequest } from "../services/api";
import {
  logoIcon,
  arrowRightIcon,
  leafIcon,
  checkIcon,
  starIcon,
} from "../assets/icons";
import "../styles/auth-landing.css";

// Marketing copy per material code; names and rates come from GET /materials.
const MATERIAL_COPY = {
  pet: {
    description:
      "Clean water and beverage bottles sorted for regional recycling.",
    icon: leafIcon,
  },
  cans: {
    description:
      "Crushed or whole drink cans processed for closed-loop recovery.",
    icon: starIcon,
  },
  "light-alu": {
    description:
      "Clean household aluminium scraps weighed and verified on pickup.",
    icon: checkIcon,
  },
  cardboard: {
    description:
      "Flattened, dry cartons and corrugated boxes bundled for fibre recovery.",
    icon: leafIcon,
  },
};

const PROCESS_STEPS = [
  {
    step: "01",
    title: "List Your Recyclables",
    description:
      "Choose material type, enter weight, add photos, and pick a convenient time.",
    icon: leafIcon,
  },
  {
    step: "02",
    title: "Verify & Collect",
    description:
      "Local collectors or drop-off hubs confirm weight and complete handoff.",
    icon: checkIcon,
  },
  {
    step: "03",
    title: "Earn & Track Impact",
    description:
      "Receive points and rewards while tracking every kilogram diverted.",
    icon: starIcon,
  },
];

const LandingPage = () => {
  const [menuOpen, setMenuOpen] = useState(false);
  const [materials, setMaterials] = useState([]);
  const [materialsLoading, setMaterialsLoading] = useState(true);
  const [materialsError, setMaterialsError] = useState("");

  const loadMaterials = useCallback(async () => {
    try {
      const data = await apiRequest("/materials");
      setMaterials(Array.isArray(data.materials) ? data.materials : []);
      setMaterialsError("");
    } catch (err) {
      setMaterialsError(err?.message || "Could not load accepted materials.");
    } finally {
      setMaterialsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadMaterials();
  }, [loadMaterials]);

  const retryMaterials = () => {
    setMaterialsLoading(true);
    setMaterialsError("");
    loadMaterials();
  };

  useEffect(() => {
    const handleResize = () => {
      if (window.innerWidth > 820) {
        setMenuOpen(false);
      }
    };

    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, []);

  return (
    <div className="landing-page" id="home">
      <header className="landing-nav">
        <div className="container landing-nav__inner">
          <Link
            to="/"
            className="brand-logo"
            onClick={() => setMenuOpen(false)}
          >
            <img
              src={logoIcon}
              alt="EcoLoop Logo"
              className="brand-logo__img"
            />
            <span className="brand-logo__text">EcoLoop</span>
          </Link>

          <button
            type="button"
            className="landing-nav__burger"
            aria-label="Toggle navigation menu"
            aria-expanded={menuOpen}
            onClick={() => setMenuOpen((prev) => !prev)}
          >
            <span />
            <span />
            <span />
          </button>

          <nav
            className={`landing-nav__links ${
              menuOpen ? "landing-nav__links--open" : ""
            }`}
            aria-label="Primary navigation"
          >
            <a
              href="#home"
              className="nav-link nav-link--active"
              onClick={() => setMenuOpen(false)}
            >
              Home
            </a>
            <a
              href="#about"
              className="nav-link"
              onClick={() => setMenuOpen(false)}
            >
              About
            </a>
            <a
              href="#how-it-works"
              className="nav-link"
              onClick={() => setMenuOpen(false)}
            >
              How it works
            </a>
            <a
              href="#benefits"
              className="nav-link"
              onClick={() => setMenuOpen(false)}
            >
              Benefits
            </a>

            <div className="landing-nav__actions">
              <ThemeToggle />
              <Link
                to="/auth?mode=login"
                className="btn btn--dark-pill nav-login-pill"
                onClick={() => setMenuOpen(false)}
              >
                Login
              </Link>
              <Link
                to="/auth?mode=signup"
                className="btn btn--green-pill nav-signup-pill"
                onClick={() => setMenuOpen(false)}
              >
                <span>Get Started</span>
                <img
                  src={arrowRightIcon}
                  alt=""
                  aria-hidden="true"
                  className="btn__arrow-icon"
                />
              </Link>
            </div>
          </nav>
        </div>
      </header>

      <section className="hero-section">
        <div className="container hero-grid">
          <div className="hero-copy">
            <div className="eyebrow-pill">
              <span className="eyebrow-pill__dot" />
              <span>THE RECYCLING LOOP</span>
            </div>

            <h1 className="hero-title">
              Recycle Today,
              <br />
              Greener Tomorrow
            </h1>

            <p className="hero-subtitle">
              Connect with individuals and businesses for recyclable waste. Find
              collectors, listings and earn rewards.
            </p>

            <div className="hero-cta-row">
              <Link
                to="/auth?mode=signup"
                className="btn btn--green-pill btn--lg hero-btn-primary"
              >
                <span>Get Started</span>
                <img
                  src={arrowRightIcon}
                  alt=""
                  aria-hidden="true"
                  className="btn__arrow-icon"
                />
              </Link>

              <a
                href="#how-it-works"
                className="btn btn--dark-pill btn--lg hero-btn-secondary"
              >
                <span>Learn More</span>
              </a>
            </div>
          </div>

          <div className="hero-visual">
            <EcoLoopDiagram />
          </div>
        </div>
      </section>

      <section
        id="about"
        className="materials-section"
        aria-label="Accepted materials"
      >
        <div className="container">
          <div className="section-heading">
            <span className="section-heading__kicker">ACCEPTED STREAMS</span>
            <h2 className="section-heading__title">
              Materials that keep moving
            </h2>
          </div>

          {materialsLoading ? (
            <LoadingState label="Loading accepted materials…" />
          ) : materialsError ? (
            <LoadError message={materialsError} onRetry={retryMaterials} />
          ) : materials.length === 0 ? (
            <EmptyState>No materials are being accepted right now.</EmptyState>
          ) : (
            <div className="materials-grid">
              {materials.map((item) => {
                const copy = MATERIAL_COPY[item.code] || {};
                return (
                  <article key={item.code} className="material-card">
                    <div className="material-card__top">
                      <div className="material-card__icon-wrap">
                        <img
                          src={copy.icon || leafIcon}
                          alt=""
                          aria-hidden="true"
                          className="material-card__icon"
                        />
                      </div>
                      <span className="material-card__rate">
                        {item.pointsPerKg} pts/kg
                      </span>
                    </div>
                    <h3 className="material-card__title">{item.label}</h3>
                    {copy.description && (
                      <p className="material-card__desc">{copy.description}</p>
                    )}
                  </article>
                );
              })}
            </div>
          )}
        </div>
      </section>

      <section
        id="how-it-works"
        className="process-section"
        aria-label="How EcoLoop works"
      >
        <div className="container">
          <div className="section-heading">
            <span className="section-heading__kicker">HOW IT WORKS</span>
            <h2 className="section-heading__title">Three simple steps</h2>
          </div>

          <div className="process-grid">
            {PROCESS_STEPS.map((item) => (
              <article key={item.step} className="process-card">
                <div className="process-card__head">
                  <span className="process-card__step">{item.step}</span>
                  <div className="process-card__icon-box">
                    <img
                      src={item.icon}
                      alt=""
                      aria-hidden="true"
                      className="process-card__icon"
                    />
                  </div>
                </div>
                <h3 className="process-card__title">{item.title}</h3>
                <p className="process-card__desc">{item.description}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <div id="benefits">
        <Footer />
      </div>
    </div>
  );
};

export default LandingPage;
