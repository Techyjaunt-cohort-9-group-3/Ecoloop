import React from "react";
import { Link } from "react-router-dom";
import { logoIcon, arrowRightIcon } from "../assets/icons";

const Footer = () => {
  return (
    <footer className="site-footer" aria-label="Site footer">
      <div className="container">
        <div className="site-footer__card">
          {/* Top CTA Strip */}
          <div className="site-footer__cta">
            <div>
              <div className="eyebrow-pill eyebrow-pill--dark site-footer__pill">
                <span className="eyebrow-pill__dot" />
                <span>CIRCULAR IMPACT</span>
              </div>
              <h2 className="site-footer__headline">
                Ready to close the recycling loop?
              </h2>
            </div>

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
          </div>

          <hr className="site-footer__divider" />

          <div className="site-footer__grid">
            <div className="site-footer__brand-col">
              <Link to="/" className="brand-logo brand-logo--light">
                <img
                  src={logoIcon}
                  alt="EcoLoop Logo"
                  className="brand-logo__img"
                />
                <span className="brand-logo__text">EcoLoop</span>
              </Link>
              <p className="site-footer__tagline">
                Connecting waste suppliers, collectors, and recyclers in one
                transparent circular marketplace.
              </p>
            </div>

            <div className="site-footer__col">
              <h3 className="site-footer__heading">Platform</h3>
              <ul className="site-footer__list">
                <li>
                  <a href="#how-it-works">How It Works</a>
                </li>
                <li>
                  <Link to="/auth?mode=signup">For Suppliers</Link>
                </li>
                <li>
                  <Link to="/auth?mode=signup">For Collectors</Link>
                </li>
                <li>
                  <Link to="/auth?mode=signup">For Recyclers</Link>
                </li>
              </ul>
            </div>

            <div className="site-footer__col">
              <h3 className="site-footer__heading">Materials</h3>
              <ul className="site-footer__list">
                <li>
                  <Link to="/auth?mode=signup">PET Plastic Bottles</Link>
                </li>
                <li>
                  <Link to="/auth?mode=signup">Aluminium Cans</Link>
                </li>
                <li>
                  <Link to="/auth?mode=signup">Light Aluminium</Link>
                </li>
                <li>
                  <Link to="/auth?mode=signup">Bulk Pickup (20kg+)</Link>
                </li>
              </ul>
            </div>

            <div className="site-footer__col">
              <h3 className="site-footer__heading">Account</h3>
              <ul className="site-footer__list">
                <li>
                  <Link to="/auth?mode=login">Login</Link>
                </li>
                <li>
                  <Link to="/auth?mode=signup">Create Account</Link>
                </li>
                <li>
                  <a href="#privacy">Privacy Policy</a>
                </li>
                <li>
                  <a href="#terms">Terms of Service</a>
                </li>
              </ul>
            </div>
          </div>

          <hr className="site-footer__divider" />

          <div className="site-footer__bottom">
            <p className="site-footer__copy">
              &copy; {new Date().getFullYear()} EcoLoop. All rights reserved.
            </p>
            <span className="site-footer__status">
              <span className="eyebrow-pill__dot" />
              <span>Together for a cleaner planet</span>
            </span>
          </div>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
