
import React from "react";
import rewardsTrophy from "../assets/rewards-trophy.png";
import rewardsVoucher from "../assets/rewards-voucher.png";
import rewardsBag from "../assets/rewards-bag.png";
import "../styles/supplier.css";

const Rewards = ({ points = 850, onBack }) => {
  return (
    <div className="rewards-page">
      <button
        className="rewards-back-btn"
        type="button"
        onClick={onBack}
      >
        <span>←</span> Back
      </button>

      <div className="rewards-content">
        <section className="rewards-points-card">
          <h2>{points}</h2>
          <h3>Total Points</h3>

          <img
            src={rewardsTrophy}
            alt="Trophy"
            className="rewards-trophy"
          />

          <button type="button" className="rewards-redeem-main">
            Redeem Points
          </button>
        </section>

        <div className="rewards-right-column">
          <section className="rewards-available">
            <h2>Available Rewards</h2>

            <div className="rewards-item">
              <img src={rewardsVoucher} alt="Voucher" />
              <div className="rewards-item__details">
                <h3>N1,000 Voucher</h3>
                <p>800 pts</p>
              </div>
              <button type="button" className="rewards-redeem-btn">
                Redeem
              </button>
            </div>

            <div className="rewards-item">
              <img src={rewardsBag} alt="Eco-friendly bag" />
              <div className="rewards-item__details">
                <h3>Eco-Friendly Bag</h3>
                <p>500 pts</p>
              </div>
              <button type="button" className="rewards-redeem-btn">
                Redeem
              </button>
            </div>
          </section>

          <section className="rewards-activity">
            <h2>Recent Activity</h2>
            <h3>100 points</h3>
            <p>Collection Verified</p>
            <span>Nov 27, 2026</span>
          </section>
        </div>
      </div>
    </div>
  );
};

export default Rewards;
