import React, { useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import {
  supplierLeafIcon,
  collectorTruckIcon,
  recyclerIcon,
  arrowRightIcon,
} from "../assets/icons";
import "../styles/auth-landing.css";
import LoopWatermarkBg from "../components/LoopWatermarkBg";
import { getRoleDashboardPath } from "../utils/roleRoutes";

const ROLE_OPTIONS = [
  {
    id: "supplier",
    apiRole: "supplier",
    title: "Supplier",
    description: "List your recycle waste and connect with collectors",
    icon: supplierLeafIcon,
  },
  {
    id: "collector",
    apiRole: "collector",
    title: "Collector",
    description: "Find and collect recyclable materials",
    icon: collectorTruckIcon,
  },
  {
    id: "recycler",
    apiRole: "recycler",
    title: "Recycler",
    description: "Access verified materials for processing",
    icon: recyclerIcon,
  },
].map((option) => ({ ...option, route: getRoleDashboardPath(option.apiRole) }));

const RoleSelectPage = () => {
  const [selectedRole, setSelectedRole] = useState(null);
  const [submittingRoleId, setSubmittingRoleId] = useState(null);
  const [errorMsg, setErrorMsg] = useState("");
  const navigate = useNavigate();
  const location = useLocation();
  const { selectRole } = useAuth();

  const handleContinue = async (roleOption) => {
    setSelectedRole(roleOption.id);
    setSubmittingRoleId(roleOption.id);
    setErrorMsg("");

    try {
      await selectRole(roleOption.apiRole);
      localStorage.setItem("ecoloop_role", roleOption.apiRole);

      navigate(roleOption.route, {
        replace: true,
        state: {
          ...location.state,
          role: roleOption.apiRole,
        },
      });
    } catch (err) {
      setErrorMsg(
        err?.message || "Could not save your role. Please try again.",
      );
    } finally {
      setSubmittingRoleId(null);
    }
  };

  return (
    <div className="role-page">
      <LoopWatermarkBg />

      <div className="container role-page__inner">
        <h1 className="role-page__title">Choose Your Role</h1>

        {errorMsg && (
          <p className="auth-error" role="alert">
            {errorMsg}
          </p>
        )}

        <div className="role-grid">
          {ROLE_OPTIONS.map((role) => {
            const isSelected = selectedRole === role.id;
            const isSubmitting = submittingRoleId === role.id;

            return (
              <article
                key={role.id}
                className={`role-card ${isSelected ? "role-card--selected" : ""}`}
                onClick={() => {
                  if (!submittingRoleId) setSelectedRole(role.id);
                }}
              >
                <div className="role-card__icon-box">
                  <img
                    src={role.icon}
                    alt={`${role.title} icon`}
                    className="role-card__icon"
                  />
                </div>

                <h2 className="role-card__title">{role.title}</h2>
                <p className="role-card__desc">{role.description}</p>

                <button
                  type="button"
                  className="role-card__btn"
                  disabled={Boolean(submittingRoleId)}
                  onClick={(e) => {
                    e.stopPropagation();
                    handleContinue(role);
                  }}
                >
                  <span>{isSubmitting ? "Saving..." : "Continue"}</span>
                  <img
                    src={arrowRightIcon}
                    alt=""
                    aria-hidden="true"
                    className="role-card__arrow"
                  />
                </button>
              </article>
            );
          })}
        </div>
      </div>
    </div>
  );
};

export default RoleSelectPage;
