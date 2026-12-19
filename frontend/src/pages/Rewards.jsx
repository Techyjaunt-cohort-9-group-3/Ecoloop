import React, { useCallback, useEffect, useState } from "react";
import { apiRequest } from "../services/api";
import rewardsTrophy from "../assets/rewards-trophy.png";
import rewardsVoucher from "../assets/rewards-voucher.png";
import rewardsBag from "../assets/rewards-bag.png";
import "../styles/supplier.css";
import ThemeToggle from "../components/ThemeToggle";

const FALLBACK_CATALOG = [
  {
    id: "reward-10",
    title: "₦3,500 Cash / Voucher",
    pointsCost: 10,
    image: rewardsVoucher,
  },
  {
    id: "reward-20",
    title: "₦7,000 Cash / Voucher",
    pointsCost: 20,
    image: rewardsVoucher,
  },
  {
    id: "reward-50",
    title: "Sorting Bin Kit",
    pointsCost: 50,
    image: rewardsBag,
  },
];

const FALLBACK_ACTIVITY = [
  {
    id: "act-1",
    pointsLabel: "100 points",
    title: "Collection Verified",
    dateLabel: "Nov 27, 2026",
  },
];

const BackArrowIcon = () => (
  <svg
    width="16"
    height="16"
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

const formatActivityDate = (rawDate) => {
  if (!rawDate) return "Recent";
  const parsed = new Date(rawDate);
  if (Number.isNaN(parsed.getTime())) return String(rawDate);
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "2-digit",
    year: "numeric",
  }).format(parsed);
};

const normalizeCatalogItem = (item, index) => {
  const title = item.title || item.name || item.label || `Reward #${index + 1}`;
  const lower = String(title).toLowerCase();
  const isBagOrKit =
    lower.includes("bag") || lower.includes("kit") || lower.includes("bin");

  return {
    id: item.id || item._id || item.rewardId || `reward-${index}`,
    title,
    pointsCost: Number(item.pointsCost ?? item.points ?? 10) || 10,
    image:
      item.imageUrl || item.image || (isBagOrKit ? rewardsBag : rewardsVoucher),
  };
};

const normalizeTransaction = (tx, index) => {
  const ptsValue = tx.points ?? tx.pointsDelta ?? tx.amount ?? 0;
  const formattedPts =
    typeof ptsValue === "string"
      ? ptsValue
      : `${ptsValue > 0 ? "+" : ""}${ptsValue} points`;

  return {
    id: tx.id || tx._id || `tx-${index}`,
    pointsLabel: formattedPts,
    title: tx.description || tx.title || tx.type || "Reward Update",
    dateLabel: formatActivityDate(tx.createdAt || tx.date),
  };
};

