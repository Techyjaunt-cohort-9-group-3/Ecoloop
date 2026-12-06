import { useState } from "react";
import "./EcoLoopDiagram.css";

const STAGES = [
  {
    id: "collect",
    label: "COLLECT • SORT",
    colorClass: "arrow-dark",
    rotation: 0,
  },
  {
    id: "process",
    label: "PROCESS • RECYCLE",
    colorClass: "arrow-mid",
    rotation: 120,
  },
  {
    id: "reuse",
    label: "REUSE • DISTRIBUTE",
    colorClass: "arrow-light",
    rotation: 240,
  },
];

export default function EcoLoopDiagram() {
  const [activeStage, setActiveStage] = useState("ACTIVE CYCLE");

  return (
    <div className="diagram-card">
      <div className="graphic-stage">
        <svg
          viewBox="0 0 400 400"
          className="ecoloop-svg"
          aria-labelledby="diagram-title"
        >
          <title id="diagram-title">EcoLoop Circular Recycling Diagram</title>

          <defs>
            <g id="cycle-arrow">
              <path
                d="M 171 92 A 112 112 0 0 1 296 144"
                fill="none"
                strokeWidth="24"
                strokeLinecap="round"
              />
              <polygon
                points="309,131 301,173 263,153"
                strokeLinejoin="round"
                strokeWidth="6"
              />
            </g>
          </defs>

          {/* Concentric Guide Rings */}
          <circle cx="200" cy="200" r="165" className="ring ring-outer" />
          <circle cx="200" cy="200" r="145" className="ring ring-mid" />
          <circle cx="200" cy="200" r="78" className="ring ring-inner-outer" />
          <circle cx="200" cy="200" r="66" className="ring ring-inner-core" />

          {/* Orbital Dots */}
          <g className="orbit-dots-group">
            <g className="dot-node dot-1" transform="translate(200, 55)">
              <circle r="10" className="dot-halo" />
              <circle r="4.5" className="orbit-dot" />
            </g>
            <g className="dot-node dot-2" transform="translate(325.6, 272.5)">
              <circle r="10" className="dot-halo" />
              <circle r="4.5" className="orbit-dot" />
            </g>
            <g className="dot-node dot-3" transform="translate(74.4, 272.5)">
              <circle r="10" className="dot-halo" />
              <circle r="4.5" className="orbit-dot" />
            </g>
          </g>

          {/* Rotating Cycle Arrows */}
          <g className="arrows-orbit">
            {STAGES.map((stage) => (
              <g key={stage.id} transform={`rotate(${stage.rotation} 200 200)`}>
                <g
                  className={`arrow-wrapper ${stage.colorClass}`}
                  onMouseEnter={() => setActiveStage(stage.label)}
                  onMouseLeave={() => setActiveStage("ACTIVE CYCLE")}
                >
                  <use href="#cycle-arrow" className="arrow-shape" />
                </g>
              </g>
            ))}
          </g>

          {/* Center Core */}
          <g className="center-core">
            <text x="200" y="205" textAnchor="middle" className="center-label">
              EcoLoop
            </text>
            <text x="200" y="224" textAnchor="middle" className="stage-readout">
              {activeStage}
            </text>
          </g>
        </svg>
      </div>

      {/* Footer Metadata Bar */}
      <div className="diagram-footer">
        <div className="footer-left">
          <span className="status-dot" />
          <span>CIRCULAR RECYCLING</span>
        </div>
      </div>
    </div>
  );
}
