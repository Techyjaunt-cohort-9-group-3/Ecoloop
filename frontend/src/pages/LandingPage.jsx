import React from "react";
import { Link } from "react-router-dom";
import EcoLoopDiagram from "../components/EcoLoopDiagram";
import { logoIcon, arrowRightIcon } from "../assets/icons";
import "../styles/auth-landing.css";

const PROCESS_STEPS = [
  {
    number: "01",
    title: "List Waste",
    description: "Share your recyclable materials",
  },
  {
    number: "02",
    title: "Connect",
    description: "Find collectors or buyers",
  },
  {
    number: "03",
    title: "Track",
    description: "Monitor collections progress",
  },
  {
    number: "04",
    title: "Earn Reward",
    description: "Got points for recycling",
  },
];

const LandingPage = () => {
  return (
    <div className="landing-page">
      {/* Top Navigation */}
      <header className="landing-nav">
        <div className="container landing-nav__inner">
          <Link to="/" className="brand-logo">
            <img
              src={logoIcon}
              alt="EcoLoop Logo"
              className="brand-logo__img"
            />
            <span className="brand-logo__text">EcoLoop</span>
          </Link>

          <nav className="landing-nav__links" aria-label="Main navigation">
            <a href="#home" className="nav-link nav-link--active">
              Home
            </a>
            <a href="#about" className="nav-link">
              About
            </a>
            <a href="#how-it-works" className="nav-link">
              How it works
            </a>
            <a href="#benefits" className="nav-link">
              Benefits
            </a>
          </nav>

          <div className="landing-nav__actions">
            <Link to="/auth?mode=login" className="btn btn--dark-pill">
              Login
            </Link>
            <Link to="/auth?mode=signup" className="btn btn--green-pill">
              <span>Get Started</span>
              <img
                src={arrowRightIcon}
                alt=""
                aria-hidden="true"
                className="btn__arrow-icon"
              />
            </Link>
          </div>
        </div>
      </header>

      <main>
        {/* Hero Two-Column Section */}
        <section id="home" className="hero-section">
          <div className="container hero-section__grid">
            {/* Left Column */}
            <div className="hero-content">
              <div className="eyebrow-pill">
                <span className="eyebrow-pill__dot" />
                <span>THE RECYCLING LOOP</span>
              </div>

              <h1 className="hero-content__title">
                Recycle Today,
                <br />
                Greener Tomorrow
              </h1>

              <p className="hero-content__subtitle">
                Connect with individuals and businesses for recyclable waste.
                Find collectors, listings and earn rewards.
              </p>

              <div className="hero-content__cta">
                <Link
                  to="/auth?mode=signup"
                  className="btn btn--green-pill btn--lg"
                >
                  <span>Get Started</span>
                  <img
                    src={arrowRightIcon}
                    alt=""
                    aria-hidden="true"
                    className="btn__arrow-icon"
                  />
                </Link>
                <a href="#how-it-works" className="btn btn--dark-pill btn--lg">
                  Learn More
                </a>
              </div>
            </div>

            {/* Right Column: Existing EcoLoopDiagram Component */}
            <div className="hero-visual">
              <EcoLoopDiagram />
            </div>
          </div>
        </section>

        {/* How EcoLoop Works Section */}
        <section id="how-it-works" className="process-section">
          <div className="container">
            <div className="process-divider">
              <span className="process-divider__accent" />
            </div>

            <span className="process-section__kicker">THE PROCESS</span>
            <h2 className="process-section__title">How EcoLoop Works</h2>

            <div className="process-grid">
              {PROCESS_STEPS.map((step, index) => (
                <React.Fragment key={step.number}>
                  <article className="process-card">
                    <span className="process-card__badge">{step.number}</span>
                    <h3 className="process-card__title">{step.title}</h3>
                    <p className="process-card__desc">{step.description}</p>
                  </article>

                  {index < PROCESS_STEPS.length - 1 && (
                    <img
                      src={arrowRightIcon}
                      alt=""
                      aria-hidden="true"
                      className="process-connector-icon"
                    />
                  )}
                </React.Fragment>
              ))}
            </div>
          </div>
        </section>
      </main>
    </div>
  );
};

export default LandingPage;
