import React, { useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import {
  supplierLeafIcon,
  collectorTruckIcon,
  recyclerIcon,
  arrowRightIcon,
} from "../assets/icons";
import "../styles/auth-landing.css";
import LoopWatermarkBg from "../components/LoopWatermarkBg";

const ROLE_OPTIONS = [
  {
    id: "supplier",
    title: "Supplier",
    description: "List your recycle waste and connect with collectors",
    icon: supplierLeafIcon,
    route: "/supplier/dashboard",
  },
  {
    id: "collector",
    title: "Collector",
    description: "Find and collect recyclable materials",
    icon: collectorTruckIcon,
    route: "/collector/dashboard",
  },
  {
    id: "recycler",
    title: "Recycler",
    description: "Access verified materials for processing",
    icon: recyclerIcon,
    route: "/recycler/dashboard",
  },
];

const RoleSelectPage = () => {
  const [selectedRole, setSelectedRole] = useState(null);
  const navigate = useNavigate();
  const location = useLocation();

  const handleContinue = (roleOption) => {
    setSelectedRole(roleOption.id);
    // Save chosen role locally until AuthContext / Backend API is connected
    localStorage.setItem("ecoloop_role", roleOption.id);

    navigate(roleOption.route, {
      state: {
        ...location.state,
        role: roleOption.id,
      },
    });
  };

  return (
    <div className="role-page">
      <LoopWatermarkBg />
      <div className="container role-page__inner">
        <h1 className="role-page__title">Choose Your Role</h1>

        <div className="role-grid">
          {ROLE_OPTIONS.map((role) => {
            const isSelected = selectedRole === role.id;

            return (
              <article
                key={role.id}
                className={`role-card ${isSelected ? "role-card--selected" : ""}`}
                onClick={() => setSelectedRole(role.id)}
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
                  onClick={(e) => {
                    e.stopPropagation();
                    handleContinue(role);
                  }}
                >
                  <span>Continue</span>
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
