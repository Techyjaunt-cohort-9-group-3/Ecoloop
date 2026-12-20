import React from "react";
import EcoLoopDiagram from "../../components/EcoLoopDiagram";
import WorkspaceTopbar from "../../components/WorkspaceTopbar";
import { BreakdownBars } from "../../components/WorkspaceUi";
import { LoadError, LoadingState, Skeleton } from "../../components/AsyncState";
import { useAuth } from "../../context/AuthContext";
import { useApi, useMaterialOptions } from "../../hooks/useApi";
import { formatKg, formatNumber } from "../../utils/format";
import {
  arrowRightIcon,
  checkIcon,
  leafIcon,
  listIcon,
  starIcon,
  wavingHandIcon,
} from "../../assets/icons";

/** Recycler home: GET /dashboard/recycler stats and verified kg per material. */
const RecyclerOverview = ({ onNavigate, onOpenSettings }) => {
  const { user } = useAuth();
  const { data, error, loading, reload } = useApi("/dashboard/recycler");
  const materials = useMaterialOptions();
  const stats = data?.stats || null;
  const displayName = user?.fullName?.trim() || "";

  const statValue = (value, format = formatNumber) =>
    stats ? format(value ?? 0) : "—";

  const cards = [
    {
      id: "batches",
      value: statValue(stats?.availableVerifiedBatchesCount),
      label: "Verified Batches",
      icon: leafIcon,
    },
    {
      id: "kg",
      value: statValue(stats?.totalVerifiedKg, formatKg),
      label: "Verified Supply",
      icon: checkIcon,
    },
    {
      id: "materials",
      value: statValue(Object.keys(stats?.byMaterial || {}).length),
      label: "Material Types",
      icon: listIcon,
    },
    {
      id: "interests",
      value: statValue(stats?.myInterestsCount),
      label: "My Open Interests",
      icon: starIcon,
    },
  ];

  const labelFor = (code) =>
    materials.find((material) => material.code === code)?.label || code;

  const materialRows = Object.entries(stats?.byMaterial || {})
    .map(([code, kg]) => ({ key: code, label: labelFor(code), value: kg }))
    .sort((a, b) => b.value - a.value);

  return (
    <div className="supplier-content">
      <WorkspaceTopbar label="RECYCLER WORKSPACE" onOpenSettings={onOpenSettings} />

      <header className="supplier-welcome">
        <h1 className="supplier-header__title">
          <span>{displayName ? `Welcome back, ${displayName}!` : "Welcome back!"}</span>
          <img
            src={wavingHandIcon}
            alt=""
            aria-hidden="true"
            className="supplier-header__wave"
          />
        </h1>
        <p className="supplier-header__subtitle">
          Source verified recyclable materials from the EcoLoop network
        </p>
      </header>

      <div className="process-divider">
        <span className="process-divider__accent" />
      </div>

      <section
        className="supplier-overview"
        aria-label="Overview metrics"
        aria-busy={loading}
      >
        <h2 className="supplier-section-title">Overview</h2>

        {error && <LoadError message={error} onRetry={reload} />}

        <div className="supplier-stats-grid">
          {cards.map((card) => (
            <article key={card.id} className="stat-card">
              <div className="stat-card__icon-box">
                <img
                  src={card.icon}
                  alt=""
                  aria-hidden="true"
                  className="stat-card__icon"
                />
              </div>
              <p className="stat-card__value">{loading ? <Skeleton /> : card.value}</p>
              <p className="stat-card__label">{card.label}</p>
            </article>
          ))}
        </div>
      </section>

      <section className="ws-section listing-form-card" aria-labelledby="recycler-supply">
        <div className="ws-section__head">
          <h2 id="recycler-supply" className="ws-section__title">
            Verified supply by material
          </h2>
        </div>
        {loading ? (
          <LoadingState label="Loading supply…" inline />
        ) : (
          !error && (
            <BreakdownBars
              rows={materialRows}
              formatValue={formatKg}
              emptyText="No verified batches are available right now."
            />
          )
        )}
      </section>

      <section className="supplier-cta-banner ws-section" aria-label="Verified batches callout">
        <div className="supplier-cta-banner__copy">
          <div className="eyebrow-pill eyebrow-pill--dark supplier-pill--compact">
            <span className="eyebrow-pill__dot" />
            <span>YOUR NEXT STEP</span>
          </div>

          <h2 className="supplier-cta-banner__title">Secure your next batch</h2>
          <p className="supplier-cta-banner__desc">
            Browse verified batches and tell suppliers you&apos;re interested.
          </p>

          <button
            type="button"
            className="btn btn--green-pill btn--lg"
            onClick={() => onNavigate("batches")}
          >
            <span>Browse batches</span>
            <img
              src={arrowRightIcon}
              alt=""
              aria-hidden="true"
              className="btn__arrow-icon"
            />
          </button>
        </div>

        <div className="supplier-cta-banner__diagram">
          <EcoLoopDiagram />
        </div>
      </section>
    </div>
  );
};

export default RecyclerOverview;