const Rewards = ({ points = 850, onBack }) => {
  const [pointsBalance, setPointsBalance] = useState(points);
  const [minRedeemPoints, setMinRedeemPoints] = useState(10);
  const [eligibleForWithdrawal, setEligibleForWithdrawal] = useState(
    Number(points) >= 10,
  );
  const [catalog, setCatalog] = useState(FALLBACK_CATALOG);
  const [transactions, setTransactions] = useState(FALLBACK_ACTIVITY);
  const [redeemingId, setRedeemingId] = useState(null);
  const [errorMsg, setErrorMsg] = useState("");
  const [feedbackMsg, setFeedbackMsg] = useState("");

  useEffect(() => {
    setPointsBalance(points);
    setEligibleForWithdrawal(Number(points) >= minRedeemPoints);
  }, [points, minRedeemPoints]);

  const loadRewards = useCallback(async () => {
    setErrorMsg("");
    try {
      const data = await apiRequest("/rewards");
      const payload =
        data?.data && !Array.isArray(data.data) ? data.data : data;

      if (typeof payload?.pointsBalance === "number") {
        setPointsBalance(payload.pointsBalance);
      }

      if (
        typeof payload?.minRedeemPoints === "number" &&
        payload.minRedeemPoints > 0
      ) {
        setMinRedeemPoints(payload.minRedeemPoints);
      }

      if (typeof payload?.eligibleForWithdrawal === "boolean") {
        setEligibleForWithdrawal(payload.eligibleForWithdrawal);
      }

      if (Array.isArray(payload?.catalog) && payload.catalog.length > 0) {
        setCatalog(payload.catalog.map(normalizeCatalogItem));
      }

      const txList = Array.isArray(payload?.transactions)
        ? payload.transactions
        : Array.isArray(payload?.history)
          ? payload.history
          : null;

      if (txList && txList.length > 0) {
        setTransactions(txList.map(normalizeTransaction));
      }
    } catch (err) {
      setErrorMsg(
        err?.message || "Showing sample rewards while backend is unavailable.",
      );
    }
  }, []);

  useEffect(() => {
    loadRewards();
  }, [loadRewards]);

  const handleRedeem = async (reward) => {
    setErrorMsg("");
    setFeedbackMsg("");

    const pointsToRedeem = reward ? reward.pointsCost : minRedeemPoints;
    if (pointsBalance < pointsToRedeem) {
      setErrorMsg(
        `You need at least ${pointsToRedeem} pts to redeem this reward.`,
      );
      return;
    }

    const actionKey = reward ? reward.id : "main";
    setRedeemingId(actionKey);

    try {
      const bodyPayload = reward
        ? { rewardId: reward.id, points: reward.pointsCost }
        : { points: minRedeemPoints };

      await apiRequest("/rewards/redeem", {
        method: "POST",
        body: JSON.stringify(bodyPayload),
      });

      setFeedbackMsg(
        reward
          ? `Redeemed ${reward.title} (${reward.pointsCost} pts).`
          : `Redeemed ${minRedeemPoints} points.`,
      );
      await loadRewards();
    } catch (err) {
      setErrorMsg(err?.message || "Could not redeem points.");
    } finally {
      setRedeemingId(null);
    }
  };

  const canRedeemGeneral =
    eligibleForWithdrawal && pointsBalance >= minRedeemPoints;

  return (
    <div className="rewards-page">
      <div className="supplier-topbar">
        <div className="supplier-topbar__left">
          <h2>Your Rewards</h2>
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
      
      <button
        className="rewards-back-btn"
        type="button"
        onClick={onBack}
        disabled={Boolean(redeemingId)}
      >
        <BackArrowIcon />
        <span>Back</span>
      </button>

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

      <div className="rewards-content">
        <section className="rewards-points-card">
          <h2>{pointsBalance}</h2>
          <h3>Total Points</h3>

          <img src={rewardsTrophy} alt="Trophy" className="rewards-trophy" />

          <button
            type="button"
            className="rewards-redeem-main"
            disabled={!canRedeemGeneral || Boolean(redeemingId)}
            onClick={() => handleRedeem(null)}
          >
            {redeemingId === "main"
              ? "Redeeming..."
              : canRedeemGeneral
                ? "Redeem Points"
                : `Min ${minRedeemPoints} pts`}
          </button>
        </section>

        <div className="rewards-right-column">
          <section className="rewards-available">
            <h2>Available Rewards</h2>

            {catalog.map((reward) => {
              const isRowRedeeming = redeemingId === reward.id;
              const hasEnoughPoints = pointsBalance >= reward.pointsCost;

              return (
                <div key={reward.id} className="rewards-item">
                  <img src={reward.image} alt={reward.title} />
                  <div className="rewards-item__details">
                    <h3>{reward.title}</h3>
                    <p>{reward.pointsCost} pts</p>
                  </div>
                  <button
                    type="button"
                    className="rewards-redeem-btn"
                    disabled={!hasEnoughPoints || Boolean(redeemingId)}
                    onClick={() => handleRedeem(reward)}
                  >
                    {isRowRedeeming ? "Redeeming..." : "Redeem"}
                  </button>
                </div>
              );
            })}
          </section>

          <section className="rewards-activity">
            <h2>Recent Activity</h2>
            {transactions.map((tx) => (
              <div key={tx.id}>
                <h3>{tx.pointsLabel}</h3>
                <p>{tx.title}</p>
                <span>{tx.dateLabel}</span>
              </div>
            ))}
          </section>
        </div>
      </div>
    </div>
  );
};

export default Rewards;
