import React from "react";

const LoopArrowsSvg = () => (
  <svg
    viewBox="0 0 220 220"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    aria-hidden="true"
  >
    {/* Top-right curved arrow */}
    <path
      d="M114 34 A76 76 0 0 1 182 88"
      stroke="currentColor"
      strokeWidth="12"
      strokeLinecap="round"
    />
    <path
      d="M189 72 L185 95 L163 87"
      stroke="currentColor"
      strokeWidth="12"
      strokeLinecap="round"
      strokeLinejoin="round"
    />

    {/* Bottom curved arrow */}
    <path
      d="M174 142 A76 76 0 0 1 78 180"
      stroke="currentColor"
      strokeWidth="12"
      strokeLinecap="round"
    />
    <path
      d="M91 193 L71 178 L86 159"
      stroke="currentColor"
      strokeWidth="12"
      strokeLinecap="round"
      strokeLinejoin="round"
    />

    {/* Left curved arrow */}
    <path
      d="M44 138 A76 76 0 0 1 68 48"
      stroke="currentColor"
      strokeWidth="12"
      strokeLinecap="round"
    />
    <path
      d="M52 43 L74 44 L73 67"
      stroke="currentColor"
      strokeWidth="12"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

const LoopWatermarkBg = () => {
  return (
    <div className="loop-watermark-layer" aria-hidden="true">
      <span className="loop-watermark loop-watermark--1">
        <LoopArrowsSvg />
      </span>
      <span className="loop-watermark loop-watermark--2">
        <LoopArrowsSvg />
      </span>
      <span className="loop-watermark loop-watermark--3">
        <LoopArrowsSvg />
      </span>
      <span className="loop-watermark loop-watermark--4">
        <LoopArrowsSvg />
      </span>
    </div>
  );
};

export default LoopWatermarkBg;
